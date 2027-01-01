/** Ilovaga kirish ruxsati: db/schema.sql */
export type Entry = "new" | "pending" | "approved" | "denied";
export type User = {
  id: string; first_name: string; last_name: string; username: string | null; photo_url: string | null;
  role: "student" | "admin"; xp: number; streak: number; best_streak: number; last_active: string | null; notify: boolean;
  group_id: number | null; paid_until: string | null; entry: Entry;
};
export type LessonCard = {
  id: number; unit_id: number; title: string; arabic: string; summary: string; published: boolean;
  has_video: boolean; has_homework: boolean; words: number; questions: number;
  viewed: boolean; completed: boolean; quiz_best: number | null; homework_status: SubmissionStatus | null; locked: boolean;
};
export type Unit = { id: number; title: string; arabic: string; published: boolean; group_id: number | null; group: string | null; lessons: LessonCard[] };
export type Home = { user: User; units: Unit[]; due: number; today_xp: number; week: number[]; group: string | null; paid: boolean;
  /** Tuzatilmagan test xatolari soni; `answer`: savoliga kelgan, hali ko‘rilmagan javob. */
  mistakes: number; answer: { lesson_id: number; title: string } | null;
};
export type Plan = { id: number; title: string; days: number; price: number };
export type PayMethod = "card" | "click" | "payme" | "manual";
export type PayStatus = "pending" | "paid" | "rejected" | "cancelled";
export type Word = {
  id: number; arabic: string; translit: string; translation: string;
  example: string; example_translit: string; example_translation: string; box?: number;
};
export type Question = { id: number; prompt: string; options: string[]; answer: number; explanation: string };
export type SubmissionStatus = "pending" | "accepted" | "revise";
export type Attachment = { url: string; type: string };
/** Dars fayli: PDF, Word... `id` bilan o‘chiriladi. */
export type Material = { id: number; name: string; size: number; url: string };
/** Darsning listening qismi: yuklangan audio (`file`) yoki havola. */
export type Listening = { id: number; title: string; url: string; size: number; file: boolean };
/** Darsdagi video yoki listening. `opens`: ichida nima ketayotgani ko‘rinmaydi, faqat ochilgani sanaladi. */
export type LessonMedia = { key: string; kind: "video" | "listening"; title: string; opens: boolean };
/** plays: necha marta qo‘ygan; full: shundan oxirigacha; seconds: haqiqatda o‘ynagan vaqti. */
export type Views = { plays: number; full: number; seconds: number };
export type WatchLesson = { id: number; title: string; arabic: string; students: number; media: (LessonMedia & { seen: number })[] };
export type WatchDetail = {
  title: string; media: LessonMedia[];
  students: (Pick<User, "id" | "first_name" | "last_name" | "photo_url"> & { group: string | null; views: Record<string, Views & { last: string }> })[];
};
export type Submission = {
  id: number; lesson_id: number; note: string; files: Attachment[]; status: SubmissionStatus;
  score: number | null; feedback: string; voice: Attachment | null; submitted_at: string;
};
export type Lesson = {
  id: number; unit_id: number; title: string; arabic: string; summary: string; video_url: string; body: string;
  homework: string; published: boolean; announced: boolean; audio: Record<string, string>; words: Word[]; questions: Question[]; files: Material[]; listenings: Listening[]; submission: Submission | null;
  viewed: boolean; completed: boolean; quiz_best: number | null;
};
/** O‘quvchining dars bo‘yicha savoli. `mine`: o‘ziniki, qolganlari hammaga ochilgan (ismsiz). */
export type Ask = { id: number; text: string; created_at: string; answer: string; voice: Attachment | null; answered_at: string | null; shared: boolean; seen: boolean; mine: boolean };
export type Mistake = Question & { lesson: string };
export type HardQuestion = Question & { lesson_id: number; lesson: string; total: number; wrong: number; popular: number | null; names: string[] };
export type Reward = { xp: number; streak: number };
export const PRACTICE_KINDS = ["sound", "listen", "speak", "write"] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];
/** swap: o‘xshash tovush mashqida harfi almashtirilgan variantlar tuzish mumkin (Qur’on so‘zlarida mumkin emas). */
export type PracticeWord = Pick<Word, "id" | "arabic" | "translit" | "translation"> & { swap: boolean };
export type PracticeData = { words: PracticeWord[]; pool: PracticeWord[]; letters: string[]; audio: Record<string, string> };
export type VoiceItem = { text: string; translit: string; translation: string; kind: "letter" | "word" | "phrase" | "sound"; audio: string | null };
export type VoiceLesson = { id: number; title: string; arabic: string; items: VoiceItem[] };
/** teacher: shundan o‘qituvchi ovozi; practice: shundan mashq va kartochkada; days: dars qilgan kunlari;
 *  videos, listenings: necha marta ko‘rgan va eshitgan, seconds: ikkalasiga ketgan vaqt. */
export type ActivityPeriod = { listens: number; texts: number; teacher: number; practice: number; days: number; videos: number; listenings: number; seconds: number };
export type Activity = {
  user: Pick<User, "id" | "first_name" | "last_name" | "username" | "photo_url"> & { last_seen: string };
  today: ActivityPeriod; week: ActivityPeriod; all: ActivityPeriod;
  days: { day: string; studied: boolean; listens: number }[];
  since: string | null; // eshitish hisobi boshlangan kun
  lessons: {
    id: number; title: string; arabic: string; viewed: boolean; completed: boolean; quiz_best: number | null; has_quiz: boolean;
    has_homework: boolean; homework_status: SubmissionStatus | null; score: number | null; texts: number; heard: number; listens: number;
    media: (LessonMedia & Views)[];
  }[];
};
