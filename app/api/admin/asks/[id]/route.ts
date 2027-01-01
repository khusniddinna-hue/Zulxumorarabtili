import { answerAsk } from "@/lib/asks";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, fields, intParam, text } from "@/lib/route";
import { deleteFiles } from "@/lib/storage";

/** Javob: text, voice (fayl), shared, keep (oldingi ovoz qolsin), again (berilgan javobni almashtirish). */
export const POST = adminRoute(async ({ req, user, params }) => {
  const { b, voice } = await fields(req);
  const done = await answerAsk(intParam(params.id), user.id, { text: text(b.text, 3000), voice, keepVoice: b.keep === "1", shared: b.shared === "1" }, b.again === "1");
  if (!done) throw new HttpError(409, "Bu savolga hozirgina javob berilgan (botda yoki boshqa o‘qituvchi).");
});

export const DELETE = adminRoute(async ({ params }) => {
  const [row] = await db()`delete from asks where id = ${intParam(params.id)} returning voice`;
  if (row?.voice) await deleteFiles([row.voice.key]);
});
