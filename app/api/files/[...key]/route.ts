import { checkFileSig } from "@/lib/auth";
import { db } from "@/lib/db";
import { viewable } from "@/lib/materials";
import { fileResponse, saveLocal } from "@/lib/storage";

type Ctx = { params: Promise<{ key: string[] }> };

async function allowedKey(req: Request, { params }: Ctx) {
  const key = (await params).key.join("/");
  const q = new URL(req.url).searchParams;
  return !key.includes("..") && checkFileSig(key, q.get("exp"), q.get("sig")) ? key : null;
}
const denied = () => new Response("Ruxsat yo‘q", { status: 403 });

export async function GET(req: Request, ctx: Ctx) {
  const key = await allowedKey(req, ctx);
  if (!key) return denied();
  // Dars fayli: Word va shunga o‘xshashlar, yoki "yuklab olish" bosilgan bo‘lsa, o‘z nomi bilan tushadi.
  if (key.startsWith("materials/") && (!viewable(key) || new URL(req.url).searchParams.has("save"))) {
    const [file] = await db()<{ name: string }[]>`select name from lesson_files where key = ${key}`;
    if (!file) return new Response("Fayl o‘chirilgan", { status: 404 });
    return fileResponse(key, file.name);
  }
  return fileResponse(key);
}

/** Faqat kompyuterda sinash uchun (lib/storage.ts: materialUpload). */
export async function PUT(req: Request, ctx: Ctx) {
  const key = await allowedKey(req, ctx);
  return key && (await saveLocal(key, req)) ? Response.json({ ok: true }) : denied();
}
