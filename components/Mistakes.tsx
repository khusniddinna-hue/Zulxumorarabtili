"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { shuffle } from "@/lib/drills";
import { haptic } from "@/lib/telegram";
import type { HardQuestion, Mistake, Reward } from "@/lib/types";
import { QuestionCard } from "./Quiz";
import { Empty, Header, Loading, Mixed, Star, useApp } from "./ui";

/** `order`: variantlar aralashtirilgan, o‘rni yodlab qolinmasin. Serverga asl raqami yuboriladi. */
type Item = Mistake & { order: number[] };
const mixed = (m: Mistake): Item => {
  const order = shuffle(m.options.map((_, i) => i));
  return { ...m, order, options: order.map((i) => m.options[i]), answer: order.indexOf(m.answer) };
};

/** "Xatolarim": testlarda adashilgan savollar. To‘g‘ri javob berilgani ro‘yxatdan chiqadi. */
export default function Mistakes() {
  const { pop, refresh, home, toast } = useApp();
  const [round, setRound] = useState(0);
  const [list, setList] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [fixed, setFixed] = useState(0);
  const [xp, setXp] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(""); setList(null); setIndex(0); setPicked(undefined); setFixed(0); setXp(0);
    api<Mistake[]>("mistakes").then((rows) => alive && setList(rows.map(mixed)), (e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [round]);

  if (!list) return <><Header title="Xatolarim" /><Loading error={error} retry={() => setRound(round + 1)} /></>;
  if (!list.length) return <><Header title="Xatolarim" /><Empty glyph="✓" title="Tuzatilmagan xato yo‘q" text="Testda adashgan savollaringiz shu yerda yig‘iladi." /></>;

  const q = list[index];
  if (!q) {
    const all = fixed === list.length;
    return (
      <><Header title="Xatolarim" />
        <div className="result">
          <span className={all ? "stamp" : ""}><Star size={120} sealed={all}>{all ? "✓" : "↻"}</Star></span>
          <h1>{all ? "Barakalla!" : "Yana ozgina qoldi"}</h1>
          <p className="muted num">{list.length} ta xatodan {fixed} tasini tuzatdingiz{xp > 0 && `, +${xp} ball`}</p>
        </div>
        {home.mistakes > 0 && <button className="btn" onClick={() => setRound(round + 1)}>Qolganlarini yechish</button>}
        <button className={`btn${home.mistakes > 0 ? " plain" : ""}`} onClick={pop}>Tayyor</button>
      </>
    );
  }
  const pick = (i: number) => {
    const right = i === q.answer;
    (right ? haptic.success : haptic.error)();
    setPicked(i);
    if (right) setFixed(fixed + 1);
    api<Reward>("mistakes", { body: { question: q.id, answer: q.order[i] } }).then((r) => { setXp((x) => x + r.xp); return refresh(); }).catch((e) => toast(e.message));
  };
  const next = () => { window.scrollTo(0, 0); setPicked(undefined); setIndex(index + 1); };
  return (
    <>
      <Header title={`${index + 1} / ${list.length}`} />
      <div className="meter"><i style={{ width: `${((index + (picked === undefined ? 0 : 1)) / list.length) * 100}%` }} /></div>
      <p className="muted small" style={{ marginTop: 12 }}>Dars: <Mixed>{q.lesson}</Mixed></p>
      <QuestionCard key={q.id} question={q} picked={picked} onPick={pick} onNext={next} last={index + 1 === list.length} />
    </>
  );
}

/** O‘qituvchi uchun: qaysi savollarda ko‘p o‘quvchi adashgani. Birinchi urinish hisoblanadi. */
export function HardQuestions() {
  const { push } = useApp();
  const { data, error, reload } = useApi<HardQuestion[]>("admin/mistakes");
  if (!data) return <><Header title="Qiyin savollar" /><Loading error={error} retry={reload} /></>;
  return (
    <>
      <Header title="Qiyin savollar" />
      {!data.length ? <Empty glyph="؟" title="Hozircha xato yo‘q" text="O‘quvchilar test yechgach, eng ko‘p adashilgan savollar shu yerda chiqadi." />
        : <p className="muted small">Har bir o‘quvchining birinchi javobi hisoblanadi. Eng qiyin savollar tepada.</p>}
      <div className="hard">{data.map((q) => (
        <section className="card col" key={q.id}>
          <div className="row"><span className="muted small grow clip">{q.lesson}</span><span className="tag bad num">{Math.round((q.wrong / q.total) * 100)}% xato</span></div>
          <h3><Mixed>{q.prompt}</Mixed></h3>
          <div className="small">
            <p>To‘g‘ri javob: <b style={{ color: "var(--jade)" }}><Mixed>{q.options[q.answer]}</Mixed></b></p>
            {q.popular !== null && q.options[q.popular] && <p>Ko‘p tanlangan xato: <b style={{ color: "var(--bad)" }}><Mixed>{q.options[q.popular]}</Mixed></b></p>}
            <p className="muted num">{q.total} o‘quvchidan {q.wrong} tasi adashgan: {q.names.slice(0, 5).join(", ")}{q.names.length > 5 && ` va yana ${q.names.length - 5} kishi`}</p>
          </div>
          <button className="btn soft s" onClick={() => push({ name: "edit", lesson: q.lesson_id })}>Darsni tahrirlash</button>
        </section>))}</div>
    </>
  );
}
