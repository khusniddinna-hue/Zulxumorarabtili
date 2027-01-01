import { getSettings } from "@/lib/access";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertLesson } from "@/lib/lessons";
import { openMistakes, saveAnswers } from "@/lib/mistakes";
import { intParam, userRoute } from "@/lib/route";
import { award } from "@/lib/xp";

const ROUND = 10;

export const GET = userRoute(async ({ user }) => (await openMistakes(user, await getSettings())).slice(0, ROUND));

/** { question, answer }: bitta xato ustida ishlash. Ball testdagidek: har bir savolning birinchi to‘g‘ri javobiga. */
export const POST = userRoute(async ({ req, user }) => {
  const b = await req.json();
  const id = intParam(b.question), picked = intParam(b.answer);
  const [q] = await db()<{ id: number; answer: number; lesson_id: number }[]>`
    select q.id, q.answer, q.lesson_id from questions q join question_answers a on a.question_id = q.id and a.user_id = ${user.id} where q.id = ${id}`;
  if (!q) throw new HttpError(404, "Savol topilmadi.");
  await assertLesson(q.lesson_id, user);
  await saveAnswers(user.id, [{ ...q, picked }]);
  return award(user.id, `question:${id}`, picked === q.answer ? 2 : 0);
});
