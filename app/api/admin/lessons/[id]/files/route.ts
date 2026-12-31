import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { lessonFiles } from "@/lib/lessons";
import { materialExt, MATERIALS, MAX_MATERIAL, MAX_MATERIALS } from "@/lib/materials";
import { adminRoute, intParam, required } from "@/lib/route";
import { deleteFiles, materialFolder, materialUpload, storedSize } from "@/lib/storage";

async function assertRoom(lesson: number) {
  const [row] = await db()`select (select count(*)::int from lesson_files where lesson_id = l.id) as n from lessons l where id = ${lesson}`;
  if (!row) throw new HttpError(404, "Dars topilmadi.");
  if (row.n >= MAX_MATERIALS) throw new HttpError(400, `Bitta darsga ko‘pi bilan ${MAX_MATERIALS} ta fayl qo‘shiladi.`);
}

/** 1-qadam: faylni yuborish uchun bir martalik manzil. */
export const POST = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), b = await req.json();
  const ext = materialExt(required(b.name, "Fayl nomi", 1000), String(b.type ?? ""));
  if (!ext) throw new HttpError(400, "Bu turdagi fayl qo‘shilmaydi. PDF, Word, PowerPoint, Excel, TXT, JPG yoki PNG tanlang.");
  if (!(b.size > 0)) throw new HttpError(400, "Fayl bo‘sh.");
  if (b.size > MAX_MATERIAL) throw new HttpError(400, `Fayl juda katta (ko‘pi bilan ${MAX_MATERIAL / 1024 / 1024} MB).`);
  await assertRoom(id);
  return { ...(await materialUpload(id, ext)), type: MATERIALS[ext] };
});

/** 2-qadam: fayl yetib kelgach, u darsga biriktiriladi. */
export const PUT = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id), b = await req.json();
  const key = String(b.key ?? ""), ext = key.split(".").pop()!;
  if (!key.startsWith(materialFolder(id)) || !/^[\w-]+\.\w+$/.test(key.slice(materialFolder(id).length))) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  const size = await storedSize(key);
  if (size === null) throw new HttpError(400, "Fayl yetib kelmadi. Qayta yuklang.");
  await assertRoom(id);
  // Uzun nomda ham kengaytmasi saqlanadi: usiz telefon faylni ocha olmaydi.
  const name = `${required(b.name, "Fayl nomi", 1000).replace(/\.\w+$/, "").slice(0, 150)}.${ext}`;
  await db()`insert into lesson_files (lesson_id, name, key, size) values (${id}, ${name}, ${key}, ${size}) on conflict (key) do nothing`;
  return lessonFiles(id);
});

export const DELETE = adminRoute(async ({ req, params }) => {
  const id = intParam(params.id);
  const [old] = await db()<{ key: string }[]>`delete from lesson_files where id = ${intParam((await req.json()).id)} and lesson_id = ${id} returning key`;
  if (old) await deleteFiles([old.key]);
  return lessonFiles(id);
});
