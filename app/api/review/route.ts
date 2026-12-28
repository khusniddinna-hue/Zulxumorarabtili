import { inGroup } from "@/lib/access";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { audioFor } from "@/lib/lessons";
import { intParam, userRoute } from "@/lib/route";
import type { Word } from "@/lib/types";
import { award, TODAY } from "@/lib/xp";

// Leitner usuli: to‘g‘ri bilsa so‘z keyingi qutiga o‘tadi va kamroq so‘raladi.
const DAYS = [0, 1, 3, 7, 16, 35];

export const GET = userRoute(async ({ user }) => {
  const words = await db()<Word[]>`
    select w.id, w.arabic, w.translit, w.translation, w.example, w.example_translit, w.example_translation,
      coalesce(wp.box, 0) as box
    from words w join lessons l on l.id = w.lesson_id and l.published
    join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
    join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id} and p.viewed_at is not null
    left join word_progress wp on wp.word_id = w.id and wp.user_id = ${user.id}
    where wp.due is null or wp.due <= ${TODAY()}
    order by wp.due nulls last, l.position, w.position limit 20`;
  return { words: [...words], audio: await audioFor(words.flatMap((w) => [w.arabic, w.example])) };
});

export const POST = userRoute(async ({ req, user }) => {
  const body = await req.json();
  const id = intParam(body.word);
  const sql = db();
  const [word] = await sql`select w.id, coalesce(wp.box, 0) as box from words w
    left join word_progress wp on wp.word_id = w.id and wp.user_id = ${user.id} where w.id = ${id}`;
  if (!word) throw new HttpError(404, "So‘z topilmadi.");
  const [{ today }] = await sql`select ${TODAY()}::text as today`;
  // Bir kunda bir so‘z faqat bir marta yuqori qutiga ko‘tariladi.
  const reward = await award(user.id, `word:${id}:${today}`, body.known ? 1 : 0);
  const box = body.known ? (reward.xp ? Math.min(word.box + 1, DAYS.length - 1) : word.box) : 0;
  await sql`insert into word_progress (user_id, word_id, box, due) values (${user.id}, ${id}, ${box}, ${TODAY()} + ${DAYS[box]}::int)
    on conflict (user_id, word_id) do update set box = excluded.box, due = excluded.due`;
  return reward;
});
