"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { allowBot } from "@/lib/telegram";
import { savedTheme, saveTheme } from "@/lib/theme";
import type { LessonCard, SubmissionStatus } from "@/lib/types";
import { Certificates, Invite, Subscription } from "./Extras";
import { Icon } from "./icons";
import { PracticeTiles } from "./Practice";
import { Ar, Avatar, Banner, dayText, Empty, FullscreenButton, homeworkTag, Loading, Mixed, Segmented, Star, Stat, useAction, useApp } from "./ui";

const DAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

export function HomeTab() {
  const { home, push, setTab } = useApp();
  const lessons = home.units.flatMap((u) => u.lessons);
  const current = lessons.find((l) => !l.completed && l.published);
  const today = (new Date(Date.now() + 5 * 3600e3).getUTCDay() + 6) % 7;
  const left = home.paid && home.user.role !== "admin" && home.user.paid_until ? (new Date(home.user.paid_until).getTime() - Date.now()) / 864e5 : Infinity;
  return (
    <>
      <header className="greet">
        <Avatar user={home.user} size={56} />
        <div className="grow"><h1 className="clip">Salom, {home.user.first_name}!</h1><p className="muted small num">{lessons.length} ta darsdan {lessons.filter((l) => l.completed).length} tasi tugadi</p></div>
        <FullscreenButton />
      </header>
      {current ? (
        <Banner arabic="أَهْلًا وَسَهْلًا" title={current.title} text={<Mixed>{current.summary}</Mixed>} scene="lesson" glyph={current.arabic || "ض"}>
          <button className="btn go" onClick={() => push({ name: "lesson", id: current.id })}>{current.locked ? "Obuna bilan ochish" : current.viewed ? "Davom etish" : "Darsni boshlash"}<Icon name="arrow" size={22} /></button>
        </Banner>
      ) : (
        <Banner arabic="أَهْلًا وَسَهْلًا" title={lessons.length ? "Barcha darslar tugadi" : "Darslar tayyorlanmoqda"} scene="lesson" glyph={lessons.length ? "✓" : "ض"}
          text={lessons.length ? "Yangi dars chiqquncha so‘zlarni takrorlab turing." : "Tez orada birinchi dars shu yerda paydo bo‘ladi."} />
      )}

      <div className="home-side">
        <div className="stats num"><Stat icon="star" value={home.user.xp} label="Jami ball" /><Stat icon="flame" value={home.user.streak} label="Ketma-ket kun" /></div>

        {left <= 3 && (
          <button className="card row" onClick={() => push({ name: "pay" })}>
            <span className="tag gold"><Icon name="lock" size={20} /></span>
            <span className="grow"><h3>{left > 0 ? "Obunangiz tugayapti" : "Obunangiz tugadi"}</h3><span className="muted small">{dayText(home.user.paid_until!)}{left > 0 ? " gacha. Uzaytirib qo‘ying" : " da. Davom etish uchun uzaytiring"}</span></span>
            <Icon name="next" size={20} />
          </button>
        )}

        <section className="card col" aria-label="Shu haftadagi ballar">
          <div className="row"><h2 className="grow">Shu hafta</h2><b className="num">{home.week.reduce((a, b) => a + b, 0)} ball</b></div>
          <div className="week num">
            {DAYS.map((d, i) => (
              <div key={d} className={`${home.week[i] ? "on" : ""}${i === today ? " today" : ""}`}><i style={{ "--h": (home.week[i] || 0) / Math.max(...home.week, 1), "--n": String(home.week[i] || 0).length } as React.CSSProperties}>{home.week[i] || (i <= today ? "0" : "")}</i>{d}</div>
            ))}
          </div>
        </section>

        {home.answer && (
          <button className="card row" onClick={() => push({ name: "lesson", id: home.answer!.lesson_id, tab: "ask" })}>
            <span className="tag jade"><Icon name="chat" size={20} /></span>
            <span className="grow"><h3>Savolingizga javob keldi</h3><span className="muted small">{home.answer.title}</span></span>
            <Icon name="next" size={20} />
          </button>
        )}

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
              {u.group && <span className="tag gold group">{u.group}</span>}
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
      <Banner tone="gold" scene="cards" title="So‘zlar" text={<><b>{home.due ? `${home.due} ta so‘z kutmoqda` : "Bugungi takrorlash tugadi"}</b><br />{home.due ? "Qiynalganlaringiz ko‘proq so‘raladi." : "Yangi dars o‘tsangiz, uning so‘zlari shu yerga qo‘shiladi."}</>}>
        {home.due > 0 && <button className="btn go" onClick={() => push({ name: "deck" })}>Takrorlashni boshlash<Icon name="arrow" size={22} /></button>}
      </Banner>
      {home.mistakes > 0 && (
        <button className="card row" onClick={() => push({ name: "mistakes" })}>
          <span className="tag bad"><Icon name="retry" size={20} /></span>
          <span className="grow"><h3>Xatolarim</h3><span className="muted small">Testlarda adashgan {home.mistakes} ta savolingizni qayta yeching</span></span>
          <Icon name="next" size={20} />
        </button>
      )}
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

type HomeworkRow = { lesson_id: number; title: string; arabic: string; homework: string; viewed: boolean; status: SubmissionStatus | null; score: number | null; feedback: string; voice: boolean };

export function HomeworkTab() {
  const { push } = useApp();
  const { data, error, reload } = useApi<HomeworkRow[]>("homework");
  if (!data) return <><h1>Vazifalar</h1><Loading error={error} retry={reload} /></>;
  const order = { revise: 0, none: 1, pending: 2, accepted: 3 };
  const rows = data.filter((r) => r.viewed || r.status).sort((a, b) => order[a.status ?? "none"] - order[b.status ?? "none"]);
  const left = rows.filter((r) => !r.status || r.status === "revise").length;
  return (
    <>
      <Banner tone="jade" scene="pen" title="Vazifalar" text={left ? `${left} ta vazifa sizni kutmoqda` : rows.length ? "Hammasini topshirgansiz" : "Yozing, rasmga oling va yuboring"} />
      {!rows.length && <Empty glyph="ق" title="Hozircha vazifa yo‘q" text="Birinchi darsni tugating, uning vazifasi shu yerda chiqadi." />}
      {rows.length > 0 && <div className="list cards">
        {rows.map((r) => (
          <button key={r.lesson_id} className="item" onClick={() => push({ name: "lesson", id: r.lesson_id, tab: "homework" })}>
            <Star sealed={r.status === "accepted"}>{r.arabic || "ض"}</Star>
            <span className="grow">
              <h3>{r.title}</h3>
              <span className="muted small clip" style={{ display: "block" }}><Mixed>{r.status === "revise" ? r.feedback || "O‘qituvchi ovozli izoh qoldirdi" : r.homework}</Mixed></span>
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
  const mine = data?.find((r) => r.me);
  const podium = data?.slice(0, 3) ?? [];
  return (
    <>
      <Banner scene="cup" title="Reyting" text={mine ? `Siz ${mine.place}-o‘rindasiz` : "Ball to‘plang va yuqoriga chiqing"} />
      <Segmented value={period} options={[["week", "Shu hafta"], ["all", "Umumiy"]]} onChange={setPeriod} />
      {home.group && home.user.role !== "admin" && <Segmented value={scope} options={[["group", home.group], ["all", "Hamma o‘quvchilar"]]} onChange={setScope} />}
      {!data && <Loading error={error} retry={reload} />}
      {data && !data.length && <Empty glyph="١" title="Birinchi o‘rin bo‘sh" text={period === "week" ? "Bu hafta hali hech kim ball to‘plamadi. Dars, test va so‘zlar uchun ball beriladi." : "Hali hech kim ball to‘plamadi."} />}
      {podium.length > 0 && (
        <div className="podium">
          {podium.map((r, i) => (
            <div key={i}>
              <Avatar user={r} size={i ? 50 : 64} />
              <h3 className="clip">{r.first_name}</h3>
              <i className="bar" style={{ "--h": r.xp / Math.max(podium[0].xp, 1), "--n": String(r.xp).length } as React.CSSProperties}><b className="num">{r.xp}</b>ball</i>
              <span className={`small num${r.me ? " mine" : ""}`}>{r.place}-o‘rin{r.me && " (siz)"}</span>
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
  const [theme, setTheme] = useState(savedTheme);
  const toggle = () => run(async () => {
    const notify = !user.notify;
    if (notify) await allowBot();
    await api("me", { method: "PATCH", body: { notify } });
    await refresh();
  });
  const lessons = units.flatMap((u) => u.lessons).filter((l) => l.published);
  const done = lessons.filter((l) => l.completed);
  return (
    <>
      <div className="row"><Avatar user={user} size={68} />
        <div className="grow"><h1 className="clip">{`${user.first_name} ${user.last_name}`.trim()}</h1>
          {group && user.role !== "admin" && <span className="tag gold group">{group}</span>}
          <p className="muted">{user.role === "admin" ? "O‘qituvchi" : user.username ? `@${user.username}` : "O‘quvchi"}</p></div></div>
      <Subscription />
      <div className="stats num">
        <Stat icon="star" value={user.xp} label="Jami ball" />
        <Stat icon="book" value={`${done.length}/${lessons.length}`} label="Tugatilgan dars" />
        <Stat icon="flame" value={user.streak} label="Ketma-ket kun" />
        <Stat icon="trophy" value={user.best_streak} label="Rekord, kun" />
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
        <span className="muted small">{user.role === "admin" ? "O‘quvchi vazifa topshirsa yoki savol bersa, xabar keladi" : "Yangi dars, yangi vazifa va so‘z takrorlash eslatmasi"}</span></span>
        <button className="switch" role="switch" aria-label="Bot xabarlari" aria-checked={user.notify} disabled={busy} onClick={toggle} /></section>
      <section className="card col theme"><span><h3>Ko‘rinish</h3>
        <span className="muted small">{theme === "auto" ? "Telegram tungi rejimda bo‘lsa, ilova ham tungi bo‘ladi" : theme === "dark" ? "Ilova doim tungi ko‘rinishda ochiladi" : "Ilova doim yorug‘ ko‘rinishda ochiladi"}</span></span>
        <Segmented value={theme} options={[["light", "Yorug‘"], ["dark", "Tungi"], ["auto", "Telegram’dagidek"]]} onChange={(v) => { setTheme(v); saveTheme(v); }} /></section>
      <div className="duo"><Certificates /><Invite /></div>
      {user.role === "admin" && <button className="btn phone" onClick={() => push({ name: "admin" })}><Icon name="settings" size={20} />Boshqaruv sahifasi</button>}
    </>
  );
}
