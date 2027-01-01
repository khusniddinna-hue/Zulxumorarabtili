import { createHash } from "node:crypto";
import { after } from "next/server";
import { audience } from "@/lib/access";
import { HttpError } from "@/lib/auth";
import { broadcast } from "@/lib/bot";
import { db } from "@/lib/db";
import { adminRoute, intParam, required, text } from "@/lib/route";
import { deleteFiles } from "@/lib/storage";
import type { Question, Word } from "@/lib/types";

export const maxDuration = 300; // ko‘p o‘quvchiga xabar yuborishga vaqt kerak

// Butun darsni bir yo‘la saqlaydi. id’si bor so‘z/savollar yangilanadi (o‘quvchi natijasi saqlanadi), ro‘yxatda yo‘qlari o‘chadi.
export const PUT = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id);
  const b = await req.json();
  const video = text(b.video_url, 500);
  if (video && !/^https:\/\//i.test(video)) throw new HttpError(400, "Video havolasi https:// bilan boshlanishi kerak.");
  const words = (b.words as Word[]).filter((w) => w.arabic?.trim());
  const questions = (b.questions as Question[]).map((q, i) => {
    const options = q.options.map((o) => text(o, 200));
    if (!q.prompt.trim() || options.length < 2 || options.some((o) => !o) || !(q.answer >= 0 && q.answer < options.length))
      throw new HttpError(400, `${i + 1}-savol to‘liq emas: matn, barcha variantlar va to‘g‘ri javob kerak.`);
    return { ...q, options };
  });

  const homework = text(b.homework, 3000);
  const before = await db().begin(async (tx) => {
    const [old] = await tx`select homework from lessons where id = ${id} for update`;
    const [found] = await tx`update lessons set title = ${required(b.title, "Dars nomi", 120)}, arabic = ${text(b.arabic, 20)},
      summary = ${text(b.summary, 300)}, video_url = ${video}, body = ${text(b.body, 20000)}, homework = ${homework},
      published = ${!!b.published} where id = ${id} returning id`;
    if (!found) throw new HttpError(404, "Dars topilmadi.");

    await tx`delete from words where lesson_id = ${id} and id <> all(${words.map((w) => w.id).filter((x) => x > 0)}::int[])`;
    for (const [position, w] of words.entries()) {
      const row = {
        arabic: text(w.arabic, 60), translit: text(w.translit, 120), translation: text(w.translation, 200), example: text(w.example, 200),
        example_translit: text(w.example_translit, 300), example_translation: text(w.example_translation, 300), position,
      };
      if (w.id > 0) await tx`update words set ${tx(row)} where id = ${w.id} and lesson_id = ${id}`;
      else await tx`insert into words ${tx({ ...row, lesson_id: id })}`;
    }

    await tx`delete from questions where lesson_id = ${id} and id <> all(${questions.map((q) => q.id).filter((x) => x > 0)}::int[])`;
    for (const [position, q] of questions.entries()) {
      const prompt = text(q.prompt, 500), explanation = text(q.explanation, 500), options = tx.json(q.options);
      // Variantlari yoki javobi o‘zgargan savol yangi savol hisoblanadi: eski javoblar unga to‘g‘ri kelmaydi.
      if (q.id > 0) await tx`delete from question_answers a using questions o where o.id = ${q.id} and a.question_id = o.id
        and (o.options <> ${options} or o.answer <> ${q.answer})`;
      if (q.id > 0) await tx`update questions set prompt = ${prompt}, options = ${options}, answer = ${q.answer},
        explanation = ${explanation}, position = ${position} where id = ${q.id} and lesson_id = ${id}`;
      else await tx`insert into questions (lesson_id, prompt, options, answer, explanation, position)
        values (${id}, ${prompt}, ${options}, ${q.answer}, ${explanation}, ${position})`;
    }
    return old.homework as string;
  });

  if (!b.published) return;
  // "Yangi dars" xabari har bir dars uchun faqat bir marta va faqat o‘quvchi uni ko‘ra olsa yuboriladi.
  const [fresh] = b.notify ? await db()`update lessons l set announced = true from units u
    where l.id = ${id} and not l.announced and l.published and u.id = l.unit_id and u.published returning l.title, l.summary` : [];
  if (fresh) {
    const message = `Yangi dars chiqdi: ${fresh.title} 📖${fresh.summary ? `\n\n${fresh.summary}` : ""}${homework ? "\n\nUyga vazifasi ham bor." : ""}`;
    return send(`lesson:${id}`, message, "Darsni ochish", `lesson-${id}`);
  }
  // Oldin chiqqan darsga vazifa qo‘shilsa yoki o‘zgarsa, "Yangi vazifa" xabari.
  if (b.notify_homework && homework && homework !== before)
    return send(`homework:${id}:${createHash("sha1").update(homework).digest("hex").slice(0, 12)}`,
      `Yangi vazifa: ${b.title} 📝\n\n${homework.slice(0, 500)}`, "Vazifani ochish", `homework-${id}`, true);

  async function send(ref: string, message: string, button: string, go: string, common = false) {
    const students = await audience(id, { common });
    after(() => broadcast(ref, students.map((s) => ({ id: s.id, text: message, button, go }))));
    return { ok: true, notified: students.length };
  }
});

export const DELETE = adminRoute(async ({ params }) => {
  const id = intParam(params.id), sql = db();
  const files = await sql<{ key: string }[]>`select key from lesson_files where lesson_id = ${id}
    union all select key from listenings where lesson_id = ${id} and key is not null
    union all select voice->>'key' from asks where lesson_id = ${id} and voice is not null`;
  await sql`delete from lessons where id = ${id}`;
  await deleteFiles(files.map((f) => f.key));
});
