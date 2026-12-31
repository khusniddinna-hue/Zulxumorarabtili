"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { listenRound, shuffle, soundRound, type Choice } from "@/lib/drills";
import { usePractising } from "@/lib/listens";
import { canSpeak, hush, setTeacherAudio, speak } from "@/lib/speech";
import { haptic } from "@/lib/telegram";
import type { PracticeData, PracticeKind, PracticeWord, Reward } from "@/lib/types";
import { Icon } from "./icons";
import Speaking from "./Speaking";
import { Ar, Empty, Header, Loading, Mixed, Star, useApp, useKeys, usePlaying } from "./ui";
import Writing, { letterItem, wordItem, writable, type WritingItem } from "./Writing";

const KINDS: Record<PracticeKind, { glyph: string; label: string }> = {
  sound: { glyph: "ص", label: "O‘xshash tovushlar" },
  listen: { glyph: "س", label: "Tinglab topish" },
  speak: { glyph: "ق", label: "Talaffuz" },
  write: { glyph: "ك", label: "Qo‘lda yozish" },
};

export function PracticeTiles({ lesson }: { lesson?: number }) {
  const { push } = useApp();
  return (
    <div className="tiles">
      {(Object.keys(KINDS) as PracticeKind[]).map((kind) => (
        <button key={kind} onClick={() => push({ name: "practice", kind, lesson })}><Star size={46}>{KINDS[kind].glyph}</Star>{KINDS[kind].label}</button>
      ))}
    </div>
  );
}

type Round = { words: PracticeWord[]; choices: Choice[]; items: WritingItem[] };

function buildRound(kind: PracticeKind, { words, pool, letters }: PracticeData, lesson?: number, only?: number): Round {
  const round: Round = { words: [], choices: [], items: [] };
  const list = only ? words.filter((w) => w.id === only) : lesson ? words : shuffle(words);
  if (kind === "sound") round.choices = soundRound(words);
  else if (kind === "listen") round.choices = listenRound(words, pool);
  else if (kind === "speak") round.words = list.filter((w) => canSpeak(w.arabic)).slice(0, lesson ? undefined : 8);
  else {
    const byHand = list.filter((w) => writable(w.arabic)).map(wordItem);
    round.items = only ? byHand : lesson ? [...letters.map(letterItem), ...byHand] : [...shuffle(letters).slice(0, 4).map(letterItem), ...byHand.slice(0, 4)];
  }
  return round;
}

const NONE: Record<PracticeKind, string> = {
  sound: "Bu mashq uchun o‘qituvchi ovozi kerak. Ovoz yozilgach, u shu yerda ochiladi.",
  listen: "Bu so‘zlarga o‘qituvchi hali ovoz yozmagan. Ovoz yozilgach, mashq ochiladi.",
  speak: "Bu so‘zlarga o‘qituvchi hali ovoz yozmagan. Ovoz yozilgach, mashq ochiladi.",
  write: "Darsga harf yoki so‘z qo‘shilgach, bu mashq ochiladi.",
};

export default function Practice({ kind, lesson, word }: { kind: PracticeKind; lesson?: number; word?: number }) {
  usePractising();
  const { pop, refresh, toast } = useApp();
  const [attempt, setAttempt] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ good: number; total: number } | null>(null);
  const [xp, setXp] = useState(0);
  const title = KINDS[kind].label;

  useEffect(() => {
    let alive = true;
    setError(""); setRound(null); setResult(null); setXp(0);
    api<PracticeData>(`practice${lesson ? `?lesson=${lesson}` : ""}`)
      .then((d) => { setTeacherAudio(d.audio); if (alive) setRound(buildRound(kind, d, lesson, word)); })
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; hush(); };
  }, [kind, lesson, word, attempt]);

  if (!round) return <><Header title={title} /><Loading error={error} retry={() => setAttempt(attempt + 1)} /></>;
  if (!round.words.length && !round.choices.length && !round.items.length) return <><Header title={title} /><Empty glyph={KINDS[kind].glyph} title="Mashq hali tayyor emas" text={NONE[kind]} /></>;

  const finish = (good: number, total: number) => {
    hush();
    window.scrollTo(0, 0);
    if (word) return pop(); // bitta so‘z mashqi: so‘zlar ro‘yxatiga qaytadi
    setResult({ good, total });
    if (good * 2 < total) return;
    haptic.success();
    api<Reward>("practice", { body: { kind } }).then((r) => { setXp(r.xp); return refresh(); }).catch((e) => toast(e.message));
  };

  if (result) {
    const passed = result.good * 2 >= result.total;
    const text = kind === "speak" ? `${result.total} ta so‘zdan ${result.good} tasini aytdingiz` : `${result.total} tadan ${result.good} tasi${kind === "write" ? "ni yozdingiz" : " to‘g‘ri"}`;
    return (
      <><Header title={title} />
        <div className="result">
          <span className={passed ? "stamp" : ""}><Star size={120} sealed={passed}>{passed ? "✓" : "↻"}</Star></span>
          <h1>{passed ? "Barakalla!" : "Yana bir urinib ko‘ring"}</h1>
          <p className="muted num">{text}{xp > 0 && `, +${xp} ball`}</p>
        </div>
        <button className="btn" onClick={() => setAttempt(attempt + 1)}>Yana mashq qilish</button>
        <button className="btn plain" onClick={pop}>Tayyor</button>
      </>
    );
  }
  if (kind === "speak") return <Speaking words={round.words} onDone={finish} />;
  if (kind === "write") return <Writing items={round.items} onDone={finish} />;
  return <Choices list={round.choices} onDone={finish} />;
}

function Choices({ list, onDone }: { list: Choice[]; onDone(good: number, total: number): void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [good, setGood] = useState(0);
  const onKey = useRef<((key: string) => boolean) | null>(null);
  useKeys(onKey);
  const q = list[index];
  const done = picked !== null;
  const [sounding, say] = usePlaying(speak);
  const play = () => { say(q.say); };
  // iPhone birinchi ovozni faqat bosilganda chiqaradi: shuning uchun katta tugma ham bor.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(play, [index]);

  const choose = (i: number) => {
    if (done) { if (q.heard) speak(q.heard[i]); return; } // javobdan keyin tovushlarni bosib solishtirish mumkin
    (i === q.answer ? haptic.success : haptic.error)();
    if (i === q.answer) setGood(good + 1);
    setPicked(i);
  };
  const next = () => {
    if (index + 1 === list.length) return onDone(good, list.length);
    window.scrollTo(0, 0);
    setPicked(null);
    setIndex(index + 1);
  };
  onKey.current = (key) => {
    if (key === " ") play();
    else if (key === "Enter" && done) next();
    else if (Number(key) - 1 in q.options && (!done || q.heard)) choose(Number(key) - 1);
    else return false;
    return true;
  };

  return (
    <>
      <Header title={`${index + 1} / ${list.length}`} />
      <div className="meter"><i style={{ width: `${((index + (done ? 1 : 0)) / list.length) * 100}%` }} /></div>
      <h1 key={`t${index}`} style={{ marginTop: 12, textAlign: "center" }}>{q.title}</h1>
      <button className={`listen${sounding ? " sounding" : ""}`} aria-label="Eshitish" onClick={play}><Icon name="sound" size={52} /></button>
      <div key={`o${index}`} className={q.heard ? "sounds" : "col"} style={{ gap: 10 }}>
        {q.options.map((o, i) => (
          <button key={i} disabled={done && !q.heard} onClick={() => choose(i)}
            className={`option${done && i === q.answer ? " right" : done && i === picked ? " wrong" : ""}`}>
            <kbd className="desk">{i + 1}</kbd>
            <span className="grow">{q.arabic ? <Ar size={q.heard ? 40 : 28}>{o}</Ar> : o}</span>
            {done && q.heard && <Icon name="sound" size={20} />}
          </button>
        ))}
      </div>
      {done && <div className="foot col">
        <p><b style={{ color: picked === q.answer ? "var(--jade)" : "var(--bad)" }}>{picked === q.answer ? "To‘g‘ri!" : "Noto‘g‘ri."}</b> <Mixed>{q.note}</Mixed>
          {q.heard && <span className="muted small" style={{ display: "block" }}>Harflarni bosib, tovushlarni solishtiring.</span>}</p>
        <button className="btn" onClick={next}>{index + 1 === list.length ? "Natijani ko‘rish" : "Keyingisi"}</button>
      </div>}
    </>
  );
}
