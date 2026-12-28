"use client";
import { soundKey } from "./arabic";
import machine from "./voice.json";

const MACHINE = machine as Record<string, string>; // matn -> public/voice dagi tayyor (sun’iy) ovoz fayli
let teacher: Record<string, string> = {};
let player: HTMLAudioElement | null = null;

/** Server bergan o‘qituvchi ovozlari havolalarini eslab qoladi (havolalar muddatli, har safar yangilanadi). */
export const setTeacherAudio = (audio: Record<string, string>) => { teacher = { ...teacher, ...audio }; };
export const dropTeacherAudio = (text: string) => { delete teacher[soundKey(text)]; };
export const hasMachineVoice = (text: string) => soundKey(text) in MACHINE;

const play = (src: string) => {
  player?.pause();
  player = new Audio(src);
  return player.play();
};

/** Tartib: o‘qituvchi ovozi, keyin tayyor ovoz. Ikkalasi ham bo‘lmasa false.
 *  Telefonning o‘z ovozi ataylab ishlatilmaydi: harakat va tajvidni buzib o‘qishi mumkin. */
export async function speak(text: string): Promise<boolean> {
  const key = soundKey(text);
  player?.pause();
  for (const src of [teacher[key], MACHINE[key] && `/voice/${MACHINE[key]}.mp3`]) {
    if (!src) continue;
    try { await play(src); return true; } catch (e) { if ((e as Error).name === "AbortError") return true; }
  }
  return false;
}
