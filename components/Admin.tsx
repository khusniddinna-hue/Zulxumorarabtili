"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { haptic } from "@/lib/telegram";
import type { Submission, Unit, User, VoiceLesson } from "@/lib/types";
import AdminGroups, { type Group } from "./AdminGroups";
import AdminPay from "./AdminPay";
import AdminAsks from "./AdminAsks";
import { Icon } from "./icons";
import { VoiceNote, withVoice } from "./VoiceNote";
import { Avatar, dateText, dayText, Empty, Files, Header, Loading, Mixed, Segmented, Sheet, Star, Stat, useAction, useApp } from "./ui";

type AdminTab = "homework" | "lessons" | "students" | "groups" | "pay" | "bot" | "asks";
type Overview = { students: number; requests: number; active: number; pending: number; asks: number; payments: number; completions: number };
let lastTab: AdminTab = "homework"; // darsni tahrirlab qaytganda o‘sha bo‘lim ochiladi

export default function Admin({ initial, ask }: { initial?: AdminTab; ask?: number }) {
  const [tab, setTab] = useState<AdminTab>(initial ?? lastTab);
  const { data, reload } = useApi<Overview>("admin/overview");
  return (
    <>
      <Header title="Boshqaruv" />
      <div className="stats num">
        <Stat icon="user" value={data?.students ?? "–"} label="O‘quvchi" />
        <Stat icon="flame" value={data?.active ?? "–"} label="Shu hafta kirgan" />
      </div>
      <Segmented value={tab} onChange={(t) => { lastTab = t; setTab(t); }}
        options={[["homework", data?.pending ? `Vazifa (${data.pending})` : "Vazifa"], ["asks", data?.asks ? `Savol (${data.asks})` : "Savol"], ["lessons", "Darslar"], ["students", data?.requests ? `O‘quvchi (${data.requests})` : "O‘quvchi"], ["groups", "Guruhlar"], ["pay", data?.payments ? `To‘lov (${data.payments})` : "To‘lov"], ["bot", "Bot"]]} />
      {tab === "homework" && <Review onChange={reload} />}
      {tab === "asks" && <AdminAsks open={ask} onChange={reload} />}
      {tab === "lessons" && <Lessons />}
      {tab === "students" && <Students onChange={reload} />}
      {tab === "groups" && <AdminGroups />}
      {tab === "pay" && <AdminPay onChange={reload} />}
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
  const [voice, setVoice] = useState<File | null>(null);
  const send = (status: "accepted" | "revise") => run(async () => {
    await api(`admin/submissions/${r.id}`, { body: withVoice({ status, score, feedback }, voice) });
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
      {r.status !== "pending" ? <>{r.feedback && <p><b>Izohingiz:</b> {r.feedback}</p>}{r.voice && <><b>Ovozli izohingiz:</b><Files files={[r.voice]} /></>}</> : <>
        <h3>Baho</h3>
        <div className="scores num">{Array.from({ length: 10 }, (_, i) => <button key={i} aria-pressed={score === i + 1} onClick={() => { haptic.tap(); setScore(i + 1); }}>{i + 1}</button>)}</div>
        <textarea aria-label="Izoh" placeholder="O‘quvchiga izoh (qaytarsangiz, yozing yoki ayting)" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <VoiceNote file={voice} onChange={setVoice} label="Ovozli izoh" />
        <div className="row"><button className="btn plain" disabled={busy || (!feedback.trim() && !voice)} onClick={() => send("revise")}>Qaytarish</button>
          <button className="btn" disabled={busy || !score} onClick={() => send("accepted")}>Qabul qilish</button></div>
      </>}
    </>
  );
}

function Lessons() {
  const { home, refresh, push } = useApp();
  const { busy, run } = useAction();
  const { data: groups } = useApi<Group[]>("admin/groups");
  const { data: voices } = useApi<VoiceLesson[]>("admin/voices");
  const spoken = voices?.flatMap((v) => v.items) ?? [];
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
      {voices && <button className="card row" onClick={() => push({ name: "voice" })}>
        <span className="tag bad"><Icon name="mic" size={20} /></span>
        <span className="grow"><h3>Ovoz yozish</h3><span className="muted small num">{spoken.length} tadan {spoken.filter((i) => i.audio).length} tasi yozilgan</span></span>
        <Icon name="next" size={20} /></button>}
      <button className="card row" onClick={() => push({ name: "hard" })}>
        <span className="tag gold"><Icon name="retry" size={20} /></span>
        <span className="grow"><h3>Qiyin savollar</h3><span className="muted small">O‘quvchilar testlarda eng ko‘p adashgan savollar</span></span>
        <Icon name="next" size={20} /></button>
      <button className="card row" onClick={() => push({ name: "watch" })}>
        <span className="tag jade"><Icon name="play" size={20} /></span>
        <span className="grow"><h3>Video va listening hisobi</h3><span className="muted small">Kim necha marta ko‘rgan va eshitgan</span></span>
        <Icon name="next" size={20} /></button>
      <div className="admin-units">
        {home.units.map((u, ui) => (
          <section className="col" style={{ gap: 8 }} key={u.id}>
            <div className="row" style={{ gap: 0 }}>
              <button className="grow" onClick={() => setUnit(u)}><h2>{u.title}</h2><span className="muted small">{u.group && `Faqat "${u.group}". `}{u.published ? "Tahrirlash" : "Yashirilgan, tahrirlash"}</span></button>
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
        {!!groups?.length && <label className="field">Kimga ko‘rinadi<select value={unit.group_id ?? ""} onChange={(e) => setUnit({ ...unit, group_id: Number(e.target.value) || null })}>
          <option value="">Hamma o‘quvchilarga</option>{groups.map((g) => <option key={g.id} value={g.id}>Faqat {g.title}</option>)}</select></label>}
        {unit.id && <div className="row"><span className="grow">O‘quvchilarga ko‘rinsin</span><button className="switch" role="switch" aria-label="O‘quvchilarga ko‘rinsin" aria-checked={unit.published} onClick={() => setUnit({ ...unit, published: !unit.published })} /></div>}
        <button className="btn" disabled={busy || !unit.title?.trim()} onClick={saveUnit}>Saqlash</button>
        {unit.id && !home.units.find((u) => u.id === unit.id)?.lessons.length && <button className="btn soft" disabled={busy} onClick={removeUnit}>Bo‘limni o‘chirish</button>}</Sheet>}
    </>
  );
}

type Student = User & { completed: number; avg_score: number | null; last_seen: string; listens: number; days: number; group: string | null };

type Asker = Pick<User, "id" | "first_name" | "last_name" | "username" | "photo_url"> & { group: string | null; inviter: string | null };

/** Ilovaga ruxsat so‘rab turganlar. So‘rov bo‘lmasa, hech narsa ko‘rinmaydi. */
function Requests({ onChange }: { onChange(): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const { data, reload } = useApi<Asker[]>("admin/requests");
  if (!data?.length) return null;
  const decide = (a: Asker, allowed: boolean) => run(async () => {
    try { await api(`admin/students/${a.id}/access`, { body: { allowed } }); haptic.success(); toast(allowed ? `${a.first_name}ga ruxsat berildi` : "So‘rov rad etildi"); }
    finally { await reload(); onChange(); }
  });
  return (
    <section className="col" style={{ gap: 8 }}><h2>Ruxsat so‘raganlar</h2>
      <div className="list">{data.map((a) => (
        <div className="item" key={a.id} style={{ flexWrap: "wrap" }}><Avatar user={a} />
          <span className="grow" style={{ flexBasis: 170 }}><h3 className="clip">{a.first_name} {a.last_name}</h3><span className="muted small">{[a.username ? `@${a.username}` : "Username yo‘q", a.group, a.inviter && `${a.inviter} taklif qilgan`].filter(Boolean).join(", ")}</span></span>
          <span className="row" style={{ gap: 8, marginLeft: "auto" }}><button className="btn s plain" disabled={busy} onClick={() => decide(a, false)}>Rad etish</button><button className="btn s" disabled={busy} onClick={() => decide(a, true)}>Ruxsat berish</button></span></div>))}</div>
    </section>
  );
}

let lastSort: "seen" | "quiet" = "seen"; // o‘quvchi sahifasidan qaytganda tartib saqlanadi

function Students({ onChange }: { onChange(): void }) {
  const { home, toast, push } = useApp();
  const { busy, run } = useAction();
  const [sort, setSort] = useState(lastSort);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, reload } = useApi<Student[]>(`admin/students?sort=${sort}&q=${encodeURIComponent(query)}`);
  const { data: groups } = useApi<Group[]>("admin/groups");
  const [open, setOpen] = useState<Student | null>(null);
  useEffect(() => { const t = setTimeout(() => setQuery(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const access = (s: Student, body: { group_id: number | null } | { days: number } | { allowed: boolean }, message: string) => run(async () => {
    await api(`admin/students/${s.id}/access`, { body });
    haptic.success(); toast(message); setOpen(null); await reload(); onChange();
  });
  const subscribed = (s: Student) => !!s.paid_until && new Date(s.paid_until) > new Date();
  const toggle = (s: Student) => run(async () => {
    const role = s.role === "admin" ? "student" : "admin";
    await api(`admin/students/${s.id}`, { method: "PATCH", body: { role } });
    toast(role === "admin" ? "O‘qituvchi huquqi berildi" : "O‘qituvchi huquqi olindi"); setOpen(null); reload();
  });
  return (
    <>
      <Requests onChange={() => { reload(); onChange(); }} />
      <input type="search" aria-label="O‘quvchini qidirish" placeholder="Ism yoki username" value={q} onChange={(e) => setQ(e.target.value)} />
      <Segmented value={sort} options={[["seen", "Oxirgi kirganlar"], ["quiet", "Kam shug‘ullangan"]]} onChange={(v) => { lastSort = v; setSort(v); }} />
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="؟" title="Hech kim topilmadi" text="Ismni boshqacha yozib ko‘ring." />}
      {!!data?.length && <div className="list cards">{data.map((s) => (
        <button className="item" key={s.id} onClick={() => setOpen(s)}><Avatar user={s} />
          <span className="grow"><h3 className="clip">{s.first_name} {s.last_name}</h3><span className="muted small">{s.role === "admin" ? "O‘qituvchi" : s.entry !== "approved" ? (s.entry === "new" ? "Ilovani ochgan, ruxsat so‘ramagan" : "Ruxsati yo‘q") : `${s.completed} dars, ${s.xp} ball${s.group ? `, ${s.group}` : ""}`}</span>
            {s.role !== "admin" && s.entry === "approved" && <span className={`small num week-line${s.days ? "" : " none"}`}>{s.days || s.listens ? `7 kunda ${s.listens} marta eshitgan, ${s.days} kun dars qilgan` : "7 kundan beri dars qilmagan"}</span>}</span><Icon name="next" size={18} /></button>))}</div>}
      {open && <Sheet onClose={() => setOpen(null)}>
        <div className="row"><Avatar user={open} size={56} /><div className="grow"><h2 className="clip">{open.first_name} {open.last_name}</h2><p className="muted small">{open.username ? `@${open.username}` : "Username yo‘q"}</p></div></div>
        <div className="card col small num">
          {[["Jami ball", open.xp], ["Tugatilgan dars", open.completed], ["Ketma-ket kun", open.streak], ["Vazifa bahosi (o‘rtacha)", open.avg_score ?? "–"], ["Oxirgi kirgan", dateText(open.last_seen)]].map(([a, b]) => <div className="row" key={a}><span className="grow">{a}</span><b>{b}</b></div>)}
        </div>
        {open.role !== "admin" && open.entry !== "approved" && <button className="btn" disabled={busy} onClick={() => access(open, { allowed: true }, "Ruxsat berildi")}>Ilovaga ruxsat berish</button>}
        {open.role !== "admin" && open.entry === "approved" && <>
          <button className="btn" onClick={() => push({ name: "student", id: open.id })}><Icon name="sound" size={20} />Faolligini ko‘rish</button>
          {!!groups?.length && <label className="field">Guruhi<select value={open.group_id ?? ""} disabled={busy} onChange={(e) => access(open, { group_id: Number(e.target.value) || null }, "Guruh o‘zgardi")}>
            <option value="">Guruhsiz</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>}
          <h3>Obuna: {subscribed(open) ? `${dayText(open.paid_until!)} gacha` : "yo‘q"}</h3>
          <div className="wrap">{[7, 30, 90].map((d) => <button key={d} className="btn s soft" disabled={busy} onClick={() => access(open, { days: d }, `${d} kun qo‘shildi`)}>+{d} kun</button>)}
            {subscribed(open) && <button className="btn s plain" disabled={busy} onClick={() => access(open, { days: 0 }, "Obuna to‘xtatildi")}>To‘xtatish</button>}</div>
          <button className="btn soft" disabled={busy} onClick={() => access(open, { allowed: false }, "Ruxsat olib qo‘yildi")}>Ilovaga ruxsatni olib qo‘yish</button>
          <p className="muted small">Ruxsat olinsa, darslar yopiladi. Ballari va natijalari saqlanadi.</p>
        </>}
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
        : data.connected ? "Bot /start yozganlarga salomlashib, ilova tugmasini yuboradi."
        : "Ulasangiz, bot /start yozganlarga salomlashib, ilova tugmasini yuboradi va chat pastida \"Darslar\" tugmasi chiqadi."}</p>
      {!data.other && <><h3>Bot o‘zi yuboradigan xabarlar</h3>
        <ul className="muted" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
          <li>Sizga: yangi odam ilovaga ruxsat so‘rasa (javobni botning o‘zida berasiz)</li>
          <li>Sizga: o‘quvchi vazifa topshirsa yoki to‘lov cheki yuborsa</li>
          <li>Sizga: o‘quvchi dars bo‘yicha savol bersa (javobni shu xabarning o‘zida yozasiz yoki aytasiz)</li>
          <li>O‘quvchilarga: yangi dars chiqsa yoki darsga yangi vazifa qo‘shilsa (saqlashdan oldin o‘chirib qo‘yish mumkin)</li>
          <li>O‘quvchiga: vazifasi yoki cheki tekshirilsa, savoliga javob kelsa</li>
          <li>O‘quvchiga: takrorlanadigan so‘zi bo‘lsa va o‘sha kuni hali shug‘ullanmagan bo‘lsa, kechki 18:00 dan 19:00 gacha</li>
        </ul></>}
      {!data.other && !data.connected && <><button className="btn" disabled={busy} onClick={connect}>Botni ulash</button>
        <p className="muted small">Bot hozir boshqa dasturda ishlayotgan bo‘lsa, u to‘xtab qoladi.</p></>}
    </section>
  );
}
