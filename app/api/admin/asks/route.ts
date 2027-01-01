import { db } from "@/lib/db";
import { signVoice } from "@/lib/lessons";
import { adminRoute } from "@/lib/route";

export const GET = adminRoute(async ({ req }) => {
  const waiting = new URL(req.url).searchParams.get("status") !== "done";
  const sql = db();
  const rows = await sql`
    select a.id, a.text, a.created_at, a.answer, a.voice, a.answered_at, a.shared, l.title as lesson, u.first_name, u.last_name, u.username, u.photo_url
    from asks a join lessons l on l.id = a.lesson_id join users u on u.id = a.user_id
    where ${waiting ? sql`a.answered_at is null order by a.id` : sql`a.answered_at is not null order by a.answered_at desc`} limit 50`;
  return rows.map((r) => ({ ...r, voice: signVoice(r.voice) }));
});
