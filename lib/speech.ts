"use client";
import { soundKey } from "./arabic";
import { heard } from "./listens";
import machine from "./voice.json";

const MACHINE = machine as Record<string, string>; // matn -> public/voice dagi tayyor (sun’iy) ovoz fayli
let teacher: Record<string, string> = {};
let player: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let run = 0; // har bir yangi ovoz avvalgisini to‘xtatadi

/** Server bergan o‘qituvchi ovozlari havolalarini eslab qoladi (havolalar muddatli, har safar yangilanadi). */
export const setTeacherAudio = (audio: Record<string, string>) => { teacher = { ...teacher, ...audio }; };
export const dropTeacherAudio = (text: string) => { delete teacher[soundKey(text)]; };
export const hasMachineVoice = (text: string) => soundKey(text) in MACHINE;
export const hasTeacherVoice = (text: string) => soundKey(text) in teacher;
export const canSpeak = (text: string) => hasTeacherVoice(text) || hasMachineVoice(text);

const sources = (text: string) => {
  const key = soundKey(text);
  return [teacher[key], MACHINE[key] && `/voice/${MACHINE[key]}.mp3`].filter((s): s is string => !!s);
};

/** Yangrayotgan ovozni to‘xtatadi. */
export function hush() {
  player?.pause();
  try { source?.stop(); } catch { /* hali boshlanmagan */ }
  source = null;
  return ++run;
}

/** Ovoz tugagach (yoki to‘xtatilgach) true, ochilmasa false. */
const playFile = (src: string, onEnd?: () => void) => new Promise<boolean>((done) => {
  const audio = new Audio(src);
  player = audio;
  audio.onpause = () => done(true);
  audio.onended = () => { done(true); onEnd?.(); }; // to‘xtatib qo‘yilgan ovozda "ended" bo‘lmaydi
  audio.onerror = () => done(false);
  audio.play().catch((e) => done((e as Error).name === "AbortError"));
});

async function playText(id: number, text: string) {
  for (const src of sources(text)) {
    if (await playFile(src, heard(soundKey(text), !src.startsWith("/voice/")))) return true;
    if (id !== run) return true;
  }
  return false;
}

/** Tartib: o‘qituvchi ovozi, keyin tayyor ovoz. Ikkalasi ham bo‘lmasa false.
 *  Telefonning o‘z ovozi ataylab ishlatilmaydi: harakat va tajvidni buzib o‘qishi mumkin. */
export const speak = (text: string) => playText(hush(), text);
/** Tanlangan yoki hozir yozilgan faylni eshittiradi. */
export const playUrl = (url: string) => { hush(); return playFile(url); };

export async function decodeAudio(bytes: ArrayBuffer) {
  ctx ??= new AudioContext();
  return ctx.decodeAudioData(bytes);
}

async function playRecorded(id: number, buffer: AudioBuffer) {
  ctx ??= new AudioContext();
  await ctx.resume();
  if (id !== run) return;
  // O‘quvchi yozuvi ko‘pincha past chiqadi, shuning uchun balandligi tenglashtiriladi.
  const peak = buffer.getChannelData(0).reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  const gain = ctx.createGain();
  gain.gain.value = Math.min(8, 0.9 / (peak || 1));
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
export const playBuffer = (buffer: AudioBuffer) => playRecorded(hush(), buffer);

/** Avval namuna, ketidan o‘quvchining o‘zi. */
export async function playBoth(text: string, buffer: AudioBuffer) {
  const id = hush();
  if ((await playText(id, text)) && id === run) await playRecorded(id, buffer);
}

/** Solishtirish uchun namuna tovushi. */
export async function referenceBuffer(text: string) {
  for (const src of sources(text)) {
    try {
      const res = await fetch(src);
      if (res.ok) return await decodeAudio(await res.arrayBuffer());
    } catch { /* telefon bu formatni o‘qiy olmadi */ }
  }
  return null;
}

/** Yozuv boshi va oxiridagi sukunatni topadi (soniyada). */
function bounds(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  let a = 0, b = data.length - 1;
  while (a < b && Math.abs(data[a]) < 0.015) a++;
  while (b > a && Math.abs(data[b]) < 0.015) b--;
  return [a / buffer.sampleRate, b / buffer.sampleRate];
}

export type Loudness = { levels: number[]; seconds: number };
const STEP = 0.02;

/** So‘z aytilgan qismining balandlik shakli: cho‘ziq unli uzun, qisqa unli kalta tepalik bo‘ladi. Ovoz eshitilmasa null. */
export function loudness(buffer: AudioBuffer): Loudness | null {
  const data = buffer.getChannelData(0), size = Math.floor(STEP * buffer.sampleRate);
  const levels: number[] = [];
  for (let at = 0; at + size <= data.length; at += size) {
    let sum = 0;
    for (let i = at; i < at + size; i++) sum += data[i] * data[i];
    levels.push(Math.sqrt(sum / size));
  }
  const peak = Math.max(0, ...levels);
  if (peak < 0.004) return null;
  // Chegara xonadagi shovqinga qarab tanlanadi: so‘z oxiridagi past tovushlar (t, f, k) ham uzunlikka kirsin.
  const noise = [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 10)];
  const limit = Math.min(peak * 0.15, Math.max(peak * 0.03, noise * 3));
  const loud = (v: number) => v > limit;
  const from = levels.findIndex(loud), to = levels.findLastIndex(loud) + 1;
  if (to - from < 4) return null;
  const part = levels.slice(from, to).map((v) => v / peak);
  return { levels: part.map((v, i) => ((part[i - 1] ?? v) + v + (part[i + 1] ?? v)) / 3), seconds: part.length * STEP };
}

/** Ustozning ovozi va o‘quvchining vazifasi shundan uzun yozilmaydi (soniya). */
export const VOICE_LIMIT = 120, HOMEWORK_LIMIT = 180;

async function decodeFile(file: File) {
  try {
    ctx ??= new AudioContext();
    return await ctx.decodeAudioData(await file.arrayBuffer());
  } catch { return null; }
}

/** Chetidagi sukunatni kesadi, ovoz balandligini tenglashtiradi, bitta kanal qiladi. Ovoz eshitilmasa null. */
async function trimmed(buffer: AudioBuffer, rate: number) {
  const [a, b] = bounds(buffer);
  if (b - a < 0.05) return null;
  const from = Math.max(0, a - 0.08), length = Math.min(buffer.duration, b + 0.2) - from;
  const off = new OfflineAudioContext(1, Math.ceil(length * rate), rate);
  const src = off.createBufferSource();
  src.buffer = buffer;
  src.connect(off.destination);
  src.start(0, from, length);
  const data = (await off.startRendering()).getChannelData(0);
  const gain = Math.min(6, 0.9 / data.reduce((m, v) => Math.max(m, Math.abs(v)), 0.01));
  return data.map((v) => v * gain);
}

const MP3_RATE = 24000;

/** MP3: WAV’dan 6–10 barobar kichik, hamma telefonda ochiladi. Kutubxona (LAME) faqat kerak bo‘lganda yuklanadi. */
async function toMp3(data: Float32Array, bitrate: 40 | 64) {
  const { createMp3Encoder } = await import("wasm-media-encoders");
  const encoder = await createMp3Encoder();
  encoder.configure({ sampleRate: MP3_RATE, channels: 1, bitrate });
  const parts: BlobPart[] = [], step = MP3_RATE * 5;
  for (let at = 0; at < data.length; at += step) {
    parts.push(encoder.encode([data.subarray(at, at + step)]).slice()); // natija kodlovchining xotirasida turadi: nusxasi olinadi
    await new Promise((r) => setTimeout(r)); // uzun yozuvda ekran qotib qolmasin
  }
  parts.push(encoder.finalize().slice());
  return new File(parts, "ovoz.mp3", { type: "audio/mpeg" });
}

/** O‘qituvchi ovozi: tozalanadi va MP3 qilib siqiladi. So‘z va qisqa ibora 64 kbit/s (talaffuz aniq chiqsin), 30 soniyadan uzuni 40 kbit/s. */
export async function cleanVoice(file: File): Promise<File> {
  const buffer = await decodeFile(file);
  if (!buffer || buffer.duration > VOICE_LIMIT + 5) return file;
  const long = buffer.duration > 30;
  const data = await trimmed(buffer, MP3_RATE);
  if (!data) throw new Error("Ovoz eshitilmadi. Mikrofonga yaqinroq gapirib, qayta yozing.");
  try {
    return await toMp3(data, long ? 40 : 64);
  } catch {
    // MP3 kutubxonasi ishlamasa, WAV: 2 daqiqasi 4 MB ga sig‘ishi uchun uzunining sifati pasayadi.
    const rate = long ? 16000 : MP3_RATE;
    return new File([toWav((await trimmed(buffer, rate))!, rate)], "ovoz.wav", { type: "audio/wav" });
  }
}

/** O‘quvchining vazifadagi ovozi: MP3 qilib siqiladi. Siqib bo‘lmasa yoki ovoz juda past bo‘lsa, yozuvning o‘zi ketadi: vazifa yuborish to‘xtamasin. */
export async function packVoice(file: File): Promise<File> {
  try {
    const buffer = await decodeFile(file);
    const data = buffer && buffer.duration <= HOMEWORK_LIMIT + 5 && await trimmed(buffer, MP3_RATE);
    return data ? await toMp3(data, 40) : file;
  } catch { return file; }
}

function toWav(data: Float32Array, rate: number) {
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF"); view.setUint32(4, 36 + data.length * 2, true); ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ascii(36, "data"); view.setUint32(40, data.length * 2, true);
  data.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return view;
}

/** Telegram ovozli xabari (OGG) eski iPhone’larda ochilmaydi: shunda dastur uni o‘zi WAV qiladi. Kutubxona faqat kerak bo‘lganda yuklanadi. */
export async function oggToWav(src: string): Promise<string> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${res.status}`);
  const { OggOpusDecoder } = await import("ogg-opus-decoder");
  const decoder = new OggOpusDecoder();
  await decoder.ready;
  try {
    const { channelData, sampleRate } = await decoder.decodeFile(new Uint8Array(await res.arrayBuffer()));
    if (!channelData[0]?.length) throw new Error("bo‘sh");
    return URL.createObjectURL(new Blob([toWav(channelData[0], sampleRate)], { type: "audio/wav" }));
  } finally { decoder.free(); }
}
