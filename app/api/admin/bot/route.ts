import { HttpError, webhookSecret } from "@/lib/auth";
import { appUrl, telegram, UPDATES } from "@/lib/bot";
import { adminRoute } from "@/lib/route";

const hook = () => `${appUrl()}/api/telegram`;

export const GET = adminRoute(async () => {
  const [me, info] = await Promise.all([
    telegram<{ username: string }>("getMe"), telegram<{ url: string }>("getWebhookInfo"),
  ]);
  return { username: me.username, connected: info.url === hook(), other: !!info.url && info.url !== hook() };
});

export const POST = adminRoute(async () => {
  if (!appUrl()) throw new HttpError(400, "Ilova manzili sozlanmagan.");
  const info = await telegram<{ url: string }>("getWebhookInfo");
  if (info.url && info.url !== hook()) throw new HttpError(409, "Bu bot boshqa dasturga ulangan. Avval uni uzing.");
  await telegram("setWebhook", { url: hook(), secret_token: webhookSecret(), allowed_updates: UPDATES });
  await telegram("setChatMenuButton", { menu_button: { type: "web_app", text: "Darslar", web_app: { url: appUrl() } } });
});
