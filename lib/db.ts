import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
}

function connect() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL sozlanmagan");
  // Supabase "transaction pooler" prepared statement va pipelining'ni qo'llamaydi: ikkalasi ham o'chiq bo'lishi shart.
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  return postgres(url, { prepare: false, max_pipeline: 1, max: 4, idle_timeout: 20, ssl: local ? false : "require" });
}

export function db() {
  return (globalThis.__sql ??= connect());
}
