export const KEY_STORAGE = "baijiu.apiKey";

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function esc(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

export function money(n: number | null, currency: string): string {
  if (n === null) return "-";
  return `${n.toLocaleString("ko-KR")} ${currency}`;
}

export function stars(n: number): string {
  return n > 0 ? "★".repeat(n) + "☆".repeat(5 - n) : "";
}

// 화면 아래에 잠깐 떴다 사라지는 알림
export function toast(text: string) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}
