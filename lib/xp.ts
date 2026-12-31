import { db } from "./db";
import type { Reward } from "./types";

export const TODAY = () => db()`(now() at time zone 'Asia/Tashkent')::date`;

/** Ball beradi. Bir xil `ref` uchun faqat bir marta; kunlik ketma-ketlikni ham yangilaydi. */
export async function award(userId: string, ref: string, amount: number): Promise<Reward> {
  const sql = db();
  return sql.begin(async (tx) => {
    const added = amount > 0
      ? await tx`insert into xp_log (user_id, ref, amount) values (${userId}, ${ref}, ${amount})
                 on conflict do nothing returning amount`
      : [];
    const xp = added.length ? amount : 0;
    const [u] = await tx`
      update users set
        xp = xp + ${xp},
        streak = case when last_active = ${TODAY()} then streak
                      when last_active = ${TODAY()} - 1 then streak + 1 else 1 end,
        best_streak = greatest(best_streak, case when last_active = ${TODAY()} then streak
                      when last_active = ${TODAY()} - 1 then streak + 1 else 1 end),
        last_active = ${TODAY()}
      where id = ${userId} returning streak`;
    await tx`insert into study_days (user_id, day) values (${userId}, ${TODAY()}) on conflict do nothing`;
    return { xp, streak: u.streak as number };
  });
}
