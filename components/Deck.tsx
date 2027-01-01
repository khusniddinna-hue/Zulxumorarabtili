"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { usePractising } from "@/lib/listens";
import { setTeacherAudio, speak } from "@/lib/speech";
import { haptic } from "@/lib/telegram";
import type { Lesson, Reward, Word } from "@/lib/types";
import { Arch, Icon } from "./icons";
import { Ar, Empty, Header, Loading, Sound, Star, useApp, useKeys } from "./ui";

const REVEAL = 15; // soniya: shuncha vaqt ochilmagan kartochkaning javobi o‘zi chiqadi
const GUARD = 600; // ms: o‘zi ochilgan zahoti tushgan bosish kartochkani yopmasin yoki "Bildim" deb hisoblanmasin

export default function Deck({ lesson }: { lesson?: number }) {
  usePractising();
  const { pop, refresh, toast } = useApp();
  const [queue, setQueue] = useState<Word[] | null>(null);
  const [total, setTotal] = useState(0);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [flipped, setFlipped] = useState(false);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const onKey = useRef<((key: string) => boolean) | null>(null);
  useKeys(onKey);
  onKey.current = null;
  const revealedAt = useRef(0);
  const word = queue?.[0];

  useEffect(() => {
    let alive = true;
    setError("");
    (lesson ? api<Lesson>(`lessons/${lesson}`) : api<Pick<Lesson, "words" | "audio">>("review"))
      .then(({ words: w, audio }) => { setTeacherAudio(audio); if (alive) { setQueue(w); setTotal(w.length); setMissed(new Set()); setXp(0); setFlipped(false); } })
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [lesson, round]);

  useEffect(() => {
    if (!word || flipped) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Ilova yig‘ib qo‘yilgan bo‘lsa sanalmaydi: qaytganda vaqt boshidan boshlanadi.
    const start = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => { revealedAt.current = Date.now(); speak(word.arabic); setFlipped(true); }, REVEAL * 1000);
    };
    start();
    document.addEventListener("visibilitychange", start);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", start); };
  }, [word, flipped]);

  if (!queue) return <><Header title="Kartochkalar" /><Loading error={error} retry={() => setRound(round + 1)} /></>;
  if (!total) return <><Header title="Kartochkalar" /><Empty glyph="✓" title="Takrorlanadigan so‘z yo‘q" text="Yangi dars o‘ting yoki ertaga qaytib keling." /></>;

  if (!word) {
    return (
      <><Header title="Kartochkalar" />
        <div className="result">
          <span className="stamp"><Star size={120} sealed>✓</Star></span>
          <h1>{total} ta so‘z takrorlandi</h1>
          <p className="muted">{missed.size ? `${missed.size} tasi qiyin bo‘ldi, ularni tezroq qayta so‘raymiz.` : "Hammasini birinchi urinishda bildingiz!"}{xp > 0 && ` +${xp} ball.`}</p>
        </div>
        <button className="btn" onClick={() => { refresh(); pop(); }}>Tayyor</button>
        {lesson && <button className="btn plain" onClick={() => { setQueue(null); setRound(round + 1); }}>Yana bir bor</button>}
      </>
    );
  }

  const early = () => Date.now() - revealedAt.current < GUARD;
  const flip = () => { if (early()) return; if (!flipped) speak(word.arabic); setFlipped(!flipped); };
  const answer = (known: boolean) => {
    if (early()) return;
    haptic.tap();
    const retry = missed.has(word.id);
    // Birinchi javob hisobga olinadi; bilmagan so‘z shu mashqning oxirida yana chiqadi.
    if (!retry) api<Reward>("review", { body: { word: word.id, known } }).then((r) => setXp((x) => x + r.xp)).catch((e) => toast(e.message));
    if (!known) setMissed((m) => new Set(m).add(word.id));
    setFlipped(false);
    setQueue(known ? queue.slice(1) : [...queue.slice(1), word]);
  };

  onKey.current = (key) => {
    if (key === " " || key === "Enter") flip();
    else if (flipped && key === "ArrowLeft") answer(false);
    else if (flipped && key === "ArrowRight") answer(true);
    else return false;
    return true;
  };

  return (
    <>
      <Header title={`${total - queue.length + 1} / ${total}`} />
      <div className="meter"><i style={{ width: `${((total - queue.length) / total) * 100}%` }} /></div>
      <div className={`flash${flipped ? " back" : ""}`} key={`${word.id}-${queue.length}-${missed.size}`} onClick={() => { haptic.tap(); flip(); }}>
        <div>
          <div className="face" aria-hidden={flipped}>
            <Arch /><Ar size={word.arabic.length > 14 ? 46 : 68}>{word.arabic}</Ar>
            <p className="muted" style={{ marginTop: 12 }}>Ma’nosini eslang, keyin bosing.<br />{REVEAL} soniyadan keyin javob o‘zi ochiladi.</p>
          </div>
          <div className="face b" aria-hidden={!flipped}>
            <Ar size={44}>{word.arabic}</Ar>
            <div className="row" style={{ gap: 4 }}><span className="translit">{word.translit}</span><Sound text={word.arabic} /></div>
            <h1>{word.translation}</h1>
            {word.example && <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14, width: "100%" }}>
              <div className="row" style={{ justifyContent: "center", gap: 4 }}><Ar size={27}>{word.example}</Ar><Sound text={word.example} /></div>
              <p className="small" style={{ color: "var(--main-ink)" }}>{word.example_translit}</p>
              <p className="muted small">{word.example_translation}</p></div>}
          </div>
        </div>
      </div>
      {flipped ? (
        <div className="row"><button className="btn soft" onClick={() => answer(false)}>Bilmadim</button><button className="btn jade" onClick={() => answer(true)}><Icon name="check" size={20} />Bildim</button></div>
      ) : (
        <button className="btn" onClick={flip}>Javobni ko‘rish</button>
      )}
      <p className="keys desk"><span><kbd>Probel</kbd> ag‘darish</span><span><kbd>←</kbd> bilmadim</span><span><kbd>→</kbd> bildim</span></p>
    </>
  );
}
