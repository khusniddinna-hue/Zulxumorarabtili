import { HttpError } from "@/lib/auth";
import { notify } from "@/lib/bot";
import { db } from "@/lib/db";
import { adminRoute, intParam, text } from "@/lib/route";

export const POST = adminRoute(async ({ req, params }) => {
  const b = await req.json();
  const accepted = b.status === "accepted";
  const score = accepted ? Math.min(10, Math.max(1, intParam(b.score))) : null;
  const feedback = text(b.feedback, 2000);
  if (!accepted && !feedback) throw new HttpError(400, "Nimani to‘g‘rilash kerakligini yozing.");
  const sql = db();
  const [s] = await sql`update submissions s set status = ${accepted ? "accepted" : "revise"}, score = ${score},
      feedback = ${feedback}, reviewed_at = now()
    from lessons l where s.id = ${intParam(params.id)} and l.id = s.lesson_id and s.status = 'pending'
    returning s.user_id::text, s.lesson_id, l.title`;
  if (!s) throw new HttpError(409, "Bu vazifa allaqachon tekshirilgan.");
  // award() ishlatilmaydi: o‘qituvchi tekshirgani o‘quvchining kunlik ketma-ketligiga ta’sir qilmasin.
  if (score) {
    const added = await sql`insert into xp_log (user_id, ref, amount) values (${s.user_id}, ${`score:${s.lesson_id}`}, ${score * 2})
      on conflict do nothing returning amount`;
    if (added.length) await sql`update users set xp = xp + ${score * 2} where id = ${s.user_id}`;
  }
  await notify(s.user_id, accepted
    ? `"${s.title}" vazifangiz qabul qilindi: ${score}/10 ⭐️${feedback ? `\n\n${feedback}` : ""}`
    : `"${s.title}" vazifangizni biroz to‘g‘rilash kerak:\n\n${feedback}`, { button: "Vazifani ochish", go: `homework-${s.lesson_id}` });
});
