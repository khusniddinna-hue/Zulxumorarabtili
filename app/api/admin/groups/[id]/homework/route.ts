import { createHash } from "node:crypto";
import { after } from "next/server";
import { audience } from "@/lib/access";
import { broadcast } from "@/lib/bot";
import { db } from "@/lib/db";
import { adminRoute, intParam, text } from "@/lib/route";

export const maxDuration = 300;

/** Dars vazifasini shu guruh uchun almashtiradi va guruhga xabar beradi. Bo‘sh matn: umumiy vazifa qaytadi. */
export const PUT = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id);
  const b = await req.json();
  const lesson = intParam(b.lesson), homework = text(b.homework, 3000);
  if (!homework) {
    await db()`delete from group_homework where group_id = ${id} and lesson_id = ${lesson}`;
    return;
  }
  await db()`insert into group_homework (group_id, lesson_id, homework) values (${id}, ${lesson}, ${homework})
    on conflict (group_id, lesson_id) do update set homework = excluded.homework`;
  if (!b.notify) return;
  const [students, [l]] = await Promise.all([audience(lesson, { group: id }), db()`select title from lessons where id = ${lesson}`]);
  const ref = `homework:${lesson}:g${id}:${createHash("sha1").update(homework).digest("hex").slice(0, 12)}`;
  const message = `Yangi vazifa: ${l.title} 📝\n\n${homework.slice(0, 500)}`;
  after(() => broadcast(ref, students.map((s) => ({ id: s.id, text: message, button: "Vazifani ochish", go: `homework-${lesson}` }))));
  return { ok: true, notified: students.length };
});
