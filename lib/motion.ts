/** Animatsiya hammada yoqiq (egasining qarori), sozlamasi yo‘q. Faqat Telegram "zaif" deb belgilagan Android’da
 *  html[data-motion=slow] qo‘yiladi: sahifa animatsiyalari o‘chadi, bosish effekti qoladi. Telefon kuchi User-Agent oxirida yoziladi. */
export function markWeak() {
  if (/Telegram-Android[^)]*; LOW\)/.test(navigator.userAgent)) document.documentElement.dataset.motion = "slow";
}

/** Haqiqiy kursor bormi: html[data-mouse]. Barmoq tekkanda olinadi, aks holda hover telefonda "yopishib" qoladi. */
export function watchMouse() {
  const see = (e: PointerEvent) => {
    const root = document.documentElement, mouse = e.pointerType === "mouse";
    if (mouse !== root.hasAttribute("data-mouse")) root.toggleAttribute("data-mouse", mouse);
  };
  window.addEventListener("pointermove", see, { passive: true });
  window.addEventListener("pointerdown", see, { passive: true });
  return () => { window.removeEventListener("pointermove", see); window.removeEventListener("pointerdown", see); };
}
