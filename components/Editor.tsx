"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { haptic, supports, tg } from "@/lib/telegram";
import type { Lesson, Question, Word } from "@/lib/types";
import { Icon } from "./icons";
import { isArabic, lessonTexts, soundKey, type Voiced } from "@/lib/arabic";
import { cleanVoice, dropTeacherAudio, hasMachineVoice, setTeacherAudio } from "@/lib/speech";
import { onlyOpens } from "@/lib/media";
import { MaterialsEditor } from "./Materials";
import { ListeningEditor } from "./Listening";
import Recorder from "./Recorder";
import { Ar, Header, Loading, Mixed, Segmented, Sheet, Sound, useAction, useApp } from "./ui";

let nextId = -1; // yangi yozuvlar saqlanguncha manfiy id oladi
const newWord = (w: Partial<Word> = {}): Word => ({ id: nextId--, arabic: "", translit: "", translation: "", example: "", example_translit: "", example_translation: "", ...w });
const shuffle = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

function parseWords(text: string) {
  return text.split("\n").map((line) => line.split(/\s*[|\t;]\s*|\s+[-–—]\s+/).map((s) => s.trim())).filter((p) => p[0] && p.length >= 2)
    .map((p) => (p.length === 2 ? newWord({ arabic: p[0], translation: p[1] })
      : newWord({ arabic: p[0], translit: p[1], translation: p[2], example: p[3] ?? "", example_translit: p[4] ?? "", example_translation: p[5] ?? "" })));
}

function quizFromWords(words: Word[]): Question[] {
  const pool = words.filter((w) => w.arabic && w.translation);
  return pool.map((w, i) => {
    const key = i % 2 ? "arabic" : "translation";
    const others = shuffle([...new Set(pool.map((o) => o[key]))].filter((v) => v !== w[key])).slice(0, 3);
    const options = shuffle([w[key], ...others]);
    return { id: nextId--, prompt: i % 2 ? `"${w.translation}" arabcha qanday?` : `${w.arabic}${w.translit && ` (${w.translit})`} nimani anglatadi?`, options, answer: options.indexOf(w[key]), explanation: `${w.arabic}${w.translit && ` (${w.translit})`}: ${w.translation}.` };
  });
}

export default function Editor({ lesson }: { lesson: number }) {
  const { home, pop, refresh, toast, guard } = useApp();
  const { busy, run } = useAction();
  const [l, setL] = useState<Lesson | null>(null);
  const [error, setError] = useState("");
  const [part, setPart] = useState<"main" | "words" | "quiz" | "voice">("main");
  const [notify, setNotify] = useState(true);
  const [notifyTask, setNotifyTask] = useState(true);
  const saved = useRef(""); // bazadagi vazifa matni
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState<"leave" | "delete" | null>(null);
  const [bulk, setBulk] = useState<string | null>(null);
  const [word, setWord] = useState<Word | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const load = () => { setError(""); return api<Lesson>(`lessons/${lesson}`).then((x) => { setTeacherAudio(x.audio); saved.current = x.homework; setL(x); }, (e) => setError(e.message)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [lesson]);

  // Saqlanmagan o‘zgarish bilan chiqib ketishdan himoya (oynacha ochiq bo‘lsa, uni Sheet boshqaradi)
  const [inner, setInner] = useState(false); // listening oynachasi
  const sheet = !!(inner || asking || bulk !== null || word || question);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  useEffect(() => {
    if (sheet) return;
    guard(async () => { if (dirtyRef.current) setAsking("leave"); return !dirtyRef.current; });
    return () => guard(null);
  }, [guard, sheet]);
  useEffect(() => {
    if (!dirty || !supports("6.2")) return;
    tg()!.enableClosingConfirmation();
    return () => tg()!.disableClosingConfirmation();
  }, [dirty]);

  if (!l) return <><Header title="Darsni tahrirlash" /><Loading error={error} retry={load} /></>;
  const set = (patch: Partial<Lesson>) => { setL({ ...l, ...patch }); setDirty(true); };
  const visible = l.published && !!home.units.find((u) => u.id === l.unit_id)?.published;
  const newTask = visible && l.announced && !!l.homework.trim() && l.homework.trim() !== saved.current;
  const save = () => run(async () => {
    const r = await api<{ notified?: number }>(`admin/lessons/${lesson}`, { method: "PUT", body: { ...l, notify, notify_homework: newTask && notifyTask } });
    await Promise.all([load(), refresh()]);
    setDirty(false); haptic.success(); toast(r.notified ? `Saqlandi, ${r.notified} ta o‘quvchiga xabar yuborilmoqda` : "Saqlandi");
  });
  const leave = () => { setDirty(false); dirtyRef.current = false; setAsking(null); setTimeout(pop); };
  const remove = () => run(async () => { await api(`admin/lessons/${lesson}`, { method: "DELETE" }); await refresh(); leave(); });
  const putWord = (w: Word) => { set({ words: l.words.some((x) => x.id === w.id) ? l.words.map((x) => (x.id === w.id ? w : x)) : [...l.words, w] }); setWord(null); };
  const putQuestion = (q: Question) => { set({ questions: l.questions.some((x) => x.id === q.id) ? l.questions.map((x) => (x.id === q.id ? q : x)) : [...l.questions, q] }); setQuestion(null); };
  const videoOk = !l.video_url || !onlyOpens(l.video_url);

  return (
    <>
      <Header title={l.title || "Nomsiz dars"} />
      <Segmented value={part} onChange={setPart} options={[["main", "Dars"], ["words", "So‘zlar"], ["quiz", "Test"], ["voice", "Ovoz"]]} />

      {part === "main" && <>
        <div className="card row"><span className="grow"><h3>O‘quvchilarga ko‘rinsin</h3><span className="muted small">{l.published ? "Dars hammaga ochiq" : "Qoralama, faqat o‘qituvchilar ko‘radi"}</span></span>
          <button className="switch" role="switch" aria-label="O‘quvchilarga ko‘rinsin" aria-checked={l.published} onClick={() => set({ published: !l.published })} /></div>
        {visible && !l.announced && <div className="card row"><span className="grow"><h3>Bot xabar yuborsin</h3><span className="muted small">{notify ? "Saqlaganingizda darsni ocha oladigan o‘quvchilarga \"Yangi dars chiqdi\" xabari boradi" : "Xabar yuborilmaydi"}</span></span>
          <button className="switch" role="switch" aria-label="Bot xabar yuborsin" aria-checked={notify} onClick={() => { setNotify(!notify); setDirty(true); }} /></div>}
        <div className="row" style={{ alignItems: "flex-start" }}>
          <label className="field grow">Dars nomi<input value={l.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} /></label>
          <label className="field" style={{ width: 120 }}>Arabcha belgi<input className="ar" dir="rtl" lang="ar" value={l.arabic} maxLength={12} onChange={(e) => set({ arabic: e.target.value })} /></label>
        </div>
        <label className="field">Qisqa tavsif<input value={l.summary} maxLength={300} onChange={(e) => set({ summary: e.target.value })} /></label>
        <label className="field">Video havolasi<input type="url" inputMode="url" value={l.video_url} placeholder="https://youtu.be/..." onChange={(e) => set({ video_url: e.target.value.trim() })} />
          <small>{videoOk ? "YouTube’ga \"Unlisted\" (havola orqali) qilib yuklang va havolasini shu yerga qo‘ying." : "Bu havolada faqat necha marta ochilgani sanaladi. Oxirigacha ko‘rilganini ham bilish uchun YouTube havolasini qo‘ying."}</small></label>
        <ListeningEditor lesson={lesson} items={l.listenings} onSheet={setInner} onChange={(listenings) => setL((x) => x && { ...x, listenings })} />
        <MaterialsEditor lesson={lesson} files={l.files} onChange={(files) => setL((x) => x && { ...x, files })} />
        <label className="field">Dars matni<textarea rows={12} value={l.body} onChange={(e) => set({ body: e.target.value })} />
          <small>Sarlavha: ## Sarlavha. Ro‘yxat: - band. Qalin: **so‘z**. Misol: بَاب | bāb | eshik. Harflar kartochkasi: @ ب ت ث</small></label>
        <label className="field">Uyga vazifa<textarea value={l.homework} onChange={(e) => set({ homework: e.target.value })} /><small>Bo‘sh qoldirsangiz, darsda vazifa bo‘lmaydi.</small></label>
        {newTask && <div className="card row"><span className="grow"><h3>Yangi vazifa xabari</h3><span className="muted small">{notifyTask ? "Saqlaganingizda bot o‘quvchilarga \"Yangi vazifa\" deb yozadi" : "Xabar yuborilmaydi"}</span></span>
          <button className="switch" role="switch" aria-label="Yangi vazifa xabari" aria-checked={notifyTask} onClick={() => setNotifyTask(!notifyTask)} /></div>}
        <button className="btn soft" onClick={() => setAsking("delete")}><Icon name="trash" size={20} />Darsni o‘chirish</button>
      </>}

      {part === "words" && <>
        <div className="row"><button className="btn soft s grow" onClick={() => setWord(newWord())}><Icon name="plus" size={20} />So‘z qo‘shish</button>
          <button className="btn plain s grow" onClick={() => setBulk("")}>Ro‘yxat qo‘yish</button></div>
        {l.words.length > 0 && <div className="list">{l.words.map((w) => (
          <button className="item" key={w.id} onClick={() => setWord(w)}><span className="grow"><span className="translit">{w.translit}</span><span className="muted small">{w.translation}</span></span><Ar size={26}>{w.arabic}</Ar>
            {l.audio[soundKey(w.arabic)] && <span className="tag jade">Ovozingiz bor</span>}<Icon name="next" size={18} /></button>))}</div>}
      </>}

      {part === "quiz" && <>
        <div className="row"><button className="btn soft s grow" onClick={() => setQuestion({ id: nextId--, prompt: "", options: ["", "", "", ""], answer: 0, explanation: "" })}><Icon name="plus" size={20} />Savol qo‘shish</button>
          <button className="btn plain s grow" disabled={l.words.length < 4} onClick={() => { set({ questions: [...l.questions, ...quizFromWords(l.words)] }); toast(`${l.words.length} ta savol qo‘shildi`); }}>So‘zlardan yaratish</button></div>
        {l.words.length < 4 && <p className="muted small">So‘zlardan test yaratish uchun kamida 4 ta so‘z kerak.</p>}
        {l.questions.length > 0 && <div className="list">{l.questions.map((q, i) => (
          <button className="item" key={q.id} onClick={() => setQuestion(q)}><span className="muted num">{i + 1}</span><span className="grow"><h3><Mixed>{q.prompt}</Mixed></h3><span className="small" style={{ color: "var(--jade)" }}><Mixed>{q.options[q.answer]}</Mixed></span></span><Icon name="next" size={18} /></button>))}</div>}
      </>}

      {part === "voice" && <Voices lesson={l} onChange={(audio) => setL((x) => x && { ...x, audio })} />}

      <div className="foot"><button className="btn" disabled={busy || !dirty} onClick={save}>{busy ? "Saqlanmoqda" : dirty ? "Saqlash" : "Saqlangan"}</button></div>

      {asking && <Sheet onClose={() => setAsking(null)}>
        <h2>{asking === "leave" ? "O‘zgarishlar saqlanmadi" : "Dars butunlay o‘chirilsinmi?"}</h2>
        <p className="muted">{asking === "leave" ? "Chiqsangiz, kiritgan o‘zgarishlaringiz yo‘qoladi." : "Darsning so‘zlari, testlari, fayllari va o‘quvchilar topshirgan vazifalari ham o‘chadi. Buni qaytarib bo‘lmaydi."}</p>
        <button className="btn soft" disabled={busy} onClick={asking === "leave" ? leave : remove}>{asking === "leave" ? "Saqlamasdan chiqish" : "Ha, o‘chirish"}</button>
        <button className="btn plain" onClick={() => setAsking(null)}>{asking === "leave" ? "Tahrirlashda davom etish" : "Yo‘q, qolsin"}</button></Sheet>}

      {bulk !== null && <Sheet onClose={() => setBulk(null)}>
        <h2>So‘zlar ro‘yxati</h2><p className="muted small">Har bir so‘z alohida qatorda: arabcha | o‘qilishi | tarjima. Excel’dan nusxalab qo‘ysangiz ham bo‘ladi.</p>
        <textarea autoFocus rows={8} aria-label="So‘zlar ro‘yxati" placeholder={"بَاب | bāb | eshik\nكِتَاب | kitāb | kitob"} value={bulk} onChange={(e) => setBulk(e.target.value)} />
        <button className="btn" disabled={!parseWords(bulk).length} onClick={() => { set({ words: [...l.words, ...parseWords(bulk)] }); setBulk(null); }}>{parseWords(bulk).length} ta so‘zni qo‘shish</button></Sheet>}

      {word && <Sheet onClose={() => setWord(null)}><WordForm key={word.id} initial={word} audio={l.audio} onAudio={(audio) => setL((x) => x && { ...x, audio })} onSave={putWord} exists={l.words.some((w) => w.id === word.id)}
        onRemove={() => { set({ words: l.words.filter((w) => w.id !== word.id) }); setWord(null); }} /></Sheet>}
      {question && <Sheet onClose={() => setQuestion(null)}><QuestionForm key={question.id} initial={question} onSave={putQuestion} exists={l.questions.some((q) => q.id === question.id)}
        onRemove={() => { set({ questions: l.questions.filter((q) => q.id !== question.id) }); setQuestion(null); }} /></Sheet>}
    </>
  );
}

/** Darsdagi har bir arabcha matnga o‘qituvchi ovozi. Yozilgan zahoti saqlanadi, "Saqlash"ni kutmaydi. */
function Voices({ lesson: l, onChange }: { lesson: Lesson; onChange(audio: Record<string, string>): void }) {
  const [open, setOpen] = useState<Voiced | null>(null);
  const texts = lessonTexts(l);
  const done = texts.filter((t) => l.audio[t.text]).length;
  const groups: [Voiced["kind"], string][] = [["word", "So‘zlar"], ["phrase", "Gaplar va misollar"], ["letter", "Harf nomlari"]];
  if (!texts.length) return <p className="card muted">Avval darsga arabcha so‘z yoki misol qo‘shing, keyin shu yerda ovoz yozasiz.</p>;
  return (
    <>
      <div className="card col"><div className="row"><h3 className="grow">Sizning ovozingiz</h3><b className="num">{done}/{texts.length}</b></div>
        <div className="meter"><i style={{ width: `${(done / texts.length) * 100}%` }} /></div>
        <p className="muted small">So‘z yoki gapni bosing, ovozingizni yozing yoki tayyor audio fayl yuklang. Bir xil matn boshqa darslarda ham shu ovoz bilan aytiladi.</p></div>
      {groups.map(([kind, title]) => { const list = texts.filter((t) => t.kind === kind); return list.length > 0 && (
        <section className="col" key={kind} style={{ gap: 8 }}><h2>{title}</h2><div className="list">{list.map((t) => (
          <button className="item" key={t.text} onClick={() => setOpen(t)}>
            <span className="grow"><span className="translit">{t.translit}</span>{l.audio[t.text] ? <span className="tag jade">Ovozingiz bor</span> : <span className="muted small">{hasMachineVoice(t.text) ? "Sun’iy ovoz" : "Ovoz yo‘q"}</span>}</span>
            <Ar size={24}>{t.text}</Ar><Icon name="mic" size={20} /></button>))}</div></section>); })}
      {open && <Sheet onClose={() => setOpen(null)}><div style={{ textAlign: "center" }}><Ar size={40}>{open.text}</Ar><p className="translit">{open.translit}</p></div>
        <Voice key={open.text} text={open.text} audio={l.audio} onChange={onChange} /><button className="btn plain" onClick={() => setOpen(null)}>Yopish</button></Sheet>}
    </>
  );
}

function Voice({ text, audio, onChange }: { text: string; audio: Record<string, string>; onChange(audio: Record<string, string>): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const input = useRef<HTMLInputElement>(null);
  const key = soundKey(text), mine = !!audio[key];
  const upload = (file: File) => run(async () => {
    const form = new FormData();
    form.set("text", key);
    form.set("file", await cleanVoice(file));
    const r = await api<{ audio: string }>("admin/audio", { body: form });
    setTeacherAudio({ [key]: r.audio }); onChange({ ...audio, [key]: r.audio }); haptic.success(); toast("Ovoz saqlandi");
  });
  const remove = () => run(async () => {
    await api("admin/audio", { method: "DELETE", body: { text: key } });
    const { [key]: _, ...rest } = audio;
    dropTeacherAudio(key); onChange(rest); toast("Ovozingiz o‘chirildi");
  });
  return (
    <div className="col">
      <div className="row"><span className="grow"><h3>Talaffuz</h3><span className="muted small">{busy ? "Saqlanmoqda" : mine ? "Sizning ovozingiz" : hasMachineVoice(key) ? "Hozircha sun’iy ovoz ishlatiladi" : "Hali ovoz yo‘q"}</span></span>
        <Sound text={text} />{mine && <button className="icon-btn" disabled={busy} aria-label="Ovozimni o‘chirish" onClick={remove}><Icon name="trash" size={20} /></button>}</div>
      <div className="wrap"><Recorder label={mine ? "Qayta yozish" : "Ovozimni yozish"} onDone={upload} disabled={busy} />
        <button className="btn plain s" disabled={busy} onClick={() => input.current?.click()}><Icon name="upload" size={20} />Fayl yuklash</button>
        <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.ogg,.oga,.opus,.wav" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} /></div>
    </div>
  );
}

const MARKS: [string, string][] = [["\u064e", "a"], ["\u0650", "i"], ["\u064f", "u"], ["\u0652", "sukun"], ["\u0651", "tashdid"], ["\u064b", "an"], ["\u064d", "in"], ["\u064c", "un"]];

/** Arabcha maydon: harakatlarni klaviaturadan izlamaslik uchun tugmalari bor. */
function ArabicInput({ label, value, onChange }: { label: string; value: string; onChange(v: string): void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const insert = (mark: string) => {
    const el = ref.current!, at = el.selectionStart ?? value.length;
    onChange(value.slice(0, at) + mark + value.slice(el.selectionEnd ?? at));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(at + 1, at + 1); });
  };
  return (
    <div className="col" style={{ gap: 6 }}>
      <label className="field">{label}<input ref={ref} className="ar" dir="rtl" lang="ar" value={value} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(e) => onChange(e.target.value)} /></label>
      {focused && <div className="marks">{MARKS.map(([m, name]) => <button type="button" key={name} aria-label={`${name} harakati`} onPointerDown={(e) => { e.preventDefault(); insert(m); }}><span className="ar">{"\u25cc" + m}</span><small>{name}</small></button>)}</div>}
    </div>
  );
}

function WordForm({ initial, exists, audio, onSave, onRemove, onAudio }: { initial: Word; exists: boolean; audio: Record<string, string>; onSave(w: Word): void; onRemove(): void; onAudio(audio: Record<string, string>): void }) {
  const [w, setW] = useState(initial);
  const field = (key: "translit" | "translation" | "example_translit" | "example_translation", label: string) => (
    <label className="field">{label}<input value={w[key]} onChange={(e) => setW({ ...w, [key]: e.target.value })} /></label>
  );
  return (
    <>
      <h2>{exists ? "So‘zni tahrirlash" : "Yangi so‘z"}</h2>
      <ArabicInput label="Arabcha so‘z" value={w.arabic} onChange={(arabic) => setW({ ...w, arabic })} />
      <div className="row" style={{ alignItems: "flex-start" }}><div className="grow">{field("translit", "O‘qilishi")}</div><div className="grow">{field("translation", "Tarjima")}</div></div>
      {isArabic(w.arabic) && <Voice text={w.arabic} audio={audio} onChange={onAudio} />}
      <ArabicInput label="Misol gap" value={w.example} onChange={(example) => setW({ ...w, example })} />
      {field("example_translit", "Misolning o‘qilishi")}{field("example_translation", "Misol tarjimasi")}
      {isArabic(w.example) && <Voice text={w.example} audio={audio} onChange={onAudio} />}
      <button className="btn" disabled={!w.arabic.trim() || !w.translation.trim()} onClick={() => onSave(w)}>Tayyor</button>
      {exists && <button className="btn soft" onClick={onRemove}>So‘zni olib tashlash</button>}
    </>
  );
}

function QuestionForm({ initial, exists, onSave, onRemove }: { initial: Question; exists: boolean; onSave(q: Question): void; onRemove(): void }) {
  const [q, setQ] = useState(initial);
  return (
    <>
      <h2>{exists ? "Savolni tahrirlash" : "Yangi savol"}</h2>
      <label className="field">Savol<input value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} /></label>
      <div className="field">Variantlar<small>To‘g‘ri javobning yonidagi belgini bosing.</small></div>
      {q.options.map((o, i) => (
        <div className="row" key={i} style={{ gap: 6 }}>
          <button className="icon-btn" role="radio" aria-checked={q.answer === i} aria-label={`${i + 1}-variant to‘g‘ri`} onClick={() => setQ({ ...q, answer: i })}
            style={q.answer === i ? { background: "var(--jade-soft)", color: "var(--jade)" } : { background: "var(--sunken)", color: "var(--muted)" }}><Icon name="check" size={20} /></button>
          <input aria-label={`${i + 1}-variant`} value={o} onChange={(e) => setQ({ ...q, options: q.options.map((x, k) => (k === i ? e.target.value : x)) })} />
        </div>
      ))}
      <label className="field">Izoh<input value={q.explanation} onChange={(e) => setQ({ ...q, explanation: e.target.value })} /><small>Javobdan keyin ko‘rinadi.</small></label>
      <button className="btn" disabled={!q.prompt.trim() || q.options.some((o) => !o.trim())} onClick={() => onSave(q)}>Tayyor</button>
      {exists && <button className="btn soft" onClick={onRemove}>Savolni olib tashlash</button>}
    </>
  );
}
