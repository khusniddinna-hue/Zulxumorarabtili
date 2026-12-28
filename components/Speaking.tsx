"use client";
import { useEffect, useRef, useState } from "react";
import { decodeAudio, hasTeacherVoice, hush, loudness, playBoth, playBuffer, referenceBuffer, speak, type Loudness } from "@/lib/speech";
import type { PracticeWord } from "@/lib/types";
import { Icon } from "./icons";
import Recorder from "./Recorder";
import { Ar, Header, useApp } from "./ui";

/** Talaffuz: so‘zni eshitish, aytish va ustoz ovozi bilan solishtirish. Yozuv telefondan chiqmaydi. */
export default function Speaking({ words, onDone }: { words: PracticeWord[]; onDone(good: number, total: number): void }) {
  const { toast } = useApp();
  const [index, setIndex] = useState(0);
  const [mine, setMine] = useState<{ buffer: AudioBuffer; line: Loudness } | null>(null);
  const [sample, setSample] = useState<Loudness | null>(null);
  const spoken = useRef(new Set<number>());
  const word = words[index];
  const shown = useRef(word.id);
  shown.current = word.id;
  const teacher = hasTeacherVoice(word.arabic);

  useEffect(() => {
    let alive = true;
    referenceBuffer(word.arabic).then((b) => alive && setSample(b && loudness(b))).catch(() => {});
    return () => { alive = false; };
  }, [word]);

  const recorded = async (file: File) => {
    const id = word.id;
    let buffer: AudioBuffer;
    try { buffer = await decodeAudio(await file.arrayBuffer()); } catch { return toast("Yozuvni o‘qib bo‘lmadi. Qayta yozib ko‘ring."); }
    if (shown.current !== id) return;
    const line = loudness(buffer);
    if (!line) { setMine(null); return toast("Ovozingiz eshitilmadi. Mikrofonga yaqinroq gapiring."); }
    spoken.current.add(index);
    setMine({ buffer, line });
  };
  const next = () => {
    hush();
    if (index + 1 === words.length) return onDone(spoken.current.size, words.length);
    setMine(null); setSample(null);
    setIndex(index + 1);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Header title={`${index + 1} / ${words.length}`} />
      <div className="meter"><i style={{ width: `${((index + (mine ? 1 : 0)) / words.length) * 100}%` }} /></div>
      <section className="card col" style={{ alignItems: "center", textAlign: "center" }}>
        <Ar size={word.arabic.length > 14 ? 40 : 60}>{word.arabic}</Ar>
        <span className="translit big">{word.translit}</span>
        <p className="muted">{word.translation}</p>
        <div className="wrap" style={{ justifyContent: "center" }}>
          <button className="btn soft s" onClick={() => speak(word.arabic)}><Icon name="sound" size={20} />{teacher ? "Ustoz ovozi" : "Namuna"}</button>
          <Recorder key={word.id} limit={10} label={mine ? "Qayta aytish" : "Aytish"} onDone={recorded} />
        </div>
      </section>
      {mine ? <section className="card col">
        <h2>Solishtiring</h2>
        <Waves sample={sample} mine={mine.line} label={teacher ? "Ustoz" : "Namuna"} />
        <p className="muted small">Shakl uzunroq bo‘lsa, tovush ko‘proq cho‘zilgan. Cho‘ziq ā, ī, ū namunadagidek cho‘zilganiga e’tibor bering. Harflarning to‘g‘riligini esa quloq bilan solishtiring: avval namuna, ketidan o‘zingiz eshitilasiz.</p>
        <div className="row"><button className="btn soft" onClick={() => playBuffer(mine.buffer)}><Icon name="play" size={20} />O‘zim</button>
          <button className="btn soft" onClick={() => playBoth(word.arabic, mine.buffer)}><Icon name="sound" size={20} />Ketma-ket</button></div>
      </section> : <p className="muted small" style={{ textAlign: "center" }}>Avval namunani eshiting, keyin "Aytish"ni bosib so‘zni ayting va "To‘xtatish"ni bosing. Yozuv hech kimga yuborilmaydi.</p>}
      <button className={`btn${mine ? "" : " plain"}`} onClick={next}>{index + 1 === words.length ? "Tugatish" : mine ? "Keyingi so‘z" : "O‘tkazib yuborish"}</button>
    </>
  );
}

const seconds = (n: number) => `${n.toFixed(1).replace(".", ",")} soniya`;

function Waves({ sample, mine, label }: { sample: Loudness | null; mine: Loudness; label: string }) {
  const longest = Math.max(sample?.seconds ?? 0, mine.seconds);
  const shape = ({ levels, seconds: s }: Loudness) => {
    const y = (v: number) => v ** 0.6 * 22; // past tovushlar ham ko‘rinsin
    const x = (i: number) => ((i / (levels.length - 1)) * (s / longest) * 320).toFixed(1);
    return `M${levels.map((v, i) => `${x(i)} ${(24 - y(v)).toFixed(1)}`).join("L")}L${levels.map((v, i) => `${x(i)} ${(24 + y(v)).toFixed(1)}`).reverse().join("L")}z`;
  };
  return (
    <div className="waves">
      {([[label, sample, "ref"], ["Siz", mine, "mine"]] as const).map(([name, line, kind]) => line && (
        <div key={kind}><span className="row small"><b className="grow">{name}</b><span className="muted num">{seconds(line.seconds)}</span></span>
          <svg className={kind} viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden><path d={shape(line)} /></svg></div>))}
    </div>
  );
}
