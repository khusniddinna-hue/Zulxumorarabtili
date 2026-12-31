import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";
import { TODAY } from "@/lib/xp";

/** Ruxsat so‘rab turganlar alohida ro‘yxatda: admin/requests. */
export const GET = adminRoute(({ req }) => {
  const params = new URL(req.url).searchParams, sql = db();
  const quiet = params.get("sort") === "quiet"; // oxirgi 7 kunda kam shug‘ullanganlar tepada
  const q = `%${(params.get("q") ?? "").replace(/[%_\\]/g, "\\$&")}%`;
  return sql`
    select * from (
    select u.id::text, u.first_name, u.last_name, u.username, u.photo_url, u.role, u.xp, u.streak, u.last_seen, u.group_id, u.paid_until, u.entry,
      (select title from groups g where g.id = u.group_id) as "group",
      (select count(*)::int from lesson_progress p where p.user_id = u.id and completed_at is not null) as completed,
      (select round(avg(score), 1)::float from submissions s where s.user_id = u.id and score is not null) as avg_score,
      (select coalesce(sum(count), 0)::int from listens x where x.user_id = u.id and x.day > ${TODAY()} - 7) as listens,
      (select count(*)::int from study_days d where d.user_id = u.id and d.day > ${TODAY()} - 7) as days
    from users u where concat_ws(' ', first_name, last_name, username) ilike ${q}
    and u.entry <> 'pending'
    ${quiet ? sql`and u.entry = 'approved' and u.role = 'student'` : sql``}
    ) s order by ${quiet ? sql`days, listens, last_seen` : sql`entry = 'approved' desc, last_seen desc`} limit 100`;
});
