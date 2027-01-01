"use client";
import { api, ApiError } from "./client";

/** Video va listening hisobi. Shu yerda yig‘iladi, bir nechtasi bitta so‘rovda ketadi (app/api/watch).
 *  plays: necha marta qo‘ygan, full: shundan nechtasi oxirigacha, seconds: haqiqatda o‘ynagan vaqti. `listening` 0 bo‘lsa, dars videosi. */
type Watched = { lesson: number; listening: number; plays: number; full: number; seconds: number };
const queue = new Map<string, Watched>();
let timer: ReturnType<typeof setTimeout> | undefined;

function add(w: Watched) {
  const key = `${w.lesson}:${w.listening}`, old = queue.get(key);
  queue.set(key, old ? { ...w, plays: w.plays + old.plays, full: w.full + old.full, seconds: w.seconds + old.seconds } : w);
}

export async function sendWatched() {
  clearTimeout(timer);
  timer = undefined;
  const items = [...queue.values()];
  if (!items.length) return;
  queue.clear();
  try { await api("watch", { body: { items }, keepalive: true }); } catch (e) {
    if (!(e instanceof ApiError)) items.forEach(add); // internet uzilgan: keyingisi bilan birga ketadi
  }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) sendWatched(); });

const PARTS = 50;
type Session = { at: number; pos: number; played: number; parts: Set<number>; counted: boolean; full: boolean };
const fresh = (): Session => ({ at: 0, pos: 0, played: 0, parts: new Set(), counted: false, full: false });
const sessions = new Map<string, Session>(); // mashqqa o‘tib qaytsa ham, boshlangan ko‘rish davom etadi

export function tracker(lesson: number, listening: number, src: string) {
  const key = `${lesson}:${listening}:${src}`;
  const count = (w: Partial<Watched>) => { add({ lesson, listening, plays: 0, full: 0, seconds: 0, ...w }); timer ??= setTimeout(sendWatched, 15000); };
  let s = sessions.get(key) ?? fresh();
  s.at = 0;
  sessions.set(key, s);
  return {
    /** O‘ynab turganda tez-tez chaqiriladi. Oldinga surib yuborilgan joy ko‘rilgan hisoblanmaydi. */
    tick(pos: number, duration: number) {
      const now = performance.now(), known = Number.isFinite(duration) && duration > 0;
      if (s.full && pos < s.pos && pos < Math.max(3, duration * 0.1)) sessions.set(key, s = fresh()); // oxirigacha ko‘rib, boshidan qo‘ydi
      const step = pos - s.pos;
      if (s.at && step > 0 && step <= ((now - s.at) / 1000) * 2.2 + 1) {
        s.played += step;
        count({ seconds: step });
        if (known) for (let i = Math.floor((s.pos / duration) * PARTS); i <= Math.floor((pos / duration) * PARTS); i++) s.parts.add(i);
      }
      s.at = now;
      s.pos = pos;
      // Bilmasdan bosib, darhol to‘xtatilgani sanalmaydi
      if (!s.counted && s.played >= (known ? Math.min(10, duration / 2) : 10)) { s.counted = true; count({ plays: 1 }); }
      if (!s.full && s.counted && s.parts.size >= PARTS * 0.9) { s.full = true; count({ full: 1 }); }
    },
    /** To‘xtadi yoki boshqa joyga surildi: oradagi masofa o‘ynagan hisoblanmasin. */
    rest() { s.at = 0; },
    /** Ichi ko‘rinmaydigan sahifa (Google Drive, boshqa sayt) ochildi. */
    opened() { count({ plays: 1 }); },
  };
}
export type Tracker = ReturnType<typeof tracker>;
