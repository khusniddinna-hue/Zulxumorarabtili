import { db } from "./db";
import { listeningKey, onlyOpens, videoKey } from "./media";
import type { LessonMedia } from "./types";

/** Darslardagi video va listeninglar: { dars: [...] }. Hisobdagi kaliti `key`. */
export async function mediaByLesson(lessons: { id: number; video_url: string }[]) {
  const rows = await db()<{ id: number; lesson_id: number; title: string; url: string | null }[]>`
    select id, lesson_id, title, url from listenings where lesson_id = any(${lessons.map((l) => l.id)}::int[]) order by id`;
  const byLesson = Map.groupBy(rows, (r) => r.lesson_id);
  return new Map(lessons.map((l): [number, LessonMedia[]] => [l.id, [
    ...(l.video_url ? [{ key: videoKey(l.video_url), kind: "video" as const, title: "Video", opens: onlyOpens(l.video_url) }] : []),
    ...(byLesson.get(l.id) ?? []).map((r) => ({ key: listeningKey(r.id), kind: "listening" as const, title: r.title, opens: !!r.url && onlyOpens(r.url) })),
  ]]));
}
