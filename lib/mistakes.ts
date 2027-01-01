import { freeLessons, hasAccess, inGroup, type Settings } from "./access";
import { db } from "./db";
import type { Mistake, User } from "./types";

/** Testdagi javoblarni yozadi. Birinchi javob o‘zgarmaydi, `open` esa oxirgisiga qarab: to‘g‘ri javob xatoni yopadi. */
export async function saveAnswers(userId: string, answers: { id: number; answer: number; picked: number }[]) {
  if (!answers.length) return;
  const sql = db();
  const rows = answers.map((q) => ({
    user_id: userId, question_id: q.id, first_answer: q.picked, first_right: q.picked === q.answer, open: q.picked !== q.answer,
  }));
  await sql`insert into question_answers ${sql(rows)}
    on conflict (user_id, question_id) do update set open = excluded.open, answered_at = now()`;
}

/** Tuzatilmagan xatolar: faqat hozir o‘quvchiga ochiq darslardan. */
export function openMistakes(user: User, settings: Settings) {
  const sql = db();
  return sql<Mistake[]>`
    select q.id, q.prompt, q.options, q.answer, q.explanation, l.title as lesson
    from question_answers a join questions q on q.id = a.question_id
    join lessons l on l.id = q.lesson_id and l.published join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
    where a.user_id = ${user.id} and a.open ${hasAccess(user, settings) ? sql`` : sql`and l.id in (${freeLessons(settings)})`}
    order by a.answered_at, q.id limit 99`;
}
