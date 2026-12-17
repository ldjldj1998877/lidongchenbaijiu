// 탭 2: 마신 술 리스트
import { AROMA_TYPES } from "./baijiu-db";
import { makeThumbnail } from "./image";
import {
  deleteDrink, exportBackup, importBackup, listDrinks, newDrink, saveDrink, type DrinkEntry,
} from "./store";
import { $, esc, money, stars, toast } from "./util";

const dialog = $<HTMLDialogElement>("drink-dialog");
const form = $<HTMLFormElement>("drink-form");
const photoImg = $<HTMLImageElement>("drink-photo");
const photoClear = $("drink-photo-clear");
const deleteBtn = $("drink-delete");
const ratingBox = $("rating");
const listEl = $("drink-list");
const searchEl = $<HTMLInputElement>("drink-search");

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
  field("price").value = editing.price === null ? "" : String(editing.price);
  setRating(editing.rating);
  setPhoto(editing.photo);
  deleteBtn.classList.toggle("hidden", !existing);
  dialog.showModal();
}

ratingBox.addEventListener("click", (e) => {
  const v = Number((e.target as HTMLElement).dataset.v);
  if (v) setRating(editing!.rating === v ? 0 : v); // 같은 별을 다시 누르면 취소
});

$<HTMLInputElement>("drink-photo-input").addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) setPhoto(await makeThumbnail(file));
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
