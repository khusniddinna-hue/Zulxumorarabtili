import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { lessonTexts } from "@/lib/arabic";
import { adminRoute, intParam, required } from "@/lib/route";
import type { Activity, ActivityPeriod, Word } from "@/lib/types";
import { mediaByLesson } from "@/lib/views";
import machine from "@/lib/voice.json";
import { TODAY } from "@/lib/xp";

/** O‘quvchining faolligi: ovoz eshitgani, dars qilgan kunlari va har bir dars bo‘yicha natijasi. */
export const GET = adminRoute(async ({ params }): Promise<Activity> => {
  const id = intParam(params.id);
  const sql = db();
  const [user] = await sql`select id::text, first_name, last_name, username, photo_url, last_seen, group_id from users where id = ${id}`;
  if (!user) throw new HttpError(404, "O‘quvchi topilmadi.");
  const period = (since: ReturnType<typeof sql>) => sql<ActivityPeriod[]>`
    select coalesce(sum(count), 0)::int as listens, count(distinct text)::int as texts,
      coalesce(sum(count) filter (where teacher), 0)::int as teacher, coalesce(sum(count) filter (where practice), 0)::int as practice,
      (select count(*)::int from study_days where user_id = ${id} and ${since}) as days,
      (select coalesce(sum(plays), 0)::int from media_views where user_id = ${id} and ${since} and media not like 'listening:%') as videos,
      (select coalesce(sum(plays), 0)::int from media_views where user_id = ${id} and ${since} and media like 'listening:%') as listenings,
      (select coalesce(sum(seconds), 0)::float from media_views where user_id = ${id} and ${since}) as seconds
    from listens where user_id = ${id} and ${since}`;
  const [[today], [week], [all], days, [{ since }], heard, voiced, lessons, words, views] = await Promise.all([
    period(sql`day = ${TODAY()}`), period(sql`day > ${TODAY()} - 7`), period(sql`true`),
    sql<Activity["days"]>`
      select d::date::text as day, exists (select 1 from study_days s where s.user_id = ${id} and s.day = d::date) as studied,
        (select coalesce(sum(count), 0)::int from listens l where l.user_id = ${id} and l.day = d::date) as listens
      from generate_series(${TODAY()} - 6, ${TODAY()}, interval '1 day') d order by d`,
    sql`select min(day)::text as since from listens`,
    sql<{ text: string; n: number }[]>`select text, sum(count)::int as n from listens where user_id = ${id} group by text`,
    sql<{ text: string }[]>`select text from audios`,
    sql`select l.id, l.title, l.arabic, l.body, l.video_url, p.viewed_at is not null as viewed, p.completed_at is not null as completed, p.quiz_best,
        exists (select 1 from questions q where q.lesson_id = l.id) as has_quiz,
        coalesce(gh.homework, l.homework) <> '' as has_homework, s.status as homework_status, s.score
      from lessons l join units u on u.id = l.unit_id
      left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${id}
      left join submissions s on s.lesson_id = l.id and s.user_id = ${id}
      left join group_homework gh on gh.lesson_id = l.id and gh.group_id = ${user.group_id}::int
      where l.published and u.published and (u.group_id is null or u.group_id = ${user.group_id}::int)
      order by u.position, u.id, l.position, l.id`,
    sql<(Word & { lesson_id: number })[]>`select lesson_id, arabic, translit, translation, example, example_translit, example_translation from words`,
    sql<{ lesson_id: number; media: string; plays: number; full: number; seconds: number }[]>`
      select lesson_id, media, sum(plays)::int as plays, sum(completed)::int as "full", sum(seconds)::float as seconds from media_views where user_id = ${id} group by 1, 2`,
  ]);
  const counts = new Map(heard.map((h) => [h.text, h.n])), recorded = new Set(voiced.map((v) => v.text));
  const media = await mediaByLesson(lessons as unknown as { id: number; video_url: string }[]);
  const watched = new Map(views.map((v) => [`${v.lesson_id} ${v.media}`, { plays: v.plays, full: v.full, seconds: v.seconds }]));
  const byLesson = Map.groupBy(words, (w) => w.lesson_id);
  return {
    user: user as unknown as Activity["user"], today, week, all, days: [...days], since,
    lessons: lessons.map(({ body, video_url: _, ...l }) => {
      const texts = lessonTexts({ body, words: byLesson.get(l.id) ?? [] }).map((t) => t.text).filter((t) => recorded.has(t) || t in machine);
      return { ...l, texts: texts.length, heard: texts.filter((t) => counts.has(t)).length, listens: texts.reduce((n, t) => n + (counts.get(t) ?? 0), 0),
        media: media.get(l.id)!.map((m) => ({ ...m, ...(watched.get(`${l.id} ${m.key}`) ?? { plays: 0, full: 0, seconds: 0 }) })) };
    }) as Activity["lessons"],
  };
});

export const PATCH = adminRoute(async ({ req, user, params }) => {
  if (params.id === user.id) throw new HttpError(400, "O‘z huquqingizni o‘zgartira olmaysiz.");
  const role = (await req.json()).role === "admin" ? "admin" : "student";
  await db()`update users set role = ${role}, entry = 'approved' where id = ${required(params.id, "Id")}`;
});
