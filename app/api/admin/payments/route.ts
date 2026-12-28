import { signFile } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";

export const GET = adminRoute(async ({ req }) => {
  const pending = new URL(req.url).searchParams.get("status") !== "done";
  const sql = db();
  const rows = await sql`
    select p.id, p.title, p.days, p.amount, p.method, p.status, p.receipt, p.feedback, p.created_at,
      u.first_name, u.last_name, u.username, u.photo_url
    from payments p join users u on u.id = p.user_id
    where ${pending ? sql`p.method = 'card' and p.status = 'pending'` : sql`p.closed_at is not null`}
    order by ${pending ? sql`p.created_at` : sql`p.closed_at desc`} limit 50`;
  return rows.map(({ receipt, ...r }) => ({ ...r, receipt: receipt && { url: signFile(receipt.key), type: receipt.type } }));
});
