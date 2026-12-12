// 대표적인 바이주의 대략적인 참고 가격표 (단위: 위안, CNY)
// ⚠️ 바이주 시세는 자주 바뀝니다. 이 표는 AI에게 주는 "힌트"일 뿐이고,
//    실제 판정은 AI가 웹 검색으로 찾은 최신 시세를 우선합니다.
//    값을 고치거나 술을 추가하고 싶으면 이 파일만 수정하면 됩니다.

export interface ReferencePrice {
  name: string; // 중국어 제품명
  korean: string; // 한국어 이름
  spec: string; // 도수 / 용량
  low: number; // 대략적인 시중 최저가 (위안)
  high: number; // 대략적인 시중 최고가 (위안)
}

export const REFERENCE_PRICES: ReferencePrice[] = [
  { name: "贵州茅台 飞天", korean: "구이저우 마오타이 페이톈", spec: "53% 500ml", low: 1499, high: 2300 },
  { name: "五粮液 第八代普五", korean: "우량예 8세대 푸우", spec: "52% 500ml", low: 850, high: 1100 },
  { name: "国窖1573", korean: "궈자오 1573", spec: "52% 500ml", low: 800, high: 1050 },
  { name: "剑南春 水晶剑", korean: "젠난춘 수정검", spec: "52% 500ml", low: 380, high: 480 },
  { name: "洋河 梦之蓝 M6+", korean: "양허 멍즈란 M6+", spec: "52% 550ml", low: 550, high: 700 },
  { name: "汾酒 青花20", korean: "펀주 칭화20", spec: "53% 500ml", low: 330, high: 450 },
  { name: "茅台王子酒", korean: "마오타이 왕자주", spec: "53% 500ml", low: 120, high: 220 },
  { name: "红星二锅头", korean: "훙싱 얼궈터우", spec: "56% 500ml", low: 15, high: 30 },
  { name: "牛栏山 陈酿", korean: "뉴란산 천냥", spec: "42% 500ml", low: 10, high: 20 },
  { name: "江小白", korean: "장샤오바이", spec: "40% 100ml", low: 15, high: 25 },
];

export function referenceTableText(): string {
  return REFERENCE_PRICES.map(
    (p) => `- ${p.name} (${p.spec}): 약 ${p.low}~${p.high} 위안`,
  ).join("\n");
}
