import { HttpError, requireAdmin, requireGuest, requireUser } from "./auth";
import type { User } from "./types";

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (a: { req: Request; user: User; params: Record<string, string> }) => Promise<unknown>;

const wrap = (guard: (req: Request) => Promise<User>, fn: Handler) => async (req: Request, ctx: Ctx) => {
  try {
    const user = await guard(req);
    return Response.json((await fn({ req, user, params: await ctx.params })) ?? { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message, entry: e.entry }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Serverda xatolik. Birozdan keyin qayta urining." }, { status: 500 });
  }
};

/** Ruxsati yo‘q odam ham chaqira oladi: faqat ruxsat so‘rash uchun. */
export const guestRoute = (fn: Handler) => wrap(requireGuest, fn);
export const userRoute = (fn: Handler) => wrap(requireUser, fn);
export const adminRoute = (fn: Handler) => wrap(requireAdmin, fn);

export function intParam(value: unknown) {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new HttpError(400, "Noto‘g‘ri so‘rov.");
  return n;
}
export const text = (value: unknown, max = 5000) => String(value ?? "").trim().slice(0, max);
export function required(value: unknown, label: string, max = 500) {
  const t = text(value, max);
  if (!t) throw new HttpError(400, `${label} to‘ldirilmagan.`);
  return t;
}
