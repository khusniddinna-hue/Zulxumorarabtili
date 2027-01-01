import { HttpError } from "./auth";
import { notify, notifyTeachers, telegram, telegramFile } from "./bot";
import { db } from "./db";
import { personName } from "./entry";
import { deleteFiles, saveFile } from "./storage";
import type { User } from "./types";

// Savol-javob. O‘qituvchi ilovada ham, botda ham javob beradi: ikkalasi ham answerAsk orqali `asks` jadvaliga yoziladi.
const MAX_OPEN = 5; // bir o‘quvchining javob kutayotgan savollari
const MAX_ANSWER = 3000;
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

type Row = { id: number; user_id: string; lesson_id: number; text: string; answer: string; voice: { key: string } | null; answered_at: Date | null; shared: boolean; title: string; first_name: string; last_name: string; username: string | null };
const findAsk = async (id: number) => (await db()<Row[]>`
  select a.*, a.user_id::text, l.title, u.first_name, u.last_name, u.username
  from asks a join lessons l on l.id = a.lesson_id join users u on u.id = a.user_id where a.id = ${id}`)[0];

const heading = (a: Row) => `O‘quvchi: ${personName(a)}\nDars: ${a.title}\n\n${a.text}`;

export async function createAsk(user: User, lessonId: number, text: string) {
  const sql = db();
  const [row] = await sql`insert into asks (user_id, lesson_id, text) select ${user.id}, ${lessonId}, ${text}
    where (select count(*) from asks where user_id = ${user.id} and answered_at is null) < ${MAX_OPEN} returning id`;
  if (!row) throw new HttpError(400, `${MAX_OPEN} ta savolingiz javob kutyapti. Javob kelgach, yana so‘rashingiz mumkin.`);
  return async () => {
    const a = await findAsk(row.id);
    const sent = await notifyTeachers(`Yangi savol ❓\n\n${heading(a)}`, { choices: [
      { text: "✍️ Shu yerda javob", callback_data: `ask:reply:${a.id}` }, { text: "Ilovada ochish", open: `questions-${a.id}` }] });
    const rows = sent.filter((m) => m.message).map((m) => ({ chat_id: m.chat, message_id: m.message, ask_id: a.id }));
    if (rows.length) await sql`insert into ask_messages ${sql(rows)} on conflict do nothing`;
    await closeMessages(a.id); // xabar ketguncha ilovada javob berilgan bo‘lishi mumkin
  };
}

type Answer = { text: string; voice: File | null; /** Oldingi ovoz qolsin (tahrirlashda). */ keepVoice?: boolean; shared?: boolean };

/** Javobni saqlaydi va o‘quvchiga aytadi. `again`: berilgan javobni almashtirish mumkin (faqat ilovada). Javob berib bo‘lingan bo‘lsa false. */
export async function answerAsk(id: number, teacher: string, { text, voice, keepVoice, shared }: Answer, again = false) {
  const sql = db();
  const old = await findAsk(id);
  if (!old) throw new HttpError(404, "Bu savol o‘chirilgan.");
  if (old.answered_at && !again) return false;
  if (!text && !voice && !(keepVoice && old.voice)) throw new HttpError(400, "Javobni yozing yoki ayting.");
  const file = voice ? await saveFile("answers", voice, "audio") : keepVoice ? old.voice : null;
  const changed = text !== old.answer || file?.key !== old.voice?.key;
  const [saved] = await sql`update asks set answer = ${text}, voice = ${file && sql.json(file)}, shared = ${shared ?? old.shared},
      answered_by = ${teacher}, answered_at = coalesce(answered_at, now()), seen = seen and ${!changed}
    where id = ${id} and (${again} or answered_at is null) returning id`;
  if (!saved) {
    if (voice && file) await deleteFiles([file.key]);
    return false;
  }
  if (old.voice && old.voice.key !== file?.key) await deleteFiles([old.voice.key]);
  if (changed) await notify(old.user_id, `${old.answered_at ? "O‘qituvchi javobini yangiladi" : "Savolingizga javob keldi"} 💬\n\nSavol: ${short(old.text, 300)}${
    text ? `\n\nJavob: ${text}` : ""}${file ? "\n\n🎤 O‘qituvchi ovozli javob berdi, uni ilovada eshiting." : ""}`, { button: "Javobni ochish", go: `ask-${old.lesson_id}` });
  await closeMessages(id);
  return true;
}

/** Javob berilgach, hamma o‘qituvchining botidagi savol xabari javob bilan almashadi va tugmalari ketadi. */
async function closeMessages(id: number) {
  const a = await findAsk(id);
  if (!a?.answered_at) return;
  const list = await db()<{ chat_id: string; message_id: string }[]>`select chat_id::text, message_id::text from ask_messages where ask_id = ${id} and not prompt`;
  const text = `Savolga javob berildi ✅\n\n${heading(a)}\n\nJavob: ${[a.voice && "🎤 ovozli", short(a.answer, 1000)].filter(Boolean).join("\n")}`;
  await Promise.all(list.map((m) => telegram("editMessageText", { chat_id: m.chat_id, message_id: Number(m.message_id), text }).catch((e) => console.warn(e.message))));
}

const isTeacher = async (id: string) => !!(await db()`select 1 from users where id = ${id} and role = 'admin'`).length;

/** Botdagi tugmalar: "Shu yerda javob" va "Hammaga ko‘rsatish". Tugma bosganga ko‘rsatiladigan qisqa yozuvni qaytaradi; boshqa tugma bo‘lsa null. */
export async function pressAsk(from: string, data: string, message?: { chat: { id: number }; message_id: number }) {
  const [, what, n] = data.match(/^ask:(reply|share):(\d{1,9})$/) ?? [];
  if (!n || !message) return null;
  if (!(await isTeacher(from))) return "Bu tugma faqat o‘qituvchi uchun.";
  const sql = db(), a = await findAsk(Number(n));
  if (!a) return "Bu savol o‘chirilgan.";
  if (what === "share") {
    await sql`update asks set shared = true where id = ${a.id} and answered_at is not null`;
    await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id, text: "Javob yuborildi ✅\n\nSavol va javob dars ostida hammaga ko‘rinadi (o‘quvchining ismisiz)." }).catch((e) => console.warn(e.message));
    return "Hammaga ochildi";
  }
  if (a.answered_at) return "Bu savolga javob berilgan. O‘zgartirish uchun ilovada Boshqaruv, Savollar bo‘limini oching.";
  const { message_id } = await telegram<{ message_id: number }>("sendMessage", {
    chat_id: message.chat.id, text: `${short(a.text, 500)}\n\n👆 Shu savolga javobingizni yozing yoki ovozli xabar yuboring.`,
    reply_markup: { force_reply: true, input_field_placeholder: "Javobingiz" },
  });
  await sql`insert into ask_messages (chat_id, message_id, ask_id, prompt) values (${message.chat.id}, ${message_id}, ${a.id}, true) on conflict do nothing`;
  return "";
}

type Message = {
  chat: { id: number }; from: { id: number }; text?: string; reply_to_message?: { message_id: number };
  voice?: { file_id: string; file_size?: number }; audio?: { file_id: string; file_size?: number; mime_type?: string; file_name?: string };
};

/** O‘qituvchi botga yozgan yoki aytgan narsa. Savol xabariga javob bo‘lsa, o‘quvchiga yuboriladi. O‘qituvchi bo‘lmasa, hech narsa qilmaydi. */
export async function replyAsk(m: Message) {
  const teacher = String(m.from.id), sql = db();
  if (!(await isTeacher(teacher))) return;
  const say = (text: string, extra: object = {}) => telegram("sendMessage", { chat_id: m.chat.id, text, ...extra });
  const [link] = m.reply_to_message
    ? await sql<{ ask_id: number }[]>`select ask_id from ask_messages where chat_id = ${m.chat.id} and message_id = ${m.reply_to_message.message_id}` : [];
  if (!link) {
    const [{ n }] = await sql`select count(*)::int as n from asks where answered_at is null`;
    if (n) await say(`Qaysi savolga javob berayotganingizni bilolmadim, shuning uchun bu xabar hech kimga yuborilmadi.\n\nSavol xabaridagi "✍️ Shu yerda javob" tugmasini bosing, keyin yozing.`,
      { reply_markup: { inline_keyboard: [[{ text: n === 1 ? "✍️ Kutayotgan savol" : `✍️ Birinchi savol (${n} tadan)`, callback_data: `ask:reply:${(await sql`select id from asks where answered_at is null order by id limit 1`)[0].id}` }]] } });
    return;
  }
  const sound = m.voice ?? m.audio, text = m.text?.trim() ?? "";
  if (!sound && !text) return say("Javobni matn yoki ovozli xabar qilib yuboring.");
  if (text.length > MAX_ANSWER) return say(`Javob juda uzun. ${MAX_ANSWER} ta belgidan qisqaroq yozing.`);
  if ((sound?.file_size ?? 0) > 4 * 1024 * 1024) return say("Ovozli xabar juda uzun. Qisqaroq qilib yuboring.");
  try {
    const voice = sound ? new File([await telegramFile(sound.file_id)], m.audio?.file_name ?? "ovoz.ogg", { type: m.audio?.mime_type ?? "audio/ogg" }) : null;
    if (!(await answerAsk(link.ask_id, teacher, { text, voice })))
      return say("Bu savolga allaqachon javob berilgan, shuning uchun yangisi yuborilmadi. Javobni ilovada o‘zgartirish mumkin: Boshqaruv, Savollar.");
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    return say(e instanceof HttpError ? e.message : "Javob yuborilmadi. Birozdan keyin qayta yuboring.");
  }
  await say("Javob o‘quvchiga yuborildi ✅", { reply_markup: { inline_keyboard: [[{ text: "👥 Dars ostida hammaga ko‘rsatish", callback_data: `ask:share:${link.ask_id}` }]] } });
}
