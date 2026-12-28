"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/speech";
import { Icon } from "./icons";
import { useApp } from "./ui";

const LIMIT = 180; // soniya

export default function Recorder({ onDone, label = "Ovoz yozish", disabled, limit = LIMIT, big }: { onDone(f: File): void; label?: string; disabled?: boolean; limit?: number; big?: boolean }) {
  const { toast } = useApp();
  const [seconds, setSeconds] = useState(-1);
  const rec = useRef<MediaRecorder | null>(null);
  const cancelled = useRef(false);
  const stop = () => { if (rec.current?.state === "recording") rec.current.stop(); };

  useEffect(() => {
    if (seconds < 0) return;
    if (seconds >= limit) return stop();
    const t = setTimeout(() => setSeconds((s) => (s < 0 ? s : s + 1)), 1000);
    return () => clearTimeout(t);
  }, [seconds, limit]);
  useEffect(() => { cancelled.current = false; return () => { cancelled.current = true; stop(); }; }, []);

  const start = async () => {
    hush();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelled.current) return stream.getTracks().forEach((t) => t.stop());
      const mimeType = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (cancelled.current) return;
        setSeconds(-1);
        const type = (r.mimeType || "audio/webm").split(";")[0];
        onDone(new File(chunks, "ovoz", { type }));
      };
      r.start();
      rec.current = r;
      setSeconds(0);
    } catch {
      toast("Mikrofonga ruxsat berilmadi. Telefon sozlamalarida Telegram uchun mikrofonni yoqing.");
    }
  };

  return seconds < 0
    ? <button type="button" className={big ? "btn" : "btn soft s"} disabled={disabled} onClick={start}><Icon name="mic" size={20} />{label}</button>
    : <button type="button" className={big ? "btn" : "btn s"} onClick={stop}><Icon name="stop" size={20} />To‘xtatish <span className="num">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></button>;
}
