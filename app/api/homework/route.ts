import { groupOf, inGroup } from "@/lib/access";
import { db } from "@/lib/db";
import { userRoute } from "@/lib/route";

export const GET = userRoute(({ user }) => db()`
  select l.id as lesson_id, l.title, l.arabic, coalesce(gh.homework, l.homework) as homework, s.status, s.score, s.feedback, s.voice is not null as voice, s.submitted_at,
    p.viewed_at is not null as viewed
  from lessons l join units u on u.id = l.unit_id and u.published and ${inGroup(user)}
  left join group_homework gh on gh.lesson_id = l.id and gh.group_id = ${groupOf(user)}::int
  left join submissions s on s.lesson_id = l.id and s.user_id = ${user.id}
  left join lesson_progress p on p.lesson_id = l.id and p.user_id = ${user.id}
  where l.published and coalesce(gh.homework, l.homework) <> '' order by u.position, l.position, l.id`);
