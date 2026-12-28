import { db } from "@/lib/db";
import { adminRoute, intParam } from "@/lib/route";

// { kind: "units" | "lessons", ids: [...] } — yangi tartib
export const POST = adminRoute(async ({ req }) => {
  const b = await req.json();
  const sql = db();
  const ids = (b.ids as unknown[]).map(intParam);
  await sql`update ${sql(b.kind === "units" ? "units" : "lessons")} t set position = o.n
    from unnest(${ids}::int[]) with ordinality as o(id, n) where t.id = o.id`;
});
