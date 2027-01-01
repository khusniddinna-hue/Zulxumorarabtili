import { after } from "next/server";
import { createAsk } from "@/lib/asks";
import { db } from "@/lib/db";
import { assertLesson, signVoice } from "@/lib/lessons";
import { intParam, required, userRoute } from "@/lib/route";
import type { Ask } from "@/lib/types";

/** O‘quvchining o‘z savollari va hammaga ochilganlari. Boshqa o‘quvchining ismi berilmaydi. */
export const GET = userRoute(async ({ user, params }): Promise<Ask[]> => {
  const id = intParam(params.id);
  await assertLesson(id, user);
  const rows = await db()`select id, text, created_at, answer, voice, answered_at, shared, seen, user_id = ${user.id} as mine from asks
    where lesson_id = ${id} and (user_id = ${user.id} or (shared and answered_at is not null)) order by id`;
  return rows.map((r) => ({ ...r, voice: signVoice(r.voice) }) as Ask);
});

export const POST = userRoute(async ({ req, user, params }) => {
  const id = intParam(params.id);
  await assertLesson(id, user);
  after(await createAsk(user, id, required((await req.json()).text, "Savol", 1000)));
});

/** Javoblar ko‘rildi: bosh sahifadagi eslatma ketadi. */
export const PUT = userRoute(async ({ user, params }) => {
  await db()`update asks set seen = true where lesson_id = ${intParam(params.id)} and user_id = ${user.id} and answered_at is not null and not seen`;
});
