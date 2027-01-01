"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { MAX_MATERIAL, sizeText } from "@/lib/materials";
import { AUDIO_ACCEPT, audioExt, MAX_LISTENINGS, onlyOpens } from "@/lib/media";
import { haptic } from "@/lib/telegram";
import type { Listening } from "@/lib/types";
import { Icon } from "./icons";
import { send } from "./Materials";
import { Media } from "./Media";
import { Sheet, useAction, useApp } from "./ui";

/** Tahrirlash sahifasida: audio yuklash yoki havola qo‘yish. Darhol saqlanadi, "Saqlash"ni kutmaydi. */
export function ListeningEditor({ lesson, items, onChange, onSheet }: { lesson: number; items: Listening[]; onSheet(open: boolean): void; onChange(items: Listening[]): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const [sending, setSending] = useState<{ name: string; percent: number } | null>(null);
  const [open, setOpen] = useState<Listening | null>(null);
  const [link, setLink] = useState<{ title: string; url: string } | null>(null);
  const [title, setTitle] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const path = `admin/lessons/${lesson}/listenings`;
  const save = async (method: string, body: unknown) => onChange(await api<Listening[]>(path, { method, body }));
  useEffect(() => onSheet(!!(open || link)), [open, link, onSheet]);
  const full = items.length >= MAX_LISTENINGS;

  const upload = (f: File) => run(async () => {
    if (!audioExt(f.name)) throw new Error(`"${f.name}" audio emas. MP3, M4A, AAC, OGG yoki WAV tanlang.`);
    if (f.size > MAX_MATERIAL) throw new Error(`"${f.name}" juda katta (${sizeText(f.size)}). Ko‘pi bilan ${sizeText(MAX_MATERIAL)}. MP3 qilib yuklang yoki havolasini qo‘ying.`);
    try {
      setSending({ name: f.name, percent: 0 });
      const to = await api<{ key: string; url: string; type: string }>(path, { body: { name: f.name, size: f.size } });
      await send(to.url, to.type, f, (percent) => setSending({ name: f.name, percent }));
      await save("PUT", { key: to.key, title: f.name.replace(/\.\w+$/, "").replaceAll("_", " ").trim().slice(0, 120) || "Listening" });
    } finally { setSending(null); }
    haptic.success(); toast("Listening qo‘shildi");
  });
  const addLink = () => run(async () => { await save("PUT", link); setLink(null); haptic.success(); toast("Listening qo‘shildi"); });
  const rename = () => run(async () => { await save("PATCH", { id: open!.id, title }); setOpen(null); toast("Nomi saqlandi"); });
  const remove = () => run(async () => { await save("DELETE", { id: open!.id }); setOpen(null); toast("Listening o‘chirildi"); });

  return (
    <div className="field" role="group" aria-label="Listening">Listening
      {items.length > 0 && <div className="list">{items.map((x) => (
        <button className="item" key={x.id} onClick={() => { setTitle(x.title); setOpen(x); }}><Icon name="sound" size={22} />
          <span className="grow"><h3 style={{ overflowWrap: "anywhere" }}>{x.title}</h3><span className="muted small">{x.file ? sizeText(x.size) : "Havola"}</span></span><Icon name="next" size={18} /></button>))}</div>}
      {sending && <div className="card col"><div className="row"><span className="grow clip">{sending.name}</span><b className="num">{sending.percent}%</b></div>
        <div className="meter"><i style={{ width: `${sending.percent}%` }} /></div></div>}
      <div className="wrap"><button className="btn soft s" disabled={busy || full} onClick={() => input.current?.click()}><Icon name="upload" size={20} />{sending ? "Yuklanmoqda" : "Audio yuklash"}</button>
        <button className="btn plain s" disabled={busy || full} onClick={() => setLink({ title: "", url: "" })}><Icon name="plus" size={20} />Havola qo‘yish</button></div>
      <input ref={input} type="file" hidden accept={AUDIO_ACCEPT} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
      <small>MP3, M4A, AAC, OGG yoki WAV, {MAX_MATERIAL / 1024 / 1024} MB gacha. Darhol darsga qo‘shiladi, "Saqlash" shart emas. Kim necha marta eshitgani: Boshqaruv, Darslar, "Video va listening hisobi".</small>

      {link && <Sheet onClose={() => setLink(null)}><h2>Listening havolasi</h2>
        <label className="field">Nomi<input autoFocus value={link.title} maxLength={120} placeholder="Masalan: Bozorda suhbat" onChange={(e) => setLink({ ...link, title: e.target.value })} /></label>
        <label className="field">Havola<input type="url" inputMode="url" value={link.url} placeholder="https://youtu.be/..." onChange={(e) => setLink({ ...link, url: e.target.value.trim() })} />
          <small>{link.url && onlyOpens(link.url) ? "Bu havolada faqat necha marta ochilgani sanaladi. To‘liq hisob uchun YouTube havolasini qo‘ying yoki audioni yuklang." : "YouTube havolasi yoki audio faylning to‘g‘ridan-to‘g‘ri manzili."}</small></label>
        <button className="btn" disabled={busy || !link.title.trim() || !link.url} onClick={addLink}>Qo‘shish</button>
        <button className="btn plain" onClick={() => setLink(null)}>Bekor qilish</button></Sheet>}
      {open && <Sheet onClose={() => setOpen(null)}><h2>Listening</h2>
        <Media url={open.url} title={open.title} lesson={lesson} listening={open.id} />
        <label className="field">Nomi<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></label>
        <button className="btn" disabled={busy || !title.trim() || title.trim() === open.title} onClick={rename}>Nomini saqlash</button>
        <button className="btn soft" disabled={busy} onClick={remove}><Icon name="trash" size={20} />O‘chirish</button>
        <p className="muted small">O‘chirilsa, uning eshitish hisobi ham o‘chadi.</p>
        <button className="btn plain" onClick={() => setOpen(null)}>Yopish</button></Sheet>}
    </div>
  );
}
