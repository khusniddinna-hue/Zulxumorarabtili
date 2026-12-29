import { HttpError } from "./auth";
import { notify, telegram } from "./bot";
import { db } from "./db";
import type { User } from "./types";

export const INVITER_XP = 50, FRIEND_XP = 20;

let username: string | undefined;
/** Taklif havolasi: bot kodni ilovaga uzatadi (app/api/telegram). r = do‘st, g = guruh. */
export async function inviteLink(code: string) {
  username ??= (await telegram<{ username: string }>("getMe")).username;
  return `https://t.me/${username}?start=${code}`;
}

/** Taklif qilingan o‘quvchi birinchi darsini tugatganda ikkalasiga ball beradi (bir marta). */
export async function rewardInvite(friend: string) {
  const sql = db();
  const [u] = await sql`select invited_by::text, first_name from users where id = ${friend} and invited_by is not null`;
  if (!u) return;
  // award() ishlatilmaydi: do‘stning darsi taklif qilganning kunlik ketma-ketligiga ta’sir qilmasin.
  const first = await sql.begin(async (tx) => {
    const added = await tx`insert into xp_log ${tx([
      { user_id: u.invited_by, ref: `invite:${friend}`, amount: INVITER_XP }, { user_id: friend, ref: "invited", amount: FRIEND_XP },
    ])} on conflict do nothing returning user_id::text, amount`;
    for (const a of added) await tx`update users set xp = xp + ${a.amount} where id = ${a.user_id}`;
    return added.length > 0;
  });
  if (first) await notify(u.invited_by, `Do‘stingiz ${u.first_name} birinchi darsini tugatdi. Sizga +${INVITER_XP} ball! 🎉`);
}

/** Taklif havolasi bilan kirgan o‘quvchini do‘stiga yoki guruhiga bog‘laydi. */
export async function applyInvite(user: User, code: string) {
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
}
