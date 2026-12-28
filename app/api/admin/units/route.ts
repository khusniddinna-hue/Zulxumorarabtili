import { db } from "@/lib/db";
import { adminRoute, intParam, required, text } from "@/lib/route";

export const POST = adminRoute(async ({ req }) => {
  const b = await req.json();
  const [row] = await db()`insert into units (title, arabic, group_id, position)
    values (${required(b.title, "Bo‘lim nomi", 120)}, ${text(b.arabic, 20)}, ${b.group_id == null ? null : intParam(b.group_id)}, (select coalesce(max(position), 0) + 1 from units)) returning id`;
  return row;
});
