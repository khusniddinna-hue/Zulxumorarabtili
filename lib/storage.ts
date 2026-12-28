import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { HttpError } from "./auth";

// Fayllar yopiq "uploads" bucket’ida, unga faqat server maxfiy kalit bilan kiradi. Kalit bo‘lmasa (kompyuterda sinash) fayllar .uploads/ ga yoziladi.
const BUCKET = "uploads";
const LOCAL = path.join(process.cwd(), ".uploads");
const MAX_BYTES = 4 * 1024 * 1024; // Vercel so‘rov hajmi cheklovi 4.5 MB
const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/aac": "aac", "audio/wav": "wav",
  "audio/mp3": "mp3", "audio/m4a": "m4a", "audio/x-wav": "wav", "audio/vnd.wave": "wav", "audio/opus": "ogg", "application/ogg": "ogg",
};

function supabase() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    if (process.env.VERCEL) throw new Error("SUPABASE_SECRET_KEY sozlanmagan");
    return null;
  }
  // Loyiha manzili baza havolasidagi foydalanuvchi nomida bor: postgres.<loyiha>
  const ref = decodeURIComponent(new URL(process.env.DATABASE_URL!).username).split(".")[1];
  const url = process.env.SUPABASE_URL ?? `https://${ref}.supabase.co`;
  return { url: `${url}/storage/v1`, headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: `Bearer ${key}` }) } as Record<string, string> };
}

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
    const res = await fetch(`${sb.url}/object/${BUCKET}/${key}`, {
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
  const res = await fetch(`${sb.url}/object/${BUCKET}`, {
    method: "DELETE", headers: { ...sb.headers, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: keys }),
  });
  if (!res.ok) console.error("Storage delete", res.status, await res.text());
}

/** Imzo allaqachon tekshirilgan fayl uchun javob. */
export async function fileResponse(key: string) {
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/object/sign/${BUCKET}/${key}`, {
      method: "POST", headers: { ...sb.headers, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }),
    });
    if (!res.ok) return new Response("Topilmadi", { status: 404 });
    const { signedURL } = await res.json();
    return Response.redirect(`${sb.url}${signedURL}`, 302);
  }
  const type = Object.entries(EXT).find(([, e]) => key.endsWith(`.${e}`))?.[0] ?? "application/octet-stream";
  return new Response(new Uint8Array(await readFile(path.join(LOCAL, key))), { headers: { "Content-Type": type } });
}
