"use client";
import { useRef, useState } from "react";
import { api } from "@/lib/client";
import { MATERIAL_ACCEPT, materialExt, MAX_MATERIAL, MAX_MATERIALS, sizeText } from "@/lib/materials";
import { haptic, supports, tg } from "@/lib/telegram";
import type { Material } from "@/lib/types";
import { Icon } from "./icons";
import { useAction, useApp } from "./ui";

const split = (name: string) => { const at = name.lastIndexOf("."); return [name.slice(0, at), name.slice(at + 1)]; };
const full = (f: Material) => location.origin + f.url;

/** Fayl nomi va turi. Bosilsa, fayl brauzerda ochiladi (Telegram oynasi PDF’ni o‘zi ko‘rsata olmaydi). */
function FileRow({ file: f, children }: { file: Material; children: React.ReactNode }) {
  const [title, ext] = split(f.name);
  return (
    <div className="item file">
      <button className="grow word" onClick={() => tg()?.openLink(full(f))}>
        <span className="file-ext" data-kind={ext.replace(/x$/, "")}>{ext.toUpperCase()}</span>
        <span className="grow"><h3><bdi>{title}</bdi></h3><span className="muted small">{sizeText(f.size)}</span></span>
      </button>
      {children}
    </div>
  );
}

/** Dars sahifasida: o‘quvchi faylni ochadi yoki yuklab oladi. */
export function Materials({ files }: { files: Material[] }) {
  const save = (f: Material) => {
    const url = `${full(f)}&save=1`;
    if (supports("8.0")) tg()!.downloadFile({ url, file_name: f.name });
    else tg()?.openLink(url);
  };
  return (
    <section className="col" style={{ gap: 8 }}><h2>Dars fayllari</h2>
      <div className="list">{files.map((f) => (
        <FileRow key={f.id} file={f}><button className="icon-btn" aria-label={`Yuklab olish: ${f.name}`} onClick={() => save(f)}><Icon name="download" size={22} /></button></FileRow>))}</div>
    </section>
  );
}

/** Faylni omborga yuboradi. fetch yuborish foizini aytmaydi, shuning uchun XMLHttpRequest. */
export const send = (url: string, type: string, file: File, onPercent: (n: number) => void) => new Promise<void>((done, fail) => {
  const x = new XMLHttpRequest();
  x.open("PUT", url);
  x.setRequestHeader("Content-Type", type);
  x.upload.onprogress = (e) => e.lengthComputable && onPercent(Math.round((e.loaded / e.total) * 100));
  x.onload = () => (x.status < 300 ? done() : fail(new Error("Fayl yuklanmadi. Qayta urining.")));
  x.onerror = () => fail(new Error("Internet uzilib qoldi. Faylni qayta yuklang."));
  x.send(file);
});

/** Tahrirlash sahifasida. Fayl yuklangan zahoti saqlanadi, "Saqlash"ni kutmaydi. */
export function MaterialsEditor({ lesson, files, onChange }: { lesson: number; files: Material[]; onChange(files: Material[]): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const [sending, setSending] = useState<{ name: string; percent: number } | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const path = `admin/lessons/${lesson}/files`;

  const add = (list: File[]) => run(async () => {
    // Hammasi avval tekshiriladi: yarmi yuklanib, yarmi rad etilmasin
    for (const f of list) {
      if (!materialExt(f.name, f.type)) throw new Error(`"${f.name}" qo‘shilmaydi. PDF, Word, PowerPoint, Excel, TXT, JPG yoki PNG tanlang.`);
      if (f.size > MAX_MATERIAL) throw new Error(`"${f.name}" juda katta (${sizeText(f.size)}). Ko‘pi bilan ${sizeText(MAX_MATERIAL)}.`);
    }
    if (files.length + list.length > MAX_MATERIALS) throw new Error(`Bitta darsga ko‘pi bilan ${MAX_MATERIALS} ta fayl qo‘shiladi.`);
    try {
      for (const f of list) {
        setSending({ name: f.name, percent: 0 });
        const to = await api<{ key: string; url: string; type: string }>(path, { body: { name: f.name, type: f.type, size: f.size } });
        await send(to.url, to.type, f, (percent) => setSending({ name: f.name, percent }));
        onChange(await api<Material[]>(path, { method: "PUT", body: { key: to.key, name: f.name } }));
      }
    } finally { setSending(null); }
    haptic.success(); toast(list.length > 1 ? `${list.length} ta fayl qo‘shildi` : "Fayl qo‘shildi");
  });
  const remove = (id: number) => run(async () => {
    onChange(await api<Material[]>(path, { method: "DELETE", body: { id } }));
    setAsking(null); toast("Fayl o‘chirildi");
  });

  return (
    <div className="field" role="group" aria-label="Dars fayllari">Dars fayllari
      {files.length > 0 && <div className="list">{files.map((f) => (
        <FileRow key={f.id} file={f}>{asking === f.id
          ? <><button className="btn plain s" disabled={busy} onClick={() => remove(f.id)}>O‘chirish</button><button className="icon-btn" aria-label="O‘chirmaslik" onClick={() => setAsking(null)}><Icon name="x" size={20} /></button></>
          : <button className="icon-btn" disabled={busy} aria-label={`O‘chirish: ${f.name}`} onClick={() => setAsking(f.id)}><Icon name="trash" size={20} /></button>}</FileRow>))}</div>}
      {sending && <div className="card col"><div className="row"><span className="grow clip">{sending.name}</span><b className="num">{sending.percent}%</b></div>
        <div className="meter"><i style={{ width: `${sending.percent}%` }} /></div></div>}
      <button className="btn soft s" style={{ justifySelf: "start" }} disabled={busy || files.length >= MAX_MATERIALS} onClick={() => input.current?.click()}><Icon name="upload" size={20} />{sending ? "Yuklanmoqda" : "Fayl qo‘shish"}</button>
      <input ref={input} type="file" multiple hidden accept={MATERIAL_ACCEPT} onChange={(e) => { const list = [...(e.target.files ?? [])]; e.target.value = ""; if (list.length) add(list); }} />
      <small>PDF, Word, PowerPoint, Excel, TXT, JPG yoki PNG, har biri {MAX_MATERIAL / 1024 / 1024} MB gacha. Fayl yuklangan zahoti darsga qo‘shiladi, "Saqlash" shart emas.</small>
    </div>
  );
}
