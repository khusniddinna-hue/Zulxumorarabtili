import { notify, notifyTeachers } from "./bot";
import { db } from "./db";
import type { Entry, User } from "./types";

type Person = { first_name: string; last_name: string; username: string | null };
export const personName = (p: Person) => `${`${p.first_name} ${p.last_name}`.trim() || "Ismsiz"}${p.username ? ` (@${p.username})` : ""}`;

/** Ruxsat so‘raydi. Bir odam bir marta so‘raydi: rad etilgan yoki kutayotgan odam o‘qituvchiga qayta xabar yubora olmaydi. */
export async function requestEntry(user: User) {
  const sql = db();
  const [asked] = await sql<{ group: string | null; inviter: string | null }[]>`
    update users u set entry = 'pending' where u.id = ${user.id} and u.entry = 'new' and u.role = 'student'
    returning (select title from groups g where g.id = u.group_id) as "group", (select first_name from users i where i.id = u.invited_by) as inviter`;
  if (!asked) return null;
  return async () => void await notifyTeachers(
    `Yangi o‘quvchi ilovaga ruxsat so‘rayapti 🔑\n\nIsmi: ${personName(user)}${asked.group ? `\nGuruh: ${asked.group}` : ""}${asked.inviter ? `\nTaklif qilgan: ${asked.inviter}` : ""}`,
    { choices: [{ text: "✅ Ruxsat berish", callback_data: `entry:yes:${user.id}` }, { text: "❌ Rad etish", callback_data: `entry:no:${user.id}` }] });
}

/** Ruxsat beradi yoki oladi va o‘quvchiga aytadi. `pending`: faqat javob kutayotgan so‘rovga (botdagi eski tugma keyingi qarorni buzmasin).
 *  Hech narsa o‘zgarmasa null. */
export async function decideEntry(id: string, allowed: boolean, { pending = false } = {}) {
  const to: Entry = allowed ? "approved" : "denied";
  const [u] = await db()<(Person & { was: Entry })[]>`
    update users u set entry = ${to} from (select id, entry from users where id = ${id} for update) old
    where u.id = old.id and u.role = 'student' and old.entry <> ${to} and (old.entry = 'pending' or not ${pending})
    returning u.first_name, u.last_name, u.username, old.entry as was`;
  if (!u) return null;
  if (allowed) await notify(id, "Ilovaga ruxsat berildi ✅\n\nEndi darslarni boshlashingiz mumkin.", { button: "Darslarni boshlash" });
  else if (u.was === "pending") await notify(id, "O‘qituvchi so‘rovingizni rad etdi. Savolingiz bo‘lsa, o‘qituvchining o‘ziga yozing.", { choices: [] });
  return u;
}

/** Bot xabaridagi tugma bosilganda: o‘qituvchiga ko‘rsatiladigan javob. */
export async function answerEntry(teacher: string, data: string) {
  const [, yes, id] = data.match(/^entry:(yes|no):(\d{1,18})$/) ?? [];
  if (!id) return null;
  const sql = db();
  const [admin] = await sql`select 1 from users where id = ${teacher} and role = 'admin'`;
  if (!admin) return { done: false, text: "Bu tugma faqat o‘qituvchi uchun." };
  await decideEntry(id, yes === "yes", { pending: true });
  // Boshqa o‘qituvchi oldinroq javob bergan bo‘lsa, haqiqiy holat ko‘rsatiladi.
  const [u] = await sql<(Person & { entry: Entry })[]>`select first_name, last_name, username, entry from users where id = ${id}`;
  if (!u) return { done: true, text: "Bu o‘quvchi topilmadi." };
  return {
    done: true, text: u.entry === "approved" ? `✅ ${personName(u)}: ruxsat berilgan`
      : `❌ ${personName(u)}: rad etilgan\n\nFikringiz o‘zgarsa: Boshqaruv, O‘quvchi bo‘limida ismini tanlang.`,
  };
}
