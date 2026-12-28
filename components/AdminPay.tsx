"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { Settings } from "@/lib/access";
import { haptic } from "@/lib/telegram";
import type { PayMethod, PayStatus, Plan } from "@/lib/types";
import { Icon } from "./icons";
import { payTag } from "./Pay";
import { Avatar, dateText, Empty, Loading, Segmented, Sheet, som, useAction, useApp } from "./ui";

const METHOD: Record<PayMethod, string> = { card: "Karta", click: "Click", payme: "Payme", manual: "Qo‘lda" };

export default function AdminPay({ onChange }: { onChange(): void }) {
  const [part, setPart] = useState<"pending" | "done" | "setup">("pending");
  return (
    <>
      <Segmented value={part} onChange={setPart} options={[["pending", "Cheklar"], ["done", "Tarix"], ["setup", "Sozlash"]]} />
      {part === "setup" ? <Setup /> : <Payments key={part} status={part} onChange={onChange} />}
    </>
  );
}

type Row = {
  id: number; title: string; days: number; amount: number; method: PayMethod; status: PayStatus; feedback: string; created_at: string;
  receipt: { url: string; type: string } | null; first_name: string; last_name: string; username: string | null; photo_url: string | null;
};

function Payments({ status, onChange }: { status: "pending" | "done"; onChange(): void }) {
  const { toast } = useApp();
  const { busy, run } = useAction();
  const { data, error, reload } = useApi<Row[]>(`admin/payments?status=${status}`);
  const [open, setOpen] = useState<Row | null>(null);
  const [feedback, setFeedback] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  const decide = (accept: boolean) => run(async () => {
    await api(`admin/payments/${open!.id}`, { body: { accept, feedback } });
    haptic.success(); toast(accept ? "Obuna ochildi" : "Chek rad etildi"); setOpen(null); await reload(); onChange();
  });
  return (
    <>
      {!data.length && <Empty glyph="د" title={status === "pending" ? "Yangi chek yo‘q" : "To‘lovlar hali yo‘q"} text={status === "pending" ? "O‘quvchi chek yuborsa, shu yerda ko‘rinadi va botdan xabar keladi." : "Tasdiqlangan va rad etilgan to‘lovlar shu yerda turadi."} />}
      {data.length > 0 && <div className="list cards">{data.map((r) => (
        <button className="item" key={r.id} onClick={() => { setFeedback(""); setOpen(r); }}><Avatar user={r} />
          <span className="grow"><h3 className="clip">{r.first_name} {r.last_name}</h3><span className="muted small">{METHOD[r.method]}, {r.amount ? som(r.amount) : `${r.days} kun`}, {dateText(r.created_at)}</span></span>
          {r.status === "pending" ? <Icon name="next" size={18} /> : payTag[r.status]}</button>))}</div>}
      {open && <Sheet onClose={() => setOpen(null)}>
        <div className="row"><Avatar user={open} /><div className="grow"><h2 className="clip">{open.first_name} {open.last_name}</h2><p className="muted small">{open.username ? `@${open.username}` : dateText(open.created_at)}</p></div></div>
        <div className="card row"><span className="grow">{open.title}<span className="muted small" style={{ display: "block" }}>{open.days} kun, {METHOD[open.method]}</span></span><b className="num">{som(open.amount)}</b></div>
        {open.receipt && <a href={open.receipt.url} target="_blank" rel="noreferrer"><img className="receipt" src={open.receipt.url} alt="To‘lov cheki" /></a>}
        {open.status !== "pending" ? open.feedback && <p><b>Izohingiz:</b> {open.feedback}</p> : <>
          <p className="muted small">Tasdiqlashdan oldin pul kartangizga haqiqatan tushganini bank ilovasidan tekshiring.</p>
          <button className="btn" disabled={busy} onClick={() => decide(true)}>Tasdiqlash va {open.days} kun ochish</button>
          <textarea aria-label="Rad etish sababi" placeholder="Rad etsangiz, sababini yozing" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          <button className="btn plain" disabled={busy || !feedback.trim()} onClick={() => decide(false)}>Rad etish</button>
        </>}
      </Sheet>}
    </>
  );
}

type Config = { settings: Settings; plans: Plan[]; configured: { click: boolean; payme: boolean }; url: string };

function Setup() {
  const { data, error, reload } = useApi<Config>("admin/pay");
  if (!data) return <Loading error={error} retry={reload} />;
  return <SetupForm data={data} reload={reload} />;
}

function SetupForm({ data, reload }: { data: Config; reload(): Promise<void> }) {
  const { toast, refresh, push } = useApp();
  const { busy, run } = useAction();
  const saved = data.settings;
  const [s, setS] = useState(saved);
  const [plan, setPlan] = useState<{ id?: number; title: string; days: string; price: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const save = (next: Settings, message: string) => run(async () => {
    await api("admin/pay", { method: "PUT", body: next });
    setS(next); setConfirm(false); haptic.success(); toast(message); await Promise.all([reload(), refresh()]);
  });
  const savePlan = () => run(async () => {
    await api("admin/plans", { body: { id: plan!.id, title: plan!.title, days: Number(plan!.days), price: Number(plan!.price.replace(/\D/g, "")) } });
    setPlan(null); await reload();
  });
  const removePlan = () => run(async () => { await api(`admin/plans/${plan!.id}`, { method: "DELETE" }); setPlan(null); await reload(); });
  // Bu tugmalar faqat o‘zini saqlaydi: formadagi saqlanmagan karta raqami qo‘shilib ketmaydi.
  const toggle = (key: "paid" | "click" | "payme", on: boolean, message: string) => save({ ...saved, [key]: on }, message);

  return (
    <>
      <section className="card col">
        <div className="row"><div className="grow"><h2>Pullik rejim</h2><p className="muted small">{saved.paid ? `Yoqilgan: birinchi ${saved.free_lessons} ta dars bepul, qolganlari obuna bilan.` : "O‘chiq: hamma darslar hammaga bepul."}</p></div>
          <button className="switch" role="switch" aria-label="Pullik rejim" aria-checked={saved.paid} disabled={busy} onClick={() => saved.paid ? toggle("paid", false, "Pullik rejim o‘chirildi") : setConfirm(true)} /></div>
        <button className="btn plain s" style={{ alignSelf: "flex-start" }} onClick={() => push({ name: "pay" })}><Icon name="eye" size={20} />To‘lov sahifasini ko‘rish</button>
      </section>

      <section className="card col">
        <h2>Tariflar</h2>
        {!data.plans.length && <p className="muted small">Masalan: 1 oylik, 30 kun.</p>}
        {data.plans.map((p) => <button className="row" key={p.id} onClick={() => setPlan({ id: p.id, title: p.title, days: String(p.days), price: String(p.price) })}>
          <span className="grow"><h3>{p.title}</h3><span className="muted small">{p.days} kun</span></span><b className="num">{som(p.price)}</b><Icon name="next" size={18} /></button>)}
        <button className="btn soft" onClick={() => setPlan({ title: "", days: "30", price: "" })}><Icon name="plus" size={20} />Tarif qo‘shish</button>
      </section>

      <section className="card col">
        <h2>Karta va bepul darslar</h2>
        <label className="field">Karta raqami<input inputMode="numeric" value={s.card_number} onChange={(e) => setS({ ...s, card_number: e.target.value })} placeholder="8600 0000 0000 0000" /></label>
        <label className="field">Karta egasi<input value={s.card_holder} onChange={(e) => setS({ ...s, card_holder: e.target.value })} placeholder="Ism Familiya" /><small>To‘lov qiladigan o‘quvchilar karta raqami va ismni ko‘radi.</small></label>
        <label className="field">Nechta dars bepul<input inputMode="numeric" value={s.free_lessons} onChange={(e) => setS({ ...s, free_lessons: Number(e.target.value.replace(/\D/g, "").slice(0, 4)) })} /></label>
        <button className="btn" disabled={busy} onClick={() => save({ ...saved, card_number: s.card_number, card_holder: s.card_holder, free_lessons: s.free_lessons }, "Saqlandi")}>Saqlash</button>
      </section>

      <section className="card col">
        <h2>Click va Payme</h2>
        {(["click", "payme"] as const).map((m) => (
          <div className="row" key={m}><div className="grow"><h3>{METHOD[m]}</h3><p className="muted small">{!data.configured[m] ? "Kalitlar hali kiritilmagan" : saved[m] ? "Yoqilgan" : "Kalitlar kiritilgan, yoqish mumkin"}</p>
            <p className="muted small" style={{ overflowWrap: "anywhere" }}>{data.url}/api/{m}</p></div>
            <button className="switch" role="switch" aria-label={METHOD[m]} aria-checked={saved[m]} disabled={busy || (!data.configured[m] && !saved[m])} onClick={() => toggle(m, !saved[m], saved[m] ? `${METHOD[m]} o‘chirildi` : `${METHOD[m]} yoqildi`)} /></div>
        ))}
        <p className="muted small">Yuqoridagi manzillarni Click va Payme kabinetiga yozasiz (Click’da Prepare va Complete uchun bir xil).</p>
      </section>

      {confirm && <Sheet onClose={() => setConfirm(false)}><h2>Pullik rejimni yoqasizmi?</h2>
        <p>Obunasi yo‘q hamma o‘quvchiga, hozirgi o‘quvchilarga ham, faqat birinchi {saved.free_lessons} ta dars ochiq qoladi. Ballari va natijalari saqlanadi.</p>
        <p className="muted small">Istagan payt qayta o‘chirishingiz mumkin. Ayrim o‘quvchilarga bepul muddat berish uchun "O‘quvchi" bo‘limida ismini tanlab, "+30 kun" tugmasini bosing.</p>
        <button className="btn" disabled={busy} onClick={() => toggle("paid", true, "Pullik rejim yoqildi")}>Yoqish</button><button className="btn plain" onClick={() => setConfirm(false)}>Hozir emas</button></Sheet>}
      {plan && <Sheet onClose={() => setPlan(null)}><h2>{plan.id ? "Tarifni tahrirlash" : "Yangi tarif"}</h2>
        <label className="field">Nomi<input value={plan.title} onChange={(e) => setPlan({ ...plan, title: e.target.value })} placeholder="1 oylik" /></label>
        <label className="field">Necha kun<input inputMode="numeric" value={plan.days} onChange={(e) => setPlan({ ...plan, days: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="field">Narxi (so‘m)<input inputMode="numeric" value={plan.price} onChange={(e) => setPlan({ ...plan, price: e.target.value })} /></label>
        <button className="btn" disabled={busy || !plan.title.trim() || !plan.days || !plan.price} onClick={savePlan}>Saqlash</button>
        {plan.id && <button className="btn soft" disabled={busy} onClick={removePlan}>Tarifni o‘chirish</button>}</Sheet>}
    </>
  );
}
