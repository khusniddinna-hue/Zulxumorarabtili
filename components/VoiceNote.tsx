"use client";
import { useEffect, useState } from "react";
import { cleanVoice, VOICE_LIMIT } from "@/lib/speech";
import { Icon } from "./icons";
import Recorder from "./Recorder";
import { useAction } from "./ui";

/** So‘rov tanasi: ovoz bo‘lsa FormData, bo‘lmasa oddiy JSON (lib/route.ts: fields). */
export function withVoice(body: Record<string, string | number>, voice: File | null) {
  if (!voice) return body;
  const form = new FormData();
  for (const [k, v] of Object.entries(body)) form.set(k, String(v));
  form.set("voice", voice);
  return form;
}

/** O‘qituvchining ovozli izohi yoki javobi: yozish, eshitib ko‘rish, olib tashlash. */
export function VoiceNote({ file, onChange, label }: { file: File | null; onChange(f: File | null): void; label: string }) {
  const { busy, run } = useAction();
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => { setUrl(""); URL.revokeObjectURL(u); };
  }, [file]);
  if (!file) return <div><Recorder label={label} limit={VOICE_LIMIT} disabled={busy} onDone={(f) => run(async () => onChange(await cleanVoice(f)))} /></div>;
  return (
    <div className="row">
      {url && <audio className="grow" controls src={url} />}
      <button type="button" className="icon-btn" aria-label="Ovozni olib tashlash" onClick={() => onChange(null)}><Icon name="trash" size={20} /></button>
    </div>
  );
}
