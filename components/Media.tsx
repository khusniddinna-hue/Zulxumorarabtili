"use client";
import { useEffect, useMemo, useRef } from "react";
import { mediaSource } from "@/lib/media";
import { hush } from "@/lib/speech";
import { tg } from "@/lib/telegram";
import type { Listening } from "@/lib/types";
import { sendWatched, tracker, type Tracker } from "@/lib/watch";
import { Icon } from "./icons";
import { Playback } from "./ui";

/** Bir vaqtda faqat bitta ovoz yangrasin. */
function quiet(except?: EventTarget) {
  hush();
  document.querySelectorAll<HTMLMediaElement>("audio, video").forEach((el) => { if (el !== except) el.pause(); });
}

/** Dars videosi yoki listening. Ijrosi sanaladi (lib/watch.ts); `listening` berilmasa, bu dars videosi. */
export function Media({ url, title, lesson, listening = 0 }: { url: string; title: string; lesson: number; listening?: number }) {
  const { kind, src } = mediaSource(url);
  const bare = kind === "audio" ? src.split("?")[0] : src; // fayl havolasining imzosi yangilanib turadi
  const track = useMemo(() => tracker(lesson, listening, bare), [lesson, listening, bare]);
  useEffect(() => () => { sendWatched(); }, [track]);
  if (kind === "youtube") return <YouTube key={src} id={src} title={title} track={track} />;
  if (kind === "frame") return <Frame src={src} title={title} track={track} />;
  if (kind === "link") return <button className="btn soft" onClick={() => { track.opened(); tg()?.openLink(src); }}><Icon name="play" size={20} />{listening ? "Listeningni ochish" : "Video darsni ochish"}</button>;
  const tick = (e: React.SyntheticEvent<HTMLMediaElement>) => track.tick(e.currentTarget.currentTime, e.currentTarget.duration);
  const on = {
    onPlay: (e: React.SyntheticEvent<HTMLMediaElement>) => { quiet(e.currentTarget); track.rest(); tick(e); },
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => { if (!e.currentTarget.paused && !e.currentTarget.seeking) tick(e); },
    onSeeking: track.rest, onPause: (e: React.SyntheticEvent<HTMLMediaElement>) => { if (!e.currentTarget.seeking) tick(e); track.rest(); },
  };
  return kind === "audio" ? <Playback key={bare} src={src} label={title} {...on} /> : <video className="video" src={src} controls playsInline preload="metadata" {...on} />;
}

const ALLOW = { allow: "accelerometer; encrypted-media; picture-in-picture; fullscreen", allowFullScreen: true, referrerPolicy: "strict-origin-when-cross-origin" } as const;

/** Boshqa sayt oynasi ichini ko‘rib bo‘lmaydi, lekin o‘quvchi uni bosgani bilinadi: shu bir marta "ochgan" bo‘lib sanaladi. */
function onTouch(frame: HTMLIFrameElement, then: () => void) {
  const check = () => setTimeout(() => { if (document.activeElement === frame) { stop(); then(); } });
  const stop = () => window.removeEventListener("blur", check);
  window.addEventListener("blur", check);
  return stop;
}

function Frame({ src, title, track }: { src: string; title: string; track: Tracker }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => onTouch(ref.current!, track.opened), [track]);
  return <iframe ref={ref} className="video" src={src} title={title} {...ALLOW} />;
}

type Player = { getCurrentTime(): number; getDuration(): number };
type Api = { Player: new (el: HTMLIFrameElement, o: { host: string; events: { onStateChange(e: { data: number; target: Player }): void } }) => Player };
const HOST = "https://www.youtube-nocookie.com", PLAYING = 1;
let loading: Promise<Api> | undefined;

/** YouTube’ning rasmiy boshqaruv dasturi: developers.google.com/youtube/iframe_api_reference */
const youtube = () => loading ??= new Promise<Api>((done, fail) => {
  const w = window as unknown as { YT?: Api; onYouTubeIframeAPIReady?: () => void };
  w.onYouTubeIframeAPIReady = () => done(w.YT!);
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  script.onerror = () => { script.remove(); loading = undefined; fail(new Error("YouTube API")); };
  document.head.append(script);
});

function YouTube({ id, title, track }: { id: string; title: string; track: Tracker }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const frame = ref.current!;
    let gone = false, timer: ReturnType<typeof setInterval> | undefined, stop = () => {};
    youtube().then(({ Player }) => {
      if (gone) return;
      new Player(frame, { host: HOST, events: { onStateChange({ data, target }) {
        if (gone) return;
        const tick = () => track.tick(target.getCurrentTime(), target.getDuration());
        if (timer) tick();
        clearInterval(timer);
        timer = undefined;
        if (data !== PLAYING) return track.rest();
        quiet();
        track.rest(); tick();
        timer = setInterval(tick, 1000);
      } } });
    }, () => { if (!gone) stop = onTouch(frame, track.opened); });
    return () => { gone = true; clearInterval(timer); stop(); };
  }, [track]);
  return <iframe ref={ref} className="video" title={title} {...ALLOW}
    src={`${HOST}/embed/${id}?rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} />;
}

/** Dars sahifasidagi listeninglar. */
export function Listenings({ lesson, items }: { lesson: number; items: Listening[] }) {
  return (
    <section className="col" style={{ gap: 8 }}><h2>Listening</h2>
      {items.map((x) => <div className="card col listening" key={x.id}><div className="row"><Icon name="sound" size={22} /><h3 className="grow">{x.title}</h3></div>
        <Media url={x.url} title={x.title} lesson={lesson} listening={x.id} /></div>)}
    </section>
  );
}
