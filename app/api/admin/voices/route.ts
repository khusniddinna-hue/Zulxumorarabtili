import { lessonTexts, SIMILAR, soundKey, syllable, syllableTranslit } from "@/lib/arabic";
import { db } from "@/lib/db";
import { audioFor } from "@/lib/lessons";
import { adminRoute } from "@/lib/route";
import type { VoiceItem, VoiceLesson, Word } from "@/lib/types";

// Ovoz yozish sahifasi uchun ro‘yxat: har darsning so‘zlari, gaplari va harf nomlari, boshida mashq uchun bo‘g‘inlar.
// Takrorlangan matn bir marta chiqadi. Saqlash va o‘chirish: /api/admin/audio.
export const GET = adminRoute(async (): Promise<VoiceLesson[]> => {
  const sql = db();
  const [lessons, words] = await Promise.all([
    sql`select l.id, l.title, l.arabic, l.body from lessons l join units u on u.id = l.unit_id order by u.position, u.id, l.position, l.id`,
    sql<(Word & { lesson_id: number })[]>`select lesson_id, arabic, translit, translation, example, example_translit, example_translation from words order by position, id`,
  ]);
  const order = { word: 0, phrase: 1, letter: 2, sound: 3 };
  // Mashq bo‘g‘inlari birinchi turadi: ozgina, lekin butun mashqni ochadi.
  const sounds = SIMILAR.flat().map((c): VoiceItem =>
    ({ text: soundKey(syllable(c)), translit: syllableTranslit(c), translation: "Mashq uchun bo‘g‘in: qisqa va aniq ayting", kind: "sound", audio: null }));
  const seen = new Set(sounds.map((s) => s.text));
  const list: VoiceLesson[] = [{ id: -1, title: "O‘xshash tovushlar mashqi", arabic: "صَوْت", items: sounds }, ...lessons.map((l) => ({
    id: l.id, title: l.title, arabic: l.arabic,
    items: lessonTexts({ body: l.body, words: words.filter((w) => w.lesson_id === l.id) })
      .filter((t) => !seen.has(t.text) && seen.add(t.text)).map((t): VoiceItem => ({ ...t, audio: null })).sort((a, b) => order[a.kind] - order[b.kind]),
  }))];
  const audio = await audioFor(list.flatMap((l) => l.items.map((i) => i.text)));
  return list.filter((l) => l.items.length).map((l) => ({ ...l, items: l.items.map((i) => ({ ...i, audio: audio[i.text] ?? null })) }));
});
