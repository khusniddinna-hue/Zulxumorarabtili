import { HttpError } from "@/lib/auth";
import { notify } from "@/lib/bot";
import { db } from "@/lib/db";
import { adminRoute, fields, intParam, text } from "@/lib/route";
import { deleteFiles, saveFile } from "@/lib/storage";

export const POST = adminRoute(async ({ req, params }) => {
  const { b, voice: recording } = await fields(req);
  const id = intParam(params.id);
  const accepted = b.status === "accepted";
  const score = accepted ? Math.min(10, Math.max(1, intParam(b.score))) : null;
  const feedback = text(b.feedback, 2000);
  if (!accepted && !feedback && !recording) throw new HttpError(400, "Nimani to‘g‘rilash kerakligini yozing yoki ayting.");
  const sql = db();
  const [old] = await sql`select voice from submissions where id = ${id} and status = 'pending'`;
  if (!old) throw new HttpError(409, "Bu vazifa allaqachon tekshirilgan.");
  const voice = recording && await saveFile("feedback", recording, "audio");
  const [s] = await sql`update submissions s set status = ${accepted ? "accepted" : "revise"}, score = ${score},
      feedback = ${feedback}, voice = ${voice && sql.json(voice)}, reviewed_at = now()
    from lessons l where s.id = ${id} and l.id = s.lesson_id and s.status = 'pending'
    returning s.user_id::text, s.lesson_id, l.title`;
  if (!s) {
    if (voice) await deleteFiles([voice.key]);
    throw new HttpError(409, "Bu vazifa allaqachon tekshirilgan.");
  }
  if (old.voice) await deleteFiles([old.voice.key]);
  // award() ishlatilmaydi: o‘qituvchi tekshirgani o‘quvchining kunlik ketma-ketligiga ta’sir qilmasin.
  if (score) {
    const added = await sql`insert into xp_log (user_id, ref, amount) values (${s.user_id}, ${`score:${s.lesson_id}`}, ${score * 2})
      on conflict do nothing returning amount`;
    if (added.length) await sql`update users set xp = xp + ${score * 2} where id = ${s.user_id}`;
  }
  const listen = voice ? "\n\n🎤 O‘qituvchi ovozli izoh ham qoldirdi, uni ilovada eshiting." : "";
  await notify(s.user_id, (accepted
    ? `"${s.title}" vazifangiz qabul qilindi: ${score}/10 ⭐️${feedback ? `\n\n${feedback}` : ""}`
    : `"${s.title}" vazifangizni biroz to‘g‘rilash kerak${feedback ? `:\n\n${feedback}` : "."}`) + listen, { button: "Vazifani ochish", go: `homework-${s.lesson_id}` });
});
