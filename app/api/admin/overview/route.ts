import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";

export const GET = adminRoute(async () => {
  const [row] = await db()`select
    (select count(*)::int from users where role = 'student' and entry = 'approved') as students,
    (select count(*)::int from users where role = 'student' and entry = 'approved' and last_seen > now() - interval '7 days') as active,
    (select count(*)::int from users where role = 'student' and entry = 'pending') as requests,
    (select count(*)::int from submissions where status = 'pending') as pending,
    (select count(*)::int from asks where answered_at is null) as asks,
    (select count(*)::int from payments where method = 'card' and status = 'pending') as payments,
    (select count(*)::int from lesson_progress p join users u on u.id = p.user_id and u.role = 'student' where completed_at is not null) as completions`;
  return row;
});
