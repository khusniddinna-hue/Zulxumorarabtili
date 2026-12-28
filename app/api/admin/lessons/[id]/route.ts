import { after } from "next/server";
import { HttpError } from "@/lib/auth";
import { notifyStudents } from "@/lib/bot";
import { db } from "@/lib/db";
import { adminRoute, intParam, required, text } from "@/lib/route";
import type { Question, Word } from "@/lib/types";

export const maxDuration = 60; // ko‘p o‘quvchiga xabar yuborishga vaqt kerak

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

  await db().begin(async (tx) => {
    const [found] = await tx`update lessons set title = ${required(b.title, "Dars nomi", 120)}, arabic = ${text(b.arabic, 20)},
      summary = ${text(b.summary, 300)}, video_url = ${video}, body = ${text(b.body, 20000)}, homework = ${text(b.homework, 3000)},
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
      if (q.id > 0) await tx`update questions set prompt = ${prompt}, options = ${options}, answer = ${q.answer},
        explanation = ${explanation}, position = ${position} where id = ${q.id} and lesson_id = ${id}`;
      else await tx`insert into questions (lesson_id, prompt, options, answer, explanation, position)
        values (${id}, ${prompt}, ${options}, ${q.answer}, ${explanation}, ${position})`;
    }
  });

  // "Yangi dars" xabari har bir dars uchun faqat bir marta va faqat o‘quvchi uni ko‘ra olsa yuboriladi.
  if (!b.published || !b.notify) return;
  const [fresh] = await db()`update lessons l set announced = true from units u
    where l.id = ${id} and not l.announced and l.published and u.id = l.unit_id and u.published returning l.title, l.summary`;
  if (!fresh) return;
  after(() => notifyStudents(`Yangi dars chiqdi: ${fresh.title} 📖${fresh.summary ? `\n\n${fresh.summary}` : ""}`, id));
  const [{ n }] = await db()`select count(*)::int as n from users where role = 'student'`;
  return { ok: true, notified: n };
});

export const DELETE = adminRoute(async ({ params }) => {
  await db()`delete from lessons where id = ${intParam(params.id)}`;
});
