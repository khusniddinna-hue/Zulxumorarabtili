import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, required } from "@/lib/route";

export const PATCH = adminRoute(async ({ req, user, params }) => {
  if (params.id === user.id) throw new HttpError(400, "O‘z huquqingizni o‘zgartira olmaysiz.");
  const role = (await req.json()).role === "admin" ? "admin" : "student";
  await db()`update users set role = ${role}, entry = 'approved' where id = ${required(params.id, "Id")}`;
});
