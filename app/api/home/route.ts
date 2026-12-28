import { db } from "@/lib/db";
import { userRoute } from "@/lib/route";
import type { LessonCard, Unit } from "@/lib/types";
import { TODAY } from "@/lib/xp";

export const GET = userRoute(async ({ user }) => {
  const sql = db();
  const admin = user.role === "admin";
  const [units, lessons, [stats], week] = await Promise.all([
    sql<Omit<Unit, "lessons">[]>`select id, title, arabic, published from units where published or ${admin} order by position, id`,
    sql<LessonCard[]>`
      select l.id, l.unit_id, l.title, l.arabic, l.summary, l.published,
        l.video_url <> '' as has_video, l.homework <> '' as has_homework,
        (select count(*)::int from words w where w.lesson_id = l.id) as words,
        (select count(*)::int from questions q where q.lesson_id = l.id) as questions,
        p.viewed_at is not null as viewed, p.completed_at is not null as completed, p.quiz_best,
        s.status as homework_status
      from lessons l
      left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id}
      left join submissions s on s.lesson_id = l.id and s.user_id = ${user.id}
      where l.published or ${admin} order by l.position, l.id`,
    sql`select
        (select count(*)::int from words w join lessons l on l.id = w.lesson_id and l.published
          join units u on u.id = l.unit_id and u.published
          join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id} and p.viewed_at is not null
          left join word_progress wp on wp.word_id = w.id and wp.user_id = ${user.id}
          where wp.due is null or wp.due <= ${TODAY()}) as due,
        (select last_active < ${TODAY()} - 1 from users where id = ${user.id}) as streak_lost`,
    sql<{ day: number; xp: number }[]>`
      select extract(isodow from created_at at time zone 'Asia/Tashkent')::int as day, sum(amount)::int as xp
      from xp_log where user_id = ${user.id}
        and created_at >= date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
      group by 1`,
  ]);
  const days = Array.from({ length: 7 }, (_, i) => week.find((w) => w.day === i + 1)?.xp ?? 0);
  const tashkentDay = (new Date(Date.now() + 5 * 3600e3).getUTCDay() + 6) % 7;
  return {
    user: { ...user, streak: stats.streak_lost ? 0 : user.streak },
    units: units.map((u) => ({ ...u, lessons: lessons.filter((l) => l.unit_id === u.id) })),
    due: stats.due, week: days, today_xp: days[tashkentDay],
  };
});
