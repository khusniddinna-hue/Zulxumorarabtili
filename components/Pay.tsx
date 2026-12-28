"use client";
import { useEffect, useRef, useState } from "react";
import { api, useApi } from "@/lib/client";
import { haptic, tg } from "@/lib/telegram";
import type { PayMethod, PayStatus, Plan } from "@/lib/types";
import { shrink } from "./Homework";
import { Icon } from "./icons";
import { copy, dateText, dayText, Header, Loading, som, Star, useAction, useApp } from "./ui";

type PayInfo = {
  paid: boolean; paid_until: string | null; free_lessons: number; plans: Plan[];
  methods: { card: boolean; click: boolean; payme: boolean }; card: { number: string; holder: string } | null;
  history: { id: number; title: string; amount: number; method: PayMethod; status: PayStatus; feedback: string; created_at: string }[];
};

export const payTag: Record<PayStatus, React.ReactNode> = {
  pending: <span className="tag gold">Tekshirilmoqda</span>,
  paid: <span className="tag jade">To‘langan</span>,
  rejected: <span className="tag bad">Rad etildi</span>,
  cancelled: <span className="tag">Bekor qilingan</span>,
};

export default function Pay() {
  const { home, refresh, toast } = useApp();
  const teacher = home.user.role === "admin";
  const { busy, run } = useAction();
  const { data, error, reload } = useApi<PayInfo>("pay");
  const [planId, setPlanId] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<{ file: File; url: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (receipt) URL.revokeObjectURL(receipt.url); }, [receipt]);
  // Click yoki Payme sahifasidan qaytganda holat yangilanadi
  useEffect(() => {
    const back = () => { if (!document.hidden) { reload(); refresh(); } };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [reload, refresh]);
  if (!data) return <><Header title="Obuna" /><Loading error={error} retry={reload} /></>;

  const plan = data.plans.find((p) => p.id === planId) ?? data.plans[0];
  const waiting = data.history.find((h) => h.method === "card" && h.status === "pending");
  const active = !!data.paid_until && new Date(data.paid_until) > new Date();
  const pick = (f?: File) => f && run(async () => { const file = await shrink(f); setReceipt({ file, url: URL.createObjectURL(file) }); });
  const sendReceipt = () => run(async () => {
    const form = new FormData();
    form.set("plan", String(plan.id));
    form.set("file", receipt!.file);
    await api("pay/card", { body: form });
    haptic.success(); toast("Chek yuborildi"); setReceipt(null); await reload();
  });
  const online = (method: "click" | "payme") => run(async () => {
    const { url } = await api<{ url: string }>("pay/order", { body: { plan: plan.id, method } });
    tg()?.openLink(url);
  });

  return (
    <>
      <Header title="Obuna" />
      <section className="card row">
        <Star size={64} sealed={active}>{active ? "✓" : "د"}</Star>
        <div className="grow">
          <h2>{active ? `${dayText(data.paid_until!)} gacha ochiq` : "Hamma darslarni oching"}</h2>
          <p className="muted small">{active ? "Uzaytirsangiz, yangi muddat shu sanaga qo‘shiladi." : data.free_lessons ? `Birinchi ${data.free_lessons} ta dars bepul. Qolganlari obuna bilan ochiladi.` : "Darslar obuna bilan ochiladi."}</p>
        </div>
      </section>
      {!data.paid && <p className="card muted small">{teacher ? "Pullik rejim o‘chiq: o‘quvchilar bu sahifani hozir ko‘rmaydi. Siz sinab ko‘rishingiz mumkin." : "Hozir hamma darslar bepul, hech narsa to‘lash shart emas."}</p>}

      {plan && <>
        <h2 style={{ padding: "4px 4px 0" }}>Tarif</h2>
        <div className="list" role="radiogroup" aria-label="Tarif">
          {data.plans.map((p) => (
            <button key={p.id} className="item" role="radio" aria-checked={p.id === plan.id} onClick={() => { haptic.tap(); setPlanId(p.id); }}>
              <span className="radio" /><span className="grow"><h3>{p.title}</h3><span className="muted small">{p.days} kun</span></span><b className="num">{som(p.price)}</b>
            </button>
          ))}
        </div>

        {data.methods.payme && <button className="btn" disabled={busy} onClick={() => online("payme")}>Payme orqali to‘lash</button>}
        {data.methods.click && <button className="btn" disabled={busy} onClick={() => online("click")}>Click orqali to‘lash</button>}

        {data.card && (waiting ? (
          <section className="card col"><div className="row"><h2 className="grow">Chekingiz yuborildi</h2>{payTag.pending}</div>
            <p className="muted small">{waiting.title}, {som(waiting.amount)}. O‘qituvchi tekshirgach, darslar ochiladi va botdan xabar keladi.</p></section>
        ) : (
          <section className="card col">
            <h2>Kartaga o‘tkazish</h2>
            <p className="small">1. Shu kartaga <b>{som(plan.price)}</b> o‘tkazing.</p>
            <div className="row pay-card"><span className="grow"><b className="num">{data.card.number.replace(/(\d{4})(?=\d)/g, "$1 ")}</b><span className="small" style={{ display: "block" }}>{data.card.holder}</span></span>
              <button className="btn s plain" onClick={() => copy(data.card!.number).then((ok) => toast(ok ? "Karta raqami nusxalandi" : "Nusxalab bo‘lmadi, raqamni qo‘lda yozing"))}>Nusxalash</button></div>
            <p className="small">2. Chekning rasmini (skrinshot) yuboring.</p>
            {receipt && <img className="receipt" src={receipt.url} alt="Tanlangan chek" />}
            <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            <button className="btn soft" disabled={busy} onClick={() => input.current?.click()}><Icon name="image" size={20} />{receipt ? "Boshqa rasm tanlash" : "Chek rasmini tanlash"}</button>
            {receipt && <button className="btn" disabled={busy} onClick={sendReceipt}>{busy ? "Yuborilmoqda" : "Chekni yuborish"}</button>}
          </section>
        ))}
        {!data.card && !data.methods.click && !data.methods.payme && <p className="card muted">To‘lov usuli hali sozlanmagan.</p>}
      </>}
      {!plan && (data.paid || teacher) && <p className="card muted">Tariflar hali qo‘shilmagan.</p>}

      {data.history.length > 0 && <>
        <h2 style={{ padding: "4px 4px 0" }}>To‘lovlar tarixi</h2>
        <div className="list">{data.history.map((h) => (
          <div className="item" key={h.id}><span className="grow"><h3>{h.title}</h3><span className="muted small">{dateText(h.created_at)}{h.amount > 0 && `, ${som(h.amount)}`}</span>
            {h.status === "rejected" && <span className="small" style={{ display: "block" }}>{h.feedback}</span>}</span>{payTag[h.status]}</div>))}</div>
      </>}
    </>
  );
}
