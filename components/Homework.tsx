"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { packVoice } from "@/lib/speech";
import { haptic } from "@/lib/telegram";
import type { Lesson, Reward } from "@/lib/types";
import { Icon } from "./icons";
import Recorder from "./Recorder";
import { Files, homeworkTag, Mixed, useAction, useApp } from "./ui";

/** Telefon rasmlari 5-10 MB bo‘ladi: yuborishdan oldin kichraytiriladi. */
export async function shrink(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.78));
    if (!blob) throw new Error();
    return new File([blob], "rasm.jpg", { type: "image/jpeg" });
  } catch {
    throw new Error("Bu rasmni ochib bo‘lmadi. Boshqa rasm tanlang.");
  } finally { URL.revokeObjectURL(url); }
}

const MAX_FILES = 5, MAX_TOTAL = 4 * 1024 * 1024;

export default function Homework({ lesson: l, onSent }: { lesson: Lesson; onSent(): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const s = l.submission;
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(s?.note ?? "");
  const [files, setFiles] = useState<{ file: File; url: string; type: string }[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = (list: File[]) => {
    const total = [...files.map((f) => f.file), ...list].reduce((n, f) => n + f.size, 0);
    if (files.length + list.length > MAX_FILES) return toast(`Ko‘pi bilan ${MAX_FILES} ta fayl qo‘shish mumkin.`);
    if (total > MAX_TOTAL) return toast("Fayllar hajmi katta. Kamroq rasm yoki qisqaroq ovoz yuboring.");
    setFiles([...files, ...list.map((file) => { const url = URL.createObjectURL(file); urls.current.push(url); return { file, url, type: file.type }; })]);
  };
  const pick = (list: FileList | null) => run(async () => add(await Promise.all([...(list ?? [])].map(shrink))));
  const send = () => run(async () => {
    const form = new FormData();
    form.set("note", note);
    files.forEach((f) => form.append("files", f.file));
    const r = await api<Reward>(`lessons/${l.id}/homework`, { body: form });
    haptic.success();
    toast(r.xp ? `Vazifa yuborildi, +${r.xp} ball` : "Vazifa yuborildi");
    setFiles([]); setEditing(false); onSent();
  });
  const showForm = !s || s.status === "revise" || editing;

  return (
    <>
      <section className="card col"><h2>Topshiriq</h2><p style={{ whiteSpace: "pre-line" }}><Mixed>{l.homework}</Mixed></p></section>

      {s && <section className="card col">
        <div className="row"><h2 className="grow">Sizning javobingiz</h2>{homeworkTag[s.status]}</div>
        {s.score !== null && <p><b className="num" style={{ fontSize: 26 }}>{s.score}/10</b></p>}
        {(s.feedback || s.voice) && <p><b>O‘qituvchi:</b> {s.feedback ? <Mixed>{s.feedback}</Mixed> : "ovozli izoh qoldirdi"}</p>}
        {s.voice && <Files files={[s.voice]} />}
        {s.note && !showForm && <p style={{ whiteSpace: "pre-line" }}><Mixed>{s.note}</Mixed></p>}
        {s.voice && s.files.length > 0 && <p className="muted small">Siz yuborgan:</p>}
        <Files files={s.files} />
        {s.status === "pending" && !editing && <button className="btn plain s" onClick={() => setEditing(true)}>Javobni almashtirish</button>}
      </section>}

      {showForm && <section className="card col">
        <h2>{s ? "Qayta yuborish" : "Javobingiz"}</h2>
        <textarea aria-label="Javob matni" placeholder="Javobni shu yerga yozing" value={note} maxLength={3000} onChange={(e) => setNote(e.target.value)} />
        <div className="wrap">
          <button className="btn soft s" disabled={busy} onClick={() => input.current?.click()}><Icon name="image" size={20} />Rasm qo‘shish</button>
          <Recorder onDone={(f) => run(async () => add([await packVoice(f)]))} disabled={busy} />
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        </div>
        {files.length > 0 && <div className="thumbs">{files.map((f) => (
          <div key={f.url} style={f.type.startsWith("audio") ? { width: "100%" } : undefined}>
            {f.type.startsWith("audio") ? <audio controls src={f.url} /> : <img src={f.url} alt="Tanlangan rasm" />}
            <button className="x" aria-label="Olib tashlash" onClick={() => setFiles(files.filter((x) => x !== f))}><Icon name="x" size={16} /></button>
          </div>))}</div>}
        {s && s.files.length > 0 && <p className="muted small">Yangi yuborganingiz avvalgi matn va fayllar o‘rnini egallaydi.</p>}
        <button className="btn" disabled={busy || (!note.trim() && !files.length)} onClick={send}>{busy ? "Yuborilmoqda" : "O‘qituvchiga yuborish"}</button>
      </section>}
    </>
  );
}
