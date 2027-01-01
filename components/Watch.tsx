"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import type { LessonMedia, Views, WatchDetail, WatchLesson } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar, dayText, Empty, Header, Loading, Segmented, Star, useApp } from "./ui";

export function timeText(seconds: number) {
  const m = Math.round(seconds / 60), h = Math.floor(m / 60);
  return m < 1 ? "1 daqiqadan kam" : h ? `${h} soat${m % 60 ? ` ${m % 60} daqiqa` : ""}` : `${m} daqiqa`;
}

/** "3 marta ko‘rgan, 1 tasi oxirigacha, jami 24 daqiqa" */
export function viewsText(m: LessonMedia, v?: Views) {
  const [done, not] = m.kind === "video" ? ["ko‘rgan", "ko‘rmagan"] : ["eshitgan", "eshitmagan"];
  if (!v?.plays) return v?.seconds ? "boshlab, darhol to‘xtatgan" : `hali ${not}`;
  if (m.opens) return `${v.plays} marta ochgan`;
  return `${v.plays} marta ${done}, ${v.full ? `${v.full} tasi oxirigacha` : "oxirigacha emas"}, jami ${timeText(v.seconds)}`;
}

/** O‘qituvchi uchun: darsdagi video va listeningni kim necha marta ko‘rgani. */
export default function Watch({ lesson }: { lesson?: number }) {
  return lesson ? <One id={lesson} /> : <All />;
}

function All() {
  const { push } = useApp();
  const { data, error, reload } = useApi<WatchLesson[]>("admin/watch");
  return (
    <>
      <Header title="Video va listening hisobi" />
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="س" title="Hali video ham, listening ham yo‘q" text="Darsni tahrirlash sahifasida video havolasi yoki listening qo‘shing. Shundan keyin kim necha marta ko‘rgani shu yerda chiqadi." />}
      {!!data?.length && <div className="list cards">{data.map((l) => (
        <button className="item" key={l.id} onClick={() => push({ name: "watch", lesson: l.id })}><Star size={48}>{l.arabic || "ض"}</Star>
          <span className="grow"><h3>{l.title}</h3>{l.media.map((m) => (
            <span className="small num views" key={m.key}><Icon name={m.kind === "video" ? "play" : "sound"} size={16} /><span>{m.title}: {l.students} o‘quvchidan {m.seen} tasi {m.opens ? "ochgan" : m.kind === "video" ? "ko‘rgan" : "eshitgan"}</span></span>))}</span>
          <Icon name="next" size={18} /></button>))}</div>}
    </>
  );
}

function One({ id }: { id: number }) {
  const { push } = useApp();
  const { data, error, reload } = useApi<WatchDetail>(`admin/watch/${id}`);
  const [part, setPart] = useState<"all" | "none">("all");
  if (!data) return <><Header title="" /><Loading error={error} retry={reload} /></>;
  const plays = (s: WatchDetail["students"][number]) => data.media.reduce((n, m) => n + (s.views[m.key]?.plays ?? 0), 0);
  const missed = data.students.filter((s) => data.media.some((m) => !s.views[m.key]?.plays));
  const list = part === "none" ? missed : data.students.toSorted((a, b) => plays(b) - plays(a));
  return (
    <>
      <Header title={data.title} />
      <Segmented value={part} options={[["all", "Hamma o‘quvchilar"], ["none", `Ko‘rmaganlar: ${missed.length}`]]} onChange={setPart} />
      {part === "none" && <p className="muted small" style={{ padding: "0 4px" }}>Bu yerda darsdagi video yoki listeningdan kamida bittasini hali qo‘ymaganlar.</p>}
      {!list.length && <Empty glyph="✓" title={part === "none" ? "Hamma ko‘rib bo‘lgan" : "Hali o‘quvchi yo‘q"} text={part === "none" ? "Har bir o‘quvchi video va listeningni kamida bir marta qo‘ygan." : "O‘quvchilar qo‘shilgach, shu yerda ko‘rinadi."} />}
      {list.length > 0 && <div className="list cards">{list.map((s) => {
        const last = data.media.map((m) => s.views[m.key]?.last ?? "").sort().at(-1);
        return (
          <button className="item" key={s.id} onClick={() => push({ name: "student", id: s.id })}><Avatar user={s} />
            <span className="grow"><h3 className="clip">{s.first_name} {s.last_name}</h3>
              {(s.group || last) && <span className="muted small num" style={{ display: "block" }}>{[s.group, last && `oxirgi marta ${dayText(last)}`].filter(Boolean).join(", ")}</span>}
              {data.media.map((m) => <span className={`small num views${s.views[m.key]?.plays ? "" : " none"}`} key={m.key}><Icon name={m.kind === "video" ? "play" : "sound"} size={16} /><span>{m.title}: {viewsText(m, s.views[m.key])}</span></span>)}</span>
            <Icon name="next" size={18} /></button>);
      })}</div>}
      <p className="muted small" style={{ padding: "0 4px" }}>10 soniyadan ko‘p qo‘yilgani 1 marta hisoblanadi. "Oxirigacha": kamida 90 foizi o‘ynagan, oldinga surib yuborilgan joyi kirmaydi. Google Drive va boshqa saytlarda faqat ochilgani sanaladi.</p>
    </>
  );
}
