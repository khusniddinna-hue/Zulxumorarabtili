import { freeLessons, getSettings, hasAccess, inGroup } from "@/lib/access";
import { letterLine, LETTERS, SIMILAR, syllable } from "@/lib/arabic";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertLesson, audioFor } from "@/lib/lessons";
import { intParam, userRoute } from "@/lib/route";
import { PRACTICE_KINDS, type PracticeData, type PracticeWord } from "@/lib/types";
import { award, TODAY } from "@/lib/xp";

const lettersOf = (bodies: string[]) =>
  [...new Set(bodies.flatMap((b) => b.split("\n")).flatMap((line) => letterLine(line.trim()) ?? []).map((l) => l.char))];
const SOUNDS = [...SIMILAR.flat().map(syllable), ...[...LETTERS.values()].map((l) => l.name)];

/** Mashq uchun so‘z va harflar: bitta darsniki yoki o‘tilgan darslardan aralash. `pool` test variantlari uchun. */
export const GET = userRoute(async ({ req, user }): Promise<PracticeData> => {
  const param = new URL(req.url).searchParams.get("lesson");
  const lesson = param === null ? null : intParam(param);
  if (lesson !== null) await assertLesson(lesson, user);
  const sql = db();
  const settings = await getSettings();
  // Qur’on so‘zlarining harfi almashtirilgan (noto‘g‘ri) yozuvi hech qachon ko‘rsatilmaydi.
  const swap = sql`u.title !~* '(qur.?.?on|sura|oyat|tajvid|namoz|duo)' and l.title !~* '(qur.?.?on|sura|oyat|tajvid|namoz|duo)'`;
  // Hali hech bir dars o‘tilmagan bo‘lsa, birinchi dars beriladi (u obunasiz ham ochiq bo‘lsa).
  const open = await sql<{ id: number; body: string }[]>`
    with open as (
      select l.id, l.body, p.viewed_at is not null as viewed, row_number() over (order by u.position, u.id, l.position, l.id) as n,
        ${hasAccess(user, settings) ? sql`true` : sql`l.id in (${freeLessons(settings)})`} as allowed
      from lessons l join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
      left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id}
      where l.published and exists (select 1 from words w where w.lesson_id = l.id)
    )
    select id, body from open where viewed or (n = 1 and allowed and not exists (select 1 from open where viewed))`;
  const wordsOf = (ids: number[], order: ReturnType<typeof sql>) => sql<PracticeWord[]>`
    select w.id, w.arabic, w.translit, w.translation, ${swap} as swap
    from words w join lessons l on l.id = w.lesson_id join units u on u.id = l.unit_id
    where w.lesson_id = any(${ids}::int[]) order by ${order}`;
  const mixed = await wordsOf(open.map((l) => l.id), sql`random() limit 80`);
  const own = lesson === null ? mixed : await wordsOf([lesson], sql`w.position, w.id`);
  const bodies = lesson === null ? open : await sql<{ body: string }[]>`select body from lessons where id = ${lesson}`;
  return {
    words: [...own], pool: lesson === null ? [] : [...mixed], letters: lettersOf(bodies.map((l) => l.body)),
    audio: await audioFor([...own.map((w) => w.arabic), ...SOUNDS]),
  };
});

// Har bir mashq turi uchun ball kuniga bir marta beriladi.
export const POST = userRoute(async ({ req, user }) => {
  const { kind } = await req.json();
  if (!PRACTICE_KINDS.includes(kind)) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  const [{ today }] = await db()`select ${TODAY()}::text as today`;
  return award(user.id, `practice:${kind}:${today}`, 5);
});
