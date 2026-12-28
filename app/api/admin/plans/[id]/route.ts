import { HttpError } from "@/lib/auth";
import { getSettings } from "@/lib/access";
import { db } from "@/lib/db";
import { adminRoute, intParam } from "@/lib/route";

export const DELETE = adminRoute(async ({ params }) => {
  const [{ n }] = await db()`select count(*)::int as n from plans`;
  if (n < 2 && (await getSettings()).paid) throw new HttpError(400, "Pullik rejim yoqilgan: oxirgi tarifni o‘chirib bo‘lmaydi.");
  await db()`delete from plans where id = ${intParam(params.id)}`;
});
