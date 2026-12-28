/** Harf: [belgi, harakatli nomi, lotincha nomi, tovushi, keyingi harfga ulanadimi] */
const ROWS: [string, string, string, string, boolean][] = [
  ["ا", "أَلِف", "alif", "cho‘ziq ā", false], ["ب", "بَاء", "bā’", "b", true], ["ت", "تَاء", "tā’", "t", true], ["ث", "ثَاء", "thā’", "th", true],
  ["ج", "جِيم", "jīm", "j", true], ["ح", "حَاء", "ḥā’", "ḥ", true], ["خ", "خَاء", "xā’", "x", true], ["د", "دَال", "dāl", "d", false],
  ["ذ", "ذَال", "dhāl", "dh", false], ["ر", "رَاء", "rā’", "r", false], ["ز", "زَاي", "zāy", "z", false], ["س", "سِين", "sīn", "s", true],
  ["ش", "شِين", "shīn", "sh", true], ["ص", "صَاد", "ṣād", "ṣ", true], ["ض", "ضَاد", "ḍād", "ḍ", true], ["ط", "طَاء", "ṭā’", "ṭ", true],
  ["ظ", "ظَاء", "ẓā’", "ẓ", true], ["ع", "عَيْن", "‘ayn", "‘", true], ["غ", "غَيْن", "g‘ayn", "g‘", true], ["ف", "فَاء", "fā’", "f", true],
  ["ق", "قَاف", "qāf", "q", true], ["ك", "كَاف", "kāf", "k", true], ["ل", "لَام", "lām", "l", true], ["م", "مِيم", "mīm", "m", true],
  ["ن", "نُون", "nūn", "n", true], ["ه", "هَاء", "hā’", "h", true], ["و", "وَاو", "wāw", "w, cho‘ziq ū", false], ["ي", "يَاء", "yā’", "y, cho‘ziq ī", true],
];
export type Letter = { char: string; name: string; translit: string; sound: string; forms: [string, string][] };

const Z = "\u200d"; // ko‘rinmas ulovchi belgi: harfni so‘z ichidagi shakliga o‘tkazadi
export const LETTERS = new Map<string, Letter>(ROWS.map(([char, name, translit, sound, joins]) => [char, {
  char, name, translit, sound,
  forms: [["alohida", char], ["boshida", joins ? char + Z : char], ["o‘rtada", Z + char + (joins ? Z : "")], ["oxirida", Z + char]],
}]));

export const isArabic = (s: string) => /[\u0621-\u064a]/.test(s);

/** Ovoz shu kalit bo‘yicha topiladi: bir xil matnga bitta ovoz, chetdagi tinish belgilari hisobga olinmaydi. */
export const soundKey = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").replace(/^[\s.!?؟،,:]+|[\s.!?؟،,:]+$/g, "");

/** So‘zni harakatlari bilan harflarga ajratadi: كِتَاب -> كِ تَ ا ب */
export const splitLetters = (s: string) => s.match(/\p{L}\p{M}*/gu) ?? [];

/** Dars matnidagi harflar qatori: "@ ب ت ث" */
export const letterLine = (line: string) =>
  line.startsWith("@") ? [...line.slice(1)].map((c) => LETTERS.get(c)).filter((l): l is Letter => !!l) : null;

/** Dars matnidagi misol qatori: "arabcha | o‘qilishi | tarjima" */
export const phraseLine = (line: string) => {
  const cells = line.split("|").map((s) => s.trim());
  return cells.length === 3 ? { arabic: cells[0], translit: cells[1], translation: cells[2] } : null;
};

export type Voiced = { text: string; translit: string; translation: string; kind: "letter" | "word" | "phrase" };

/** Darsdagi ovoz qo‘yish mumkin bo‘lgan barcha arabcha matnlar, takrorsiz. */
export function lessonTexts(l: { body: string; words: { arabic: string; translit: string; translation: string; example: string; example_translit: string; example_translation: string }[] }): Voiced[] {
  const all: Voiced[] = [];
  const add = (text: string, translit: string, translation: string, kind: Voiced["kind"]) => { if (isArabic(text)) all.push({ text: soundKey(text), translit, translation, kind }); };
  for (const line of l.body.split("\n").map((s) => s.trim())) {
    for (const x of letterLine(line) ?? []) add(x.name, x.translit, `${x.char} harfining nomi`, "letter");
    const p = phraseLine(line);
    if (p) add(p.arabic, p.translit, p.translation, "phrase");
  }
  for (const w of l.words) { add(w.arabic, w.translit, w.translation, "word"); add(w.example, w.example_translit, w.example_translation, "phrase"); }
  return all.filter((a, i) => all.findIndex((b) => b.text === a.text) === i);
}

/** O‘zbek qulog‘iga o‘xshash eshitiladigan harflar. */
export const SIMILAR = ["تط", "سصث", "دض", "ذزظ", "هحخ", "كق", "أع"].map((g) => [...g]);
/** Harfning fathali bo‘g‘ini: طَ. O‘qituvchi shularni yozsa, "O‘xshash tovushlar" mashqi eng aniq ishlaydi. */
export const syllable = (letter: string) => letter + "\u064e";
export const syllableTranslit = (letter: string) => (letter === "أ" ? "a" : `${LETTERS.get(letter)!.sound}a`);
