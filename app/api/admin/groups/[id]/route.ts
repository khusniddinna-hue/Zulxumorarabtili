import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { inviteLink } from "@/lib/invite";
import { adminRoute, intParam, required } from "@/lib/route";

export const GET = adminRoute(async ({ params }) => {
  const id = intParam(params.id);
  const sql = db();
  const [[group], members, homework] = await Promise.all([
    sql`select id, title, code from groups where id = ${id}`,
    sql`select u.id::text, u.first_name, u.last_name, u.username, u.photo_url, u.xp,
        (select count(*)::int from lesson_progress p where p.user_id = u.id and completed_at is not null) as completed
      from users u where u.group_id = ${id} and u.role = 'student' and u.entry = 'approved' order by u.xp desc, u.first_name`,
    sql`select lesson_id, homework from group_homework where group_id = ${id}`,
  ]);
  if (!group) throw new HttpError(404, "Guruh topilmadi.");
  return { id: group.id, title: group.title, members, homework, link: await inviteLink(`g${group.code}`).catch(() => null) };
});

export const PATCH = adminRoute(async ({ req, params }) => {
  await db()`update groups set title = ${required((await req.json()).title, "Guruh nomi", 80)} where id = ${intParam(params.id)}`;
});

export const DELETE = adminRoute(async ({ params }) => {
  const id = intParam(params.id);
  const [{ n }] = await db()`select count(*)::int as n from units where group_id = ${id}`;
  // Aks holda guruhning bo‘limlari hammaga ko‘rinib qolardi.
  if (n) throw new HttpError(400, "Avval shu guruhga biriktirilgan bo‘limlarni boshqa guruhga o‘tkazing yoki hammaga oching.");
  await db()`delete from groups where id = ${id}`;
});
