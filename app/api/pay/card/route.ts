import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlan, methods, notifyAdmins, payable } from "@/lib/payments";
import { intParam, userRoute } from "@/lib/route";
import { deleteFiles, saveFile } from "@/lib/storage";

// Kartaga o‘tkazma: o‘quvchi chek rasmini yuboradi, o‘qituvchi tasdiqlaydi.
export const POST = userRoute(async ({ req, user }) => {
  const settings = await payable(user.role);
  if (!methods(settings).card) throw new HttpError(400, "Kartaga o‘tkazish hozircha yoqilmagan.");
  const form = await req.formData();
  const plan = await getPlan(intParam(form.get("plan")));
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) throw new HttpError(400, "Chek rasmini qo‘shing.");
  const sql = db();
  const [waiting] = await sql`select 1 from payments where user_id = ${user.id} and method = 'card' and status = 'pending'`;
  if (waiting) throw new HttpError(409, "Avvalgi chekingiz hali tekshirilmoqda.");
  const receipt = await saveFile(`receipts/${user.id}`, file);
  const added = await sql`insert into payments (user_id, title, days, amount, method, receipt)
    values (${user.id}, ${plan.title}, ${plan.days}, ${plan.price}, 'card', ${sql.json(receipt)}) on conflict do nothing returning id`;
  if (!added.length) {
    await deleteFiles([receipt.key]);
    throw new HttpError(409, "Avvalgi chekingiz hali tekshirilmoqda.");
  }
  await notifyAdmins(`Yangi to‘lov cheki: ${user.first_name} ${user.last_name}`.trim() + `\n${plan.title}, ${plan.price.toLocaleString("ru-RU")} so‘m`);
});
