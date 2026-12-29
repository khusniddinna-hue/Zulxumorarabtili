import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import type { Entry, User } from "./types";

const MAX_AGE = 48 * 3600;

export class HttpError extends Error {
  constructor(public status: number, message: string, public entry?: Entry) {
    super(message);
  }
}

export function botToken() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN sozlanmagan");
  return token;
}

const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();

/** Telegram initData imzosini tekshiradi: core.telegram.org/bots/webapps */
function verifyInitData(initData: string) {
  const params = new URLSearchParams(initData);
  const hash = Buffer.from(params.get("hash") ?? "", "hex");
  params.delete("hash");
  const check = [...params].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const expected = hmac(hmac("WebAppData", botToken()), check);
  if (hash.length !== expected.length || !timingSafeEqual(hash, expected)) return null;
  if (Date.now() / 1000 - Number(params.get("auth_date")) > MAX_AGE) return null;
  return JSON.parse(params.get("user") ?? "null") as {
    id: number; first_name?: string; last_name?: string; username?: string; photo_url?: string; allows_write_to_pm?: boolean;
  } | null;
}

/** Imzo to‘g‘ri, lekin ilovaga ruxsati bo‘lmasligi mumkin. Faqat ruxsat so‘rash yo‘li (guestRoute) uchun. */
export async function requireGuest(req: Request): Promise<User> {
  const header = req.headers.get("authorization") ?? "";
  const tg = header.startsWith("tma ") ? verifyInitData(header.slice(4)) : null;
  if (!tg) throw new HttpError(401, "Ilovani yopib, Telegram orqali qayta oching.");

  const admins = (process.env.ADMIN_USERNAMES ?? "").toLowerCase().split(/[\s,@]+/).filter(Boolean);
  const username = tg.username?.toLowerCase() ?? "";
  const sql = db();
  const [{ teacher }] = await sql`select exists (select 1 from teachers where username = ${username}) as teacher`;
  const role = teacher || admins.includes(username) ? "admin" : "student";
  const [user] = await sql<User[]>`
    insert into users (id, first_name, last_name, username, photo_url, role, entry)
    values (${tg.id}, ${tg.first_name ?? ""}, ${tg.last_name ?? ""}, ${tg.username ?? null}, ${tg.photo_url ?? null}, ${role}, ${role === "admin" ? "approved" : "new"})
    on conflict (id) do update set
      first_name = excluded.first_name, last_name = excluded.last_name, username = excluded.username,
      photo_url = excluded.photo_url, last_seen = now(),
      bot_blocked = users.bot_blocked and not ${!!tg.allows_write_to_pm},
      role = case when excluded.role = 'admin' then 'admin' else users.role end,
      entry = case when excluded.role = 'admin' then 'approved' else users.entry end
    returning id::text, first_name, last_name, username, photo_url, role, xp, streak, best_streak, last_active::text, notify, group_id, paid_until, entry`;
  return user;
}

/** O‘qituvchi ruxsat bergan foydalanuvchi. */
export async function requireUser(req: Request) {
  const user = await requireGuest(req);
  if (user.role !== "admin" && user.entry !== "approved") throw new HttpError(403, "Ilovaga kirish uchun o‘qituvchining ruxsati kerak.", user.entry);
  return user;
}

export async function requireAdmin(req: Request) {
  const user = await requireUser(req);
  if (user.role !== "admin") throw new HttpError(403, "Bu bo‘lim faqat o‘qituvchi uchun.");
  return user;
}

/** Fayl havolalari uchun muddatli imzo (rasm va audio teglari sarlavha yubora olmaydi). */
export function signFile(key: string) {
  const exp = Math.floor(Date.now() / 1000) + 6 * 3600;
  return `/api/files/${key}?exp=${exp}&sig=${fileSig(key, exp)}`;
}
const fileSig = (key: string, exp: number) => hmac(botToken(), `file:${key}:${exp}`).toString("hex");

export function checkFileSig(key: string, exp: string | null, sig: string | null) {
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const expected = Buffer.from(fileSig(key, Number(exp)), "hex");
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Fayl omboriga kirish kaliti. db/apply.mjs uning xeshini bazaga yozadi: ikkalasi bir xil hisoblashi shart. */
export const filesKey = () => hmac(botToken(), "files").toString("hex");
export const webhookSecret = () => hmac(botToken(), "webhook").toString("hex");
