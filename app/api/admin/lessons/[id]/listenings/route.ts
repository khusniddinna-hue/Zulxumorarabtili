import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { lessonListenings } from "@/lib/lessons";
import { MAX_MATERIAL } from "@/lib/materials";
import { AUDIO, audioExt, listeningKey, MAX_LISTENINGS } from "@/lib/media";
import { adminRoute, intParam, required, text } from "@/lib/route";
import { arrivedMaterial, deleteFiles, materialUpload } from "@/lib/storage";

async function assertRoom(lesson: number) {
  const [row] = await db()`select (select count(*)::int from listenings where lesson_id = l.id) as n from lessons l where id = ${lesson}`;
  if (!row) throw new HttpError(404, "Dars topilmadi.");
  if (row.n >= MAX_LISTENINGS) throw new HttpError(400, `Bitta darsga ko‘pi bilan ${MAX_LISTENINGS} ta listening qo‘shiladi.`);
}

/** 1-qadam: audioni yuborish uchun bir martalik manzil. */
export const POST = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), b = await req.json();
  const ext = audioExt(required(b.name, "Fayl nomi", 1000));
  if (!ext) throw new HttpError(400, "Bu audio fayl emas. MP3, M4A, AAC, OGG yoki WAV tanlang.");
  if (!(b.size > 0)) throw new HttpError(400, "Fayl bo‘sh.");
  if (b.size > MAX_MATERIAL) throw new HttpError(400, `Audio juda katta (ko‘pi bilan ${MAX_MATERIAL / 1024 / 1024} MB).`);
  await assertRoom(id);
  return { ...(await materialUpload(id, ext)), type: AUDIO[ext] };
});

/** 2-qadam: yuklangan audio yoki havola darsga qo‘shiladi. */
export const PUT = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), b = await req.json();
  const title = required(b.title, "Listening nomi", 120);
  const url = b.key ? null : required(b.url, "Havola", 500);
  if (url && !/^https:\/\/\S+$/i.test(url)) throw new HttpError(400, "Havola https:// bilan boshlanishi kerak.");
  const file = url ? null : await arrivedMaterial(id, String(b.key));
  if (file && !audioExt(file.key)) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  await assertRoom(id);
  await db()`insert into listenings (lesson_id, title, key, url, size) values (${id}, ${title}, ${file?.key ?? null}, ${url}, ${file?.size ?? 0}) on conflict (key) do nothing`;
  return lessonListenings(id);
});

/** Nomini o‘zgartirish. */
export const PATCH = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), b = await req.json();
  await db()`update listenings set title = ${required(text(b.title), "Listening nomi", 120)} where id = ${intParam(b.id)} and lesson_id = ${id}`;
  return lessonListenings(id);
});

export const DELETE = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), item = intParam((await req.json()).id);
  const [old] = await db()<{ key: string | null }[]>`delete from listenings where id = ${item} and lesson_id = ${id} returning key`;
  if (old) await db()`delete from media_views where lesson_id = ${id} and media = ${listeningKey(item)}`;
  if (old?.key) await deleteFiles([old.key]);
  return lessonListenings(id);
});
