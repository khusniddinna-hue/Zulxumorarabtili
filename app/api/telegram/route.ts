import { pressAsk, replyAsk } from "@/lib/asks";
import { webhookSecret } from "@/lib/auth";
import { appUrl, telegram } from "@/lib/bot";
import { db } from "@/lib/db";
import { answerEntry } from "@/lib/entry";

export const maxDuration = 60; // ovozli javobni Telegram’dan olib, omborga yozish

// Botga /start yozilganda salomlashadi va ilova tugmasini yuboradi. O‘qituvchi ruxsat so‘rovi tugmasini bossa, bajaradi;
// savol xabariga javob yozsa yoki aytsa, o‘quvchiga yetkazadi (lib/asks.ts).
export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) return new Response(null, { status: 401 });
  const update = await req.json();
  const press = update.callback_query;
  if (press) {
    try {
      const ask = await pressAsk(String(press.from.id), String(press.data ?? ""), press.message);
      if (ask !== null) {
        await telegram("answerCallbackQuery", { callback_query_id: press.id, ...(ask && { text: ask, show_alert: ask.length > 60 }) });
        return Response.json({ ok: true });
      }
      const answer = await answerEntry(String(press.from.id), String(press.data ?? ""));
      if (answer?.done && press.message) await telegram("editMessageText", {
        chat_id: press.message.chat.id, message_id: press.message.message_id, text: answer.text,
      }).catch((e) => console.warn(e.message)); // tugma ikki marta bosilsa, matn o‘zgarmagani uchun xato qaytadi
      await telegram("answerCallbackQuery", { callback_query_id: press.id, ...(answer && !answer.done && { text: answer.text }) });
    } catch (e) {
      console.error(e);
    }
    return Response.json({ ok: true });
  }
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
  } else if (message?.chat?.type === "private" && message.from) {
    await replyAsk(message).catch(console.error);
  }
  return Response.json({ ok: true });
}
