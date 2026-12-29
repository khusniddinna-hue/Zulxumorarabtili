import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { adminRoute, required } from "@/lib/route";

export const GET = adminRoute(() => db()`
  select g.id, g.title, (select count(*)::int from users u where u.group_id = g.id and u.role = 'student' and u.entry = 'approved') as members,
    (select count(*)::int from units n where n.group_id = g.id) as units
  from groups g order by g.created_at, g.id`);

export const POST = adminRoute(async ({ req }) => {
  const title = required((await req.json()).title, "Guruh nomi", 80);
  const [row] = await db()`insert into groups (title, code) values (${title}, ${randomBytes(6).toString("hex")}) returning id`;
  return row;
});
