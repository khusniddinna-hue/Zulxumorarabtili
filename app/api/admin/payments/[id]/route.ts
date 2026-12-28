import { HttpError } from "@/lib/auth";
import { notify } from "@/lib/bot";
import { db } from "@/lib/db";
import { notifyPaid, settle } from "@/lib/payments";
import { adminRoute, intParam, text } from "@/lib/route";

export const POST = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id);
  const b = await req.json();
  const gone = () => new HttpError(409, "Bu chek allaqachon tekshirilgan.");
  if (b.accept) {
    const paid = await db().begin(async (tx) => {
      const [p] = await tx`select id from payments where id = ${id} and method = 'card' and status = 'pending' for update`;
      return p ? settle(tx, id) : null;
    });
    if (!paid) throw gone();
    return void (await notifyPaid(paid));
  }
  const feedback = text(b.feedback, 500);
  if (!feedback) throw new HttpError(400, "Nima uchun rad etilganini yozing.");
  const [p] = await db()`update payments set status = 'rejected', feedback = ${feedback}, closed_at = now()
    where id = ${id} and method = 'card' and status = 'pending' returning user_id::text`;
  if (!p) throw gone();
  await notify(p.user_id, `To‘lov chekingiz tasdiqlanmadi:\n\n${feedback}\n\nIlovadan chekni qayta yuborishingiz mumkin.`, { button: "Chekni qayta yuborish", go: "pay" });
});
