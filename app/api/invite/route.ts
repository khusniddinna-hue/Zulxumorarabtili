import { db } from "@/lib/db";
import { applyInvite, FRIEND_XP, INVITER_XP, inviteLink } from "@/lib/invite";
import { text, userRoute } from "@/lib/route";

export const GET = userRoute(async ({ user }) => {
  const [[row], link] = await Promise.all([
    db()`select (select count(*)::int from users where invited_by = ${user.id} and entry = 'approved') as invited,
      (select count(*)::int from xp_log where user_id = ${user.id} and ref like 'invite:%') as rewarded`,
    inviteLink(`r${user.id}`),
  ]);
  return { ...row, link, inviter_xp: INVITER_XP, friend_xp: FRIEND_XP };
});

export const POST = userRoute(async ({ req, user }) => applyInvite(user, text((await req.json()).code, 40)));
