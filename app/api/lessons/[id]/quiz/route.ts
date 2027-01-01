import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertLesson, refreshCompletion } from "@/lib/lessons";
import { saveAnswers } from "@/lib/mistakes";
import { intParam, userRoute } from "@/lib/route";
import { award } from "@/lib/xp";

// answers: { [savol id]: tanlangan variant }. Har bir savol uchun ball faqat birinchi to‘g‘ri javobda beriladi.
export const POST = userRoute(async ({ req, user, params }) => {
  const id = intParam(params.id);
  await assertLesson(id, user);
  const { answers } = (await req.json()) as { answers?: Record<string, number> };
  const sql = db();
  const questions = await sql<{ id: number; answer: number }[]>`select id, answer from questions where lesson_id = ${id}`;
  if (!questions.length || !answers) throw new HttpError(400, "Bu darsda test yo‘q.");
  const right = questions.filter((q) => answers[q.id] === q.answer);
  const percent = Math.round((right.length / questions.length) * 100);

  await sql`insert into lesson_progress (user_id, lesson_id, quiz_best) values (${user.id}, ${id}, ${percent})
    on conflict (user_id, lesson_id) do update set quiz_best = greatest(coalesce(lesson_progress.quiz_best, 0), excluded.quiz_best)`;
  await saveAnswers(user.id, questions.filter((q) => Number.isInteger(answers[q.id])).map((q) => ({ ...q, picked: answers[q.id] })));
  const completed = await refreshCompletion(user.id, id);

  let streak = 0;
  if (right.length) {
    const rows = right.map((q) => ({ user_id: user.id, ref: `question:${q.id}`, amount: 2 }));
    const added = await sql`insert into xp_log ${sql(rows)} on conflict do nothing returning amount`;
    if (added.length) await sql`update users set xp = xp + ${added.length * 2} where id = ${user.id}`;
    ({ streak } = await award(user.id, `quiz:${id}`, 0));
    return { xp: added.length * 2, streak, percent, right: right.length, total: questions.length, completed };
  }
  return { xp: 0, streak, percent, right: 0, total: questions.length, completed };
});
