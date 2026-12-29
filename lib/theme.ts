import { supports, tg } from "./telegram";

/** auto: Telegram mavzusiga ergashadi. Tanlov shu qurilmaning o‘zida saqlanadi. */
export type Theme = "auto" | "light" | "dark";
const KEY = "theme";
let current: Theme | undefined;

export function savedTheme(): Theme {
  if (current) return current;
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch { return "auto"; }
}

export function applyTheme() {
  const app = tg(), saved = savedTheme();
  const mode = saved === "auto" ? app?.colorScheme ?? "light" : saved;
  document.documentElement.dataset.theme = mode;
  if (!supports("6.1")) return;
  // globals.css dagi --bg bilan bir xil bo‘lsin.
  const bg = mode === "dark" ? "#0e1420" : "#f4f6fb";
  app!.setHeaderColor(bg);
  app!.setBackgroundColor(bg);
}

export function saveTheme(theme: Theme) {
  current = theme; // xotira yopiq bo‘lsa ham, tanlov ilova yopilguncha ishlaydi
  try { localStorage.setItem(KEY, theme); } catch { /* yuqoridagi izoh */ }
  applyTheme();
}
