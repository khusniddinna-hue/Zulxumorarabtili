import { checkFileSig } from "@/lib/auth";
import { fileResponse } from "@/lib/storage";

export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const q = new URL(req.url).searchParams;
  if (key.includes("..") || !checkFileSig(key, q.get("exp"), q.get("sig"))) return new Response("Ruxsat yo‘q", { status: 403 });
  return fileResponse(key);
}
