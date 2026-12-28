import { botToken } from "./auth";
import { db } from "./db";

const API = process.env.TELEGRAM_API ?? "https://api.telegram.org";

export async function telegram<T = unknown>(method: string, body: object = {}): Promise<T> {
  const res = await fetch(`${API}/bot${botToken()}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

export const appUrl = () =>
  process.env.APP_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

/** Xabar yuborish ixtiyoriy: o‘quvchi botni ochmagan bo‘lsa, Telegram rad etadi va bu xato emas. */
export async function notify(chatId: string, text: string, open = "", button = "Ilovani ochish") {
  const url = appUrl() && `${appUrl()}/${open}`;
  try {
    await telegram("sendMessage", {
      chat_id: chatId, text,
      ...(url && { reply_markup: { inline_keyboard: [[{ text: button, web_app: { url } }]] } }),
    });
  } catch (e) {
    console.warn("notify:", (e as Error).message);
  }
}

/** Yangi vazifa haqida barcha o‘qituvchilarga. */
export async function notifyTeachers(text: string) {
  const admins = await db()<{ id: string }[]>`select id::text from users where role = 'admin'`;
  await Promise.all(admins.map((a) => notify(a.id, text, "?open=homework", "Vazifani tekshirish")));
}

/** Yangi dars haqida barcha o‘quvchilarga. Telegram soniyasiga 30 tagacha xabarni qabul qiladi, shuning uchun bo‘lib yuboriladi. */
export async function notifyStudents(text: string, lesson: number) {
  const students = await db()<{ id: string }[]>`select id::text from users where role = 'student' order by last_seen desc`;
  for (let i = 0; i < students.length; i += 25) {
    if (i) await new Promise((r) => setTimeout(r, 1100));
    await Promise.all(students.slice(i, i + 25).map((s) => notify(s.id, text, `?open=lesson-${lesson}`, "Darsni ochish")));
  }
}
