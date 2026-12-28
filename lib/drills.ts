import { LETTERS, SIMILAR, splitLetters, syllable, syllableTranslit } from "./arabic";
import { canSpeak, hasMachineVoice, hasTeacherVoice } from "./speech";
import type { PracticeWord } from "./types";

export type Choice = {
  title: string; options: string[]; answer: number; note: string; arabic: boolean;
  /** Aytiladigan matn */
  say: string;
  /** Javobdan keyin variantlarni bosib solishtirish uchun ularning matni */
  heard?: string[];
};

const ROUND = 10;

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const mix = (right: string, wrong: string[]) => { const options = shuffle([right, ...wrong]); return { options, answer: options.indexOf(right) }; };

const nameOf = (c: string) => LETTERS.get(c)?.name ?? "";
const HOW: Record<string, string> = {
  ت: "oddiy, yengil t", ط: "til orqasi ko‘tarilib aytiladigan qalin t", س: "oddiy, yengil s", ص: "til orqasi ko‘tarilib aytiladigan qalin s",
  ث: "til uchi tishlar orasida, jarangsiz", د: "oddiy, yengil d", ض: "til yoni bilan aytiladigan qalin d", ذ: "til uchi tishlar orasida, jarangli",
  ز: "oddiy z", ظ: "til uchi tishlar orasida, qalin", ه: "yengil h, nafas bilan", ح: "bo‘g‘iz o‘rtasidan chiqadigan h", خ: "qirilib chiqadigan x",
  ك: "yengil k", ق: "til tubidan chiqadigan q", أ: "oddiy a, bo‘g‘iz siqilmaydi", ع: "bo‘g‘iz o‘rtasi siqilib chiqadi",
};

/** Bir guruhdagi harflarni eshitib ajratish. Bo‘g‘in ovozi (طَ) bo‘lsa shu, bo‘lmasa harf nomi (طَاء) aytiladi. */
function letterChoices(): Choice[] {
  return SIMILAR.flatMap((group): Choice[] => {
    const syllables = group.filter((c) => canSpeak(syllable(c)));
    const useSyllable = syllables.length > 1;
    // أ va ع nomi bir-biriga o‘xshamaydi (alif, ‘ayn), ularni faqat bo‘g‘inda ajratish mashq bo‘ladi.
    const letters = useSyllable ? syllables : group.filter((c) => c !== "أ" && nameOf(c) && canSpeak(nameOf(c)));
    if (letters.length < 2) return [];
    const say = (c: string) => (useSyllable ? syllable(c) : nameOf(c));
    return letters.map((c) => {
      const m = mix(c, letters.filter((x) => x !== c));
      return { title: "Qaysi harfni eshitdingiz?", ...m, arabic: true, say: say(c), heard: m.options.map(say),
        note: `${c} (${useSyllable ? syllableTranslit(c) : LETTERS.get(c)!.translit}): ${HOW[c]}.` };
    });
  });
}

/** So‘zni eshitib, to‘g‘ri yozuvini topish: variantlarda bitta harf o‘xshashiga almashtirilgan (قَلْب / كَلْب). */
function wordChoice(word: PracticeWord): Choice | null {
  if (!word.swap || !canSpeak(word.arabic)) return null;
  // Sun’iy ovoz ayrim harflarni noaniq aytadi: nomi ham sun’iy ovozda bor harflarnigina so‘raymiz.
  const trusted = (c: string) => hasTeacherVoice(word.arabic) || hasMachineVoice(nameOf(c));
  const wrong = SIMILAR.filter((g) => !g.includes("أ")).flatMap((group) => splitLetters(word.arabic).flatMap(([c]) =>
    group.includes(c) && trusted(c) ? group.filter((x) => x !== c && trusted(x)).map((x) => word.arabic.replaceAll(c, x)) : []));
  if (!wrong.length) return null;
  return { title: "Eshitgan so‘zingiz qanday yoziladi?", ...mix(word.arabic, shuffle([...new Set(wrong)]).slice(0, 3)), arabic: true, say: word.arabic,
    note: `${word.arabic} (${word.translit}): ${word.translation}.` };
}

export function soundRound(words: PracticeWord[]): Choice[] {
  const pairs = shuffle(words).map(wordChoice).filter((c) => c !== null);
  const letters = shuffle(letterChoices());
  const single = letters.slice(0, Math.max(ROUND / 2, ROUND - pairs.length));
  return [...single, ...pairs.slice(0, ROUND - single.length)];
}

const sound = (w: PracticeWord) => w.translit.normalize("NFC").toLowerCase().replace(/[^\p{L}]/gu, "");

export function listenRound(words: PracticeWord[], pool: PracticeWord[]): Choice[] {
  const all = [...words, ...pool];
  return shuffle(words.filter((w) => canSpeak(w.arabic))).slice(0, ROUND).flatMap((word, i): Choice[] => {
    const field = i % 2 ? "translation" : "arabic";
    const wrong = [...new Set(shuffle(all).filter((w) => sound(w) !== sound(word) && w.arabic !== word.arabic && w.translation !== word.translation).map((w) => w[field]))].slice(0, 3);
    if (!wrong.length) return [];
    return [{ title: i % 2 ? "Eshitgan so‘zingiz nimani anglatadi?" : "Qaysi so‘zni eshitdingiz?", ...mix(word[field], wrong), arabic: !(i % 2), say: word.arabic,
      note: `${word.arabic} (${word.translit}): ${word.translation}.` }];
  });
}
