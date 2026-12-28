import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, intParam, required, text } from "@/lib/route";

export const PATCH = adminRoute(async ({ req, params }) => {
  const b = await req.json();
  await db()`update units set title = ${required(b.title, "Bo‘lim nomi", 120)}, arabic = ${text(b.arabic, 20)},
    published = ${!!b.published},
    group_id = ${b.group_id === undefined ? db()`group_id` : b.group_id === null ? null : intParam(b.group_id)} where id = ${intParam(params.id)}`;
});

export const DELETE = adminRoute(async ({ params }) => {
  const id = intParam(params.id);
  const [{ n }] = await db()`select count(*)::int as n from lessons where unit_id = ${id}`;
  if (n) throw new HttpError(400, "Avval bo‘limdagi darslarni o‘chiring yoki bo‘limni yashiring.");
  await db()`delete from units where id = ${id}`;
});
