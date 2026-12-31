import { soundKey } from "@/lib/arabic";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { userRoute } from "@/lib/route";
import machine from "@/lib/voice.json";
import { TODAY } from "@/lib/xp";

/** Oxirigacha yangragan ovozlar (lib/listens.ts). Ball bermaydi va ketma-ket kunga ta’sir qilmaydi. O‘qituvchining o‘zi eshitgani sanalmaydi. */
export const POST = userRoute(async ({ req, user }) => {
  const { items } = await req.json();
  if (!Array.isArray(items) || items.length > 100) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  if (user.role === "admin") return;
  const rows = items.map((i) => ({
    text: soundKey(String(i?.text ?? "")).slice(0, 500), teacher: !!i?.teacher, practice: !!i?.practice,
    count: Math.min(100, Math.max(1, Math.trunc(Number(i?.count)) || 1)),
  }));
  const sql = db();
  await sql.begin(async (tx) => {
    // Faqat ilovada ovozi bor matnlar yoziladi.
    const added = await tx`
      insert into listens (user_id, day, text, teacher, practice, count)
      select ${user.id}, ${TODAY()}, text, teacher, practice, sum(count)
      from jsonb_to_recordset(${JSON.stringify(rows)}::text::jsonb) as r(text text, teacher boolean, practice boolean, count int)
      where text = any(${rows.map((r) => r.text).filter((t) => t in machine)}::text[]) or text in (select text from audios)
      group by text, teacher, practice
      on conflict (user_id, day, text, teacher, practice) do update set count = listens.count + excluded.count returning 1`;
    if (added.length) await tx`insert into study_days (user_id, day) values (${user.id}, ${TODAY()}) on conflict do nothing`;
  });
});
