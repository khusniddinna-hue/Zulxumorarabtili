// Bazani tayyorlaydi: jadvallar + (baza bo'sh bo'lsa) boshlang'ich darslar.
// Vercel'da har deploy paytida o'zi ishlaydi (package.json: vercel-build). Qo'lda: DATABASE_URL=... npm run db
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { units } from "./content.mjs";

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const typo = (s) => s.replace(/([oOgG])'(?=\p{L})/gu, "$1‘").replace(/(\p{L})'(?=\p{L})/gu, "$1’");
const t = (s) => q(typo(s));

/** Har bir so'zdan bitta savol: navbat bilan "ma'nosi nima" va "qaysi arabcha so'z". */
function wordQuestions(words, all) {
  return words.slice(0, 5).map((w, i) => {
    const col = i % 2 ? 0 : 2;
    const pool = [...words, ...all].filter((o, k, a) => o[0] !== w[0] && o[2] !== w[2] && a.findIndex((x) => x[col] === o[col]) === k);
    const others = [1, 3, 5].map((step) => pool[(i + step) % words.length] ?? pool[step]);
    const uniq = [...new Set(others)];
    for (const p of pool) if (uniq.length < 3 && !uniq.includes(p)) uniq.push(p);
    const answer = (i * 3 + words.length) % 4;
    const options = uniq.slice(0, 3).map((o) => o[col]);
    options.splice(answer, 0, w[col]);
    return [i % 2 ? `"${w[2]}" arabcha qanday?` : `${w[0]} (${w[1]}) nimani anglatadi?`, options, answer, `${w[0]} (${w[1]}): ${w[2]}.`];
  });
}

function seedSql() {
  const all = units.flatMap((u) => u.lessons.flatMap((l) => l.words));
  const out = [];
  let lessonId = 0;
  units.forEach((u, ui) => {
    out.push(`insert into units (id, title, arabic, position) values (${ui + 1}, ${t(u.title)}, ${q(u.arabic)}, ${ui + 1});`);
    u.lessons.forEach((l, li) => {
      lessonId += 1;
      out.push(`insert into lessons (id, unit_id, title, arabic, summary, body, homework, position, announced) values (${lessonId}, ${ui + 1}, ${t(l.title)}, ${q(l.arabic)}, ${t(l.summary)}, ${t(l.body)}, ${t(l.homework)}, ${li + 1}, true);`);
      l.words.forEach((w, i) => out.push(`insert into words (lesson_id, arabic, translit, translation, example, example_translit, example_translation, position) values (${lessonId}, ${q(w[0])}, ${q(w[1])}, ${t(w[2])}, ${q(w[3])}, ${q(w[4])}, ${t(w[5])}, ${i});`));
      [...l.questions, ...wordQuestions(l.words, all)].forEach(([prompt, options, answer, note], i) =>
        out.push(`insert into questions (lesson_id, prompt, options, answer, explanation, position) values (${lessonId}, ${t(prompt)}, ${q(JSON.stringify(options.map(typo)))}::jsonb, ${answer}, ${t(note.replaceAll("**", ""))}, ${i});`));
    });
  });
  for (const table of ["units", "lessons"]) out.push(`select setval(pg_get_serial_sequence('${table}', 'id'), (select max(id) from ${table}));`);
  return `begin;\n${out.join("\n")}\ncommit;`;
}

const PROJECT = "zujzqgrizfmnqvyrgteg";
const POOLER = new RegExp(`^postgres(ql)?://postgres\\.${PROJECT}:[^/?]+@[\\w.-]+:6543/postgres(\\?.*)?$`);

/** Xatoni Vercel oynasida bir qarashda tushunarli qilib yozadi va to'xtaydi. Manzil (ichida parol bor) hech qachon chiqarilmaydi. */
function stop(message) {
  console.error(`\nXATO: ${message}\n`);
  process.exit(1);
}

const url = process.env.DATABASE_URL?.trim();
if (!url && process.env.VERCEL_ENV === "preview") {
  console.log("Sinov nusxasi (preview): baza ulanmagan, bu qadam o'tkazib yuborildi.");
  process.exit(0);
}
if (!url) stop("DATABASE_URL sozlanmagan.");
if (/[[\]]/.test(url)) stop("DATABASE_URL ichida [YOUR-PASSWORD] qolib ketgan: qavslari bilan o'chirib, o'rniga parolni yozing.");
if (process.env.VERCEL && !url.includes(PROJECT)) stop("DATABASE_URL boshqa loyihaniki. Supabase'dagi zulxumorarabtili loyihasidan oling.");
if (process.env.VERCEL && !POOLER.test(url))
  stop("DATABASE_URL to'g'ri nusxalanmagan. Supabase'da Connect, Direct, Transaction pooler manzilini oling: u postgresql:// bilan boshlanadi va ichida pooler.supabase.com:6543 bor. Qo'shtirnoq qo'ymang, parolda / yoki ? belgisi bo'lmasin.");
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { prepare: false, max_pipeline: 1, max: 1, onnotice: () => {}, ssl: local ? false : "require" });
await sql`select 1`.catch((e) =>
  stop(e.code === "28P01" || /password|authentication|sasl/i.test(e.message)
    ? "baza paroli mos kelmadi. DATABASE_URL ichidagi parolni tekshiring. Parolni hozirgina almashtirgan bo'lsangiz, 2 daqiqa kutib, Redeploy ni bosing."
    : `bazaga ulanib bo'lmadi (${e.code ?? e.name}).`));
await sql.unsafe(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
// Fayl ombori kalitining xeshi (lib/auth.ts: filesKey). Bot tokeni almashsa, keyingi deploy uni yangilaydi.
const [{ secret }] = await sql.unsafe("select to_regclass('private.app_secret') is not null as secret");
if (secret) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) stop("TELEGRAM_BOT_TOKEN sozlanmagan.");
  const key = createHmac("sha256", token).update("files").digest("hex");
  const hash = createHash("sha256").update(key).digest("hex");
  await sql.unsafe(`begin; delete from private.app_secret; insert into private.app_secret values ('${hash}'); commit;`);
}
const [{ n }] = await sql.unsafe("select count(*)::int as n from units");
if (n === 0) {
  await sql.unsafe(seedSql());
  console.log("Jadvallar va boshlang'ich darslar tayyor.");
} else console.log("Jadvallar yangilandi. Darslar bor, ularga tegilmadi.");
await sql.end();
