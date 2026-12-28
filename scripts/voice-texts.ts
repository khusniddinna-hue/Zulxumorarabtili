// Boshlang'ich darslardagi arabcha matnlar ro'yxati (scripts/voice.py uchun). Qur'on oyatlari bor bo'lim (voice: false) kirmaydi.
import { units } from "../db/content.mjs";
import { lessonTexts } from "../lib/arabic.ts";

const word = (w: string[]) => ({ arabic: w[0], translit: w[1], translation: w[2], example: w[3], example_translit: w[4], example_translation: w[5] });
const texts = units.filter((u) => u.voice !== false).flatMap((u) => u.lessons.flatMap((l) => lessonTexts({ body: l.body, words: l.words.map((w) => word(w as string[])) }).map((t) => t.text)));
console.log(JSON.stringify([...new Set(texts)]));
