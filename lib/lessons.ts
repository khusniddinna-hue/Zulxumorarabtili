import { assertAccess, groupOf, inGroup } from "./access";
import { HttpError, signFile } from "./auth";
import { lessonTexts, soundKey } from "./arabic";
import { db } from "./db";
import { rewardInvite } from "./invite";
import type { Lesson, Listening, Material, Question, Submission, User, Word } from "./types";

type StoredFile = { key: string; type: string };
export const signFiles = (files: StoredFile[]) => files.map((f) => ({ url: signFile(f.key), type: f.type }));

export const signVoice = (voice: StoredFile | null) => (voice ? signFiles([voice])[0] : null);

/** Dars shu foydalanuvchiga ochiqmi: ko‘rinadigan, o‘z guruhiniki va pullik rejimda to‘langan (yoki bepul). */
export async function assertLesson(id: number, user: User) {
  const [row] = await db()<{ id: number; homework: string; title: string }[]>`
    select l.id, coalesce(gh.homework, l.homework) as homework, l.title from lessons l join units u on u.id = l.unit_id
    left join group_homework gh on gh.lesson_id = l.id and gh.group_id = ${groupOf(user)}::int
    where l.id = ${id} and ((l.published and u.published) or ${user.role === "admin"}) and ${inGroup(user)}`;
  if (!row) throw new HttpError(404, "Dars topilmadi.");
  await assertAccess(id, user);
  return row;
}

export async function loadLesson(id: number, user: User): Promise<Lesson> {
  const { homework } = await assertLesson(id, user);
  const sql = db();
  const [[lesson], words, questions, files, listenings, [submission], [progress]] = await Promise.all([
    sql`select id, unit_id, title, arabic, summary, video_url, body, published, announced from lessons where id = ${id}`,
    sql<Word[]>`select w.id, arabic, translit, translation, example, example_translit, example_translation, wp.box
      from words w left join word_progress wp on wp.word_id = w.id and wp.user_id = ${user.id}
      where lesson_id = ${id} order by position, w.id`,
    sql<Question[]>`select id, prompt, options, answer, explanation from questions where lesson_id = ${id} order by position, id`,
    lessonFiles(id),
    lessonListenings(id),
    sql`select id, lesson_id, note, files, status, score, feedback, voice, submitted_at from submissions where lesson_id = ${id} and user_id = ${user.id}`,
    sql`select viewed_at, completed_at, quiz_best from lesson_progress where lesson_id = ${id} and user_id = ${user.id}`,
  ]);
  return {
    ...(lesson as unknown as Lesson), homework,
    words: [...words], audio: await audioFor(lessonTexts({ body: lesson.body, words }).map((t) => t.text)),
    questions: [...questions], files, listenings,
    submission: submission ? ({ ...submission, files: signFiles(submission.files), voice: signVoice(submission.voice) } as Submission) : null,
    viewed: !!progress?.viewed_at, completed: !!progress?.completed_at, quiz_best: progress?.quiz_best ?? null,
  };
}

export async function lessonFiles(id: number): Promise<Material[]> {
  const rows = await db()<{ id: number; name: string; size: number; key: string }[]>`
    select id, name, size, key from lesson_files where lesson_id = ${id} order by id`;
  return rows.map(({ key, ...f }) => ({ ...f, url: signFile(key) }));
}

export async function lessonListenings(id: number): Promise<Listening[]> {
  const rows = await db()<{ id: number; title: string; size: number; key: string | null; url: string | null }[]>`
    select id, title, size, key, url from listenings where lesson_id = ${id} order by id`;
  return rows.map(({ key, url, ...r }) => ({ ...r, file: !!key, url: key ? signFile(key) : url! }));
}

/** Shu matnlarga o‘qituvchi yozgan ovozlar: { matn: havola } */
export async function audioFor(texts: string[]): Promise<Record<string, string>> {
  const rows = await db()<{ text: string; file: string }[]>`select text, file from audios where text = any(${texts.map(soundKey)}::text[])`;
  return Object.fromEntries(rows.map((r) => [r.text, signFile(r.file)]));
}

/** Dars yakunlanishi: ko‘rilgan va testi bo‘lsa kamida 70% yechilgan. */
export async function refreshCompletion(userId: string, lessonId: number) {
  const [row] = await db()`
    update lesson_progress p set completed_at = now()
    where user_id = ${userId} and lesson_id = ${lessonId} and completed_at is null and viewed_at is not null
      and (quiz_best >= 70 or not exists (select 1 from questions q where q.lesson_id = p.lesson_id))
    returning lesson_id`;
  if (row) await rewardInvite(userId);
  return !!row;
}
