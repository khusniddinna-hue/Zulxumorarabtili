import { soundKey } from "@/lib/arabic";
import { HttpError, signFile } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminRoute, required } from "@/lib/route";
import { deleteFiles, saveFile } from "@/lib/storage";

const key = (value: unknown) => required(soundKey(String(value ?? "")), "Arabcha matn", 300);

export const POST = adminRoute(async ({ req }) => {
  const form = await req.formData();
  const text = key(form.get("text")), file = form.get("file");
  if (!(file instanceof File) || !file.size) throw new HttpError(400, "Audio topilmadi.");
  const saved = await saveFile("audio", file, "audio");
  const sql = db();
  const [old] = await sql`select file from audios where text = ${text}`;
  await sql`insert into audios (text, file) values (${text}, ${saved.key}) on conflict (text) do update set file = excluded.file, created_at = now()`;
  if (old) await deleteFiles([old.file]);
  return { audio: signFile(saved.key) };
});

export const DELETE = adminRoute(async ({ req }) => {
  const [old] = await db()`delete from audios where text = ${key((await req.json()).text)} returning file`;
  if (old) await deleteFiles([old.file]);
});
