"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { supports, tg } from "@/lib/telegram";
import type { LessonCard, SubmissionStatus } from "@/lib/types";
import { Certificates, Invite, Subscription } from "./Extras";
import { Icon, Lattice } from "./icons";
import { PracticeTiles } from "./Practice";
import { Ar, Avatar, dayText, Empty, FullscreenButton, homeworkTag, Loading, Mixed, Segmented, Star, useAction, useApp } from "./ui";

const DAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

export function HomeTab() {
  const { home, push, setTab } = useApp();
  const lessons = home.units.flatMap((u) => u.lessons);
  const current = lessons.find((l) => !l.completed && l.published);
  const today = (new Date(Date.now() + 5 * 3600e3).getUTCDay() + 6) % 7;
  const left = home.paid && home.user.role !== "admin" && home.user.paid_until ? (new Date(home.user.paid_until).getTime() - Date.now()) / 864e5 : Infinity;
  return (
    <>
      <div className="hero">
        <Lattice />
        <FullscreenButton />
        <span className="ar welcome" lang="ar" dir="rtl">أَهْلًا وَسَهْلًا</span>
        <h1 style={{ position: "relative" }}>Salom, {home.user.first_name}!</h1>
        <div className="hero-stats num">
          <span><Icon name="flame" size={20} />{home.user.streak} kun ketma-ket</span>
          <span><Icon name="star" size={20} />{home.user.xp} ball</span>
        </div>
      </div>

      <div className="home-side">
        {current ? (
          <section className="card col next">
            <div className="row">
              <Star size={72}>{current.arabic || "ض"}</Star>
              <div className="grow"><h2>{current.title}</h2><p className="muted small">{current.summary}</p></div>
            </div>
            <button className="btn" onClick={() => push({ name: "lesson", id: current.id })}>{current.locked ? "Obuna bilan ochish" : current.viewed ? "Davom etish" : "Darsni boshlash"}</button>
          </section>
        ) : (
          <section className="card row next">
            <Star size={64} sealed>✓</Star>
            <div className="grow"><h2>{lessons.length ? "Barcha darslar tugadi" : "Darslar tayyorlanmoqda"}</h2>
              <p className="muted small">{lessons.length ? "Yangi dars chiqquncha so‘zlarni takrorlab turing." : "Tez orada birinchi dars shu yerda paydo bo‘ladi."}</p></div>
          </section>
        )}

        {left <= 3 && (
          <button className="card row" onClick={() => push({ name: "pay" })}>
            <span className="tag gold"><Icon name="lock" size={20} /></span>
            <span className="grow"><h3>{left > 0 ? "Obunangiz tugayapti" : "Obunangiz tugadi"}</h3><span className="muted small">{dayText(home.user.paid_until!)}{left > 0 ? " gacha. Uzaytirib qo‘ying" : " da. Davom etish uchun uzaytiring"}</span></span>
            <Icon name="next" size={20} />
          </button>
        )}

        <section className="card week" aria-label="Shu haftadagi ballar">
          {DAYS.map((d, i) => (
            <div key={d} className={`${home.week[i] ? "on" : ""}${i === today ? " today" : ""}`}>{d}<i className="num">{home.week[i] || (i <= today ? "0" : "")}</i></div>
          ))}
        </section>

        {home.due > 0 && (
          <button className="card row" onClick={() => push({ name: "deck" })}>
            <span className="tag bad"><Icon name="cards" size={20} /></span>
            <span className="grow"><h3>{home.due} ta so‘zni takrorlash vaqti keldi</h3><span className="muted small">Bir necha daqiqa yetarli</span></span>
            <Icon name="next" size={20} />
          </button>
        )}
      </div>

      <div className="home-main">
        {home.units.map((u) => (
          <section className="col" key={u.id} style={{ gap: 10 }}>
            <div className="unit-head"><h2>{u.title}</h2>{u.arabic && <Ar size={22}>{u.arabic}</Ar>}<span className="grow" />
              {u.group && <span className="tag gold">{u.group}</span>}
              <span className="muted small num">{u.lessons.filter((l) => l.completed).length}/{u.lessons.length}</span></div>
            <div className="list cards">{u.lessons.map((l) => <LessonRow key={l.id} lesson={l} onClick={() => push({ name: "lesson", id: l.id })} />)}</div>
          </section>
        ))}
        {home.user.role === "admin" && <button className="btn soft phone" onClick={() => push({ name: "admin" })}><Icon name="settings" size={20} />Boshqaruv sahifasi</button>}
        {!home.units.length && <button className="btn soft" onClick={() => setTab("profile")}>Profilni ko‘rish</button>}
      </div>
    </>
  );
}

function LessonRow({ lesson: l, onClick }: { lesson: LessonCard; onClick(): void }) {
  return (
    <button className="item" onClick={onClick}>
      <Star sealed={l.completed}>{l.arabic || "ض"}</Star>
      <span className="grow">
        <h3>{l.title}</h3>
        <span className="muted small">
          {l.locked ? "Obuna bilan ochiladi" : !l.published ? "Qoralama, faqat sizga ko‘rinadi" : l.completed ? (l.quiz_best === null ? "Tugatildi" : `Tugatildi, test ${l.quiz_best}%`)
            : l.viewed && l.questions ? "Testni yechish qoldi" : [l.words && `${l.words} ta so‘z`, l.questions && `${l.questions} ta savol`].filter(Boolean).join(", ")}
        </span>
      </span>
      <Icon name={l.locked ? "lock" : "next"} size={18} />
    </button>
  );
}

export function WordsTab() {
  const { home, push } = useApp();
  const lessons = home.units.flatMap((u) => u.lessons).filter((l) => l.words > 0 && l.published);
  return (
    <>
      <h1>So‘zlar</h1>
      <section className="card col">
        <div className="row"><Star size={64} sealed={!home.due}>{home.due ? "ك" : "✓"}</Star>
          <div className="grow"><h2>{home.due ? `${home.due} ta so‘z kutmoqda` : "Bugungi takrorlash tugadi"}</h2>
            <p className="muted small">{home.due ? "Bilgan so‘zlaringiz kamroq, qiynalganlaringiz ko‘proq so‘raladi." : "Yangi dars o‘tsangiz, uning so‘zlari shu yerga qo‘shiladi."}</p></div></div>
        {home.due > 0 && <button className="btn" onClick={() => push({ name: "deck" })}>Takrorlashni boshlash</button>}
      </section>
      <h2 style={{ padding: "8px 4px 0" }}>Mashqlar</h2>
      <PracticeTiles />
      <h2 style={{ padding: "8px 4px 0" }}>Darslar bo‘yicha</h2>
      <div className="list cards">
        {lessons.map((l) => (
          <button key={l.id} className="item" onClick={() => push({ name: "deck", lesson: l.id })}>
            <Star>{l.arabic || "ض"}</Star>
            <span className="grow"><h3>{l.title}</h3><span className="muted small">{l.words} ta so‘z</span></span>
            <Icon name={l.locked ? "lock" : "next"} size={18} />
          </button>
        ))}
      </div>
    </>
  );
}

type HomeworkRow = { lesson_id: number; title: string; arabic: string; homework: string; viewed: boolean; status: SubmissionStatus | null; score: number | null; feedback: string };

export function HomeworkTab() {
  const { push } = useApp();
  const { data, error, reload } = useApi<HomeworkRow[]>("homework");
  if (!data) return <><h1>Vazifalar</h1><Loading error={error} retry={reload} /></>;
  const order = { revise: 0, none: 1, pending: 2, accepted: 3 };
  const rows = data.filter((r) => r.viewed || r.status).sort((a, b) => order[a.status ?? "none"] - order[b.status ?? "none"]);
  return (
    <>
      <h1>Vazifalar</h1>
      {!rows.length && <Empty glyph="ق" title="Hozircha vazifa yo‘q" text="Birinchi darsni tugating, uning vazifasi shu yerda chiqadi." />}
      {rows.length > 0 && <div className="list cards">
        {rows.map((r) => (
          <button key={r.lesson_id} className="item" onClick={() => push({ name: "lesson", id: r.lesson_id, tab: "homework" })}>
            <Star sealed={r.status === "accepted"}>{r.arabic || "ض"}</Star>
            <span className="grow">
              <h3>{r.title}</h3>
              <span className="muted small clip" style={{ display: "block" }}><Mixed>{r.status === "revise" ? r.feedback : r.homework}</Mixed></span>
              <span className="wrap" style={{ marginTop: 6 }}>
                {r.status ? homeworkTag[r.status] : <span className="tag">Topshirilmagan</span>}
                {r.score !== null && <span className="tag jade num">{r.score}/10</span>}
              </span>
            </span>
            <Icon name="next" size={18} />
          </button>
        ))}
      </div>}
    </>
  );
}

export type RankRow = { place: number; xp: number; first_name: string; last_name: string; photo_url: string | null; me: boolean };

export function RankTab() {
  const { home } = useApp();
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [scope, setScope] = useState<"group" | "all">(home.group && home.user.role !== "admin" ? "group" : "all");
  const { data, error, reload } = useApi<RankRow[]>(`leaderboard?period=${period}${scope === "group" ? "&group" : ""}`);
  const name = (r: RankRow) => `${r.first_name} ${r.last_name}`.trim();
  const podium = data && data.length >= 3 ? [data[1], data[0], data[2]] : [];
  return (
    <>
      <h1>Reyting</h1>
      <Segmented value={period} options={[["week", "Shu hafta"], ["all", "Umumiy"]]} onChange={setPeriod} />
      {home.group && home.user.role !== "admin" && <Segmented value={scope} options={[["group", home.group], ["all", "Hamma o‘quvchilar"]]} onChange={setScope} />}
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="١" title="Birinchi o‘rin bo‘sh" text={period === "week" ? "Bu hafta hali hech kim ball to‘plamadi. Dars, test va so‘zlar uchun ball beriladi." : "Hali hech kim ball to‘plamadi."} />}
      {podium.length > 0 && (
        <div className="podium">
          {podium.map((r, i) => (
            <div key={i} className={i === 1 ? "first" : ""}>
              <Avatar user={r} size={i === 1 ? 64 : 50} />
              <h3 className="clip">{r.first_name}</h3>
              <span className="muted small num">{r.place}-o‘rin</span><b className="num">{r.xp} ball</b>
            </div>
          ))}
        </div>
      )}
      {data && data.length > podium.length && (
        <div className="list">
          {data.slice(podium.length).map((r, i) => (
            <div key={i} className={`item${r.me ? " me" : ""}`}>
              <b className="num muted" style={{ minWidth: 24 }}>{r.place}</b><Avatar user={r} size={38} />
              <span className="grow clip">{name(r)}{r.me && " (siz)"}</span><b className="num">{r.xp}</b>
            </div>
          ))}
        </div>
      )}
      {home.user.role === "admin" && <p className="muted small">O‘qituvchilar reytingda ko‘rinmaydi.</p>}
    </>
  );
}

export function ProfileTab() {
  const { home: { user, units, group }, push, refresh } = useApp();
  const { busy, run } = useAction();
  const toggle = () => run(async () => {
    const notify = !user.notify;
    // Bot orqali emas, havola orqali kirganlarga bot yoza olishi uchun Telegram ruxsati kerak
    if (notify && supports("6.9")) await new Promise<void>((done) => tg()!.requestWriteAccess(() => done()));
    await api("me", { method: "PATCH", body: { notify } });
    await refresh();
  });
  const lessons = units.flatMap((u) => u.lessons).filter((l) => l.published);
  const done = lessons.filter((l) => l.completed);
  return (
    <>
      <div className="row"><Avatar user={user} size={68} />
        <div className="grow"><h1 className="clip">{`${user.first_name} ${user.last_name}`.trim()}</h1>
          {group && user.role !== "admin" && <span className="tag gold">{group}</span>}
          <p className="muted">{user.role === "admin" ? "O‘qituvchi" : user.username ? `@${user.username}` : "O‘quvchi"}</p></div></div>
      <Subscription />
      <div className="stats num">
        <div className="card"><b>{user.xp}</b><span className="muted small">Jami ball</span></div>
        <div className="card"><b>{done.length}/{lessons.length}</b><span className="muted small">Tugatilgan dars</span></div>
        <div className="card"><b>{user.streak}</b><span className="muted small">Ketma-ket kun</span></div>
        <div className="card"><b>{user.best_streak}</b><span className="muted small">Eng uzun ketma-ketlik</span></div>
      </div>
      <div className="duo">
        <section className="card col">
          <h2>Yulduzlar</h2>
          {done.length ? <div className="wrap">{done.map((l) => <Star key={l.id} sealed size={56}>{l.arabic || "ض"}</Star>)}</div>
            : <p className="muted small">Har bir tugatilgan dars uchun oltin hoshiyali yulduz olasiz. Birinchisini bugun oling.</p>}
        </section>
        <section className="card col small">
          <h2>Ball qanday to‘planadi?</h2>
          {[["Darsni ko‘rish", "10"], ["Testdagi har bir to‘g‘ri javob", "2"], ["So‘zni takrorlash", "1"], ["Mashqni tugatish (har turi kuniga bir marta)", "5"], ["Vazifa topshirish", "5"], ["Vazifa bahosi (10 gacha)", "2 barobar"], ["Taklif qilgan do‘stingiz birinchi darsini tugatsa", "50"]].map(([a, b]) =>
            <div className="row" key={a}><span className="grow">{a}</span><b className="num">{b}</b></div>)}
        </section>
      </div>
      <section className="card row"><span className="grow"><h3>Bot xabarlari</h3>
        <span className="muted small">{user.role === "admin" ? "O‘quvchi vazifa topshirganda xabar keladi" : "Yangi dars, yangi vazifa va so‘z takrorlash eslatmasi"}</span></span>
        <button className="switch" role="switch" aria-label="Bot xabarlari" aria-checked={user.notify} disabled={busy} onClick={toggle} /></section>
      <div className="duo"><Certificates /><Invite /></div>
      {user.role === "admin" && <button className="btn phone" onClick={() => push({ name: "admin" })}><Icon name="settings" size={20} />Boshqaruv sahifasi</button>}
    </>
  );
}
