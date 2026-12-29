// Deploy oxirida botni ilovaga o'zi ulaydi: webhook va chat pastidagi "Darslar" tugmasi. (Qo'lda: Boshqaruv, Bot bo'limi.)
import { createHmac } from "node:crypto";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (process.env.VERCEL_ENV !== "production" || !host) {
  console.log("Bot ulanmadi: bu production emas.");
  process.exit(0);
}
/** Xatoni Vercel oynasida bir qarashda tushunarli qilib yozadi va to'xtaydi. */
function stop(message) {
  console.error(`\nXATO: ${message}\n`);
  process.exit(1);
}
if (!token) stop("TELEGRAM_BOT_TOKEN sozlanmagan.");

const api = process.env.TELEGRAM_API ?? "https://api.telegram.org";
async function telegram(method, body = {}) {
  const res = await fetch(`${api}/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
  return res.json();
}

let me, info;
try {
  me = await telegram("getMe");
  info = await telegram("getWebhookInfo");
} catch {
  // Manzilda token bor, shuning uchun xato matni ekranga chiqarilmaydi.
  console.warn("Telegram javob bermadi. Botni ilovadagi Boshqaruv, Bot bo'limidan ulang.");
  process.exit(0);
}
if (!me.ok) stop("TELEGRAM_BOT_TOKEN noto'g'ri. BotFather bergan tokenni to'liq nusxalang.");
const hook = `https://${host}/api/telegram`;
if (info.result?.url && info.result.url !== hook) stop(`@${me.result.username} boshqa ilovaga ulangan. Bu ilova uchun BotFather'da yangi bot oching.`);

const done = [
  await telegram("setWebhook", { url: hook, secret_token: createHmac("sha256", token).update("webhook").digest("hex"), allowed_updates: ["message", "callback_query"] }),
  await telegram("setChatMenuButton", { menu_button: { type: "web_app", text: "Darslar", web_app: { url: `https://${host}` } } }),
];
const failed = done.filter((r) => !r.ok).map((r) => r.description).join(" ");
if (!failed) console.log(`@${me.result.username} ulandi.`);
// Yangi ochilgan manzilni Telegram bir muddat topa olmaydi (birinchi deploy). Ilova ishlayveradi, faqat bot javob bermaydi.
else console.warn(`@${me.result.username} to'liq ulanmadi: ${failed}. Bir necha daqiqadan keyin Redeploy ni bosing yoki ilovada Boshqaruv, Bot bo'limidan ulang.`);
