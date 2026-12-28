import { getSettings } from "@/lib/access";
import { HttpError } from "@/lib/auth";
import { appUrl } from "@/lib/bot";
import { db } from "@/lib/db";
import { keys, methods } from "@/lib/payments";
import { adminRoute, intParam, text } from "@/lib/route";

export const GET = adminRoute(async () => {
  const [settings, plans] = await Promise.all([getSettings(), db()`select id, title, days, price from plans order by days, price`]);
  return { settings, plans, configured: { click: !!keys.click(), payme: !!keys.payme() }, url: appUrl() };
});

export const PUT = adminRoute(async ({ req }) => {
  const b = await req.json();
  const s = {
    paid: !!b.paid, click: !!b.click, payme: !!b.payme,
    free_lessons: Math.min(1000, Math.max(0, intParam(b.free_lessons))),
    card_number: text(b.card_number, 40).replace(/\D/g, ""), card_holder: text(b.card_holder, 80),
  };
  if (s.card_number && s.card_number.length !== 16) throw new HttpError(400, "Karta raqami 16 ta raqamdan iborat bo‘lishi kerak.");
  if (s.card_number && !s.card_holder) throw new HttpError(400, "Karta egasining ismini yozing: o‘quvchi pul kimga ketayotganini ko‘rishi kerak.");
  if (s.click && !keys.click()) throw new HttpError(400, "Click kalitlari hali Vercel’ga kiritilmagan.");
  if (s.payme && !keys.payme()) throw new HttpError(400, "Payme kalitlari hali Vercel’ga kiritilmagan.");
  if (s.paid) {
    const [{ n }] = await db()`select count(*)::int as n from plans`;
    if (!n) throw new HttpError(400, "Avval kamida bitta tarif qo‘shing.");
    if (!Object.values(methods(s)).some(Boolean)) throw new HttpError(400, "Avval karta raqamini yozing yoki Click/Payme’ni yoqing.");
  }
  await db()`update settings set ${db()(s)} where id = 1`;
});
