import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { FRIEND_XP, INVITER_XP, inviteLink } from "@/lib/invite";
import { text, userRoute } from "@/lib/route";

export const GET = userRoute(async ({ user }) => {
  const [[row], link] = await Promise.all([
    db()`select (select count(*)::int from users where invited_by = ${user.id}) as invited,
      (select count(*)::int from xp_log where user_id = ${user.id} and ref like 'invite:%') as rewarded`,
    inviteLink(`r${user.id}`),
  ]);
  return { ...row, link, inviter_xp: INVITER_XP, friend_xp: FRIEND_XP };
});

/** Taklif havolasi bilan kirgan o‘quvchini do‘stiga yoki guruhiga bog‘laydi. */
export const POST = userRoute(async ({ req, user }) => {
  const code = text((await req.json()).code, 40);
  const sql = db();
  if (user.role === "admin") return { message: "" };
  if (code.startsWith("g")) {
    const [group] = await sql`select id, title from groups where code = ${code.slice(1)}`;
    if (!group) throw new HttpError(404, "Guruh havolasi eskirgan. O‘qituvchidan yangisini so‘rang.");
    if (user.group_id === group.id) return { message: "" };
    const joined = await sql`update users set group_id = ${group.id} where id = ${user.id} and group_id is null returning id`;
    if (!joined.length) throw new HttpError(409, "Siz boshqa guruhdasiz. Guruhni o‘qituvchi almashtira oladi.");
    return { message: `"${group.title}" guruhiga qo‘shildingiz` };
  }
  // Faqat yangi o‘quvchi va faqat undan oldin ro‘yxatdan o‘tgan odam taklifi hisoblanadi.
  if (/^r\d{1,18}$/.test(code)) await sql`update users u set invited_by = i.id from users i
    where u.id = ${user.id} and i.id = ${code.slice(1)}::bigint and i.id <> u.id and u.invited_by is null
      and u.created_at > now() - interval '1 day' and i.created_at < u.created_at
      and not exists (select 1 from lesson_progress p where p.user_id = u.id and p.completed_at is not null)`;
  return { message: "" };
});
