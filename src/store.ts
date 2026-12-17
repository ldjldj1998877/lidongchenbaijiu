// "마신 술"과 "구매한 술" 기록을 휴대폰 브라우저 안(IndexedDB)에 저장합니다.
// 두 종류는 같은 저장소에 kind 값으로 구분해서 넣어요.
// 사진까지 넣을 수 있도록 localStorage 대신 용량이 큰 IndexedDB를 써요.
// ⚠️ 브라우저 데이터를 지우면 기록도 지워지니, "백업 내보내기"로 가끔 파일을 저장해 두세요.

export type RecordKind = "drink" | "purchase";

// 구매한 술의 상태
export const PURCHASE_STATUS = {
  stored: "📦 보관 중",
  opened: "🍶 개봉함",
  finished: "✅ 다 마심",
  gift: "🎁 선물함",
} as const;
export type PurchaseStatus = keyof typeof PURCHASE_STATUS;

export interface DrinkEntry {
  id: string;
  kind: RecordKind; // drink = 마신 술, purchase = 구매한 술
  date: string; // YYYY-MM-DD (마신 날 / 구매일)
  nameZh: string;
  nameKo: string;
  brand: string;
  aroma: string; // 향형 (예: 酱香型)
  abv: string;
  volume: string;
  price: number | null;
  currency: string;
  place: string; // 마신 곳 / 구매처
  rating: number; // 0~5 (0 = 별점 없음)
  note: string; // 맛 메모
  photo: string; // 작은 사진 (data URL), 없으면 ""
  quantity: number; // 구매 수량 (병)
  status: PurchaseStatus; // 구매한 술 상태
  createdAt: number;
}

const DB_NAME = "baijiu-app";
const STORE = "drinks";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** 모든 기록 (마신 술 + 구매한 술). 예전 버전 기록은 빠진 값을 기본값으로 채워요. */
export async function listDrinks(): Promise<DrinkEntry[]> {
  const raw = await tx<Partial<DrinkEntry>[]>("readonly", (s) => s.getAll());
  const all = raw.map((d) => newDrink(d));
  return all.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export function saveDrink(entry: DrinkEntry): Promise<IDBValidKey> {
  return tx("readwrite", (s) => s.put(entry));
}

export function deleteDrink(id: string): Promise<undefined> {
  return tx("readwrite", (s) => s.delete(id));
}

export function newDrink(partial: Partial<DrinkEntry> = {}): DrinkEntry {
  return {
    id: crypto.randomUUID(),
    kind: "drink",
    date: new Date().toISOString().slice(0, 10),
    nameZh: "",
    nameKo: "",
    brand: "",
    aroma: "",
    abv: "",
    volume: "",
    price: null,
    currency: "CNY",
    place: "",
    rating: 0,
    note: "",
    photo: "",
    quantity: 1,
    status: "stored",
    createdAt: Date.now(),
    ...partial,
  };
}

// ---------- 백업 ----------
export async function exportBackup(): Promise<Blob> {
  const drinks = await listDrinks();
  const data = { app: "baijiu-app", version: 1, exportedAt: new Date().toISOString(), drinks };
  return new Blob([JSON.stringify(data)], { type: "application/json" });
}

export async function importBackup(file: File): Promise<number> {
  const data = JSON.parse(await file.text());
  if (data?.app !== "baijiu-app" || !Array.isArray(data.drinks)) {
    throw new Error("이 앱의 백업 파일이 아니에요.");
  }
  for (const d of data.drinks) {
    await saveDrink(newDrink(d));
  }
  return data.drinks.length;
}
