import { webhookSecret } from "@/lib/auth";
import { appUrl, telegram } from "@/lib/bot";

// Botga /start yozilganda salomlashadi va ilova tugmasini yuboradi.
export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) return new Response(null, { status: 401 });
  const update = await req.json();
  const message = update.message;
  if (message?.chat?.type === "private" && message.text?.startsWith("/start")) {
    try {
      await telegram("sendMessage", {
        chat_id: message.chat.id,
        text: `Salom, ${message.from.first_name}! أَهْلًا وَسَهْلًا 👋\n\nArab tili darslari, so‘z kartochkalari va testlar shu yerda. Boshlash uchun tugmani bosing.`,
        reply_markup: { inline_keyboard: [[{ text: "Darslarni boshlash", web_app: { url: appUrl() } }]] },
      });
    } catch (e) {
      console.error(e);
    }
  }
  return Response.json({ ok: true });
}
