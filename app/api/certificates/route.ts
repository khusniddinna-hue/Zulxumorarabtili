import { randomBytes } from "node:crypto";
import { inGroup } from "@/lib/access";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { intParam, required, userRoute } from "@/lib/route";

export const GET = userRoute(({ user }) =>
  db()`select code, unit_id, title, arabic, name, issued_at from certificates where user_id = ${user.id} order by issued_at`);

// Bo‘limdagi hamma chiqarilgan darslar tugatilgan bo‘lsa, sertifikat beradi. Ism keyin o‘zgarmaydi.
export const POST = userRoute(async ({ req, user }) => {
  const b = await req.json();
  const unit = intParam(b.unit);
  const name = required(b.name, "Ism va familiya", 60).replace(/\s+/g, " ");
  const sql = db();
  const [u] = await sql`select u.id, u.title, u.arabic, count(l.id)::int as total, count(p.completed_at)::int as done
    from units u join lessons l on l.unit_id = u.id and l.published
    left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id}
    where u.id = ${unit} and u.published and ${inGroup(user)} group by u.id`;
  if (!u || u.done < u.total) throw new HttpError(400, "Sertifikat uchun bo‘limdagi hamma darslarni tugating.");
  const code = randomBytes(9).toString("base64url");
  await sql`insert into certificates (code, user_id, unit_id, name, title, arabic)
    values (${code}, ${user.id}, ${unit}, ${name}, ${u.title}, ${u.arabic}) on conflict do nothing`;
  const [row] = await sql`select code from certificates where user_id = ${user.id} and unit_id = ${unit}`;
  return row;
});
