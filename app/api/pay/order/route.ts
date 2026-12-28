import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkoutUrl, getPlan, methods, payable } from "@/lib/payments";
import { intParam, userRoute } from "@/lib/route";

// Click yoki Payme uchun buyurtma ochadi. To‘langanini to‘lov tizimining o‘zi /api/click yoki /api/payme ga xabar qiladi.
export const POST = userRoute(async ({ req, user }) => {
  const settings = await payable(user.role);
  const b = await req.json();
  const method = b.method === "click" ? "click" : "payme";
  if (!methods(settings)[method]) throw new HttpError(400, "Bu to‘lov usuli hozircha yoqilmagan.");
  const plan = await getPlan(intParam(b.plan));
  const sql = db();
  // Tugma qayta bosilsa, yaqinda ochilgan xuddi shunday buyurtma ishlatiladi.
  const [open] = await sql`select id from payments where user_id = ${user.id} and method = ${method} and status = 'pending'
    and title = ${plan.title} and days = ${plan.days} and amount = ${plan.price} and created_at > now() - interval '1 hour' order by id desc limit 1`;
  const [order] = open ? [open] : await sql`insert into payments (user_id, title, days, amount, method)
    values (${user.id}, ${plan.title}, ${plan.days}, ${plan.price}, ${method}) returning id`;
  return { url: checkoutUrl(method, order.id, plan.price) };
});
