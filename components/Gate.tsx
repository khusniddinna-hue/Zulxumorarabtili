"use client";
import { useEffect, useState } from "react";
import { APP_GLYPH, APP_NAME } from "@/lib/brand";
import { api } from "@/lib/client";
import { allowBot, haptic, inviteCode } from "@/lib/telegram";
import type { Entry } from "@/lib/types";
import { Star } from "./ui";

const TEXT: Record<Entry, string> = {
  new: "Darslar o‘qituvchi ruxsat bergan o‘quvchilar uchun ochiq. Ruxsat so‘rang, o‘qituvchi javob bersa, bot sizga xabar yuboradi.",
  pending: "So‘rovingiz o‘qituvchiga yuborildi. Ruxsat berilsa, bot xabar yuboradi va ilova o‘zi ochiladi.",
  denied: "Hozir sizda ilovaga kirish ruxsati yo‘q. Savolingiz bo‘lsa, o‘qituvchining o‘ziga yozing.",
  approved: "",
};

/** Ruxsati yo‘q odam darslar o‘rniga ko‘radigan yagona ekran. */
export default function Gate({ entry, reload }: { entry: Entry; reload(): Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Ruxsat berilishi bilan ilova o‘zi ochiladi.
  useEffect(() => {
    const check = () => { if (!document.hidden) reload(); };
    document.addEventListener("visibilitychange", check);
    const timer = entry === "pending" ? setInterval(check, 15000) : undefined;
    return () => { document.removeEventListener("visibilitychange", check); clearInterval(timer); };
  }, [entry, reload]);
  const ask = async () => {
    setBusy(true); setError("");
    try {
      await allowBot();
      await api("entry", { body: { code: inviteCode() } });
      haptic.success();
      await reload();
    } catch (e) { haptic.error(); setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <main className="screen"><div className="empty">
      <Star size={104} sealed>{APP_GLYPH}</Star>
      <h1 style={{ color: "var(--ink)" }}>{entry === "pending" ? "Javob kutilmoqda" : entry === "denied" ? "Ruxsat yo‘q" : APP_NAME}</h1>
      <p style={{ maxWidth: 420 }}>{TEXT[entry]}</p>
      {entry === "new" && <button className="btn" style={{ maxWidth: 320 }} disabled={busy} onClick={ask}>Ruxsat so‘rash</button>}
      {error && <p role="alert" style={{ color: "var(--bad)" }}>{error}</p>}
    </div></main>
  );
}
