import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import type { TransactionSql } from "postgres";
import { db } from "@/lib/db";
import { keys, lockOrder, notifyPaid, refund, settle } from "@/lib/payments";

// Payme Merchant API (JSON-RPC). Tranzaksiya holatlari: 1 yaratilgan, 2 to‘langan, -1 bekor, -2 to‘langandan keyin bekor.
const TIMEOUT = 12 * 3600e3;
const TIMED_OUT = 4;

class PaymeError extends Error {
  constructor(public code: number, uz: string, public data?: string) { super(uz); }
}
const NO_TRANSACTION = () => new PaymeError(-31003, "Tranzaksiya topilmadi");
const CANNOT = () => new PaymeError(-31008, "Amalni bajarib bo‘lmaydi");

type Tx = { id: string; payment_id: number; amount: number; time: number; create_time: number; perform_time: number; cancel_time: number; state: number; reason: number | null };
type Params = { id?: string; time?: number; amount?: number; account?: { order_id?: string | number }; reason?: number; from?: number; to?: number };
type Paid = Awaited<ReturnType<typeof settle>>;
/** Xato qaytarilsa ham yozilgan o‘zgarish (muddati o‘tganini bekor qilish) bazada qolishi kerak, shuning uchun u throw emas, return qilinadi. */
type Outcome = { result: object; paid?: Paid } | PaymeError;

const row = (t: Record<string, unknown>) => ({
  ...t, ...Object.fromEntries(["amount", "time", "create_time", "perform_time", "cancel_time"].map((k) => [k, Number(t[k])])),
}) as Tx;
const find = async (tx: TransactionSql, id?: string) => {
  const [t] = await tx`select * from payme_transactions where id = ${String(id ?? "")} for update`;
  return t && row(t);
};
const cancel = async (tx: TransactionSql, t: Tx, state: -1 | -2, reason: number) => {
  const now = Date.now();
  await tx`update payme_transactions set state = ${state}, reason = ${reason}, cancel_time = ${now} where id = ${t.id}`;
  return { ...t, state, reason, cancel_time: now };
};
const expired = (t: Tx) => Date.now() - t.create_time > TIMEOUT;

async function checkOrder(tx: TransactionSql, p: Params) {
  const order = await lockOrder(tx, "payme", p.account?.order_id);
  if (!order) throw new PaymeError(-31050, "Buyurtma topilmadi", "order_id");
  if (order.status !== "pending" || order.stale) throw new PaymeError(-31051, "Buyurtma yopilgan. Ilovadan qayta to‘lang", "order_id");
  if (p.amount !== order.amount * 100) throw new PaymeError(-31001, "Summa noto‘g‘ri");
  return order;
}

const methods: Record<string, (tx: TransactionSql, p: Params) => Promise<Outcome>> = {
  async CheckPerformTransaction(tx, p) {
    await checkOrder(tx, p);
    return { result: { allow: true } };
  },
  async CreateTransaction(tx, p) {
    const known = await find(tx, p.id);
    if (known) {
      if (known.state !== 1) return CANNOT();
      if (expired(known)) { await cancel(tx, known, -1, TIMED_OUT); return CANNOT(); }
      return { result: { create_time: known.create_time, transaction: String(known.payment_id), state: 1 } };
    }
    if (!p.id || !p.time) throw new PaymeError(-32600, "So‘rov to‘liq emas");
    const order = await checkOrder(tx, p);
    const [busy] = await tx`select * from payme_transactions where payment_id = ${order.id} and state > 0 for update`;
    if (busy) {
      if (!expired(row(busy))) throw new PaymeError(-31052, "Bu buyurtma uchun to‘lov boshlangan", "order_id");
      await cancel(tx, row(busy), -1, TIMED_OUT);
    }
    const now = Date.now();
    await tx`insert into payme_transactions (id, payment_id, amount, time, create_time) values (${p.id}, ${order.id}, ${p.amount!}, ${p.time}, ${now})`;
    return { result: { create_time: now, transaction: String(order.id), state: 1 } };
  },
  async PerformTransaction(tx, p) {
    const t = await find(tx, p.id);
    if (!t) return NO_TRANSACTION();
    if (t.state === 2) return { result: { transaction: String(t.payment_id), perform_time: t.perform_time, state: 2 } };
    if (t.state !== 1) return CANNOT();
    if (expired(t)) { await cancel(tx, t, -1, TIMED_OUT); return CANNOT(); }
    const paid = await settle(tx, t.payment_id);
    if (!paid) return CANNOT();
    const now = Date.now();
    await tx`update payme_transactions set state = 2, perform_time = ${now} where id = ${t.id}`;
    return { result: { transaction: String(t.payment_id), perform_time: now, state: 2 }, paid };
  },
  async CancelTransaction(tx, p) {
    let t = await find(tx, p.id);
    if (!t) return NO_TRANSACTION();
    if (t.state === 2) await refund(tx, t.payment_id);
    if (t.state > 0) t = await cancel(tx, t, t.state === 2 ? -2 : -1, Number(p.reason ?? 10));
    return { result: { transaction: String(t.payment_id), cancel_time: t.cancel_time, state: t.state } };
  },
  async CheckTransaction(tx, p) {
    const t = await find(tx, p.id);
    if (!t) return NO_TRANSACTION();
    return { result: { create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: String(t.payment_id), state: t.state, reason: t.reason } };
  },
  async GetStatement(tx, p) {
    const rows = await tx`select * from payme_transactions where time between ${Number(p.from) || 0} and ${Number(p.to) || 0} order by time`;
    return { result: { transactions: rows.map(row).map((t) => ({
      id: t.id, time: t.time, amount: t.amount, account: { order_id: String(t.payment_id) }, create_time: t.create_time,
      perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: String(t.payment_id), state: t.state, reason: t.reason,
    })) } };
  },
};

function authorized(req: Request, key: string) {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Basic ${Buffer.from(`Paycom:${key}`).toString("base64")}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(req: Request) {
  let id: unknown = null;
  const fail = (e: PaymeError) => Response.json({ error: { code: e.code, message: { uz: e.message, ru: e.message, en: e.message }, data: e.data ?? null }, id });
  const k = keys.payme();
  const body = await req.json().catch(() => null);
  id = body?.id ?? null;
  if (!k || !authorized(req, k.key)) return fail(new PaymeError(-32504, "Ruxsat yo‘q"));
  if (!body) return fail(new PaymeError(-32700, "JSON xato"));
  const method = Object.hasOwn(methods, body.method) ? methods[body.method] : null;
  if (!method) return fail(new PaymeError(-32601, "Bunday metod yo‘q", String(body.method)));
  try {
    const out = await db().begin((tx) => method(tx, body.params ?? {})) as Outcome;
    if (out instanceof PaymeError) return fail(out);
    const { paid } = out;
    if (paid) after(() => notifyPaid(paid)); // to‘lov tizimi javobni Telegram’ni kutmasdan oladi
    return Response.json({ result: out.result, id });
  } catch (e) {
    if (e instanceof PaymeError) return fail(e);
    console.error("payme:", e);
    return fail(new PaymeError(-32400, "Serverda xatolik"));
  }
}
