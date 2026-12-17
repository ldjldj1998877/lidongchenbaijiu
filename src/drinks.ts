// 탭 2: 마신 술 리스트
import { AROMA_TYPES } from "./baijiu-db";
import { describeError, identifyLabel, type LabelInfo } from "./analyze";
import { makeThumbnail, resizeImage } from "./image";
import {
  deleteDrink, exportBackup, importBackup, listDrinks, newDrink, saveDrink, type DrinkEntry,
} from "./store";
import { $, KEY_STORAGE, esc, money, stars, toast } from "./util";

const dialog = $<HTMLDialogElement>("drink-dialog");
const form = $<HTMLFormElement>("drink-form");
const photoImg = $<HTMLImageElement>("drink-photo");
const photoClear = $("drink-photo-clear");
const deleteBtn = $("drink-delete");
const ratingBox = $("rating");
const listEl = $("drink-list");
const searchEl = $<HTMLInputElement>("drink-search");
const aiStatus = $("drink-ai-status");

let editing: DrinkEntry | null = null;
let drinks: DrinkEntry[] = [];

// ---------- 입력 창 ----------
const TEXT_FIELDS = ["nameKo", "nameZh", "brand", "aroma", "abv", "volume", "date", "place", "note", "currency"] as const;

function field(name: string) {
  return form.elements.namedItem(name) as HTMLInputElement;
}

function setRating(v: number) {
  editing!.rating = v;
  ratingBox.querySelectorAll("button").forEach((b) => {
    b.textContent = Number(b.dataset.v) <= v ? "★" : "☆";
  });
}

function setPhoto(dataUrl: string) {
  editing!.photo = dataUrl;
  photoImg.src = dataUrl;
  photoImg.classList.toggle("hidden", !dataUrl);
  photoClear.classList.toggle("hidden", !dataUrl);
}

/** 새로 추가(partial = 미리 채울 값) 또는 기존 기록 수정 창을 엽니다. */
export function openDrinkForm(partial: Partial<DrinkEntry> = {}, existing?: DrinkEntry) {
  editing = existing ? { ...existing } : newDrink(partial);
  $("drink-form-title").textContent = existing ? "기록 수정" : "마신 술 기록";
  for (const f of TEXT_FIELDS) field(f).value = String(editing[f] ?? "");
  form.querySelectorAll(".ai-filled").forEach((el) => el.classList.remove("ai-filled"));
  field("price").value = editing.price === null ? "" : String(editing.price);
  setRating(editing.rating);
  setPhoto(editing.photo);
  deleteBtn.classList.toggle("hidden", !existing);
  setAiStatus("");
  dialog.showModal();
}

ratingBox.addEventListener("click", (e) => {
  const v = Number((e.target as HTMLElement).dataset.v);
  if (v) setRating(editing!.rating === v ? 0 : v); // 같은 별을 다시 누르면 취소
});

function setAiStatus(text: string, kind: "loading" | "ok" | "error" = "loading") {
  aiStatus.textContent = text;
  aiStatus.className = `ai-status status-${kind}`;
  aiStatus.classList.toggle("hidden", !text);
}

/** AI가 읽은 정보로 "비어 있는 칸만" 채워요. (사용자가 이미 적은 건 덮어쓰지 않음) */
function fillEmptyFields(info: LabelInfo): number {
  const values: Record<string, string> = {
    nameKo: info.product_name_ko,
    nameZh: info.product_name_zh,
    brand: info.brand,
    aroma: info.aroma_type_zh,
    abv: info.abv,
    volume: info.volume_ml ? `${info.volume_ml}ml` : "",
    price: info.price_on_photo !== null ? String(info.price_on_photo) : "",
  };
  let filled = 0;
  for (const [name, value] of Object.entries(values)) {
    const el = field(name);
    if (value && !el.value.trim()) {
      el.value = value;
      el.classList.add("ai-filled");
      filled++;
    }
  }
  if (info.price_on_photo !== null && values.price && field("price").value === values.price) {
    field("currency").value = ["CNY", "KRW", "USD"].includes(info.currency) ? info.currency : "CNY";
  }
  return filled;
}

$<HTMLInputElement>("drink-photo-input").addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ""; // 같은 사진을 다시 골라도 동작하도록
  if (!file || !editing) return;
  const entryId = editing.id;
  setPhoto(await makeThumbnail(file));

  const apiKey = localStorage.getItem(KEY_STORAGE);
  if (!apiKey) {
    setAiStatus("⚙️ 설정에 Claude API 키를 넣으면 사진으로 술 정보가 자동 입력돼요.", "error");
    return;
  }

  setAiStatus("🔍 사진에서 술 정보를 읽는 중이에요… (10초 정도)");
  try {
    const image = await resizeImage(file);
    const info = await identifyLabel({ apiKey, imageBase64: image.base64, mediaType: "image/jpeg" });
    if (editing?.id !== entryId || !dialog.open) return; // 그 사이 창을 닫았으면 무시
    if (!info.identified) {
      setAiStatus("바이주를 알아보지 못했어요. 라벨이 잘 보이게 다시 찍거나 직접 입력해 주세요.", "error");
      return;
    }
    const n = fillEmptyFields(info);
    setAiStatus(
      n > 0
        ? `✨ ${n}개 칸을 자동으로 채웠어요. 맞는지 확인해 주세요.`
        : "읽은 정보가 이미 적힌 내용과 같아서 바꾸지 않았어요.",
      "ok",
    );
  } catch (err) {
    if (editing?.id === entryId) setAiStatus(describeError(err), "error");
  }
});
photoClear.addEventListener("click", () => setPhoto(""));
$("drink-cancel").addEventListener("click", () => dialog.close());

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!editing) return;
  for (const f of TEXT_FIELDS) (editing as unknown as Record<string, string>)[f] = field(f).value.trim();
  const price = parseFloat(field("price").value);
  editing.price = Number.isFinite(price) ? price : null;
  if (!editing.nameKo && !editing.nameZh) {
    toast("술 이름을 적어 주세요.");
    return;
  }
  await saveDrink(editing);
  dialog.close();
  toast("저장했어요 🍶");
  await refresh();
});

deleteBtn.addEventListener("click", async () => {
  if (!editing) return;
  // 실수로 지우지 않도록 버튼을 한 번 더 누르게 해요 (브라우저 확인 창 대신)
  if (deleteBtn.dataset.confirm !== "1") {
    deleteBtn.dataset.confirm = "1";
    deleteBtn.textContent = "정말 삭제?";
    setTimeout(() => {
      deleteBtn.dataset.confirm = "";
      deleteBtn.textContent = "삭제";
    }, 3000);
    return;
  }
  deleteBtn.dataset.confirm = "";
  deleteBtn.textContent = "삭제";
  await deleteDrink(editing.id);
  dialog.close();
  toast("삭제했어요.");
  await refresh();
});

// ---------- 리스트 ----------
function matches(d: DrinkEntry, q: string): boolean {
  if (!q) return true;
  return [d.nameKo, d.nameZh, d.brand, d.aroma, d.place, d.note].join(" ").toLowerCase().includes(q);
}

function renderStats() {
  const rated = drinks.filter((d) => d.rating > 0);
  const avg = rated.length ? (rated.reduce((s, d) => s + d.rating, 0) / rated.length).toFixed(1) : "-";
  const aromaCount = new Map<string, number>();
  for (const d of drinks) if (d.aroma) aromaCount.set(d.aroma, (aromaCount.get(d.aroma) ?? 0) + 1);
  const topAroma = [...aromaCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "-";
  const best = [...rated].sort((a, b) => b.rating - a.rating)[0];

  $("drink-stats").innerHTML = `
    <div><b>${drinks.length}</b><span>마신 술</span></div>
    <div><b>${avg}</b><span>평균 별점</span></div>
    <div><b>${esc(topAroma)}</b><span>많이 마신 향형</span></div>
    ${best ? `<p class="hint full-row">최애: ${esc(best.nameKo || best.nameZh)} ${stars(best.rating)}</p>` : ""}`;
}

function renderList() {
  const q = searchEl.value.trim().toLowerCase();
  const shown = drinks.filter((d) => matches(d, q));
  listEl.innerHTML = shown.length
    ? shown
        .map(
          (d) => `
      <li data-id="${esc(d.id)}" class="card drink">
        ${d.photo ? `<img src="${esc(d.photo)}" alt="" />` : `<div class="noimg">🍶</div>`}
        <div class="info">
          <b>${esc(d.nameKo || d.nameZh)}</b>
          ${d.nameKo && d.nameZh ? `<span class="muted">${esc(d.nameZh)}</span>` : ""}
          <span class="muted">${esc([d.aroma, d.abv, d.volume].filter(Boolean).join(" · "))}</span>
          <span class="stars">${stars(d.rating)}</span>
          <span class="muted">${esc(d.date)}${d.place ? ` · ${esc(d.place)}` : ""}${d.price !== null ? ` · ${money(d.price, d.currency)}` : ""}</span>
          ${d.note ? `<span class="note">${esc(d.note)}</span>` : ""}
        </div>
      </li>`,
        )
        .join("")
    : `<li class="muted empty-list">${q ? "찾는 술이 없어요." : "아직 기록이 없어요. 가격 판별 후 '마신 술에 저장'을 누르거나 ＋ 버튼으로 추가해 보세요."}</li>`;
}

listEl.addEventListener("click", (e) => {
  const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-id]");
  const d = drinks.find((x) => x.id === li?.dataset.id);
  if (d) openDrinkForm({}, d);
});
searchEl.addEventListener("input", renderList);
$("add-drink-btn").addEventListener("click", () => openDrinkForm());

// ---------- 백업 ----------
$("export-btn").addEventListener("click", async () => {
  const url = URL.createObjectURL(await exportBackup());
  const a = document.createElement("a");
  a.href = url;
  a.download = `baijiu-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

$<HTMLInputElement>("import-input").addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const n = await importBackup(file);
    toast(`${n}개 기록을 가져왔어요.`);
    await refresh();
  } catch (err) {
    toast(err instanceof Error ? err.message : "가져오기에 실패했어요.");
  } finally {
    input.value = "";
  }
});

export async function refresh() {
  drinks = await listDrinks();
  renderStats();
  renderList();
}

export function initDrinks() {
  $("aroma-options").innerHTML = AROMA_TYPES.map((a) => `<option value="${a.zh}">${a.ko}</option>`).join("");
  return refresh();
}
