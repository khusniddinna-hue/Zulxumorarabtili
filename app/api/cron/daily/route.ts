import { broadcast } from "@/lib/bot";
import { db } from "@/lib/db";
import { TODAY } from "@/lib/xp";

export const maxDuration = 300;

// Vercel har kuni 18:00–19:00 (Toshkent) orasida chaqiradi: vercel.json.
// Bugun shug‘ullanmagan va takrorlanadigan so‘zi bor o‘quvchilarga eslatma. Bir hafta kirmaganlarga faqat 14- va 30-kuni.
export async function GET(req: Request) {
  // CRON_SECRET bo‘lsa, Vercel uni o‘zi yuboradi. Bo‘lmasa, faqat kechqurun (18:00–21:00, Vercel kechiksa ham ulguradi) ishlaydi:
  // begona chaqirsa ham baribir ketadigan xabar ketadi, bot_log esa bir kunda ikkinchisini yubormaydi.
  const secret = process.env.CRON_SECRET;
  const hour = new Date(Date.now() + 5 * 3600e3).getUTCHours();
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : hour < 18 || hour > 20) return new Response(null, { status: 401 });
  const sql = db();
  const rows = await sql<{ id: string; streak: number; alive: boolean; due: number; today: string }[]>`
    select u.id::text, u.streak, u.last_active = ${TODAY()} - 1 as alive, count(*)::int as due, ${TODAY()}::text as today
    from users u
    join lesson_progress p on p.user_id = u.id and p.viewed_at is not null
    join lessons l on l.id = p.lesson_id and l.published
    join units n on n.id = l.unit_id and n.published and (n.group_id is null or n.group_id = u.group_id)
    join words w on w.lesson_id = l.id
    left join word_progress wp on wp.word_id = w.id and wp.user_id = u.id
    where u.role = 'student' and u.entry = 'approved' and u.notify and not u.bot_blocked
      and (wp.due is null or wp.due <= ${TODAY()})
      and (${TODAY()} - u.last_active between 1 and 7 or ${TODAY()} - u.last_active in (14, 30))
    group by u.id`;
  const sent = rows.length ? await broadcast(`due:${rows[0].today}`, rows.map((r) => ({
    id: r.id, button: "Takrorlash", go: "review",
    text: `Bugun ${r.due} ta so‘zni takrorlash vaqti keldi. Bir necha daqiqa yetarli.${
      r.alive && r.streak > 1 ? `\n\n🔥 ${r.streak} kunlik ketma-ketligingiz uzilib qolmasin!` : ""}\n\nEslatmani ilovadagi Profil bo‘limida o‘chirish mumkin.`,
  }))) : 0;
  await sql`delete from bot_log where ref like 'due:%' and sent_at < now() - interval '30 days'`;
  return Response.json({ due: rows.length, sent });
}
