import { db } from "@/lib/db";
import { userRoute } from "@/lib/route";

export const PATCH = userRoute(async ({ req, user }) => {
  await db()`update users set notify = ${!!(await req.json()).notify} where id = ${user.id}`;
});
