import { db } from "@/lib/db";
import { userRoute } from "@/lib/route";

export const GET = userRoute(async ({ req, user }) => {
  const sql = db();
  const all = new URL(req.url).searchParams.get("period") === "all";
  const scores = all
    ? sql`select id, xp from users where role = 'student' and xp > 0`
    : sql`select u.id, sum(x.amount)::int as xp from xp_log x join users u on u.id = x.user_id and u.role = 'student'
          where x.created_at >= date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent' group by u.id`;
  const rows = await sql`
    with ranked as (select id, xp, rank() over (order by xp desc)::int as place from (${scores}) s)
    select r.place, r.xp, u.first_name, u.last_name, u.photo_url, r.id = ${user.id} as me
    from ranked r join users u on u.id = r.id
    where r.place <= 50 or r.id = ${user.id} order by r.place, u.created_at limit 60`;
  return rows;
});
