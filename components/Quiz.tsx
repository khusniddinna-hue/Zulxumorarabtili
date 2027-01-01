"use client";
import { useEffect, useRef, useState } from "react";
import { api, useApi } from "@/lib/client";
import { isArabic } from "@/lib/arabic";
import { haptic } from "@/lib/telegram";
import type { Lesson, Question, Reward } from "@/lib/types";
import { Icon } from "./icons";
import { Ar, Header, Loading, Mixed, Star, useApp, useKeys } from "./ui";

type Result = Reward & { percent: number; right: number; total: number; completed: boolean };
const onlyArabic = (s: string) => isArabic(s) && !/[a-z]/i.test(s);

export default function Quiz({ lesson }: { lesson: number }) {
  const { pop, refresh } = useApp();
  const { data, error, reload } = useApi<Lesson>(`lessons/${lesson}`);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState("");
  // Test davomida savollar almashib qolmasligi uchun birinchi kelgan ro‘yxat saqlanadi.
  useEffect(() => { if (data && !questions) setQuestions(data.questions); }, [data, questions]);

  if (!questions) return <><Header title="Test" /><Loading error={error} retry={reload} /></>;

  const send = async (all: Record<number, number>) => {
    setFailed("");
    try {
      const r = await api<Result>(`lessons/${lesson}/quiz`, { body: { answers: all } });
      (r.percent >= 70 ? haptic.success : haptic.error)();
      setResult(r);
      refresh();
    } catch (e) { setFailed((e as Error).message); }
  };

  if (index >= questions.length) {
    if (!result) return <><Header title="Test" /><Loading error={failed} retry={() => send(answers)} /></>;
    const passed = result.percent >= 70;
    return (
      <><Header title="Natija" />
        <div className="result">
          <span className={passed ? "stamp" : ""}><Star size={132} sealed={passed}>{passed ? "✓" : "↻"}</Star></span>
          <h1>{passed ? (result.completed ? "Dars yakunlandi, yulduz sizniki!" : "Zo‘r natija!") : "Yana bir urinib ko‘ring"}</h1>
          <p className="muted num">{result.total} tadan {result.right} tasi to‘g‘ri ({result.percent}%){result.xp > 0 && `, +${result.xp} ball`}</p>
          {!passed && <p className="muted">Darsni yakunlash uchun 70% kerak. So‘zlarni bir takrorlab oling.</p>}
          {result.right < result.total && <p className="muted">Adashgan savollaringiz So‘zlar sahifasidagi "Xatolarim" mashqiga qo‘shildi.</p>}
        </div>
        <button className="btn" onClick={pop}>Darsga qaytish</button>
        <button className="btn plain" onClick={() => { setIndex(0); setAnswers({}); setResult(null); }}>Qayta yechish</button>
      </>
    );
  }

  const q = questions[index];
  const picked = answers[q.id];
  const done = picked !== undefined;
  const next = () => {
    window.scrollTo(0, 0);
    setIndex(index + 1);
    if (index + 1 === questions.length) send(answers);
  };
  const pick = (i: number) => { (i === q.answer ? haptic.success : haptic.error)(); setAnswers({ ...answers, [q.id]: i }); };
  return (
    <>
      <Header title={`${index + 1} / ${questions.length}`} />
      <div className="meter"><i style={{ width: `${((index + (done ? 1 : 0)) / questions.length) * 100}%` }} /></div>
      <QuestionCard key={q.id} question={q} picked={picked} onPick={pick} onNext={next} last={index + 1 === questions.length} />
    </>
  );
}

/** Bitta savol: variantlar, javobdan keyin izohi. Testda ham, "Xatolarim" mashqida ham shu. */
export function QuestionCard({ question: q, picked, onPick, onNext, last }: { question: Question; picked?: number; onPick(i: number): void; onNext(): void; last: boolean }) {
  const done = picked !== undefined;
  const onKey = useRef<((key: string) => boolean) | null>(null);
  useKeys(onKey);
  onKey.current = (key) => {
    if (done) { if (key !== "Enter") return false; onNext(); return true; }
    const i = Number(key) - 1;
    if (!(i in q.options)) return false;
    onPick(i);
    return true;
  };
  return (
    <>
      <h1 className="ask"><Mixed>{q.prompt}</Mixed></h1>
      <div className="col" style={{ gap: 10 }}>
        {q.options.map((o, i) => (
          <button key={i} disabled={done} className={`option${done && i === q.answer ? " right" : done && i === picked ? " wrong" : ""}`}
            onClick={() => onPick(i)}>
            <kbd className="desk">{i + 1}</kbd>
            {onlyArabic(o) ? <span className="grow"><Ar size={28}>{o}</Ar></span> : <span className="grow"><Mixed>{o}</Mixed></span>}
            {done && i === q.answer && <Icon name="check" size={22} />}{done && i === picked && i !== q.answer && <Icon name="x" size={22} />}
          </button>
        ))}
      </div>
      {done && <div className="foot col">
        <p><b style={{ color: picked === q.answer ? "var(--jade)" : "var(--bad)" }}>{picked === q.answer ? "To‘g‘ri!" : "Noto‘g‘ri."}</b> <Mixed>{q.explanation}</Mixed></p>
        <button className="btn" onClick={onNext}>{last ? "Natijani ko‘rish" : "Keyingi savol"}</button>
      </div>}
    </>
  );
}
