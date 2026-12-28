import type { TransactionSql } from "postgres";
import { HttpError } from "./auth";
import { getSettings, type Settings } from "./access";
import { appUrl, notify } from "./bot";
import { db } from "./db";
import type { Plan } from "./types";

/** Click yoki Payme'da ochilgan, lekin to‘lanmagan buyurtma shuncha vaqt amal qiladi. */
const ORDER_HOURS = 24;

const clickKeys = () => {
  const { CLICK_SERVICE_ID: service, CLICK_MERCHANT_ID: merchant, CLICK_SECRET_KEY: secret } = process.env;
  return service && merchant && secret ? { service, merchant, secret } : null;
};
const paymeKeys = () => {
  const { PAYME_MERCHANT_ID: merchant, PAYME_KEY: key } = process.env;
  return merchant && key ? { merchant, key } : null;
};
export const keys = { click: clickKeys, payme: paymeKeys };

export const methods = (s: Settings) => ({
  card: !!s.card_number, click: s.click && !!clickKeys(), payme: s.payme && !!paymeKeys(),
});

export async function getPlan(id: number) {
  const [plan] = await db()<Plan[]>`select id, title, days, price from plans where id = ${id}`;
  if (!plan) throw new HttpError(404, "Bu tarif endi yo‘q. Sahifani yangilab, boshqasini tanlang.");
  return plan;
}

/** Click yoki Payme sahifasining manzili. */
export function checkoutUrl(method: "click" | "payme", id: number, amount: number) {
  if (method === "click") {
    const k = clickKeys()!;
    return `https://my.click.uz/services/pay?${new URLSearchParams({
      service_id: k.service, merchant_id: k.merchant, amount: amount.toFixed(2), transaction_param: String(id), return_url: appUrl(),
    })}`;
  }
  const params = `m=${paymeKeys()!.merchant};ac.order_id=${id};a=${amount * 100};l=uz;c=${appUrl()}`;
  return `https://checkout.paycom.uz/${Buffer.from(params).toString("base64")}`;
}

export type Order = { id: number; user_id: string; amount: number; status: string; stale: boolean; click_id: string | null };

/** To‘lov tizimi so‘ragan buyurtma. Qator tranzaksiya tugaguncha qulflanadi. */
export async function lockOrder(tx: TransactionSql, method: "click" | "payme", rawId: unknown) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return undefined;
  const [order] = await tx<Order[]>`
    select id, user_id::text, amount, status, click_id, created_at < now() - ${ORDER_HOURS} * interval '1 hour' as stale
    from payments where id = ${id} and method = ${method} for update`;
  return order;
}

/** Kutilayotgan to‘lovni yopadi va obunani uzaytiradi. Takroriy chaqiruv ikkinchi marta uzaytirmaydi. */
export async function settle(tx: TransactionSql, id: number) {
  const [p] = await tx`update payments set status = 'paid', closed_at = now()
    where id = ${id} and status = 'pending' returning user_id::text, days`;
  if (!p) return null;
  const [u] = await tx`update users set paid_until = greatest(coalesce(paid_until, now()), now()) + ${p.days} * interval '1 day'
    where id = ${p.user_id} returning paid_until`;
  return { user: p.user_id as string, until: u.paid_until as Date };
}

/** To‘langan pul qaytarilganda obunani ham qaytaradi. */
export async function refund(tx: TransactionSql, id: number) {
  const [p] = await tx`update payments set status = 'cancelled', closed_at = now()
    where id = ${id} and status = 'paid' returning user_id::text, days`;
  if (p) await tx`update users set paid_until = paid_until - ${p.days} * interval '1 day' where id = ${p.user_id}`;
}

export const untilText = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replaceAll("/", ".");

export const notifyPaid = (paid: { user: string; until: Date }, title = "To‘lov qabul qilindi") =>
  notify(paid.user, `${title} ✅\n\nObunangiz ${untilText(paid.until)} gacha amal qiladi. Darslarni davom ettiring!`);

export async function notifyAdmins(text: string) {
  const admins = await db()<{ id: string }[]>`select id::text from users where role = 'admin' and notify and not bot_blocked order by last_seen desc limit 5`;
  await Promise.all(admins.map((a) => notify(a.id, text, { button: "Chekni tekshirish", go: "payments" })));
}

/** O‘quvchi to‘lay oladimi: pullik rejim yoqilgan yoki so‘ragan odam o‘qituvchi (sinab ko‘rish uchun). */
export async function payable(role: string) {
  const settings = await getSettings();
  if (!settings.paid && role !== "admin") throw new HttpError(400, "Hozir hamma darslar bepul, to‘lov kerak emas.");
  return settings;
}
