type WebApp = {
  initData: string; colorScheme: "light" | "dark"; version: string; platform: string;
  ready(): void; expand(): void; isVersionAtLeast(v: string): boolean;
  setHeaderColor(c: string): void; setBackgroundColor(c: string): void; disableVerticalSwipes(): void;
  isFullscreen?: boolean; requestFullscreen(): void; exitFullscreen(): void;
  onEvent(e: string, cb: (data?: { error?: string }) => void): void; offEvent(e: string, cb: (data?: { error?: string }) => void): void;
  openLink(url: string): void; openTelegramLink(url: string): void; requestWriteAccess(cb?: (granted: boolean) => void): void;
  downloadFile(p: { url: string; file_name: string }): void;
  initDataUnsafe?: { start_param?: string; user?: { id: number } };
  enableClosingConfirmation(): void; disableClosingConfirmation(): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  HapticFeedback: { impactOccurred(s: "light" | "medium"): void; notificationOccurred(s: "success" | "error" | "warning"): void; selectionChanged(): void };
};

export const tg = (): WebApp | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;

const supports = (v: string) => !!tg()?.isVersionAtLeast(v);
export const haptic = {
  tap: () => supports("6.1") && tg()!.HapticFeedback.selectionChanged(),
  success: () => supports("6.1") && tg()!.HapticFeedback.notificationOccurred("success"),
  error: () => supports("6.1") && tg()!.HapticFeedback.notificationOccurred("error"),
};
export { supports };

/** Telefon emas: kompyuter, veb yoki planshet (ekranining qisqa tomoni kamida 600px). */
export const bigScreen = () =>
  !["android", "android_x", "ios"].includes(tg()?.platform ?? "") || Math.min(screen.width, screen.height) >= 600;

/** Katta ekranda ilova ochilishi bilan to‘liq ekranga o‘tadi. Foydalanuvchi keyin kichraytirsa, qayta kattalashtirilmaydi. */
export function openFullscreen() {
  const app = tg();
  if (!app || !supports("8.0") || app.isFullscreen || !bigScreen()) return () => {};
  const request = () => { if (!app.isFullscreen) app.requestFullscreen(); };
  // Brauzer to‘liq ekranga faqat bosishdan keyin ruxsat beradi: rad etsa, birinchi bosishda yana bir marta so‘raladi.
  const failed = (e?: { error?: string }) => {
    app.offEvent("fullscreenFailed", failed);
    if (e?.error !== "ALREADY_FULLSCREEN" && app.platform.startsWith("web")) window.addEventListener("click", request, { once: true, capture: true });
  };
  const stop = () => { app.offEvent("fullscreenFailed", failed); window.removeEventListener("click", request, true); };
  app.onEvent("fullscreenFailed", failed);
  request();
  return stop;
}

/** Ilova do‘st yoki guruh havolasi bilan ochilgan bo‘lsa, uning kodi. */
export function inviteCode() {
  const code = new URLSearchParams(location.search).get("invite") ?? tg()?.initDataUnsafe?.start_param;
  return code && /^[rg]\w{1,40}$/.test(code) ? code : null;
}

/** Bot orqali emas, havola orqali kirganlarga bot yoza olishi uchun Telegram ruxsati kerak. */
export const allowBot = () => new Promise<void>((done) => (supports("6.9") ? tg()!.requestWriteAccess(() => done()) : done()));

/** Telegram’ning "kimga yuborasiz" oynasini ochadi. */
export const share = (url: string, text: string) => tg()?.openTelegramLink(`https://t.me/share/url?${new URLSearchParams({ url, text })}`.replaceAll("+", "%20"));
