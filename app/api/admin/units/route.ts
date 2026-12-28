import { db } from "@/lib/db";
import { adminRoute, required, text } from "@/lib/route";

export const POST = adminRoute(async ({ req }) => {
  const b = await req.json();
  const [row] = await db()`insert into units (title, arabic, position)
    values (${required(b.title, "Bo‘lim nomi", 120)}, ${text(b.arabic, 20)}, (select coalesce(max(position), 0) + 1 from units)) returning id`;
  return row;
});
