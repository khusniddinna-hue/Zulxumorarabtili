"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { oggToWav, speak } from "@/lib/speech";
import { bigScreen, haptic, supports, tg } from "@/lib/telegram";
import type { Home, PracticeKind } from "@/lib/types";
import { Scene, type SceneKind } from "./Art";
import { Icon, Lattice, type IconName } from "./icons";
import { Ink } from "./Ink";

export type Route =
  | { name: "lesson"; id: number; tab?: "lesson" | "words" | "quiz" | "homework" | "ask" }
  | { name: "deck"; lesson?: number } | { name: "quiz"; lesson: number }
  | { name: "practice"; kind: PracticeKind; lesson?: number; word?: number }
  | { name: "admin"; tab?: "homework" | "lessons" | "students" | "groups" | "pay" | "bot" | "asks"; ask?: number } | { name: "mistakes" } | { name: "hard" } | { name: "watch"; lesson?: number } | { name: "edit"; lesson: number }
  | { name: "pay" } | { name: "group"; id: number } | { name: "student"; id: string }
  | { name: "voice"; lesson?: number | "all" };
export type Tab = "home" | "words" | "homework" | "rank" | "profile";

type AppState = {
  home: Home; refresh(): Promise<void>; push(r: Route): void; pop(): void; setTab(t: Tab): void;
  toast(text: string): void; guard(fn: (() => Promise<boolean>) | null): void;
};
export const AppContext = createContext<AppState>(null!);
export const useApp = () => useContext(AppContext);

/** Tugma bosilganda so‘rov yuboradi; xato bo‘lsa ko‘rsatadi, takroriy bosishni to‘sadi. */
export function useAction() {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { haptic.error(); toast((e as Error).message); } finally { setBusy(false); }
  };
  return { busy, run };
}

/** Sakkiz qirrali yulduz ichida harf yoki qisqa so‘z. `sealed`: yakunlangan dars nishoni. */
export function Star({ children, size = 56, sealed }: { children: string; size?: number; sealed?: boolean }) {
  return (
    <span className={`star${sealed ? " sealed" : ""}`} style={{ "--s": `${size}px` } as React.CSSProperties}>
      <svg viewBox="0 0 100 100" role="img" aria-label={children}><Ink x={50} y={50} r={sealed ? 28 : 31}>{children}</Ink></svg>
    </span>
  );
}

/** Arabcha matn: o‘ngdan chapga, harakatlar sig‘adigan qator balandligi bilan. */
export function Ar({ children, size = 26, className = "" }: { children: string; size?: number; className?: string }) {
  return <span className={`ar ${className}`} lang="ar" dir="rtl" style={{ fontSize: Math.round(size * 1.18) }}>{children}</span>;
}

/** O‘zbekcha gap ichidagi arabcha bo‘laklarni to‘g‘ri yo‘nalish va shriftda ko‘rsatadi. */
export function Mixed({ children }: { children: string }) {
  return <>{children.split(/([\u0600-\u06ff]+(?:\s+[\u0600-\u06ff]+)*)/g).map((p, i) => (i % 2 ? <bdi key={i} className="ar in" lang="ar" dir="rtl">{p}</bdi> : p))}</>;
}

/** Arabcha matnni o‘qib beradi, ovoz topilmasa sababini aytadi. */
export function useSpeak() {
  const { toast } = useApp();
  return async (text: string) => { if (!(await speak(text))) toast("Bu so‘zga o‘qituvchi hali ovoz qo‘shmagan."); };
}

/** Ovoz tugaguncha `on` true: tugma shu payt jonlanadi (.sounding). */
export function usePlaying(play: (text: string) => Promise<unknown>) {
  const [on, setOn] = useState(false);
  const last = useRef(0);
  const start = async (text: string) => {
    const id = ++last.current;
    setOn(true);
    try { await play(text); } finally { if (id === last.current) setOn(false); }
  };
  return [on, start] as const;
}

export function Sound({ text, size = 22 }: { text: string; size?: number }) {
  const [on, say] = usePlaying(useSpeak());
  return (
    <button type="button" className={`icon-btn${on ? " sounding" : ""}`} aria-label="Talaffuzini eshitish" onClick={(e) => { e.stopPropagation(); say(text); }}>
      <Icon name="sound" size={size} />
    </button>
  );
}

/** Kompyuter klaviaturasi. `on.current` true qaytarsa, tugmaning odatiy ishi bekor qilinadi. */
export function useKeys(on: React.RefObject<((key: string) => boolean) | null>) {
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, nav, header")) return;
      // Tab bilan tanlangan tugmada Probel va Enter o‘sha tugmani bosadi
      if ((e.key === " " || e.key === "Enter") && (e.target as HTMLElement).matches?.("button:focus-visible")) return;
      if (on.current?.(e.key)) e.preventDefault();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [on]);
}

/** Kompyuter va planshetda to‘liq ekrandan chiqish va qaytish (ilova o‘zi to‘liq ekranda ochiladi: openFullscreen). Telefonda kerak emas. */
export function FullscreenButton() {
  const { toast } = useApp();
  const app = tg();
  const [full, setFull] = useState(!!app?.isFullscreen);
  const asked = useRef(false); // xato faqat tugma bosilganda aytiladi, avtomatik ochilishda emas
  useEffect(() => {
    if (!app) return;
    const changed = () => { asked.current = false; setFull(!!app.isFullscreen); };
    changed();
    const failed = (e?: { error?: string }) => { if (asked.current && e?.error !== "ALREADY_FULLSCREEN") toast("Bu Telegram to‘liq ekranni qo‘llamaydi."); asked.current = false; };
    app.onEvent("fullscreenChanged", changed);
    app.onEvent("fullscreenFailed", failed);
    return () => { app.offEvent("fullscreenChanged", changed); app.offEvent("fullscreenFailed", failed); };
  }, [app, toast]);
  if (!app || !bigScreen()) return null;
  const toggle = () => {
    if (!supports("8.0")) return toast("To‘liq ekran uchun Telegram’ni yangilang.");
    if (full) return app.exitFullscreen();
    asked.current = true;
    app.requestFullscreen();
  };
  const label = full ? "Kichik oynaga qaytish" : "To‘liq ekran";
  return <button className="icon-btn full-btn" aria-label={label} title={label} onClick={toggle}><Icon name={full ? "shrink" : "expand"} /></button>;
}

export function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  const { pop } = useApp();
  return (
    <header className="head" style={{ marginLeft: -10 }}>
      <button className="icon-btn" aria-label="Orqaga" onClick={pop}><Icon name="back" /></button>
      <h2 className="grow clip">{title}</h2>
      {children}
      <FullscreenButton />
    </header>
  );
}

export function Avatar({ user, size = 44 }: { user: { first_name: string; photo_url: string | null }; size?: number }) {
  const [broken, setBroken] = useState(false);
  const style = { "--s": `${size}px` } as React.CSSProperties;
  return user.photo_url && !broken
    ? <img className="avatar" style={style} src={user.photo_url} alt="" onError={() => setBroken(true)} />
    : <span className="avatar" style={style}>{[...user.first_name][0] ?? "?"}</span>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [NoInfer<T>, string][]; onChange(v: NoInfer<T>): void }) {
  const bar = useRef<HTMLDivElement>(null);
  // Bo‘limlar ko‘p bo‘lsa, qator yon tomonga suriladi: tanlangani doim ko‘rinib tursin (botdan ochilganda ham).
  useEffect(() => {
    const el = bar.current, on = el?.querySelector<HTMLElement>("[aria-selected=true]");
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollLeft += on.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  // Tanlangan tugmaning o‘rni va eni: orqa fon shu yerga siljib boradi (motion.css).
  useLayoutEffect(() => {
    const el = bar.current!;
    const place = () => {
      const on = el.querySelector<HTMLElement>("[aria-selected=true]");
      if (!on?.offsetWidth) return;
      el.style.setProperty("--x", `${on.offsetLeft}px`);
      el.style.setProperty("--w", `${on.offsetWidth}px`);
      el.dataset.ready = "";
    };
    place();
    const watch = new ResizeObserver(place);
    for (const b of el.children) watch.observe(b);
    return () => watch.disconnect();
  }, [value, options.length]);
  return (
    <div className="seg" role="tablist" ref={bar}>
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={v === value} onClick={() => { haptic.tap(); onChange(v); }}>{label}</button>
      ))}
    </div>
  );
}

/** Sahifa boshidagi rasmli katta kartochka. */
export function Banner({ title, arabic, text, tone = "blue", scene, glyph, children }: {
  title: string; arabic?: string; text?: React.ReactNode; tone?: "blue" | "gold" | "jade"; scene: SceneKind; glyph?: string; children?: React.ReactNode;
}) {
  return (
    <section className={`banner ${tone}`}>
      <Lattice /><Scene kind={scene} glyph={glyph} />
      <div className="banner-text">{arabic && <span className="ar welcome" lang="ar" dir="rtl">{arabic}</span>}<h1>{title}</h1>{text && <p>{text}</p>}</div>
      {children}
    </section>
  );
}

/** Burchagida belgisi bor raqamli kartochka. Uzun raqam (--n: belgilar soni) kartochkaga sig‘adigan qilib kichrayadi. */
export function Stat({ icon, value, label }: { icon: IconName; value: string | number; label: string }) {
  return <div className="card stat"><span className="notch"><Icon name={icon} /></span><b style={{ "--n": String(value).length } as React.CSSProperties}>{value}</b><span className="small">{label}</span></div>;
}

export function Loading({ error, retry }: { error?: string; retry?: () => void }) {
  if (error) return (
    <div className="empty"><h2>Yuklab bo‘lmadi</h2><p>{error}</p>{retry && <button className="btn s" onClick={retry}>Qayta urinish</button>}</div>
  );
  return <><div className="skel" style={{ height: 120 }} /><div className="skel" style={{ height: 72 }} /><div className="skel" style={{ height: 220 }} /></>;
}

export function Empty({ glyph, title, text, children }: { glyph: string; title: string; text: string; children?: React.ReactNode }) {
  return <div className="empty"><Star size={76}>{glyph}</Star><h2>{title}</h2><p>{text}</p>{children}</div>;
}

export function Sheet({ onClose, children }: { onClose(): void; children: React.ReactNode }) {
  const { guard } = useApp();
  const close = useRef(onClose);
  close.current = onClose;
  // Telegram "orqaga" tugmasi avval oynachani yopadi
  useEffect(() => {
    guard(async () => { close.current(); return false; });
    return () => guard(null);
  }, [guard]);
  return <div className="sheet-bg" onClick={onClose}><div className="sheet" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>{children}</div></div>;
}

/** Yozilgan ovoz. Havola har yangilanishda yangi imzo bilan keladi: eshitib turganda uzilmasligi uchun birinchisi qoladi (`key` fayl manzili bo‘lsin). */
export function Playback({ src: first, label, ...on }: { src: string; label?: string } & Pick<React.ComponentProps<"audio">, "onPlay" | "onPause" | "onSeeking" | "onTimeUpdate">) {
  const [src, setSrc] = useState(first);
  const [broken, setBroken] = useState(false);
  const made = useRef("");
  useEffect(() => () => { if (made.current) URL.revokeObjectURL(made.current); }, []);
  const failed = () => {
    if (made.current || !/\.ogg(\?|$)/.test(src)) return setBroken(true);
    oggToWav(src).then((url) => { made.current = url; setSrc(url); }, () => setBroken(true));
  };
  if (broken) return <p className="muted small">Bu telefon ovozni ocha olmadi. Telegramni yangilab ko‘ring.</p>;
  return <audio controls preload="metadata" src={src} aria-label={label} {...on} onError={failed} />;
}

export function Files({ files }: { files: { url: string; type: string }[] }) {
  const images = files.filter((f) => f.type.startsWith("image/"));
  return (
    <>
      {images.length > 0 && <div className="thumbs">{images.map((f) => <a key={f.url} href={f.url} target="_blank" rel="noreferrer"><img src={f.url} alt="Vazifa rasmi" /></a>)}</div>}
      {files.filter((f) => f.type.startsWith("audio/")).map((f) => <Playback key={f.url.split("?")[0]} src={f.url} />)}
    </>
  );
}

export const homeworkTag = {
  pending: <span className="tag gold">Tekshirilmoqda</span>,
  accepted: <span className="tag jade">Qabul qilindi</span>,
  revise: <span className="tag bad">Tuzatish kerak</span>,
};

export const som = (n: number) => `${n.toLocaleString("ru-RU")} so‘m`;
export const dayText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replaceAll("/", ".");
export const copy = (text: string) => navigator.clipboard.writeText(text).then(() => true, () => false);

export const dateText = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" }).replace("/", ".");
