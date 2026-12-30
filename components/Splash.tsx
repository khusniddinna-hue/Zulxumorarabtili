"use client";
import { useEffect, useRef, useState } from "react";
import { APP_GLYPH, APP_NAME } from "@/lib/brand";
import { markWeak } from "@/lib/motion";

// Ko‘rinishi va harakati: app/motion.css. Hammasi 800 ms: 430 ms egasiga juda tez tuyulgan.
// "ع" (Amiri) chizma holida: shrift yuklanishini kutmaydi. APP_GLYPH o‘zgarsa, bu ham almashtiriladi.
const AYN = "M41.3 27.4Q42.8 26.8 44.8 27.9Q45.8 28.5 46.5 29.1Q47.2 29.7 47.6 30.3Q48.1 31 47 30.8Q40.9 29.6 36.6 35Q36.4 35.3 36.7 35.6Q40.1 38.8 44.7 38.3Q45.4 38.2 47 37.3Q49.9 35.5 51.5 34.6Q53.2 33.6 53.5 33.4Q54.4 32.9 53.9 34.2Q52.8 37.3 52.2 37.6Q50.3 38.5 47.8 40Q45.4 41.5 42.5 43.6Q36.2 48.2 35.3 56.3Q34.8 60.6 37.3 63.8Q41.4 68.9 55.5 68.4Q57.4 68.3 59.9 68Q62.5 67.7 65.6 67.1Q66.1 67 66.2 67.3Q66.4 68 60.9 70.8Q57.7 72.4 56.1 72.5Q48.9 73.3 44.2 72.2Q33.4 69.8 33.8 59Q34.2 48.1 40.4 42Q36.5 40.5 35.3 38.8Q34.8 38.2 34.8 37.3Q35.1 34.9 36.1 33.1Q38.3 28.9 41.3 27.4Z";

/**
 * Ilova ochilishidagi belgi. U sahifaning o‘zida (HTML) keladi, shuning uchun kod yuklanayotgan vaqtdayoq o‘ynaydi:
 * kutishni yopadi, lekin deyarli uzaytirmaydi. Ilova tayyor bo‘lgach, doira kengayib uni ochib beradi.
 */
export default function Splash() {
  const [step, setStep] = useState<"logo" | "open" | "done">("logo");
  const logo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    markWeak();
    if (document.documentElement.dataset.motion === "slow") return setStep("done");
    // Belgi kod yuklanmasdan o‘ynay boshlaydi, shuning uchun vaqt animatsiyaning o‘zidan olinadi: tugab bo‘lgan bo‘lsa, kutilmaydi.
    const open = () => setStep((s) => (s === "logo" ? "open" : s));
    Promise.resolve(logo.current?.getAnimations()[0]?.finished).then(open, open);
    const late = setTimeout(() => setStep("done"), 1500); // animatsiya hodisasi kelmay qolsa ham, ilova yopiq qolmasin
    return () => clearTimeout(late);
  }, []);
  if (step === "done") return null;
  const [first, ...rest] = APP_NAME.split(" ");
  return (
    <div className={`splash${step === "open" ? " open" : ""}`} aria-hidden onAnimationEnd={(e) => { if (e.animationName === "vanish") setStep("done"); }}>
      <div className="splash-logo" ref={logo}>
        <div className="star sealed"><svg viewBox="0 0 100 100"><path d={AYN} fill="currentColor" data-glyph={APP_GLYPH} /></svg></div>
        <b><span>{first}</span><span>{rest.join(" ")}</span></b>
      </div>
      <i />
    </div>
  );
}
