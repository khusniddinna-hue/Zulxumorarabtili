import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, intParam, required } from "@/lib/route";

// id bo‘lsa tarifni o‘zgartiradi, bo‘lmasa qo‘shadi. Oldingi to‘lovlar o‘zgarmaydi: ular narx va muddatni o‘zida saqlaydi.
export const POST = adminRoute(async ({ req }) => {
  const b = await req.json();
  const plan = { title: required(b.title, "Tarif nomi", 80), days: intParam(b.days), price: intParam(b.price) };
  if (plan.days < 1 || plan.days > 3660) throw new HttpError(400, "Muddat 1 kundan 3660 kungacha bo‘lsin.");
  if (plan.price < 1000 || plan.price > 100_000_000) throw new HttpError(400, "Narx 1 000 dan 100 000 000 so‘mgacha bo‘lsin.");
  const sql = db();
  if (b.id) await sql`update plans set ${sql(plan)} where id = ${intParam(b.id)}`;
  else await sql`insert into plans ${sql(plan)}`;
});
