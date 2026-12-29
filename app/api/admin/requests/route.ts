import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";

/** Ilovaga ruxsat so‘rab turganlar. */
export const GET = adminRoute(() => db()`
  select u.id::text, u.first_name, u.last_name, u.username, u.photo_url,
    (select title from groups g where g.id = u.group_id) as "group", (select first_name from users i where i.id = u.invited_by) as inviter
  from users u where u.role = 'student' and u.entry = 'pending' order by u.created_at limit 200`);
