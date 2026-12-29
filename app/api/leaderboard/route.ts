import { db } from "@/lib/db";
import { intParam, userRoute } from "@/lib/route";

export const GET = userRoute(async ({ req, user }) => {
  const sql = db();
  const params = new URL(req.url).searchParams;
  // O‘quvchi faqat o‘z guruhini, o‘qituvchi istalgan guruhni ko‘radi.
  const group = params.has("group") ? (user.role === "admin" ? intParam(params.get("group")) : user.group_id) : null;
  const members = group ? sql`and u.group_id = ${group}` : sql``;
  const all = params.get("period") === "all";
  const scores = all
    ? sql`select u.id, u.xp from users u where u.role = 'student' and u.entry = 'approved' and u.xp > 0 ${members}`
    : sql`select u.id, sum(x.amount)::int as xp from xp_log x join users u on u.id = x.user_id and u.role = 'student' and u.entry = 'approved' ${members}
          where x.created_at >= date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent' group by u.id`;
  const rows = await sql`
    with ranked as (select id, xp, rank() over (order by xp desc)::int as place from (${scores}) s)
    select r.place, r.xp, u.first_name, u.last_name, u.photo_url, r.id = ${user.id} as me
    from ranked r join users u on u.id = r.id
    where r.place <= 50 or r.id = ${user.id} order by r.place, u.created_at limit 60`;
  return rows;
});
