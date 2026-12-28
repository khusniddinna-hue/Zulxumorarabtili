import { notify, telegram } from "./bot";
import { db } from "./db";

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
