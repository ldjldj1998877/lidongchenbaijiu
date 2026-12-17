// 탭 3: 바이주 사전
import { AROMA_TYPES, BAIJIU_DB, aromaById, type AromaId, type BaijiuInfo } from "./baijiu-db";
import { openRecordForm } from "./records";
import { $, esc } from "./util";

const searchEl = $<HTMLInputElement>("dict-search");
const listEl = $("dict-list");
const chipsEl = $("aroma-chips");
const aromaInfoEl = $("aroma-info");

let selectedAroma: AromaId | "" = "";

function matches(b: BaijiuInfo, q: string): boolean {
  if (selectedAroma && b.aroma !== selectedAroma) return false;
  if (!q) return true;
  const a = aromaById(b.aroma);
  return [b.zh, b.ko, b.brand, b.region, a?.zh, a?.ko, b.desc].join(" ").toLowerCase().includes(q);
}

function priceText(b: BaijiuInfo): string {
  return b.priceLow !== null ? `참고가 약 ${b.priceLow.toLocaleString()}~${b.priceHigh?.toLocaleString()}위안` : "";
}

function render() {
  const q = searchEl.value.trim().toLowerCase();
  const shown = BAIJIU_DB.filter((b) => matches(b, q));

  chipsEl.innerHTML = [`<button data-aroma="" class="${selectedAroma ? "" : "on"}">전체</button>`]
    .concat(AROMA_TYPES.map((a) => `<button data-aroma="${a.id}" class="${selectedAroma === a.id ? "on" : ""}">${a.ko}</button>`))
    .join("");

  const sel = selectedAroma ? aromaById(selectedAroma) : undefined;
  aromaInfoEl.classList.toggle("hidden", !sel);
  if (sel) {
    aromaInfoEl.innerHTML = `<b>${esc(sel.ko)} ${esc(sel.zh)}</b><p>${esc(sel.short)}</p><p class="hint">대표: ${esc(sel.examples)}</p>`;
  }

  listEl.innerHTML = shown.length
    ? shown
        .map((b) => {
          const a = aromaById(b.aroma);
          return `
      <li class="card">
        <details>
          <summary>
            <b>${esc(b.ko)}</b> <span class="tag aroma-${b.aroma}">${esc(a?.ko ?? "")}</span><br />
            <span class="muted">${esc(b.zh)} · ${esc(b.abv)}</span>
          </summary>
          <table class="kv">
            <tr><th>브랜드</th><td>${esc(b.brand)}</td></tr>
            <tr><th>향형</th><td>${esc(a ? `${a.ko} (${a.zh})` : "")}</td></tr>
            <tr><th>산지</th><td>${esc(b.region)}</td></tr>
            <tr><th>도수 · 용량</th><td>${esc(b.abv)} · ${esc(b.volume)}</td></tr>
            ${priceText(b) ? `<tr><th>가격</th><td>${esc(priceText(b))}</td></tr>` : ""}
          </table>
          <p>${esc(b.desc)}</p>
          <div class="row">
            <button class="secondary" data-add="${esc(b.id)}" data-kind="purchase">🛒 구매한 술에 추가</button>
            <button class="secondary" data-add="${esc(b.id)}" data-kind="drink">🍶 마신 술에 추가</button>
          </div>
        </details>
      </li>`;
        })
        .join("")
    : `<li class="muted empty-list">찾는 술이 없어요. 사전에 없는 술은 가격 판별로 찍어 보세요.</li>`;
}

chipsEl.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("button[data-aroma]");
  if (!btn) return;
  selectedAroma = (btn.dataset.aroma ?? "") as AromaId | "";
  render();
});

listEl.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-add]");
  const b = BAIJIU_DB.find((x) => x.id === btn?.dataset.add);
  if (!b || !btn) return;
  openRecordForm(btn.dataset.kind === "purchase" ? "purchase" : "drink", {
    nameKo: b.ko,
    nameZh: b.zh,
    brand: b.brand,
    aroma: aromaById(b.aroma)?.zh ?? "",
    abv: b.abv,
    volume: b.volume,
  });
});

searchEl.addEventListener("input", render);

export function initDictionary() {
  $("aroma-guide").innerHTML = AROMA_TYPES.map(
    (a) => `<li><b>${esc(a.ko)} ${esc(a.zh)}</b> — ${esc(a.short)} <span class="muted">(${esc(a.examples)})</span></li>`,
  ).join("");
  render();
}
