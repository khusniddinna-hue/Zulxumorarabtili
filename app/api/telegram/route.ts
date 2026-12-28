import { webhookSecret } from "@/lib/auth";
import { appUrl, telegram } from "@/lib/bot";
import { db } from "@/lib/db";

// Botga /start yozilganda salomlashadi va ilova tugmasini yuboradi.
export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) return new Response(null, { status: 401 });
  const update = await req.json();
  const message = update.message;
  if (message?.chat?.type === "private" && message.text?.startsWith("/start")) {
    // t.me/bot?start=KOD havolasi (do‘st yoki guruh taklifi): kod ilova manziliga qo‘shib yuboriladi.
    const code = message.text.match(/^\/start ([rg]\w{1,40})$/)?.[1];
    try {
      await telegram("sendMessage", {
        chat_id: message.chat.id,
        text: `Salom, ${message.from.first_name}! أَهْلًا وَسَهْلًا 👋\n\nArab tili darslari, so‘z kartochkalari va testlar shu yerda. Boshlash uchun tugmani bosing.`,
        reply_markup: { inline_keyboard: [[{ text: "Darslarni boshlash", web_app: { url: code ? `${appUrl()}/?invite=${code}` : appUrl() } }]] },
      });
      // Botni bloklab, keyin qayta ochgan o‘quvchiga xabarlar yana boradi.
      await db()`update users set bot_blocked = false where id = ${message.from.id} and bot_blocked`;
    } catch (e) {
      console.error(e);
    }
  }
  return Response.json({ ok: true });
}
