import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";
import type { WatchLesson } from "@/lib/types";
import { mediaByLesson } from "@/lib/views";

/** Video yoki listening qo‘yilgan darslar: har birini nechta o‘quvchi ko‘rgan. */
export const GET = adminRoute(async (): Promise<WatchLesson[]> => {
  const sql = db();
  const [lessons, seen] = await Promise.all([
    sql<{ id: number; title: string; arabic: string; video_url: string; students: number }[]>`
      select l.id, l.title, l.arabic, l.video_url,
        (select count(*)::int from users s where s.role = 'student' and s.entry = 'approved' and (u.group_id is null or u.group_id = s.group_id)) as students
      from lessons l join units u on u.id = l.unit_id where l.published and u.published order by u.position, u.id, l.position, l.id`,
    sql<{ lesson_id: number; media: string; n: number }[]>`
      select v.lesson_id, v.media, count(distinct v.user_id)::int as n from media_views v join lessons l on l.id = v.lesson_id join units u on u.id = l.unit_id
      join users s on s.id = v.user_id and s.role = 'student' and s.entry = 'approved' and (u.group_id is null or u.group_id = s.group_id)
      where v.plays > 0 group by 1, 2`,
  ]);
  const counts = new Map(seen.map((s) => [`${s.lesson_id} ${s.media}`, s.n])), media = await mediaByLesson(lessons);
  return lessons.map(({ video_url: _, ...l }) => ({ ...l, media: media.get(l.id)!.map((m) => ({ ...m, seen: counts.get(`${l.id} ${m.key}`) ?? 0 })) }))
    .filter((l) => l.media.length);
});
