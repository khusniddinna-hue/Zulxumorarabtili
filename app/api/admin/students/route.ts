import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";

/** Ruxsat so‘rab turganlar alohida ro‘yxatda: admin/requests. */
export const GET = adminRoute(({ req }) => {
  const q = `%${(new URL(req.url).searchParams.get("q") ?? "").replace(/[%_\\]/g, "\\$&")}%`;
  return db()`
    select u.id::text, u.first_name, u.last_name, u.username, u.photo_url, u.role, u.xp, u.streak, u.last_seen, u.group_id, u.paid_until, u.entry,
      (select title from groups g where g.id = u.group_id) as "group",
      (select count(*)::int from lesson_progress p where p.user_id = u.id and completed_at is not null) as completed,
      (select round(avg(score), 1)::float from submissions s where s.user_id = u.id and score is not null) as avg_score
    from users u where concat_ws(' ', first_name, last_name, username) ilike ${q}
    and u.entry <> 'pending'
    order by u.entry = 'approved' desc, last_seen desc limit 100`;
});
