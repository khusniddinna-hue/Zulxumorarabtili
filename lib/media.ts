/** Dars videosi va listening: havolaning turi, hisobdagi kaliti va yuklanadigan audio turlari. Server ham, brauzer ham ishlatadi. */
export type Source = { kind: "youtube" | "frame" | "video" | "audio" | "link"; src: string };

export function mediaSource(url: string): Source {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  if (yt) return { kind: "youtube", src: yt[1] };
  const drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) return { kind: "frame", src: `https://drive.google.com/file/d/${drive[1]}/preview` };
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { kind: "video", src: url };
  return { kind: /\.(mp3|m4a|aac|ogg|wav)(\?|$)/i.test(url) ? "audio" : "link", src: url };
}

/** Faqat ochilgani bilinadi: bu sahifalar ichida video ketayotganini ilova ko‘ra olmaydi. */
export const onlyOpens = (url: string) => ["frame", "link"].includes(mediaSource(url).kind);

/** media_views.media: video almashtirilsa, hisob yangidan boshlanadi; havolasi boshqacha yozilgan o‘sha videoning hisobi saqlanadi. */
export const videoKey = (url: string) => { const s = mediaSource(url); return `${s.kind}:${s.src}`; };
export const listeningKey = (id: number) => `listening:${id}`;

/** Listening uchun yuklanadigan turlar. O‘zgarsa, "materials" bucket’i ham ruxsat bersin (db/supabase-materials.sql). */
export const AUDIO: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", wav: "audio/wav" };
export const AUDIO_ACCEPT = ["audio/*", ...Object.keys(AUDIO).map((e) => `.${e}`), ".oga", ".opus"].join(",");
export const MAX_LISTENINGS = 10; // bitta darsda
export function audioExt(name: string) {
  const ext = name.match(/\.(\w+)$/)?.[1].toLowerCase().replace(/^(oga|opus)$/, "ogg");
  return ext && Object.hasOwn(AUDIO, ext) ? ext : undefined;
}
