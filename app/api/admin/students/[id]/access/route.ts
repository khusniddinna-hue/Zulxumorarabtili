import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { decideEntry } from "@/lib/entry";
import { notifyPaid, settle } from "@/lib/payments";
import { adminRoute, intParam, required } from "@/lib/route";

/** Ilovaga ruxsat ({ allowed }), guruhga qo‘shish ({ group_id }) yoki obunani qo‘lda berish/to‘xtatish ({ days }, 0 = to‘xtatish). */
export const POST = adminRoute(async ({ req, params }) => {
  const id = required(params.id, "Id");
  const b = await req.json();
  const sql = db();
  if (b.allowed !== undefined) {
    if (!(await decideEntry(id, !!b.allowed))) throw new HttpError(409, "Bu o‘quvchining ruxsati allaqachon shunday.");
    return;
  }
  if (b.group_id !== undefined) {
    await sql`update users set group_id = ${b.group_id === null ? null : intParam(b.group_id)} where id = ${id}`;
    return;
  }
  const days = intParam(b.days);
  if (days < 0 || days > 3660) throw new HttpError(400, "Muddat noto‘g‘ri.");
  if (!days) { await sql`update users set paid_until = null where id = ${id}`; return; }
  const paid = await sql.begin(async (tx) => {
    const [p] = await tx`insert into payments (user_id, title, days, amount, method) values (${id}, 'O‘qituvchi ochgan obuna', ${days}, 0, 'manual') returning id`;
    return settle(tx, p.id);
  });
  if (paid) await notifyPaid(paid, "O‘qituvchi sizga obuna ochdi");
});
