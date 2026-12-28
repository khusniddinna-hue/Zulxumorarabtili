import { getSettings } from "@/lib/access";
import { db } from "@/lib/db";
import { methods } from "@/lib/payments";
import { userRoute } from "@/lib/route";

export const GET = userRoute(async ({ user }) => {
  const sql = db();
  const [settings, plans, history] = await Promise.all([
    getSettings(),
    sql`select id, title, days, price from plans order by days, price`,
    sql`select id, title, amount, method, status, feedback, created_at from payments
      where user_id = ${user.id} and (method = 'card' or status in ('paid', 'cancelled') and closed_at is not null)
      order by created_at desc limit 10`,
  ]);
  const active = settings.paid || user.role === "admin";
  return {
    paid: settings.paid, paid_until: user.paid_until, free_lessons: settings.free_lessons, history,
    plans: active ? plans : [], methods: methods(settings),
    card: active && settings.card_number ? { number: settings.card_number, holder: settings.card_holder } : null,
  };
});
