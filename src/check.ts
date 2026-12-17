// 탭 1: 가격 판별
import { analyzeBottle, describeError, type Analysis } from "./analyze";
import { resizeImage, thumbnailFromDataUrl } from "./image";
import { openDrinkForm, openPurchaseForm } from "./records";
import { $, KEY_STORAGE, esc, money } from "./util";

const HISTORY_STORAGE = "baijiu.history";

const settings = $("settings");
const preview = $<HTMLImageElement>("preview");
const previewWrap = $("preview-wrap");
const analyzeBtn = $<HTMLButtonElement>("analyze-btn");
const statusBox = $("status");
const resultBox = $("result");
const historyList = $("history");

let currentImage: { base64: string; dataUrl: string } | null = null;

// ---------- 사진 선택 ----------
for (const id of ["camera-input", "gallery-input"]) {
  $<HTMLInputElement>(id).addEventListener("change", async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      currentImage = await resizeImage(file);
      preview.src = currentImage.dataUrl;
      previewWrap.classList.remove("empty");
      analyzeBtn.disabled = false;
      resultBox.classList.add("hidden");
      statusBox.classList.add("hidden");
    } catch {
      showStatus("사진을 읽지 못했어요. 다른 사진으로 시도해 주세요.", "error");
    }
  });
}

// ---------- 분석 ----------
analyzeBtn.addEventListener("click", async () => {
  const apiKey = localStorage.getItem(KEY_STORAGE);
  if (!apiKey) {
    settings.classList.remove("hidden");
    showStatus("먼저 설정에서 Claude API 키를 넣어 주세요.", "error");
    return;
  }
  if (!currentImage) return;

  const priceValue = parseFloat($<HTMLInputElement>("price").value);
  analyzeBtn.disabled = true;
  resultBox.classList.add("hidden");
  showStatus("🔍 술병을 알아보고 최신 시세를 찾는 중이에요… (20초~1분 정도 걸려요)", "loading");

  try {
    const result = await analyzeBottle({
      apiKey,
      imageBase64: currentImage.base64,
      mediaType: "image/jpeg",
      userPrice: Number.isFinite(priceValue) ? priceValue : undefined,
      userCurrency: $<HTMLSelectElement>("currency").value,
      note: $<HTMLInputElement>("note").value.trim() || undefined,
    });
    statusBox.classList.add("hidden");
    renderResult(result);
    saveHistory(result);
  } catch (err) {
    showStatus(describeError(err), "error");
  } finally {
    analyzeBtn.disabled = false;
  }
});

// ---------- 화면 그리기 ----------
const VERDICT_LABEL: Record<Analysis["verdict"], string> = {
  cheap: "👍 싸요",
  fair: "👌 적정 가격",
  expensive: "👎 비싸요",
  unknown: "❓ 판단 불가",
};
const CONFIDENCE_LABEL: Record<Analysis["confidence"], string> = {
  high: "높음",
  medium: "보통",
  low: "낮음",
};

function renderResult(r: Analysis) {
  const name = r.product_name_ko || r.product_name_zh || "알 수 없는 제품";
  const spec = [r.abv, r.volume_ml ? `${r.volume_ml}ml` : "", r.aroma_type_zh].filter(Boolean).join(" · ");
  const safeUrl = (u: string) => (/^https?:\/\//.test(u) ? u : "#");

  resultBox.innerHTML = `
    <div class="verdict verdict-${r.verdict}">${VERDICT_LABEL[r.verdict]}</div>
    <h2>${esc(name)}</h2>
    ${r.product_name_zh && r.product_name_ko ? `<p class="sub">${esc(r.product_name_zh)}</p>` : ""}
    ${spec ? `<p class="sub">${esc(spec)}</p>` : ""}
    <p class="summary">${esc(r.summary_ko)}</p>
    <table class="prices">
      <tr><th>확인한 가격</th><td>${money(r.price_used, r.currency)}</td></tr>
      <tr><th>시중 가격</th><td>${
        r.market_low !== null || r.market_high !== null
          ? `${money(r.market_low, r.currency)} ~ ${money(r.market_high, r.currency)}`
          : "-"
      }</td></tr>
      <tr><th>신뢰도</th><td>${CONFIDENCE_LABEL[r.confidence]}</td></tr>
    </table>
    ${r.reasons_ko.length ? `<h3>판단 근거</h3><ul>${r.reasons_ko.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${r.warnings_ko.length ? `<h3>⚠️ 주의</h3><ul class="warn">${r.warnings_ko.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${
      r.sources.length
        ? `<h3>참고한 곳</h3><ul class="sources">${r.sources
            .map((s) => `<li><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a></li>`)
            .join("")}</ul>`
        : ""
    }
    ${r.identified ? `<div class="row"><button id="save-purchase-btn" class="secondary">🛒 구매한 술에 저장</button><button id="save-drink-btn" class="secondary">🍶 마신 술에 저장</button></div>` : ""}`;
  const fromResult = async () => ({
    nameKo: r.product_name_ko,
    nameZh: r.product_name_zh,
    brand: r.brand,
    aroma: r.aroma_type_zh,
    abv: r.abv,
    volume: r.volume_ml ? `${r.volume_ml}ml` : "",
    price: r.price_used,
    currency: r.currency || "CNY",
    place: $<HTMLInputElement>("note").value.trim(),
    photo: currentImage ? await thumbnailFromDataUrl(currentImage.dataUrl) : "",
  });
  resultBox.querySelector("#save-drink-btn")?.addEventListener("click", async () => openDrinkForm(await fromResult()));
  resultBox.querySelector("#save-purchase-btn")?.addEventListener("click", async () => openPurchaseForm(await fromResult()));
  resultBox.classList.remove("hidden");
  resultBox.scrollIntoView({ behavior: "smooth" });
}

export function showStatus(text: string, kind: "ok" | "error" | "loading") {
  statusBox.className = `card status-${kind}`;
  statusBox.textContent = text;
}

// ---------- 기록 ----------
interface HistoryItem {
  at: string;
  name: string;
  verdict: Analysis["verdict"];
  price: string;
}

function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_STORAGE) ?? "[]");
  } catch {
    return [];
  }
}

function saveHistory(r: Analysis) {
  const items = loadHistory();
  items.unshift({
    at: new Date().toLocaleString("ko-KR"),
    name: r.product_name_ko || r.product_name_zh || "알 수 없는 제품",
    verdict: r.verdict,
    price: money(r.price_used, r.currency),
  });
  localStorage.setItem(HISTORY_STORAGE, JSON.stringify(items.slice(0, 30)));
  renderHistory();
}

function renderHistory() {
  const items = loadHistory();
  historyList.innerHTML = items.length
    ? items
        .map(
          (h) =>
            `<li><span class="tag verdict-${h.verdict}">${VERDICT_LABEL[h.verdict]}</span> ${esc(h.name)} <span class="muted">${esc(h.price)} · ${esc(h.at)}</span></li>`,
        )
        .join("")
    : `<li class="muted">아직 기록이 없어요.</li>`;
}

export function initCheck() {
  renderHistory();
}
