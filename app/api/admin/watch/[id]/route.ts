import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, intParam } from "@/lib/route";
import type { WatchDetail } from "@/lib/types";
import { mediaByLesson } from "@/lib/views";

/** Bitta dars: har bir o‘quvchi video va listeningni necha marta ko‘rgan. Ko‘rmaganlar ham ro‘yxatda. */
export const GET = adminRoute(async ({ params }): Promise<WatchDetail> => {
  const id = intParam(params.id), sql = db();
  const [lesson] = await sql<{ id: number; title: string; video_url: string; group_id: number | null }[]>`
    select l.id, l.title, l.video_url, u.group_id from lessons l join units u on u.id = l.unit_id where l.id = ${id}`;
  if (!lesson) throw new HttpError(404, "Dars topilmadi.");
  const [media, students, views] = await Promise.all([
    mediaByLesson([lesson]),
    sql<Omit<WatchDetail["students"][number], "views">[]>`
      select s.id::text, s.first_name, s.last_name, s.photo_url, g.title as "group" from users s left join groups g on g.id = s.group_id
      where s.role = 'student' and s.entry = 'approved' and (${lesson.group_id}::int is null or s.group_id = ${lesson.group_id}::int)
      order by s.first_name, s.last_name, s.id`,
    sql<{ user_id: string; media: string; plays: number; full: number; seconds: number; last: string }[]>`
      select user_id::text, media, sum(plays)::int as plays, sum(completed)::int as "full", sum(seconds)::float as seconds, max(day)::text as last
      from media_views where lesson_id = ${id} group by 1, 2`,
  ]);
  const byUser = Map.groupBy(views, (v) => v.user_id);
  return {
    title: lesson.title, media: media.get(id)!,
    students: students.map((s) => ({ ...s, views: Object.fromEntries((byUser.get(s.id) ?? []).map(({ user_id: _, media: key, ...v }) => [key, v])) })),
  };
});
