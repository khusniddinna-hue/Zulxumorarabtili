"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import type { Activity } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar, dateText, dayText, Header, homeworkTag, Loading, Segmented, Star, Stat } from "./ui";
import { timeText, viewsText } from "./Watch";

const DAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];

/** O‘qituvchi uchun: bitta o‘quvchi ovozlarni qancha eshitgani va qanday dars qilayotgani. */
export default function StudentScreen({ id }: { id: string }) {
  const { data: a, error, reload } = useApi<Activity>(`admin/students/${id}`);
  const [span, setSpan] = useState<"today" | "week" | "all">("week");
  if (!a) return <><Header title="Faollik" /><Loading error={error} retry={reload} /></>;
  const p = a[span], most = Math.max(...a.days.map((d) => d.listens), 1);
  const started = a.lessons.filter((l) => l.viewed || l.heard || l.media.some((m) => m.plays || m.seconds) || l.quiz_best !== null || l.homework_status);
  const rest = a.lessons.length - started.length;
  return (
    <>
      <Header title="Faollik" />
      <div className="row"><Avatar user={a.user} size={56} /><div className="grow"><h2 className="clip">{a.user.first_name} {a.user.last_name}</h2><p className="muted small num">Oxirgi kirgan: {dateText(a.user.last_seen)}</p></div></div>
      <Segmented value={span} options={[["today", "Bugun"], ["week", "7 kun"], ["all", "Jami"]]} onChange={setSpan} />
      <div className="stats num">
        <Stat icon="sound" value={p.listens} label="Marta so‘z eshitgan" />
        {span === "today" ? <Stat icon="flame" value={p.days ? "Ha" : "Yo‘q"} label="Dars qilgan" /> : <Stat icon="flame" value={span === "week" ? `${p.days}/7` : p.days} label="Kun dars qilgan" />}
        <Stat icon="play" value={p.videos} label="Marta video ko‘rgan" />
        <Stat icon="mic" value={p.listenings} label="Marta listening" />
      </div>
      {p.seconds > 0 && <p className="muted small num" style={{ padding: "0 4px" }}>Video va listeningga ketgan vaqt: {timeText(p.seconds)}.</p>}
      <div className="duo">
        <section className="card col">
          <h2>Oxirgi 7 kun</h2>
          <div className="week days num">{a.days.map((d, i) => (
            <div key={d.day} className={`${d.listens ? "on" : ""}${i === 6 ? " today" : ""}${d.studied ? " did" : ""}`}><i style={{ "--h": d.listens / most, "--n": String(d.listens).length } as React.CSSProperties}>{d.listens}</i>{DAYS[new Date(d.day).getUTCDay()]}</div>))}</div>
          <p className="muted small">Ustunda: so‘z va iboralarni necha marta eshitgani. Yashil nuqta: shu kuni dars qilgan.</p>
        </section>
        <section className="card col small num">
          <h2>Nimani eshitgan</h2>
          {[["Har xil so‘z va iboralar", p.texts], ["Ustoz ovozi", p.teacher], ["Sun’iy ovoz", p.listens - p.teacher], ["O‘zi bosib eshitgan", p.listens - p.practice], ["Mashqda eshitgan", p.practice]].map(([name, n]) => <div className="row" key={name}><span className="grow">{name}</span><b>{n}</b></div>)}
          <p className="muted">Oxirigacha yangragan ovoz 1 marta hisoblanadi. {a.since ? `Hisob ${dayText(a.since)} kuni boshlangan.` : "Hisob endi boshlanadi."}</p>
        </section>
      </div>
      <h2 style={{ padding: "8px 4px 0" }}>Har bir dars bo‘yicha, jami</h2>
      {started.length > 0 && <div className="list cards">{started.map((l) => (
        <div className="item" key={l.id}><Star sealed={l.completed}>{l.arabic || "ض"}</Star>
          <span className="grow"><h3>{l.title}</h3>
            <span className="muted small num" style={{ display: "block" }}>{l.texts ? `${l.texts} ta ovozdan ${l.heard} tasini eshitgan, jami ${l.listens} marta` : "Bu darsda ovoz yo‘q"}</span>
            {l.media.map((m) => <span className="small num views" key={m.key}><Icon name={m.kind === "video" ? "play" : "sound"} size={16} /><span>{m.title}: {viewsText(m, m)}</span></span>)}
            <span className="wrap num" style={{ marginTop: 6 }}>
              {!l.viewed && <span className="tag">Dars oxirigacha o‘qilmagan</span>}
              {l.has_quiz && <span className={`tag${l.quiz_best === null ? "" : l.quiz_best >= 70 ? " jade" : " bad"}`}>{l.quiz_best === null ? "Test yechilmagan" : `Test ${l.quiz_best}%`}</span>}
              {l.homework_status === "accepted" && l.score !== null ? <span className="tag jade">Vazifa {l.score}/10</span> : l.homework_status ? homeworkTag[l.homework_status] : l.has_homework && <span className="tag">Vazifa topshirilmagan</span>}
            </span></span></div>))}</div>}
      {rest > 0 && <p className="muted small num" style={{ padding: "0 4px" }}>{started.length ? `Yana ${rest} ta dars hali boshlanmagan.` : `Hali birorta dars boshlamagan (${rest} ta dars bor).`}</p>}
    </>
  );
}
