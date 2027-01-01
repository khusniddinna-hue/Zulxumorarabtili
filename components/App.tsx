"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api, useApi } from "@/lib/client";
import { haptic, inviteCode, openFullscreen, supports, tg } from "@/lib/telegram";
import { markWeak, watchMouse } from "@/lib/motion";
import { applyTheme } from "@/lib/theme";
import type { Home } from "@/lib/types";
import { APP_GLYPH, APP_NAME } from "@/lib/brand";
import Admin from "./Admin";
import { GroupScreen } from "./AdminGroups";
import Deck from "./Deck";
import Editor from "./Editor";
import Gate from "./Gate";
import { Icon, Lattice, type IconName } from "./icons";
import LessonScreen from "./Lesson";
import Mistakes, { HardQuestions } from "./Mistakes";
import Pay from "./Pay";
import Practice from "./Practice";
import Quiz from "./Quiz";
import StudentScreen from "./Student";
import Splash from "./Splash";
import { HomeTab, HomeworkTab, ProfileTab, RankTab, WordsTab } from "./tabs";
import Voice from "./Voice";
import Watch from "./Watch";
import { AppContext, FullscreenButton, Loading, Star, type Route, type Tab } from "./ui";

const TABS: [Tab, IconName, string][] = [
  ["home", "book", "Darslar"], ["words", "cards", "So‘zlar"], ["homework", "pen", "Vazifalar"], ["rank", "trophy", "Reyting"], ["profile", "user", "Profil"],
];

/** Bot xabaridagi tugma ilovani kerakli sahifada ochadi: /?open=lesson-12 */
function startRoute(): Route[] {
  const [page, id] = (new URLSearchParams(window.location.search).get("open") ?? "").split("-");
  if (page === "review") return [{ name: "deck" }];
  if (page === "homework" && !id) return [{ name: "admin", tab: "homework" }];
  if (page === "questions") return [{ name: "admin", tab: "asks", ask: Number(id) || undefined }];
  if (page === "ask" && Number(id)) return [{ name: "lesson", id: Number(id), tab: "ask" }];
  if (page === "payments") return [{ name: "admin", tab: "pay" }];
  if (page === "pay") return [{ name: "pay" }];
  if ((page === "lesson" || page === "homework") && Number(id)) return [{ name: "lesson", id: Number(id), tab: page === "homework" ? "homework" : undefined }];
  return [];
}

export default function App() {
  return <><Splash /><Inside /></>;
}

function Inside() {
  const [inside, setInside] = useState<boolean | null>(null);
  useEffect(markWeak, []);
  useEffect(watchMouse, []);
  useEffect(() => {
    const app = tg();
    setInside(!!app?.initData);
    if (!app) return;
    applyTheme();
    app.onEvent("themeChanged", applyTheme);
    app.ready();
    app.expand();
    if (supports("7.7")) app.disableVerticalSwipes();
    const stop = openFullscreen();
    return () => { stop(); app.offEvent("themeChanged", applyTheme); };
  }, []);

  if (inside === null) return <main className="screen"><Loading /></main>;
  if (!inside) return (
    <main className="screen"><div className="empty">
      <Star size={104} sealed>{APP_GLYPH}</Star><h1>{APP_NAME}</h1>
      <p>Bu ilova Telegram ichida ishlaydi. Uni Telegramdagi bot orqali oching.</p>
    </div></main>
  );
  return <Shell />;
}

function Shell() {
  const { data: home, error, entry, reload } = useApi<Home>("home");
  const [tab, setTabState] = useState<Tab>("home");
  const [stack, setStack] = useState<Route[]>(startRoute);
  const [message, setMessage] = useState("");
  const guardRef = useRef<(() => Promise<boolean>) | null>(null);
  const scroll = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const pop = useCallback(async () => {
    if (guardRef.current && !(await guardRef.current())) return;
    guardRef.current = null;
    setStack((s) => s.slice(0, -1));
    const y = scroll.current.pop() ?? 0;
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
  }, []);
  const actions = useMemo(() => ({
    pop, refresh: reload,
    push(r: Route) { scroll.current.push(window.scrollY); setStack((s) => [...s, r]); window.scrollTo(0, 0); },
    setTab(t: Tab) { haptic.tap(); setTabState(t); setStack([]); scroll.current = []; window.scrollTo(0, 0); },
    toast(text: string) { setMessage(text); clearTimeout(timer.current); timer.current = setTimeout(() => setMessage(""), 3200); },
    guard(fn: (() => Promise<boolean>) | null) { guardRef.current = fn; },
  }), [pop, reload]);

  // Ilova ochilgandagi birinchi sahifa animatsiyasiz, darhol chiqadi (app/motion.css: data-first). Boshqa sahifaga o‘tilgach, animatsiya qaytadi.
  const [first, setFirst] = useState(true);
  const opened = useRef(stack.at(-1));
  useLayoutEffect(() => { if (tab !== "home" || stack.at(-1) !== opened.current) setFirst(false); }, [tab, stack]);

  useEffect(() => {
    if (!supports("6.1")) return;
    const back = tg()!.BackButton;
    back.onClick(pop);
    return () => back.offClick(pop);
  }, [pop]);
  useEffect(() => {
    if (supports("6.1")) tg()!.BackButton[stack.length && !entry ? "show" : "hide"]();
    if (!stack.length) reload();
  }, [stack.length, entry, reload]);

  useEffect(() => {
    window.addEventListener("entry", reload);
    return () => window.removeEventListener("entry", reload);
  }, [reload]);

  // Do‘st yoki guruh havolasi bilan kirgan bo‘lsa (?invite=KOD), bir marta serverga aytiladi.
  const ready = !!home;
  useEffect(() => {
    if (!ready) return;
    const code = inviteCode();
    if (!code || sessionStorage.getItem("invite") === code) return;
    sessionStorage.setItem("invite", code);
    api<{ message: string }>("invite", { body: { code } }).then((r) => { if (r.message) { actions.toast(r.message); reload(); } }, (e) => actions.toast(e.message));
  }, [ready, actions, reload]);

  if (entry) return <Gate entry={entry} reload={reload} />;
  if (!home) return <div className="shell"><main className="screen"><Loading error={error} retry={reload} /></main></div>;
  // Obunasiz yopiq dars o‘rniga to‘lov sahifasi ochiladi (bot xabaridagi tugma bilan kirganda ham).
  const isLocked = (r: Route) => {
    const id = r.name === "lesson" ? r.id : "lesson" in r ? r.lesson : undefined;
    return home.units.some((u) => u.lessons.some((l) => l.id === id && l.locked));
  };
  const top = stack.at(-1);
  const route: Route | undefined = top && isLocked(top) ? { name: "pay" } : top;
  const inAdmin = stack.some((r) => ["admin", "edit", "voice", "group", "student", "hard", "watch"].includes(r.name));
  // Kompyuterda menyu ichki sahifalarda ham ko‘rinadi: saqlanmagan o‘zgarish bo‘lsa, avval so‘raladi.
  const leave = async (then: () => void) => {
    if (guardRef.current && !(await guardRef.current())) return;
    guardRef.current = null;
    then();
  };
  const pendingFixes = home.units.flatMap((u) => u.lessons).filter((l) => l.homework_status === "revise").length;

  return (
    <AppContext value={{ home, ...actions }}><div className="shell" data-first={first || undefined}>
      {route ? (
        <main className={`screen sub r-${route.name === "voice" && route.lesson ? "say" : route.name}`} key={stack.length + JSON.stringify({ ...route, tab: "" })}>
          {route.name === "lesson" && <LessonScreen id={route.id} initial={route.tab} onPart={(p) => { route.tab = p; /* mashqdan qaytganda shu bo‘lim ochiladi */ }} />}
          {route.name === "deck" && <Deck lesson={route.lesson} />}
          {route.name === "quiz" && <Quiz lesson={route.lesson} />}
          {route.name === "practice" && <Practice kind={route.kind} lesson={route.lesson} word={route.word} />}
          {route.name === "admin" && <Admin initial={route.tab} ask={route.ask} />}
          {route.name === "mistakes" && <Mistakes />}
          {route.name === "hard" && <HardQuestions />}
          {route.name === "watch" && <Watch lesson={route.lesson} />}
          {route.name === "group" && <GroupScreen id={route.id} />}
          {route.name === "student" && <StudentScreen id={route.id} />}
          {route.name === "pay" && <Pay />}
          {route.name === "voice" && <Voice pick={route.lesson} />}
          {route.name === "edit" && <Editor lesson={route.lesson} />}
        </main>
      ) : (
        <main className={`screen t-${tab}`}>
          {tab === "home" && <HomeTab />}
          {tab === "words" && <WordsTab />}
          {tab === "homework" && <HomeworkTab />}
          {tab === "rank" && <RankTab />}
          {tab === "profile" && <ProfileTab />}
        </main>
      )}
      <nav className={`tabs${route ? " sub" : ""}`}>
        <Lattice className="desk" />
        <div className="brand desk"><Star size={46} sealed>{APP_GLYPH}</Star><b>{APP_NAME}</b></div>
        <div className="tab-list" style={{ "--i": TABS.findIndex(([id]) => id === tab) } as React.CSSProperties}>
          {TABS.map(([id, icon, label]) => {
            const count = id === "words" ? home.due : id === "homework" ? pendingFixes : 0;
            return (
              <button key={id} aria-current={tab === id && !inAdmin ? "page" : undefined} onClick={() => leave(() => actions.setTab(id))}>
                <Icon name={icon} />{label}{count > 0 && <span className="badge">{Math.min(count, 99)}</span>}
              </button>
            );
          })}
          {home.user.role === "admin" && <button className="desk" aria-current={inAdmin ? "page" : undefined}
            onClick={() => route?.name !== "admin" && leave(() => { setStack([{ name: "admin" }]); scroll.current = [0]; window.scrollTo(0, 0); })}><Icon name="settings" />Boshqaruv</button>}
        </div>
        <div className="side-foot desk"><span><Icon name="flame" size={18} />{home.user.streak} kun</span><span><Icon name="star" size={18} />{home.user.xp} ball</span><FullscreenButton /></div>
      </nav>
      {message && <div className="toast" role="status">{message}</div>}
    </div></AppContext>
  );
}
