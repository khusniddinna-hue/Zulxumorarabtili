"use client";
import { useState } from "react";
import { APP_NAME } from "@/lib/brand";
import { api, useApi } from "@/lib/client";
import { haptic, share, supports, tg } from "@/lib/telegram";
import type { Unit } from "@/lib/types";
import { Icon } from "./icons";
import { copy, dayText, Sheet, Star, useAction, useApp } from "./ui";

/** Profildagi obuna qatori: pullik rejim yoqilmaguncha o‘quvchiga ko‘rinmaydi. */
export function Subscription() {
  const { home: { user, paid }, push } = useApp();
  if (!paid || user.role === "admin") return null;
  const active = !!user.paid_until && new Date(user.paid_until) > new Date();
  return (
    <button className="card row" onClick={() => push({ name: "pay" })}>
      <span className={`tag ${active ? "jade" : "bad"}`}><Icon name={active ? "check" : "lock"} size={20} /></span>
      <span className="grow"><h3>{active ? `Obuna ${dayText(user.paid_until!)} gacha` : "Obuna yo‘q"}</h3><span className="muted small">{active ? "Uzaytirish va to‘lovlar tarixi" : "Hamma darslarni ochish"}</span></span>
      <Icon name="next" size={18} />
    </button>
  );
}

export function Invite() {
  const { toast } = useApp();
  const { data, error } = useApi<{ link: string; invited: number; rewarded: number; inviter_xp: number; friend_xp: number }>("invite");
  if (error && !data) return null;
  return (
    <section className="card col">
      <h2>Do‘stingizni taklif qiling</h2>
      <p className="muted small">Do‘stingiz havola orqali kirib, birinchi darsini tugatsa, sizga {data?.inviter_xp ?? 50} ball, unga {data?.friend_xp ?? 20} ball beriladi.</p>
      {!!data?.invited && <p className="small num"><b>{data.invited}</b> do‘stingiz qo‘shildi, <b>{data.rewarded}</b> tasi birinchi darsini tugatdi.</p>}
      <div className="row">
        <button className="btn" disabled={!data} onClick={() => share(data!.link, `Men arab tilini "${APP_NAME}" ilovasida o‘rganyapman. Siz ham qo‘shiling!`)}><Icon name="share" size={20} />Yuborish</button>
        <button className="btn plain s" style={{ minHeight: 50 }} disabled={!data} onClick={() => copy(data!.link).then((ok) => toast(ok ? "Havola nusxalandi" : "Nusxalab bo‘lmadi"))}>Nusxalash</button>
      </div>
    </section>
  );
}

type Certificate = { code: string; unit_id: number | null; title: string; arabic: string; name: string; issued_at: string };

export function Certificates() {
  const { home, toast } = useApp();
  const { busy, run } = useAction();
  const { data, reload } = useApi<Certificate[]>("certificates");
  const [claim, setClaim] = useState<Unit | null>(null);
  const [name, setName] = useState(`${home.user.first_name} ${home.user.last_name}`.trim());
  const [open, setOpen] = useState<Certificate | null>(null);
  if (!data) return null;
  const units = home.units.filter((u) => u.published).map((u) => ({ unit: u, lessons: u.lessons.filter((l) => l.published) }))
    .filter(({ unit, lessons }) => lessons.length && !data.some((c) => c.unit_id === unit.id));
  const url = (c: Certificate) => `${location.origin}/api/certificates/${c.code}`;
  const create = () => run(async () => {
    const { code } = await api<{ code: string }>("certificates", { body: { unit: claim!.id, name } });
    haptic.success(); setClaim(null); await reload();
    setOpen({ code, unit_id: claim!.id, title: claim!.title, arabic: claim!.arabic, name, issued_at: "" });
  });
  const save = (c: Certificate) => {
    if (supports("8.0")) tg()!.downloadFile({ url: url(c), file_name: "sertifikat.png" });
    else tg()?.openLink(url(c));
  };
  return (
    <section className="card col">
      <h2>Sertifikatlar</h2>
      {!data.length && <p className="muted small">Bo‘limdagi hamma darslarni tugatsangiz, ismingiz yozilgan sertifikat olasiz.</p>}
      {data.map((c) => (
        <button className="row" key={c.code} onClick={() => setOpen(c)}><Star sealed size={44}>{c.arabic || "✓"}</Star>
          <span className="grow"><h3>{c.title}</h3><span className="muted small">{dayText(c.issued_at)}</span></span><Icon name="next" size={18} /></button>
      ))}
      {units.map(({ unit, lessons }) => {
        const done = lessons.filter((l) => l.completed).length;
        return done === lessons.length
          ? <button className="btn soft" key={unit.id} onClick={() => setClaim(unit)}><Icon name="trophy" size={20} /><span className="clip">Sertifikat olish: {unit.title}</span></button>
          : <div className="row small" key={unit.id}><span className="grow">{unit.title}</span><span className="muted num">{done}/{lessons.length} dars</span></div>;
      })}

      {claim && <Sheet onClose={() => setClaim(null)}><h2>Sertifikatga ism yozish</h2>
        <label className="field">Ism va familiya<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /><small>Tekshirib yozing: sertifikat chiqqach, ismni o‘zgartirib bo‘lmaydi.</small></label>
        <button className="btn" disabled={busy || !name.trim()} onClick={create}>{busy ? "Tayyorlanmoqda" : "Sertifikat olish"}</button></Sheet>}
      {open && <Sheet onClose={() => setOpen(null)}><h2>{open.title}</h2>
        <img className="certificate" src={url(open)} alt={`${open.name}, ${open.title} sertifikati`} onError={() => toast("Rasm ochilmadi. Birozdan keyin qayta urining.")} />
        <div className="row"><button className="btn" onClick={() => save(open)}>Yuklab olish</button>
          <button className="btn soft" onClick={() => share(url(open), `Arab tili: "${open.title}" bo‘limini tugatdim!`)}><Icon name="share" size={20} />Ulashish</button></div></Sheet>}
    </section>
  );
}
