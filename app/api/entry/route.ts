import { after } from "next/server";
import { HttpError } from "@/lib/auth";
import { requestEntry } from "@/lib/entry";
import { applyInvite } from "@/lib/invite";
import { guestRoute, text } from "@/lib/route";

/** "Ruxsat so‘rash" tugmasi. Taklif kodi shu yerda hisobga olinadi: ruxsat kelguncha havola yo‘qolib ketadi. */
export const POST = guestRoute(async ({ req, user }) => {
  const code = text((await req.json()).code, 40);
  if (code && user.entry === "new") await applyInvite(user, code).catch((e) => {
    if (!(e instanceof HttpError)) throw e; // eskirgan guruh havolasi so‘rovga xalaqit bermaydi
  });
  const tell = await requestEntry(user);
  if (tell) after(tell);
});
