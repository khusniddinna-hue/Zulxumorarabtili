import { db } from "@/lib/db";
import { adminRoute, intParam, required } from "@/lib/route";

export const POST = adminRoute(async ({ req }) => {
  const b = await req.json();
  const unit = intParam(b.unit_id);
  const [row] = await db()`insert into lessons (unit_id, title, published, position)
    values (${unit}, ${required(b.title, "Dars nomi", 120)}, false,
      (select coalesce(max(position), 0) + 1 from lessons where unit_id = ${unit})) returning id`;
  return row;
});
