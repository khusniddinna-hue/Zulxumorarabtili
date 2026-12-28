export type User = {
  id: string; first_name: string; last_name: string; username: string | null; photo_url: string | null;
  role: "student" | "admin"; xp: number; streak: number; best_streak: number; last_active: string | null;
};
export type LessonCard = {
  id: number; unit_id: number; title: string; arabic: string; summary: string; published: boolean;
  has_video: boolean; has_homework: boolean; words: number; questions: number;
  viewed: boolean; completed: boolean; quiz_best: number | null; homework_status: SubmissionStatus | null;
};
export type Unit = { id: number; title: string; arabic: string; published: boolean; lessons: LessonCard[] };
export type Home = { user: User; units: Unit[]; due: number; today_xp: number; week: number[] };
export type Word = {
  id: number; arabic: string; translit: string; translation: string;
  example: string; example_translit: string; example_translation: string; box?: number;
};
export type Question = { id: number; prompt: string; options: string[]; answer: number; explanation: string };
export type SubmissionStatus = "pending" | "accepted" | "revise";
export type Attachment = { url: string; type: string };
export type Submission = {
  id: number; lesson_id: number; note: string; files: Attachment[]; status: SubmissionStatus;
  score: number | null; feedback: string; submitted_at: string;
};
export type Lesson = {
  id: number; unit_id: number; title: string; arabic: string; summary: string; video_url: string; body: string;
  homework: string; published: boolean; announced: boolean; audio: Record<string, string>; words: Word[]; questions: Question[]; submission: Submission | null;
  viewed: boolean; completed: boolean; quiz_best: number | null;
};
export type Reward = { xp: number; streak: number };
