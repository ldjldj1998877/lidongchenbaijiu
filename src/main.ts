// 앱 시작점: 탭 전환과 설정(API 키)을 담당해요.
import "./style.css";
import { initCheck } from "./check";
import { initDictionary } from "./dictionary";
import { initRecords } from "./records";
import { $, KEY_STORAGE, toast } from "./util";

// ---------- 탭 ----------
const TABS = ["check", "purchases", "drinks", "dict"] as const;
type Tab = (typeof TABS)[number];

function showTab(tab: Tab) {
  for (const t of TABS) $(`tab-${t}`).classList.toggle("hidden", t !== tab);
  document.querySelectorAll<HTMLButtonElement>(".tabbar button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  localStorage.setItem("baijiu.tab", tab);
  window.scrollTo(0, 0);
}

document.querySelectorAll<HTMLButtonElement>(".tabbar button").forEach((b) => {
  b.addEventListener("click", () => showTab(b.dataset.tab as Tab));
});

// ---------- 설정 (API 키) ----------
const settings = $("settings");
const apiKeyInput = $<HTMLInputElement>("api-key");
apiKeyInput.value = localStorage.getItem(KEY_STORAGE) ?? "";

$("settings-btn").addEventListener("click", () => settings.classList.toggle("hidden"));
$("save-key").addEventListener("click", () => {
  localStorage.setItem(KEY_STORAGE, apiKeyInput.value.trim());
  settings.classList.add("hidden");
  toast("API 키를 저장했어요.");
});

// ---------- 시작 ----------
initCheck();
initDictionary();
void initRecords();

const saved = localStorage.getItem("baijiu.tab") as Tab | null;
showTab(saved && TABS.includes(saved) ? saved : "check");
// 판별 탭인데 키가 없으면 설정을 먼저 보여줘요
if (!apiKeyInput.value && (saved ?? "check") === "check") settings.classList.remove("hidden");
