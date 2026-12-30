/** auto: qurilma sozlamasiga ergashadi. Tanlov shu qurilmaning o‘zida saqlanadi. */
export type Motion = "auto" | "on" | "off";
const KEY = "motion";
let current: Motion | undefined;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)");
// Telegram Android telefon kuchini User-Agent oxirida yozadi
const weak = () => /Telegram-Android[^)]*; LOW\)/.test(navigator.userAgent);

export function savedMotion(): Motion {
  if (current) return current;
  try {
    const v = localStorage.getItem(KEY);
    return v === "on" || v === "off" ? v : "auto";
  } catch { return "auto"; }
}

/** "Qurilmadagidek" tanlansa nima bo‘ladi: on (hammasi), slow (faqat bosish effekti), off (harakatsiz). */
export const deviceMotion = () => (calm().matches ? "off" : weak() ? "slow" : "on");

/** motion.css shu data-motion belgisiga qaraydi. */
export function applyMotion() {
  const saved = savedMotion();
  document.documentElement.dataset.motion = saved === "auto" ? deviceMotion() : saved;
}

export function saveMotion(motion: Motion) {
  current = motion;
  try { localStorage.setItem(KEY, motion); } catch { /* xotira yopiq: tanlov ilova yopilguncha ishlaydi */ }
  applyMotion();
}

export function watchMotion() {
  const media = calm();
  applyMotion();
  media.addEventListener("change", applyMotion);
  return () => media.removeEventListener("change", applyMotion);
}
