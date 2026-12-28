"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LETTERS } from "@/lib/arabic";
import { canSpeak } from "@/lib/speech";
import { haptic } from "@/lib/telegram";
import { traceGlyph, type Point, type Trace } from "@/lib/trace";
import type { PracticeWord } from "@/lib/types";
import { Icon } from "./icons";
import { Ar, Header, Segmented, Sound, useApp } from "./ui";

/** Yoziladigan narsa: `ink` doskadagi harakatsiz yozuv, `show` harakatli ko‘rinishi. */
export type WritingItem = { ink: string; show: string; title: string; sub: string; say: string };

export const letterItem = (c: string): WritingItem => {
  const l = LETTERS.get(c)!;
  return { ink: c, show: l.name, title: `${l.translit} harfi`, sub: `Tovushi: ${l.sound}`, say: l.name };
};
export const wordItem = (w: PracticeWord): WritingItem => ({ ink: bare(w.arabic), show: w.arabic, title: w.translation, sub: w.translit, say: w.arabic });
const bare = (s: string) => s.normalize("NFC").replace(/[\p{M}\u0640]/gu, "").trim();
export const writable = (arabic: string) => /^[\u0621-\u064a]{1,9}$/.test(bare(arabic));

/** Arab harfi yoki so‘zini barmoq (yoki sichqoncha) bilan yozish. */
export default function Writing({ items, onDone }: { items: WritingItem[]; onDone(good: number, total: number): void }) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"guide" | "memory">("guide");
  const [complete, setComplete] = useState(false);
  const [written, setWritten] = useState(0);
  const item = items[index];
  const next = () => {
    if (index + 1 === items.length) return onDone(written, items.length);
    setIndex(index + 1); setComplete(false);
    window.scrollTo(0, 0);
  };
  const done = useCallback(() => { haptic.success(); setComplete(true); setWritten((n) => n + 1); }, []);
  return (
    <>
      <Header title={`${index + 1} / ${items.length}`} />
      <div className="meter"><i style={{ width: `${((index + (complete ? 1 : 0)) / items.length) * 100}%` }} /></div>
      <div className="row"><div className="grow"><h2>{item.title}</h2><span className="translit">{item.sub}</span></div>
        <Ar size={28}>{item.show}</Ar>{canSpeak(item.say) && <Sound text={item.say} size={26} />}</div>
      <Segmented value={mode} options={[["guide", "Namuna ustidan"], ["memory", "Yoddan"]]} onChange={(m) => { if (!complete) setMode(m); }} />
      <Pad key={`${index}-${mode}`} text={item.ink} guide={mode === "guide"} onDone={done} />
      <button className={`btn${complete ? "" : " plain"}`} onClick={next}>{index + 1 === items.length ? "Tugatish" : complete ? "Keyingisi" : "O‘tkazib yuborish"}</button>
    </>
  );
}

function Pad({ text, guide, onDone }: { text: string; guide: boolean; onDone(): void }) {
  const { toast } = useApp();
  const canvas = useRef<HTMLCanvasElement>(null);
  const glyph = useRef<Trace | null>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef<number | null>(null);
  const [size] = useState(() => {
    const w = Math.min(window.innerWidth >= 960 ? 520 : 420, window.innerWidth - 32);
    return { w, h: Math.round(w * (text.length === 1 ? 0.86 : 0.62)) };
  });
  const [state, setState] = useState<"loading" | "ready" | "done">("loading");
  const [peek, setPeek] = useState(false);
  const [message, setMessage] = useState("");
  const hint = guide || peek || state === "done";

  const paint = useCallback(() => {
    const c = canvas.current, g = glyph.current;
    if (!c || !g) return;
    const css = getComputedStyle(document.documentElement);
    const color = (n: string) => css.getPropertyValue(n).trim();
    const x = c.getContext("2d")!, k = c.width / size.w;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, size.w, size.h);
    x.strokeStyle = color("--line"); x.lineWidth = 1.5; x.setLineDash([6, 6]);
    x.beginPath(); x.moveTo(16, g.baseline); x.lineTo(size.w - 16, g.baseline); x.stroke();
    x.setLineDash([]);
    if (hint) { x.fillStyle = color("--grid"); x.globalAlpha = state === "done" ? 0.9 : 0.6; g.fill(x); x.globalAlpha = 1; }
    x.strokeStyle = state === "done" ? color("--jade") : color("--main");
    if (state === "done") x.globalAlpha = 0.85;
    for (const s of strokes.current) g.ink(x, s);
    x.globalAlpha = 1;
  }, [hint, size, state]);

  useEffect(() => {
    let alive = true;
    // Shrift yuklanmaguncha namuna boshqa shriftda chizilib, tekshiruv buziladi.
    document.fonts.load('80px "Amiri"', text).catch(() => {}).then(() => {
      if (!alive) return;
      glyph.current = traceGlyph(text, size.w, size.h);
      setState("ready");
    });
    return () => { alive = false; };
  }, [text, size]);
  useEffect(paint, [paint]);
  useEffect(() => { if (!peek) return; const t = setTimeout(() => setPeek(false), 1800); return () => clearTimeout(t); }, [peek]);

  const at = (e: React.PointerEvent): Point => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * size.w, ((e.clientY - r.top) / r.height) * size.h];
  };
  const down = (e: React.PointerEvent) => {
    if (state !== "ready" || drawing.current !== null) return;
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = e.pointerId;
    setMessage("");
    strokes.current.push([at(e)]);
    paint();
  };
  const move = (e: React.PointerEvent) => {
    if (drawing.current !== e.pointerId) return;
    strokes.current.at(-1)!.push(at(e));
    paint();
  };
  const up = (e: React.PointerEvent) => {
    if (drawing.current !== e.pointerId) return;
    drawing.current = null;
    if (!guide) return;
    const g = glyph.current!;
    if (g.stray(strokes.current.at(-1)!)) {
      strokes.current.pop();
      haptic.error(); setMessage("Chiziqdan chiqib ketdingiz. Namuna ustidan yuriting.");
      return paint();
    }
    if (g.check(strokes.current).ok) finish();
  };
  const finish = () => { setMessage(""); setState("done"); onDone(); };
  const clear = () => { strokes.current = []; drawing.current = null; setMessage(""); if (state === "done") setState("ready"); else paint(); };
  const check = () => {
    if (!strokes.current.length) return toast("Avval doskaga yozing.");
    const { ok, reason, fitted } = glyph.current!.checkFree(strokes.current);
    if (ok) { strokes.current = fitted; return finish(); }
    haptic.error();
    setMessage(reason === "missing" ? "Biror qismi yoki nuqtasi yetishmayapti. Namunaga qarab, qayta yozing." : "Shakli namunaga unchalik o‘xshamadi. Namunaga qarab, qayta yozing.");
    strokes.current = [];
    setPeek(true);
  };

  return (
    <>
      <canvas ref={canvas} className="pad" width={size.w * 2} height={size.h * 2} style={{ width: size.w, height: size.h }} role="img" aria-label="Yozish doskasi"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <p className="small" role="status" style={{ textAlign: "center", color: state === "done" ? "var(--jade)" : message ? "var(--bad)" : "var(--muted)" }}>
        {state === "done" ? <b>Yozdingiz!</b> : message || "O‘ngdan chapga yozing. Avval harf tanasini, keyin nuqtalarini qo‘ying."}</p>
      <div className="row">
        <button className="btn soft" disabled={state === "loading"} onClick={clear}>{state === "done" ? "Yana yozish" : "Tozalash"}</button>
        {!guide && state !== "done" && <><button className="icon-btn" aria-label="Namunani ko‘rsatish" disabled={state !== "ready"} onClick={() => setPeek(true)}><Icon name="eye" /></button>
          <button className="btn" disabled={state !== "ready"} onClick={check}>Tekshirish</button></>}
      </div>
    </>
  );
}
