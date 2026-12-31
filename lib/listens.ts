"use client";
import { useEffect } from "react";
import { api, ApiError } from "./client";

/** Eshitilgan ovozlar shu yerda yig‘iladi va bir nechtasi bitta so‘rovda yuboriladi (app/api/listen). */
type Listen = { text: string; teacher: boolean; practice: boolean; count: number };
const queue = new Map<string, Listen>();
let practising = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function add(item: Listen) {
  const key = `${item.teacher}|${item.practice}|${item.text}`;
  queue.set(key, { ...item, count: item.count + (queue.get(key)?.count ?? 0) });
}

async function send() {
  clearTimeout(timer);
  timer = undefined;
  const items = [...queue.values()].slice(0, 100);
  if (!items.length) return;
  queue.clear();
  try { await api("listen", { body: { items }, keepalive: true }); } catch (e) {
    if (!(e instanceof ApiError)) items.forEach(add); // internet uzilgan: keyingi eshitishda birga ketadi
  }
}

if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) send(); });

/** Ovoz boshlanayotganda chaqiriladi, qaytargan funksiyasi esa ovoz oxirigacha yangragach. */
export function heard(text: string, teacher: boolean) {
  const practice = practising;
  return () => { add({ text, teacher, practice, count: 1 }); timer ??= setTimeout(send, 4000); };
}

/** Shu ekran ochiq turganda eshitilgani "mashqda" deb sanaladi. */
export const usePractising = () => useEffect(() => { practising = true; return () => { practising = false; }; }, []);
