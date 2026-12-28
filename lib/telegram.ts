type WebApp = {
  initData: string; colorScheme: "light" | "dark"; version: string; platform: string;
  ready(): void; expand(): void; isVersionAtLeast(v: string): boolean;
  setHeaderColor(c: string): void; setBackgroundColor(c: string): void; disableVerticalSwipes(): void;
  isFullscreen?: boolean; requestFullscreen(): void; exitFullscreen(): void;
  onEvent(e: string, cb: (data?: { error?: string }) => void): void; offEvent(e: string, cb: (data?: { error?: string }) => void): void;
  openLink(url: string): void; openTelegramLink(url: string): void; requestWriteAccess(cb?: (granted: boolean) => void): void;
  downloadFile(p: { url: string; file_name: string }): void;
  initDataUnsafe?: { start_param?: string };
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

/** Telegram’ning "kimga yuborasiz" oynasini ochadi. */
export const share = (url: string, text: string) => tg()?.openTelegramLink(`https://t.me/share/url?${new URLSearchParams({ url, text })}`.replaceAll("+", "%20"));
