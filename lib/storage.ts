import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { filesKey, HttpError, signFile } from "./auth";
import { MATERIALS } from "./materials";

// Fayllar yopiq "uploads" bucket’ida. Bu kalit ochiq (publishable), o‘zi hech narsaga ruxsat bermaydi: baza qo‘shimcha
// x-app-key ni ham tekshiradi (db/supabase.sql). U bot tokenidan hosil qilinadi, shuning uchun alohida sozlash shart emas.
// Vercel’dan tashqarida (kompyuterda sinash) fayllar .uploads/ ga yoziladi.
const SUPABASE_URL = "https://zujzqgrizfmnqvyrgteg.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable_VQ_GlrVBlthXNjI2UV8M3A_yNnMWOar";
/** Dars fayllari alohida bucket’da: hajmi va turlari boshqacha. Qaysi bucket ekani kalitning boshidan bilinadi. */
const MATERIAL_FOLDER = "materials/";
const bucketOf = (key: string) => (key.startsWith(MATERIAL_FOLDER) ? "materials" : "uploads");
const LOCAL = path.join(process.cwd(), ".uploads");
const MAX_BYTES = 4 * 1024 * 1024; // Vercel so‘rov hajmi cheklovi 4.5 MB
const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/aac": "aac", "audio/wav": "wav",
  "audio/mp3": "mp3", "audio/m4a": "m4a", "audio/x-wav": "wav", "audio/vnd.wave": "wav", "audio/opus": "ogg", "application/ogg": "ogg",
};

const supabase = () =>
  process.env.VERCEL
    ? { url: `${SUPABASE_URL}/storage/v1`, headers: { apikey: PUBLISHABLE_KEY, "x-app-key": filesKey() } }
    : null;

/** Brauzerlar bir formatni turlicha ataydi, ba’zan umuman aytmaydi: yagona turga keltiriladi. */
function fileType(file: File) {
  const given = file.type.split(";")[0].toLowerCase();
  const ext = EXT[given] ?? file.name.split(".").pop()?.toLowerCase();
  return Object.keys(EXT).find((t) => EXT[t] === (ext === "oga" || ext === "opus" ? "ogg" : ext));
}

export async function saveFile(folder: string, file: File, only?: "audio") {
  const type = fileType(file);
  if (only && !type?.startsWith(only)) throw new HttpError(400, "Bu audio fayl emas. MP3, M4A, OGG yoki WAV tanlang.");
  if (!type) throw new HttpError(400, "Faqat rasm yoki audio yuborish mumkin.");
  if (file.size > MAX_BYTES) throw new HttpError(400, "Fayl juda katta (ko‘pi bilan 4 MB).");
  const key = `${folder}/${randomUUID()}.${EXT[type]}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/object/${bucketOf(key)}/${key}`, {
      method: "POST", headers: { ...sb.headers, "Content-Type": type }, body: bytes,
    });
    if (!res.ok) throw new Error(`Storage ${res.status}: ${await res.text()}`);
  } else {
    await mkdir(path.dirname(path.join(LOCAL, key)), { recursive: true });
    await writeFile(path.join(LOCAL, key), bytes);
  }
  return { key, type };
}

export async function deleteFiles(keys: string[]) {
  const sb = supabase();
  if (!sb || !keys.length) return;
  for (const bucket of new Set(keys.map(bucketOf))) {
    const res = await fetch(`${sb.url}/object/${bucket}`, {
      method: "DELETE", headers: { ...sb.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: keys.filter((k) => bucketOf(k) === bucket) }),
    });
    if (!res.ok) console.error("Storage delete", res.status, await res.text());
  }
}

export const materialFolder = (lessonId: number) => `${MATERIAL_FOLDER}${lessonId}/`;

/** Dars fayli Vercel cheklovidan (4.5 MB) katta bo‘lishi mumkin, shuning uchun brauzer uni shu bir martalik manzilga o‘zi yuboradi (PUT). */
export async function materialUpload(lessonId: number, ext: string) {
  const key = `${materialFolder(lessonId)}${randomUUID()}.${ext}`;
  const sb = supabase();
  if (!sb) return { key, url: signFile(key) }; // kompyuterda sinash: app/api/files dagi PUT
  const res = await fetch(`${sb.url}/object/upload/sign/${bucketOf(key)}/${key}`, { method: "POST", headers: sb.headers });
  if (!res.ok) throw new Error(`Storage sign ${res.status}: ${await res.text()}`);
  return { key, url: `${sb.url}${(await res.json()).url}` };
}

/** Yuklangan faylning haqiqiy hajmi. Fayl yetib kelmagan bo‘lsa, null. */
async function storedSize(key: string) {
  const sb = supabase();
  if (!sb) return stat(path.join(LOCAL, key)).then((s) => s.size, () => null);
  const res = await fetch(`${sb.url}/object/authenticated/${bucketOf(key)}/${key}`, { method: "HEAD", headers: sb.headers });
  return res.ok ? Number(res.headers.get("content-length")) : null;
}

/** Brauzer yuborgan fayl haqiqatan yetib kelganmi va shu darsnikimi. */
export async function arrivedMaterial(lessonId: number, key: string) {
  const folder = materialFolder(lessonId);
  if (!key.startsWith(folder) || !/^[\w-]+\.\w+$/.test(key.slice(folder.length))) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  const size = await storedSize(key);
  if (size === null) throw new HttpError(400, "Fayl yetib kelmadi. Qayta yuklang.");
  return { key, size };
}

/** Faqat kompyuterda sinash uchun: Vercel’da fayl to‘g‘ridan-to‘g‘ri Supabase’ga boradi. */
export async function saveLocal(key: string, req: Request) {
  if (supabase() || !key.startsWith(MATERIAL_FOLDER)) return false;
  await mkdir(path.dirname(path.join(LOCAL, key)), { recursive: true });
  await writeFile(path.join(LOCAL, key), Buffer.from(await req.arrayBuffer()));
  return true;
}

/** Imzo allaqachon tekshirilgan fayl uchun javob. `download`: shu nom bilan yuklab olinsin. */
export async function fileResponse(key: string, download?: string) {
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/object/sign/${bucketOf(key)}/${key}`, {
      method: "POST", headers: { ...sb.headers, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }),
    });
    if (!res.ok) return new Response("Topilmadi", { status: 404 });
    const { signedURL } = await res.json();
    return Response.redirect(`${sb.url}${signedURL}${download ? `&download=${encodeURIComponent(download)}` : ""}`, 302);
  }
  const type = Object.entries(EXT).find(([, e]) => key.endsWith(`.${e}`))?.[0] ?? MATERIALS[key.split(".").pop()!] ?? "application/octet-stream";
  return new Response(new Uint8Array(await readFile(path.join(LOCAL, key))), {
    headers: { "Content-Type": type, ...(download && { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(download)}` }) },
  });
}
