import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { referenceTableText } from "./baijiu-db";

// AI가 돌려줄 분석 결과의 모양
export const AnalysisSchema = z.object({
  identified: z.boolean().describe("사진에서 바이주 제품을 알아봤는지"),
  product_name_zh: z.string().describe("중국어 제품명 (모르면 빈 문자열)"),
  product_name_ko: z.string().describe("한국어 제품명 (모르면 빈 문자열)"),
  brand: z.string(),
  abv: z.string().describe("도수, 예: 53%"),
  volume_ml: z.number().nullable().describe("용량(ml), 모르면 null"),
  aroma_type_zh: z.string().describe("향형, 예: 酱香型 / 浓香型 / 清香型 (모르면 빈 문자열)"),
  price_on_photo: z.number().nullable().describe("사진의 가격표에 적힌 가격, 없으면 null"),
  price_used: z.number().nullable().describe("판정에 사용한 가격 (사용자 입력 > 사진 가격)"),
  currency: z.string().describe("가격 통화: CNY, KRW 등"),
  market_low: z.number().nullable().describe("시중 가격 범위 최저 (price_used와 같은 통화)"),
  market_high: z.number().nullable().describe("시중 가격 범위 최고 (price_used와 같은 통화)"),
  verdict: z
    .enum(["cheap", "fair", "expensive", "unknown"])
    .describe("cheap=싸다, fair=적정, expensive=비싸다, unknown=판단 불가"),
  confidence: z.enum(["high", "medium", "low"]),
  summary_ko: z.string().describe("한국어 한두 문장 결론"),
  reasons_ko: z.array(z.string()).describe("한국어로 된 판단 근거 목록"),
  warnings_ko: z.array(z.string()).describe("가품 의심, 용량 차이 등 주의사항 (없으면 빈 배열)"),
  sources: z
    .array(z.object({ title: z.string(), url: z.string() }))
    .describe("시세 확인에 쓴 웹 페이지"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

const SYSTEM_PROMPT = `당신은 중국 바이주(白酒) 가격 감정 전문가입니다.
사용자가 바이주 병, 상자, 또는 가격표 사진을 보냅니다. 할 일:
1. 사진에서 브랜드, 제품명(시리즈), 도수, 용량, 향형(香型)을 읽어 제품을 특정합니다.
2. 사진에 가격표가 있으면 가격과 통화를 읽습니다. 사용자가 가격을 따로 입력했다면 그 가격을 우선합니다.
3. 웹 검색으로 이 제품의 현재 시중 가격(징둥/티몰 정가, 酒价内参 등 시세)을 확인합니다. 검색은 꼭 필요한 만큼만 하세요.
4. 같은 용량·도수 기준으로 비교해서 판정합니다:
   - cheap: 시중 범위 최저가보다 확실히 낮음 (너무 싸면 가품 가능성을 warnings_ko에 적기)
   - fair: 시중 범위 안
   - expensive: 시중 범위 최고가보다 확실히 높음
   - unknown: 제품이나 가격을 알 수 없음
5. 통화가 다르면(예: 한국 원화) 현재 환율로 환산해 비교하고, market_low/market_high는 price_used와 같은 통화로 적습니다.
모든 설명은 초보자도 알기 쉬운 한국어로 짧게 씁니다. 추측한 부분은 추측이라고 밝힙니다.

참고용 대략 시세표 (오래됐을 수 있으니 웹 검색 결과를 우선):
${referenceTableText()}`;

export interface AnalyzeInput {
  apiKey: string;
  imageBase64: string; // "data:" 접두어 없는 순수 base64
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  userPrice?: number;
  userCurrency?: string;
  note?: string;
}

export async function analyzeBottle(input: AnalyzeInput): Promise<Analysis> {
  const client = new Anthropic({
    apiKey: input.apiKey,
    // 서버 없이 휴대폰 브라우저에서 바로 호출하기 위한 설정.
    // 키는 이 기기에만 저장되므로, 본인 키를 본인 기기에서만 쓰세요.
    dangerouslyAllowBrowser: true,
  });

  let userText = "이 바이주가 싼지 비싼지 판단해 주세요.";
  if (input.userPrice) {
    userText += `\n제가 본 가격: ${input.userPrice} ${input.userCurrency ?? "CNY"}`;
  }
  if (input.note) userText += `\n메모: ${input.note}`;

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        {
          type: "image",
          source: { type: "base64", media_type: input.mediaType, data: input.imageBase64 },
        },
        { type: "text", text: userText },
      ],
    },
  ];

  // 웹 검색이 길어지면 API가 중간에 "pause_turn"으로 멈출 수 있어서, 이어서 요청합니다.
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      output_config: { effort: "medium", format: betaZodOutputFormat(AnalysisSchema) },
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3 }],
      // 드물게 안전 필터가 응답을 거절하면, 다른 모델이 자동으로 이어받게 합니다.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages,
    });

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason === "refusal") {
      throw new Error("AI가 이 사진의 분석을 거절했어요. 다른 사진으로 다시 시도해 주세요.");
    }
    if (!response.parsed_output) {
      throw new Error("AI 응답을 읽지 못했어요. 다시 시도해 주세요.");
    }
    return response.parsed_output;
  }
  throw new Error("분석이 너무 오래 걸려요. 다시 시도해 주세요.");
}

// ---------- 마신 술 기록용: 라벨만 빠르게 읽기 (웹 검색 없음, 가격 판정 없음) ----------
export const LabelSchema = z.object({
  identified: z.boolean().describe("사진에서 바이주 제품을 알아봤는지"),
  product_name_zh: z.string().describe("중국어 제품명 (모르면 빈 문자열)"),
  product_name_ko: z.string().describe("한국어 제품명 (모르면 빈 문자열)"),
  brand: z.string().describe("브랜드, 예: 贵州茅台"),
  aroma_type_zh: z.string().describe("향형, 예: 酱香型 (라벨에 없으면 알려진 정보로, 모르면 빈 문자열)"),
  abv: z.string().describe("도수, 예: 53% (모르면 빈 문자열)"),
  volume_ml: z.number().nullable().describe("용량(ml), 모르면 null"),
  price_on_photo: z.number().nullable().describe("사진에 가격표가 있으면 그 가격, 없으면 null"),
  currency: z.string().describe("가격 통화: CNY, KRW, USD (가격이 없으면 CNY)"),
});

export type LabelInfo = z.infer<typeof LabelSchema>;

const LABEL_PROMPT = `당신은 중국 바이주(白酒) 전문가입니다.
사진 속 술병·상자·라벨을 보고 제품 정보를 읽어 주세요.
라벨에 적힌 글자를 우선하고, 라벨에 없는 향형 등은 그 제품에 대해 널리 알려진 정보로 채웁니다.
확실하지 않은 항목은 비워 두세요. 바이주가 아니거나 알아볼 수 없으면 identified=false.`;

export async function identifyLabel(input: {
  apiKey: string;
  imageBase64: string;
  mediaType: AnalyzeInput["mediaType"];
}): Promise<LabelInfo> {
  const client = new Anthropic({ apiKey: input.apiKey, dangerouslyAllowBrowser: true });
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    system: LABEL_PROMPT,
    output_config: { effort: "low", format: betaZodOutputFormat(LabelSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.imageBase64 } },
          { type: "text", text: "이 술의 정보를 읽어 주세요." },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("사진에서 술 정보를 읽지 못했어요. 직접 입력해 주세요.");
  }
  return response.parsed_output;
}

export function describeError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return "API 키가 올바르지 않아요. 설정에서 키를 다시 확인해 주세요.";
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return "이 API 키로는 사용할 수 없는 기능이에요. Console에서 키 권한을 확인해 주세요.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  }
  if (err instanceof Anthropic.BadRequestError) {
    return `요청에 문제가 있어요: ${err.message}`;
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return "인터넷 연결을 확인해 주세요.";
  }
  if (err instanceof Anthropic.APIError) {
    return `AI 서버 오류: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}
