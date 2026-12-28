import { db } from "@/lib/db";
import { assertLesson, refreshCompletion } from "@/lib/lessons";
import { intParam, userRoute } from "@/lib/route";
import { award } from "@/lib/xp";

export const POST = userRoute(async ({ user, params }) => {
  const id = intParam(params.id);
  await assertLesson(id, user);
  await db()`insert into lesson_progress (user_id, lesson_id, viewed_at) values (${user.id}, ${id}, now())
    on conflict (user_id, lesson_id) do update set viewed_at = coalesce(lesson_progress.viewed_at, now())`;
  const completed = await refreshCompletion(user.id, id);
  return { ...(await award(user.id, `view:${id}`, 10)), completed };
});
