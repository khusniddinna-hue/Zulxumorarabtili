"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApi } from "@/lib/client";
import { haptic, supports, tg } from "@/lib/telegram";
import type { Home } from "@/lib/types";
import { APP_GLYPH, APP_NAME } from "@/lib/brand";
import Admin from "./Admin";
import Deck from "./Deck";
import Editor from "./Editor";
import { Icon, type IconName } from "./icons";
import LessonScreen from "./Lesson";
import Quiz from "./Quiz";
import { HomeTab, HomeworkTab, ProfileTab, RankTab, WordsTab } from "./tabs";
import { AppContext, FullscreenButton, Loading, Star, type Route, type Tab } from "./ui";

const TABS: [Tab, IconName, string][] = [
  ["home", "book", "Darslar"], ["words", "cards", "So‘zlar"], ["homework", "pen", "Vazifalar"], ["rank", "trophy", "Reyting"], ["profile", "user", "Profil"],
];

export default function App() {
  const [inside, setInside] = useState<boolean | null>(null);
  useEffect(() => {
    const app = tg();
    setInside(!!app?.initData);
    if (!app) return;
    const theme = () => {
      document.documentElement.dataset.theme = app.colorScheme;
      const bg = app.colorScheme === "dark" ? "#0e1420" : "#eff2f6";
      if (supports("6.1")) { app.setHeaderColor(bg); app.setBackgroundColor(bg); }
    };
    theme();
    app.onEvent("themeChanged", theme);
    app.ready();
    app.expand();
    if (supports("7.7")) app.disableVerticalSwipes();
    return () => app.offEvent("themeChanged", theme);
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

/** Bot xabaridagi tugma kerakli sahifani ochadi: ?open=lesson-5, ?open=homework-5 yoki ?open=homework (o‘qituvchi). */
function startRoute(): Route[] {
  const [name, id] = (new URLSearchParams(window.location.search).get("open") ?? "").split("-");
  if (name === "homework" && !id) return [{ name: "admin", tab: "homework" }];
  if ((name === "lesson" || name === "homework") && Number(id)) return [{ name: "lesson", id: Number(id), tab: name === "homework" ? "homework" : undefined }];
  return [];
}

function Shell() {
  const { data: home, error, reload } = useApi<Home>("home");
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

  useEffect(() => {
    if (!supports("6.1")) return;
    const back = tg()!.BackButton;
    back.onClick(pop);
    return () => back.offClick(pop);
  }, [pop]);
  useEffect(() => {
    if (supports("6.1")) tg()!.BackButton[stack.length ? "show" : "hide"]();
    if (!stack.length) reload();
  }, [stack.length, reload]);

  if (!home) return <div className="shell"><main className="screen"><Loading error={error} retry={reload} /></main></div>;
  const route = stack.at(-1);
  // Kompyuterda menyu ichki sahifalarda ham ko‘rinadi: saqlanmagan o‘zgarish bo‘lsa, avval so‘raladi.
  const leave = async (then: () => void) => {
    if (guardRef.current && !(await guardRef.current())) return;
    guardRef.current = null;
    then();
  };
  const pendingFixes = home.units.flatMap((u) => u.lessons).filter((l) => l.homework_status === "revise").length;

  return (
    <AppContext value={{ home, ...actions }}><div className="shell">
      {route ? (
        <main className={`screen sub r-${route.name}`} key={stack.length + JSON.stringify(route)}>
          {route.name === "lesson" && <LessonScreen id={route.id} initial={route.tab} />}
          {route.name === "deck" && <Deck lesson={route.lesson} />}
          {route.name === "quiz" && <Quiz lesson={route.lesson} />}
          {route.name === "admin" && <Admin initial={route.tab} />}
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
        <div className="brand desk"><Star size={46} sealed>{APP_GLYPH}</Star><b>{APP_NAME}</b></div>
        <div className="tab-list">
          {TABS.map(([id, icon, label]) => {
            const count = id === "words" ? home.due : id === "homework" ? pendingFixes : 0;
            return (
              <button key={id} aria-current={tab === id && route?.name !== "admin" && route?.name !== "edit" ? "page" : undefined} onClick={() => leave(() => actions.setTab(id))}>
                <Icon name={icon} />{label}{count > 0 && <span className="badge">{Math.min(count, 99)}</span>}
              </button>
            );
          })}
          {home.user.role === "admin" && <button className="desk" aria-current={route?.name === "admin" || route?.name === "edit" ? "page" : undefined}
            onClick={() => route?.name !== "admin" && leave(() => { setStack([{ name: "admin" }]); scroll.current = [0]; window.scrollTo(0, 0); })}><Icon name="settings" />Boshqaruv</button>}
        </div>
        <div className="side-foot desk"><span><Icon name="flame" size={18} />{home.user.streak} kun</span><span><Icon name="star" size={18} />{home.user.xp} ball</span><FullscreenButton /></div>
      </nav>
      {message && <div className="toast" role="status">{message}</div>}
    </div></AppContext>
  );
}
