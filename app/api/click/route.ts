import { createHash, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import { keys, lockOrder, notifyPaid, settle } from "@/lib/payments";

// Click SHOP API: Prepare (action=0) va Complete (action=1) shu bitta manzilga keladi.
type Outcome = [code: number, note: string, paid?: Awaited<ReturnType<typeof settle>>];

const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function POST(req: Request) {
  const form = await req.formData().catch(() => new FormData());
  const f = (name: string) => String(form.get(name) ?? "");
  const answer = (error: number, error_note: string) => {
    const id = Number(f("merchant_trans_id")) || 0;
    return Response.json({
      click_trans_id: Number(f("click_trans_id")) || 0, merchant_trans_id: f("merchant_trans_id"),
      ...(f("action") === "1" ? { merchant_confirm_id: id } : { merchant_prepare_id: id }), error, error_note,
    });
  };
  const k = keys.click();
  if (!k) return answer(-8, "Click is not configured");

  const complete = f("action") === "1";
  const sign = createHash("md5").update([
    f("click_trans_id"), f("service_id"), k.secret, f("merchant_trans_id"),
    ...(complete ? [f("merchant_prepare_id")] : []), f("amount"), f("action"), f("sign_time"),
  ].join("")).digest("hex");
  if (f("service_id") !== k.service || !same(sign, f("sign_string").toLowerCase())) return answer(-1, "SIGN CHECK FAILED!");
  if (!complete && f("action") !== "0") return answer(-3, "Action not found");

  try {
    const [code, note, paid] = await db().begin(async (tx): Promise<Outcome> => {
      const order = await lockOrder(tx, "click", f("merchant_trans_id"));
      if (!order) return [-5, "Order does not exist"];
      if (complete && f("merchant_prepare_id") !== String(order.id)) return [-6, "Transaction does not exist"];
      if (order.status === "paid") return [-4, "Already paid"];
      if (order.status !== "pending") return [-9, "Transaction cancelled"];
      if (Math.round(Number(f("amount")) * 100) !== order.amount * 100) return [-2, "Incorrect parameter amount"];
      if (!complete) {
        if (order.stale) return [-9, "Order expired"];
        await tx`update payments set click_id = ${f("click_trans_id")} where id = ${order.id}`;
        return [0, "Success"];
      }
      if (!order.click_id) return [-6, "Transaction does not exist"];
      if (Number(f("error")) < 0) {
        await tx`update payments set status = 'cancelled', closed_at = now() where id = ${order.id}`;
        return [-9, "Transaction cancelled"];
      }
      const done = await settle(tx, order.id);
      await tx`update payments set click_id = ${f("click_trans_id")} where id = ${order.id}`;
      return [0, "Success", done];
    });
    if (paid) after(() => notifyPaid(paid)); // to‘lov tizimi javobni Telegram’ni kutmasdan oladi
    return answer(code, note);
  } catch (e) {
    console.error("click:", e);
    return answer(-7, "Failed to update user");
  }
}
