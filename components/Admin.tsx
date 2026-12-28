"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { haptic } from "@/lib/telegram";
import type { Submission, Unit, User } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar, dateText, Empty, Files, Header, Loading, Mixed, Segmented, Sheet, Star, useAction, useApp } from "./ui";

type AdminTab = "homework" | "lessons" | "students" | "bot";
type Overview = { students: number; active: number; pending: number; completions: number };
let lastTab: AdminTab = "homework"; // darsni tahrirlab qaytganda o‘sha bo‘lim ochiladi

export default function Admin({ initial }: { initial?: AdminTab }) {
  const [tab, setTab] = useState<AdminTab>(initial ?? lastTab);
  const { data, reload } = useApi<Overview>("admin/overview");
  return (
    <>
      <Header title="Boshqaruv" />
      <div className="stats num">
        <div className="card"><b>{data?.students ?? "–"}</b><span className="muted small">O‘quvchi</span></div>
        <div className="card"><b>{data?.active ?? "–"}</b><span className="muted small">Shu hafta kirgan</span></div>
      </div>
      <Segmented value={tab} onChange={(t) => { lastTab = t; setTab(t); }}
        options={[["homework", data?.pending ? `Vazifa (${data.pending})` : "Vazifa"], ["lessons", "Darslar"], ["students", "O‘quvchi"], ["bot", "Bot"]]} />
      {tab === "homework" && <Review onChange={reload} />}
      {tab === "lessons" && <Lessons />}
      {tab === "students" && <Students />}
      {tab === "bot" && <Bot />}
    </>
  );
}

type Row = Submission & { lesson: string; homework: string; first_name: string; last_name: string; username: string | null; photo_url: string | null };

function Review({ onChange }: { onChange(): void }) {
  const [status, setStatus] = useState<"pending" | "done">("pending");
  const { data, error, reload } = useApi<Row[]>(`admin/submissions?status=${status}`);
  const [open, setOpen] = useState<Row | null>(null);
  return (
    <>
      <div className="wrap">
        {(["pending", "done"] as const).map((s) => <button key={s} className={`btn s ${status === s ? "soft" : "plain"}`} onClick={() => setStatus(s)}>{s === "pending" ? "Kutayotganlar" : "Tekshirilganlar"}</button>)}
      </div>
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="✓" title={status === "pending" ? "Hammasi tekshirilgan" : "Hali tekshirilgan vazifa yo‘q"} text="Yangi vazifa kelsa, shu yerda ko‘rinadi." />}
      {!!data?.length && <div className="list cards">{data.map((r) => (
        <button className="item" key={r.id} onClick={() => setOpen(r)}>
          <Avatar user={r} /><span className="grow"><h3 className="clip">{r.first_name} {r.last_name}</h3><span className="muted small">{r.lesson}, {dateText(r.submitted_at)}</span></span>
          {r.score !== null ? <span className="tag jade num">{r.score}/10</span> : r.status === "revise" ? <span className="tag bad">Qaytarilgan</span> : <Icon name="next" size={18} />}
        </button>))}</div>}
      {open && <Sheet onClose={() => setOpen(null)}><Grade row={open} onDone={() => { setOpen(null); reload(); onChange(); }} /></Sheet>}
    </>
  );
}

function Grade({ row: r, onDone }: { row: Row; onDone(): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const send = (status: "accepted" | "revise") => run(async () => {
    await api(`admin/submissions/${r.id}`, { body: { status, score, feedback } });
    haptic.success();
    toast(status === "accepted" ? "Baho qo‘yildi" : "Tuzatishga qaytarildi");
    onDone();
  });
  return (
    <>
      <div className="row"><Avatar user={r} /><div className="grow"><h2 className="clip">{r.first_name} {r.last_name}</h2><p className="muted small">{r.lesson}</p></div></div>
      <p className="muted small">Topshiriq: <Mixed>{r.homework}</Mixed></p>
      {r.note && <p className="card" style={{ whiteSpace: "pre-line" }}><Mixed>{r.note}</Mixed></p>}
      <Files files={r.files} />
      {r.status !== "pending" ? r.feedback && <p><b>Izohingiz:</b> {r.feedback}</p> : <>
        <h3>Baho</h3>
        <div className="scores num">{Array.from({ length: 10 }, (_, i) => <button key={i} aria-pressed={score === i + 1} onClick={() => { haptic.tap(); setScore(i + 1); }}>{i + 1}</button>)}</div>
        <textarea aria-label="Izoh" placeholder="O‘quvchiga izoh (qaytarsangiz, albatta yozing)" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <div className="row"><button className="btn plain" disabled={busy || !feedback.trim()} onClick={() => send("revise")}>Qaytarish</button>
          <button className="btn" disabled={busy || !score} onClick={() => send("accepted")}>Qabul qilish</button></div>
      </>}
    </>
  );
}

function Lessons() {
  const { home, refresh, push } = useApp();
  const { busy, run } = useAction();
  const [unit, setUnit] = useState<Partial<Unit> | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const move = (kind: "units" | "lessons", ids: number[], i: number, d: -1 | 1) => run(async () => {
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    await api("admin/reorder", { body: { kind, ids } });
    await refresh();
  });
  const arrows = (kind: "units" | "lessons", all: { id: number }[], i: number) => <>
    <button className="icon-btn" style={{ width: 36 }} aria-label="Yuqoriga" disabled={busy || !i} onClick={() => move(kind, all.map((x) => x.id), i, -1)}><Icon name="up" size={20} /></button>
    <button className="icon-btn" style={{ width: 36 }} aria-label="Pastga" disabled={busy || i === all.length - 1} onClick={() => move(kind, all.map((x) => x.id), i, 1)}><Icon name="down" size={20} /></button>
  </>;
  const addLesson = () => run(async () => {
    const { id } = await api<{ id: number }>("admin/lessons", { body: { unit_id: adding, title } });
    await refresh(); setAdding(null); setTitle(""); push({ name: "edit", lesson: id });
  });
  const saveUnit = () => run(async () => {
    await api(unit!.id ? `admin/units/${unit!.id}` : "admin/units", { method: unit!.id ? "PATCH" : "POST", body: unit });
    await refresh(); setUnit(null);
  });
  const removeUnit = () => run(async () => { await api(`admin/units/${unit!.id}`, { method: "DELETE" }); await refresh(); setUnit(null); });

  return (
    <>
      <div className="admin-units">
        {home.units.map((u, ui) => (
          <section className="col" style={{ gap: 8 }} key={u.id}>
            <div className="row" style={{ gap: 0 }}>
              <button className="grow" onClick={() => setUnit(u)}><h2>{u.title}</h2><span className="muted small">{u.published ? "Tahrirlash" : "Yashirilgan, tahrirlash"}</span></button>
              {arrows("units", home.units, ui)}
            </div>
            <div className="list">
              {u.lessons.map((l, i) => (
                <div className="item" key={l.id} style={{ gap: 4, paddingRight: 8 }}>
                  <button className="grow row" onClick={() => push({ name: "edit", lesson: l.id })}><Star size={42}>{l.arabic || "ض"}</Star>
                    <span className="grow"><h3>{l.title}</h3><span className="muted small">{l.published ? `${l.words} so‘z, ${l.questions} savol${l.has_video ? ", video" : ""}` : "Qoralama"}</span></span></button>
                  {arrows("lessons", u.lessons, i)}
                </div>
              ))}
              <button className="item" style={{ color: "var(--main-ink)", fontWeight: 600 }} onClick={() => setAdding(u.id)}><Icon name="plus" size={20} />Dars qo‘shish</button>
            </div>
          </section>
        ))}
      </div>
      <button className="btn plain" onClick={() => setUnit({ title: "", arabic: "", published: true })}><Icon name="plus" size={20} />Bo‘lim qo‘shish</button>

      {adding && <Sheet onClose={() => setAdding(null)}><h2>Yangi dars</h2>
        <label className="field">Dars nomi<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Ob-havo" /></label>
        <button className="btn" disabled={busy || !title.trim()} onClick={addLesson}>Yaratish</button></Sheet>}
      {unit && <Sheet onClose={() => setUnit(null)}><h2>{unit.id ? "Bo‘limni tahrirlash" : "Yangi bo‘lim"}</h2>
        <label className="field">Bo‘lim nomi<input value={unit.title} onChange={(e) => setUnit({ ...unit, title: e.target.value })} /></label>
        <label className="field">Arabcha nomi (ixtiyoriy)<input className="ar" dir="rtl" lang="ar" value={unit.arabic} onChange={(e) => setUnit({ ...unit, arabic: e.target.value })} placeholder="كَلِمَات" /></label>
        {unit.id && <div className="row"><span className="grow">O‘quvchilarga ko‘rinsin</span><button className="switch" role="switch" aria-label="O‘quvchilarga ko‘rinsin" aria-checked={unit.published} onClick={() => setUnit({ ...unit, published: !unit.published })} /></div>}
        <button className="btn" disabled={busy || !unit.title?.trim()} onClick={saveUnit}>Saqlash</button>
        {unit.id && !home.units.find((u) => u.id === unit.id)?.lessons.length && <button className="btn soft" disabled={busy} onClick={removeUnit}>Bo‘limni o‘chirish</button>}</Sheet>}
    </>
  );
}

type Student = User & { completed: number; avg_score: number | null; last_seen: string };

function Students() {
  const { home, toast } = useApp();
  const { busy, run } = useAction();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, reload } = useApi<Student[]>(`admin/students?q=${encodeURIComponent(query)}`);
  const [open, setOpen] = useState<Student | null>(null);
  useEffect(() => { const t = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const toggle = (s: Student) => run(async () => {
    const role = s.role === "admin" ? "student" : "admin";
    await api(`admin/students/${s.id}`, { method: "PATCH", body: { role } });
    toast(role === "admin" ? "O‘qituvchi huquqi berildi" : "O‘qituvchi huquqi olindi"); setOpen(null); reload();
  });
  return (
    <>
      <input type="search" aria-label="O‘quvchini qidirish" placeholder="Ism yoki username" value={q} onChange={(e) => setQ(e.target.value)} />
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="؟" title="Hech kim topilmadi" text="Ismni boshqacha yozib ko‘ring." />}
      {!!data?.length && <div className="list cards">{data.map((s) => (
        <button className="item" key={s.id} onClick={() => setOpen(s)}><Avatar user={s} />
          <span className="grow"><h3 className="clip">{s.first_name} {s.last_name}</h3><span className="muted small">{s.role === "admin" ? "O‘qituvchi" : `${s.completed} dars, ${s.xp} ball`}</span></span><Icon name="next" size={18} /></button>))}</div>}
      {open && <Sheet onClose={() => setOpen(null)}>
        <div className="row"><Avatar user={open} size={56} /><div className="grow"><h2 className="clip">{open.first_name} {open.last_name}</h2><p className="muted small">{open.username ? `@${open.username}` : "Username yo‘q"}</p></div></div>
        <div className="card col small num">
          {[["Jami ball", open.xp], ["Tugatilgan dars", open.completed], ["Ketma-ket kun", open.streak], ["Vazifa bahosi (o‘rtacha)", open.avg_score ?? "–"], ["Oxirgi kirgan", dateText(open.last_seen)]].map(([a, b]) => <div className="row" key={a}><span className="grow">{a}</span><b>{b}</b></div>)}
        </div>
        {open.id !== home.user.id && <button className="btn plain" disabled={busy} onClick={() => toggle(open)}>{open.role === "admin" ? "O‘qituvchi huquqini olish" : "O‘qituvchi qilish"}</button>}
        {open.role !== "admin" && <p className="muted small">O‘qituvchi barcha darslarni tahrirlay oladi va vazifalarni tekshiradi.</p>}
      </Sheet>}
    </>
  );
}

function Bot() {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const { data, error, reload } = useApi<{ username: string; connected: boolean; other: boolean }>("admin/bot");
  if (!data) return <Loading error={error} retry={reload} />;
  const connect = () => run(async () => { await api("admin/bot", { method: "POST" }); await reload(); haptic.success(); toast("Bot ulandi"); });
  return (
    <section className="card col">
      <div className="row"><h2 className="grow">@{data.username}</h2>{data.connected ? <span className="tag jade">Ulangan</span> : <span className="tag">Ulanmagan</span>}</div>
      <p className="muted">{data.other ? "Bu bot boshqa dasturga ulangan, shuning uchun unga tegmaymiz."
        : data.connected ? "Bot /start yozganlarga salomlashib, ilova tugmasini yuboradi. Yangi vazifa kelsa sizga, yangi dars chiqsa va vazifa tekshirilsa o‘quvchilarga xabar boradi."
        : "Ulasangiz, bot /start yozganlarga salomlashib, ilova tugmasini yuboradi va chat pastida \"Darslar\" tugmasi chiqadi."}</p>
      {!data.other && !data.connected && <><button className="btn" disabled={busy} onClick={connect}>Botni ulash</button>
        <p className="muted small">Bot hozir boshqa dasturda ishlayotgan bo‘lsa, u to‘xtab qoladi.</p></>}
    </section>
  );
}
