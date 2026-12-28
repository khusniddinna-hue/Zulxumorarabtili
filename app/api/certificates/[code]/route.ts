import { certificatePng } from "@/lib/certificate";
import { db } from "@/lib/db";
import { untilText } from "@/lib/payments";

// Havolani o‘quvchi boshqalarga ham yuboradi, shuning uchun kirish talab qilinmaydi: kodni taxmin qilib bo‘lmaydi.
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const [c] = await db()<{ name: string; title: string; arabic: string; code: string; issued_at: Date }[]>`
    select name, title, arabic, code, issued_at from certificates where code = ${(await params).code}`;
  if (!c) return new Response("Sertifikat topilmadi", { status: 404 });
  return new Response(new Uint8Array(certificatePng({ ...c, date: untilText(c.issued_at) })), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400", "Content-Disposition": 'inline; filename="sertifikat.png"' },
  });
}
