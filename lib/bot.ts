import { botToken } from "./auth";
import { db } from "./db";

const API = process.env.TELEGRAM_API ?? "https://api.telegram.org";

class TelegramError extends Error {
  constructor(method: string, public code: number, description: string, public retryAfter = 0) {
    super(`Telegram ${method}: ${description}`);
  }
}

export async function telegram<T = unknown>(method: string, body: object = {}): Promise<T> {
  const res = await fetch(`${API}/bot${botToken()}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!data.ok) throw new TelegramError(method, data.error_code, data.description, data.parameters?.retry_after);
  return data.result;
}

export const appUrl = () =>
  process.env.APP_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

/** Botga yuborilgan faylni Telegram’dan oladi (ovozli xabar). */
export async function telegramFile(fileId: string) {
  const { file_path } = await telegram<{ file_path: string }>("getFile", { file_id: fileId });
  const res = await fetch(`${API}/file/bot${botToken()}/${file_path}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Telegram fayl: ${res.status}`);
  return res.arrayBuffer();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `go`: tugma ilovaning qaysi sahifasini ochadi (components/App.tsx dagi startRoute). */
type Link = { button?: string; go?: string; /** Ilova tugmasi o‘rniga: bosilganda botga xabar beradigan tugmalar. */ choices?: Choice[] };
export type Choice = { text: string } & ({ callback_data: string } | { /** Ilovaning shu sahifasini ochadi. */ open: string });

/** Xabar raqamini qaytaradi, ketmagan bo‘lsa 0. Hech qachon xato bermaydi: o‘quvchi botni ochmagan yoki bloklagan bo‘lsa, unga boshqa ommaviy xabar yuborilmaydi. */
export async function notify(chatId: string, text: string, { button = "Ilovani ochish", go, choices }: Link = {}) {
  const page = (to?: string) => `${appUrl()}/${to ? `?open=${to}` : ""}`;
  const keys = choices ? choices.filter((c) => !("open" in c) || appUrl()).map((c) => ("open" in c ? { text: c.text, web_app: { url: page(c.open) } } : c))
    : appUrl() ? [{ text: button, web_app: { url: page(go) } }] : [];
  const send = () => telegram<{ message_id: number }>("sendMessage", {
    chat_id: chatId, text, ...(keys.length > 0 && { reply_markup: { inline_keyboard: [keys] } }),
  });
  try {
    const sent = await send().catch(async (e) => {
      if (!(e instanceof TelegramError) || e.code !== 429) throw e;
      await sleep(Math.min(e.retryAfter, 30) * 1000);
      return send();
    });
    return sent.message_id;
  } catch (e) {
    console.warn("notify:", (e as Error).message);
    if (e instanceof TelegramError && (e.code === 403 || /chat not found/i.test(e.message)))
      await db()`update users set bot_blocked = true where id = ${chatId}`.catch(console.error);
    return 0;
  }
}

/** Ko‘p odamga yuborish: Telegram soniyasiga 30 tagacha xabarga ruxsat beradi. `ref` bir odamga ikki marta yuborilmaydi. */
export async function broadcast(ref: string, list: ({ id: string; text: string } & Link)[]) {
  const sql = db();
  let sent = 0;
  for (let i = 0; i < list.length; i += 20) {
    const started = Date.now();
    const chunk = list.slice(i, i + 20);
    const claimed = await sql`insert into bot_log ${sql(chunk.map((m) => ({ user_id: m.id, ref })))} on conflict do nothing returning user_id::text`;
    const fresh = new Set(claimed.map((r) => r.user_id));
    const results = await Promise.all(chunk.filter((m) => fresh.has(m.id)).map((m) => notify(m.id, m.text, m)));
    sent += results.filter(Boolean).length;
    if (i + 20 < list.length) await sleep(Math.max(0, 1000 - (Date.now() - started)));
  }
  return sent;
}

/** Botga yoziladigan va bosiladigan narsalar (scripts/connect-bot.mjs da ham shu ro‘yxat). */
export const UPDATES = ["message", "callback_query"];

/** Yangi vazifa yoki ruxsat so‘rovi haqida o‘qituvchilarga (xabarni o‘chirib qo‘yganlardan tashqari). */
export async function notifyTeachers(text: string, link: Link = { button: "Vazifani tekshirish", go: "homework" }) {
  const teachers = await db()<{ id: string }[]>`select id::text from users where role = 'admin' and notify and not bot_blocked`;
  return Promise.all(teachers.map(async (t) => ({ chat: t.id, message: await notify(t.id, text, link) })));
}
