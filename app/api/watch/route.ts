import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertLesson } from "@/lib/lessons";
import { listeningKey, videoKey } from "@/lib/media";
import { userRoute } from "@/lib/route";
import { TODAY } from "@/lib/xp";

const between = (n: unknown, max: number) => Math.min(max, Math.max(0, Number(n) || 0));

/** Video va listening ijrosi (lib/watch.ts). Ball bermaydi. O‘qituvchining o‘zi ko‘rgani sanalmaydi. */
export const POST = userRoute(async ({ req, user }) => {
  const { items } = await req.json();
  if (!Array.isArray(items) || items.length > 50) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  if (user.role === "admin") return;
  const sql = db();
  for (const i of items) {
    const lesson = Number(i?.lesson), listening = Number(i?.listening);
    const plays = Math.trunc(between(i?.plays, 50)), full = Math.trunc(between(i?.full, 50)), seconds = between(i?.seconds, 4 * 3600);
    if (!Number.isInteger(lesson) || !Number.isInteger(listening) || !(plays || full || seconds)) continue;
    try { await assertLesson(lesson, user); } catch (e) {
      if (e instanceof HttpError) continue; // dars yopilgan: qolganlari baribir yozilsin
      throw e;
    }
    const [row] = listening
      ? await sql`select id from listenings where id = ${listening} and lesson_id = ${lesson}`
      : await sql`select video_url from lessons where id = ${lesson} and video_url <> ''`;
    if (!row) continue;
    await sql`insert into media_views (user_id, lesson_id, media, day, plays, completed, seconds)
      values (${user.id}, ${lesson}, ${listening ? listeningKey(listening) : videoKey(row.video_url)}, ${TODAY()}, ${plays}, ${full}, ${seconds})
      on conflict (user_id, lesson_id, media, day) do update set plays = media_views.plays + excluded.plays,
        completed = media_views.completed + excluded.completed, seconds = media_views.seconds + excluded.seconds`;
    if (plays) await sql`insert into study_days (user_id, day) values (${user.id}, ${TODAY()}) on conflict do nothing`;
  }
});
