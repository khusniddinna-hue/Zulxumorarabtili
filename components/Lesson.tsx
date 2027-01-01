"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { letterLine, LETTERS, phraseLine, splitLetters, type Letter } from "@/lib/arabic";
import { canSpeak, setTeacherAudio } from "@/lib/speech";
import { haptic, tg } from "@/lib/telegram";
import type { Lesson, Reward, Word } from "@/lib/types";
import Asks from "./Asks";
import Homework from "./Homework";
import { Icon } from "./icons";
import { Materials } from "./Materials";
import { PracticeTiles } from "./Practice";
import { Ar, Banner, Header, Loading, Mixed, Segmented, Sheet, Sound, Star, useAction, useApp, usePlaying, useSpeak } from "./ui";
import { writable } from "./Writing";

type Part = "lesson" | "words" | "quiz" | "homework";

export default function LessonScreen({ id, initial = "lesson", onPart }: { id: number; initial?: Part | "ask"; onPart(p: Part): void }) {
  const { push, toast, refresh } = useApp();
  const { data: l, error, reload } = useApi<Lesson>(`lessons/${id}`);
  const [part, setPart] = useState<Part>(initial === "ask" ? "lesson" : initial);
  const [focus] = useState(initial === "ask"); // onPart `initial`ni o‘zgartiradi, suriladigan joy esa esda qolsin
  useEffect(() => onPart(part));
  const { busy, run } = useAction();
  useEffect(() => { if (l) setTeacherAudio(l.audio); }, [l]);
  if (!l) return <><Header title="" /><Loading error={error} retry={reload} /></>;

  const parts = ([["lesson", "Dars"], ["words", "So‘zlar"], ["quiz", "Test"], ["homework", "Vazifa"]] as [Part, string][])
    .filter(([p]) => p === "lesson" || (p === "homework" ? l.homework : l[p === "words" ? "words" : "questions"].length));
  const following = parts[parts.findIndex(([p]) => p === part) + 1];

  const finish = () => run(async () => {
    if (!l.viewed) {
      const r = await api<Reward>(`lessons/${id}/view`, { method: "POST" });
      haptic.success();
      if (r.xp) toast(`+${r.xp} ball`);
      await Promise.all([reload(), refresh()]);
    }
    if (following) { setPart(following[0]); window.scrollTo(0, 0); }
  });

  return (
    <>
      <Header title={part === "lesson" ? "Dars" : l.title} />
      {parts.length > 1 && <Segmented value={part} options={parts} onChange={setPart} />}

      {part === "lesson" && <Banner title={l.title} scene="lesson" glyph={l.arabic || "ض"} text={l.summary && <Mixed>{l.summary}</Mixed>}>
        {l.words.length + l.questions.length > 0 && <div className="wrap chips num">{l.words.length > 0 && <span><Icon name="cards" size={18} />{l.words.length} ta so‘z</span>}{l.questions.length > 0 && <span><Icon name="check" size={18} />{l.questions.length} ta savol</span>}</div>}
      </Banner>}
      {part === "lesson" && <div className={`split${l.words.length ? "" : " solo"}`}>
        <div className="split-main">
          {l.video_url && <Video url={l.video_url} title={l.title} />}
          {l.body ? <article className="card"><Prose text={l.body} /></article> : !l.video_url && !l.files.length && <p className="card muted">Bu darsning matni hali qo‘shilmagan.</p>}
          {l.files.length > 0 && <Materials files={l.files} />}
          <button className="btn" disabled={busy} onClick={finish}>
            {!l.viewed ? (following ? `Tushundim, ${following[1].toLowerCase()}ga o‘tish` : "Darsni tugatdim") : following ? `${following[1]}ga o‘tish` : "Dars ko‘rilgan"}
          </button>
          <Asks lesson={id} focus={focus} />
        </div>
        {l.words.length > 0 && <aside className="split-side desk"><h2>Dars so‘zlari</h2><WordList lesson={id} words={l.words} onPractice={() => push({ name: "deck", lesson: id })} /></aside>}
      </div>}

      {part === "words" && <WordList lesson={id} words={l.words} onPractice={() => push({ name: "deck", lesson: id })} />}

      {part === "quiz" && <section className="card col" style={{ alignItems: "center", textAlign: "center", padding: "32px 20px", gap: 16 }}>
        <Star size={88} sealed={l.completed}>{l.completed ? "✓" : "؟"}</Star>
        <h2>{l.questions.length} ta savol</h2>
        <p className="muted">{l.quiz_best === null ? "Darsni yakunlash uchun kamida 70% to‘g‘ri javob kerak." : l.quiz_best >= 70 ? `Eng yaxshi natijangiz: ${l.quiz_best}%.` : `Eng yaxshi natijangiz ${l.quiz_best}%. Yakunlash uchun 70% kerak.`}</p>
        {!l.viewed && <p className="muted small">Avval "Dars" bo‘limini oxirigacha o‘qib chiqing, shunda dars to‘liq yakunlanadi.</p>}
        <button className="btn" onClick={() => push({ name: "quiz", lesson: id })}>{l.quiz_best === null ? "Testni boshlash" : "Qayta yechish"}</button>
      </section>}

      {part === "homework" && <Homework lesson={l} onSent={() => { reload(); refresh(); }} />}
    </>
  );
}

export function WordList({ lesson, words, onPractice }: { lesson: number; words: Word[]; onPractice(): void }) {
  const { push } = useApp();
  const [open, setOpen] = useState<Word | null>(null);
  return (
    <>
      <button className="btn" onClick={onPractice}><Icon name="cards" size={20} />Kartochkalar bilan yodlash</button>
      <PracticeTiles lesson={lesson} />
      <div className="list words">
        {words.map((w) => (
          <div className="item" key={w.id} style={{ paddingRight: 6 }}>
            <button className="grow word" onClick={() => setOpen(w)}>
              <span className="grow"><span className="translit">{w.translit}</span><span className="muted small">{w.translation}</span></span>
              <Ar size={29}>{w.arabic}</Ar>
            </button>
            <Sound text={w.arabic} />
          </div>
        ))}
      </div>
      {open && <Sheet onClose={() => setOpen(null)}><WordDetail word={open} />
        <div className="row">
          {writable(open.arabic) && <button className="btn soft" onClick={() => push({ name: "practice", kind: "write", lesson, word: open.id })}><Icon name="pen" size={20} />Yozish</button>}
          {canSpeak(open.arabic) && <button className="btn soft" onClick={() => push({ name: "practice", kind: "speak", lesson, word: open.id })}><Icon name="mic" size={20} />Aytish</button>}
        </div>
        <button className="btn plain" onClick={() => setOpen(null)}>Yopish</button></Sheet>}
    </>
  );
}

function WordDetail({ word: w }: { word: Word }) {
  const letters = splitLetters(w.arabic);
  return (
    <div className="col" style={{ alignItems: "center", textAlign: "center" }}>
      <Ar size={w.arabic.length > 14 ? 44 : 64}>{w.arabic}</Ar>
      <div className="row" style={{ gap: 4 }}><span className="translit big">{w.translit}</span><Sound text={w.arabic} /></div>
      <h2>{w.translation}</h2>
      {letters.length > 1 && !/\s/.test(w.arabic) && <div className="spell" dir="rtl">{letters.map((x, i) => (
        <span key={i}><Ar size={30}>{x}</Ar><small dir="ltr">{LETTERS.get(x[0])?.translit ?? EXTRA[x[0]] ?? ""}</small></span>))}</div>}
      {w.example && <div className="card phrase" style={{ width: "100%", textAlign: "left" }}><Phrase arabic={w.example} translit={w.example_translit} uz={w.example_translation} /></div>}
    </div>
  );
}
const EXTRA: Record<string, string> = { "أ": "hamza", "إ": "hamza", "آ": "madda", "ء": "hamza", "ؤ": "hamza", "ئ": "hamza", "ة": "tā’ marbūṭa", "ى": "alif maqṣūra" };

function Phrase({ arabic, translit, uz }: { arabic: string; translit: string; uz: string }) {
  return <><Ar size={28}>{arabic}</Ar><span className="under"><span className="translit">{translit}</span><span className="muted small"><Mixed>{uz}</Mixed></span></span><Sound text={arabic} /></>;
}

/** Harf kartochkasi: bosilsa nomi aytiladi, tagida so‘zdagi to‘rt shakli. */
function LetterCard({ letter: l }: { letter: Letter }) {
  const [on, say] = usePlaying(useSpeak());
  return (
    <button className={`letter${on ? " sounding" : ""}`} onClick={() => say(l.name)}>
      <span className="row"><Star size={74}>{l.char}</Star><span className="grow"><h3>{l.translit}</h3><span className="muted small">Tovushi: {l.sound}</span></span><Icon name="sound" size={20} /></span>
      <span className="forms" dir="rtl">{l.forms.map(([name, form]) => <span key={name}><Ar size={30}>{form}</Ar><small>{name}</small></span>)}</span>
    </button>
  );
}

/** Dars matni: "## sarlavha", "- ro‘yxat", "arabcha | o‘qilishi | tarjima", "@ ب ت" (harflar), **qalin**. */
export function Prose({ text }: { text: string }) {
  const bold = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i}><Mixed>{p}</Mixed></b> : <Mixed key={i}>{p}</Mixed>));
  const out: React.ReactNode[] = [];
  let items: string[] = [];
  const flush = () => { if (items.length) out.push(<ul key={out.length}>{items.map((s, i) => <li key={i}>{bold(s)}</li>)}</ul>); items = []; };
  for (const line of text.split("\n").map((s) => s.trim())) {
    if (line.startsWith("- ")) { items.push(line.slice(2)); continue; }
    flush();
    if (!line) continue;
    const letters = letterLine(line), phrase = phraseLine(line);
    if (line.startsWith("## ")) out.push(<h2 key={out.length}><Mixed>{line.slice(3)}</Mixed></h2>);
    else if (letters?.length) out.push(<div className="letters" key={out.length}>{letters.map((x) => <LetterCard key={x.char} letter={x} />)}</div>);
    else if (phrase) out.push(<div className={`phrase${phrase.arabic.length < 13 ? " short" : ""}`} key={out.length}><Phrase arabic={phrase.arabic} translit={phrase.translit} uz={phrase.translation} /></div>);
    else out.push(<p key={out.length}>{bold(line)}</p>);
  }
  flush();
  return <div className="prose">{out}</div>;
}

export function videoSource(url: string): { kind: "frame" | "file" | "link"; src: string } {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  if (yt) return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1` };
  const drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) return { kind: "frame", src: `https://drive.google.com/file/d/${drive[1]}/preview` };
  return { kind: /\.(mp4|webm|mov)(\?|$)/i.test(url) ? "file" : "link", src: url };
}

function Video({ url, title }: { url: string; title: string }) {
  const v = videoSource(url);
  if (v.kind === "frame") return <iframe className="video" src={v.src} title={title} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
  if (v.kind === "file") return <video className="video" src={v.src} controls playsInline preload="metadata" />;
  return <button className="btn soft" onClick={() => tg()?.openLink(v.src)}><Icon name="play" size={20} />Video darsni ochish</button>;
}
