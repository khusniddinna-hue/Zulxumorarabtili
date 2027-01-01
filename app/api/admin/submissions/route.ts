import { db } from "@/lib/db";
import { signFiles, signVoice } from "@/lib/lessons";
import { adminRoute } from "@/lib/route";

export const GET = adminRoute(async ({ req }) => {
  const pending = new URL(req.url).searchParams.get("status") !== "done";
  const sql = db();
  const rows = await sql`
    select s.id, s.lesson_id, s.note, s.files, s.status, s.score, s.feedback, s.voice, s.submitted_at,
      l.title as lesson, coalesce(gh.homework, l.homework) as homework, u.first_name, u.last_name, u.username, u.photo_url
    from submissions s join lessons l on l.id = s.lesson_id join users u on u.id = s.user_id
    left join group_homework gh on gh.lesson_id = l.id and gh.group_id = u.group_id
    where ${pending ? sql`s.status = 'pending'` : sql`s.status <> 'pending'`}
    order by ${pending ? sql`s.submitted_at` : sql`s.reviewed_at desc`} limit 50`;
  return rows.map((r) => ({ ...r, files: signFiles(r.files), voice: signVoice(r.voice) }));
});
