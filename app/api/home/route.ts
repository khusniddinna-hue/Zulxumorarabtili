import { freeLessons, getSettings, groupOf, hasAccess, inGroup } from "@/lib/access";
import { db } from "@/lib/db";
import { openMistakes } from "@/lib/mistakes";
import { userRoute } from "@/lib/route";
import type { LessonCard, Unit } from "@/lib/types";
import { TODAY } from "@/lib/xp";

export const GET = userRoute(async ({ user }) => {
  const sql = db();
  const admin = user.role === "admin";
  const settings = await getSettings();
  const open = hasAccess(user, settings);
  const [units, lessons, [stats], week, [group], mistakes, [answer]] = await Promise.all([
    sql<Omit<Unit, "lessons">[]>`select u.id, u.title, u.arabic, u.published, u.group_id, g.title as "group"
      from units u left join groups g on g.id = u.group_id where (u.published or ${admin}) and ${inGroup(user)} order by u.position, u.id`,
    sql<LessonCard[]>`
      select l.id, l.unit_id, l.title, l.arabic, l.summary, l.published,
        l.video_url <> '' as has_video, coalesce(gh.homework, l.homework) <> '' as has_homework,
        ${open ? sql`false` : sql`l.id not in (${freeLessons(settings)})`} as locked,
        (select count(*)::int from words w where w.lesson_id = l.id) as words,
        (select count(*)::int from questions q where q.lesson_id = l.id) as questions,
        p.viewed_at is not null as viewed, p.completed_at is not null as completed, p.quiz_best,
        s.status as homework_status
      from lessons l
      left join group_homework gh on gh.lesson_id = l.id and gh.group_id = ${groupOf(user)}::int
      left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id}
      left join submissions s on s.lesson_id = l.id and s.user_id = ${user.id}
      where l.published or ${admin} order by l.position, l.id`,
    sql`select
        (select count(*)::int from words w join lessons l on l.id = w.lesson_id and l.published
          join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
          join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id} and p.viewed_at is not null
          left join word_progress wp on wp.word_id = w.id and wp.user_id = ${user.id}
          where wp.due is null or wp.due <= ${TODAY()}) as due,
        (select last_active < ${TODAY()} - 1 from users where id = ${user.id}) as streak_lost`,
    sql<{ day: number; xp: number }[]>`
      select extract(isodow from created_at at time zone 'Asia/Tashkent')::int as day, sum(amount)::int as xp
      from xp_log where user_id = ${user.id}
        and created_at >= date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
      group by 1`,
    sql`select title from groups where id = ${user.group_id}`,
    openMistakes(user, settings),
    sql`select a.lesson_id, l.title from asks a join lessons l on l.id = a.lesson_id and l.published join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
      where a.user_id = ${user.id} and a.answered_at is not null and not a.seen order by a.answered_at limit 1`,
  ]);
  const days = Array.from({ length: 7 }, (_, i) => week.find((w) => w.day === i + 1)?.xp ?? 0);
  const tashkentDay = (new Date(Date.now() + 5 * 3600e3).getUTCDay() + 6) % 7;
  return {
    user: { ...user, streak: stats.streak_lost ? 0 : user.streak },
    units: units.map((u) => ({ ...u, lessons: lessons.filter((l) => l.unit_id === u.id) })),
    due: stats.due, week: days, today_xp: days[tashkentDay],
    group: group?.title ?? null, paid: settings.paid,
    mistakes: mistakes.length, answer: answer ?? null,
  };
});
