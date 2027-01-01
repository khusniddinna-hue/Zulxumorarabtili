import { db } from "@/lib/db";
import { adminRoute } from "@/lib/route";
import type { HardQuestion } from "@/lib/types";

/** Qiyin savollar: birinchi urinishda eng ko‘p o‘quvchi adashganlari. */
export const GET = adminRoute(() => db()<HardQuestion[]>`
  select q.id, q.lesson_id, l.title as lesson, q.prompt, q.options, q.answer, q.explanation,
    count(*)::int as total, count(*) filter (where not a.first_right)::int as wrong,
    mode() within group (order by a.first_answer) filter (where not a.first_right) as popular,
    array_agg(trim(s.first_name || ' ' || s.last_name) order by a.answered_at desc) filter (where not a.first_right) as names
  from question_answers a join questions q on q.id = a.question_id join lessons l on l.id = q.lesson_id
  join users s on s.id = a.user_id and s.role = 'student' and s.entry = 'approved'
  group by q.id, l.id having count(*) filter (where not a.first_right) > 0
  order by count(*) filter (where not a.first_right)::float / count(*) desc, wrong desc, q.id limit 50`);
