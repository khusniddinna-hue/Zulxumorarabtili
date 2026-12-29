"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { haptic, share } from "@/lib/telegram";
import type { RankRow } from "./tabs";
import { Icon } from "./icons";
import { Avatar, copy, Empty, Header, Loading, Segmented, Sheet, Star, useAction, useApp } from "./ui";

export type Group = { id: number; title: string; members: number; units: number };

export default function AdminGroups() {
  const { push } = useApp();
  const { busy, run } = useAction();
  const { data, error, reload } = useApi<Group[]>("admin/groups");
  const [title, setTitle] = useState<string | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;
  const create = () => run(async () => {
    const { id } = await api<{ id: number }>("admin/groups", { body: { title } });
    setTitle(null); push({ name: "group", id });
  });
  return (
    <>
      {!data.length && <Empty glyph="صف" title="Guruhlar hali yo‘q" text="Guruh ochsangiz, unga alohida darslar, vazifalar va reyting bo‘ladi." />}
      {data.length > 0 && <div className="list cards">{data.map((g) => (
        <button className="item" key={g.id} onClick={() => push({ name: "group", id: g.id })}><Star size={44}>صف</Star>
          <span className="grow"><h3 className="clip">{g.title}</h3><span className="muted small">{g.members} o‘quvchi{g.units > 0 && `, ${g.units} ta alohida bo‘lim`}</span></span><Icon name="next" size={18} /></button>))}</div>}
      <button className="btn plain" onClick={() => setTitle("")}><Icon name="plus" size={20} />Guruh ochish</button>
      {title !== null && <Sheet onClose={() => setTitle(null)}><h2>Yangi guruh</h2>
        <label className="field">Guruh nomi<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Alifbo, kechki guruh" /></label>
        <button className="btn" disabled={busy || !title.trim()} onClick={create}>Ochish</button></Sheet>}
    </>
  );
}

type Member = { id: string; first_name: string; last_name: string; username: string | null; photo_url: string | null; xp: number; completed: number };
type Detail = { id: number; title: string; members: Member[]; homework: { lesson_id: number; homework: string }[]; link: string | null };

export function GroupScreen({ id }: { id: number }) {
  const { home, pop, toast } = useApp();
  const { busy, run } = useAction();
  const { data: g, error, reload } = useApi<Detail>(`admin/groups/${id}`);
  const [part, setPart] = useState<"members" | "rank" | "homework">("members");
  const [title, setTitle] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  const [task, setTask] = useState<{ lesson: number; title: string; homework: string; own: boolean } | null>(null);
  if (!g) return <><Header title="Guruh" /><Loading error={error} retry={reload} /></>;
  const units = home.units.filter((u) => u.group_id === null || u.group_id === id);
  const rename = () => run(async () => { await api(`admin/groups/${id}`, { method: "PATCH", body: { title } }); setTitle(null); await reload(); });
  const remove = () => run(async () => { await api(`admin/groups/${id}`, { method: "DELETE" }); toast("Guruh o‘chirildi"); setTitle(null); setTimeout(pop); });
  const kick = (m: Member) => run(async () => { await api(`admin/students/${m.id}/access`, { body: { group_id: null } }); toast(`${m.first_name} guruhdan chiqarildi`); await reload(); });
  const saveTask = (homework: string) => run(async () => {
    const r = await api<{ notified?: number }>(`admin/groups/${id}/homework`, { method: "PUT", body: { lesson: task!.lesson, homework, notify } });
    haptic.success(); toast(r.notified ? `Saqlandi, ${r.notified} ta o‘quvchiga xabar yuborilmoqda` : "Saqlandi"); setTask(null); await reload();
  });
  return (
    <>
      <Header title={g.title}><button className="icon-btn" aria-label="Guruhni tahrirlash" onClick={() => setTitle(g.title)}><Icon name="pen" /></button></Header>
      {g.link && <section className="card col"><h2>O‘quvchi qo‘shish</h2>
        <p className="muted small">Shu havolani guruhga yuboring. Kim shu havola orqali kirib ruxsat so‘rasa, siz ruxsat berganingizdan keyin guruhda ko‘rinadi. Botni avval "Bot" bo‘limida ulagan bo‘lishingiz kerak.</p>
        <div className="row"><button className="btn" onClick={() => share(g.link!, `"${g.title}" guruhiga qo‘shiling`)}><Icon name="share" size={20} />Yuborish</button>
          <button className="btn plain s" style={{ minHeight: 50 }} onClick={() => copy(g.link!).then((ok) => toast(ok ? "Havola nusxalandi" : "Nusxalab bo‘lmadi"))}>Nusxalash</button></div></section>}
      <Segmented value={part} onChange={setPart} options={[["members", `O‘quvchi (${g.members.length})`], ["rank", "Reyting"], ["homework", "Vazifa"]]} />
      {part === "members" && (g.members.length ? <div className="list cards">{g.members.map((m) => (
        <div className="item" key={m.id} style={{ paddingRight: 8 }}><Avatar user={m} /><span className="grow"><h3 className="clip">{m.first_name} {m.last_name}</h3><span className="muted small">{m.completed} dars, {m.xp} ball</span></span>
          <button className="icon-btn" aria-label={`${m.first_name}ni guruhdan chiqarish`} disabled={busy} onClick={() => kick(m)}><Icon name="x" size={20} /></button></div>))}</div>
        : <Empty glyph="؟" title="Hali o‘quvchi yo‘q" text="Havolani yuboring yoki O‘quvchi bo‘limida ismini tanlab, guruhini belgilang." />)}
      {part === "rank" && <GroupRank id={id} />}
      {part === "homework" && <>
        <p className="muted small">Darsni tanlab, faqat shu guruh uchun boshqa vazifa yozing. Alohida dars kerak bo‘lsa, Darslar bo‘limida shu guruhga bo‘lim oching.</p>
        {units.filter((u) => u.lessons.length).map((u) => <section className="col" style={{ gap: 8 }} key={u.id}><h2>{u.title}</h2><div className="list">{u.lessons.map((l) => {
          const own = g.homework.find((h) => h.lesson_id === l.id);
          return <button className="item" key={l.id} onClick={() => setTask({ lesson: l.id, title: l.title, homework: own?.homework ?? "", own: !!own })}>
            <span className="grow"><h3>{l.title}</h3><span className="muted small clip" style={{ display: "block" }}>{own ? own.homework : l.has_homework ? "Umumiy vazifa" : "Vazifa yo‘q"}</span></span>{own ? <span className="tag gold">Alohida</span> : <Icon name="next" size={18} />}</button>;
        })}</div></section>)}
      </>}
      {title !== null && <Sheet onClose={() => setTitle(null)}><h2>Guruhni tahrirlash</h2>
        <label className="field">Guruh nomi<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <button className="btn" disabled={busy || !title.trim()} onClick={rename}>Saqlash</button>
        <button className="btn soft" disabled={busy} onClick={remove}>Guruhni o‘chirish</button>
        <p className="muted small">O‘chirilsa, o‘quvchilar va ballari saqlanadi, faqat guruhdan chiqadi.</p></Sheet>}
      {task && <Sheet onClose={() => setTask(null)}><h2>{task.title}</h2>
        <label className="field">"{g.title}" uchun vazifa<textarea value={task.homework} onChange={(e) => setTask({ ...task, homework: e.target.value })} /></label>
        <div className="row"><span className="grow">Guruhga bot xabar yuborsin</span><button className="switch" role="switch" aria-label="Guruhga bot xabar yuborsin" aria-checked={notify} onClick={() => setNotify(!notify)} /></div>
        <button className="btn" disabled={busy || !task.homework.trim()} onClick={() => saveTask(task.homework)}>Saqlash</button>
        {task.own && <button className="btn plain" disabled={busy} onClick={() => saveTask("")}>Umumiy vazifaga qaytarish</button>}</Sheet>}
    </>
  );
}

function GroupRank({ id }: { id: number }) {
  const { data, error, reload } = useApi<RankRow[]>(`leaderboard?period=week&group=${id}`);
  if (!data) return <Loading error={error} retry={reload} />;
  if (!data.length) return <Empty glyph="١" title="Bu hafta ball yo‘q" text="Guruh o‘quvchilari ball to‘plasa, shu yerda ko‘rinadi." />;
  return <><p className="muted small">Shu haftadagi ballar</p><div className="list">{data.map((r, i) => <div className="item" key={i}><b className="num muted" style={{ minWidth: 24 }}>{r.place}</b><Avatar user={r} size={38} />
    <span className="grow clip">{r.first_name} {r.last_name}</span><b className="num">{r.xp}</b></div>)}</div></>;
}
