"use client";
import { useEffect, useState } from "react";

const FONT = 'Amiri, "Traditional Arabic", "Geeza Pro", serif';
type Box = { x: number; y: number; half: number };
const boxes = new Map<string, Box>();

/** Harfning ko‘rinadigan qismi (nuqta va harakatlari bilan) qayerda turganini o‘lchaydi, 1px shrift hisobida. */
function measure(text: string): Box {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `200px ${FONT}`;
  ctx.textAlign = "center";
  ctx.direction = "rtl";
  const m = ctx.measureText(text);
  const w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  return {
    x: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 400, y: (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 400,
    half: Math.hypot(w, h) / 400 || 0.5,
  };
}

function useBox(text: string) {
  const [, ready] = useState("");
  useEffect(() => {
    if (boxes.has(text)) return;
    let alive = true;
    // Shrift yuklanmasdan o‘lchansa, boshqa shriftning o‘lchami chiqadi
    document.fonts.load(`200px ${FONT}`, text).catch(() => {}).then(() => { boxes.set(text, measure(text)); if (alive) ready(text); });
    return () => { alive = false; };
  }, [text]);
  return boxes.get(text);
}

/**
 * SVG ichida (x, y) nuqtaning aynan o‘rtasiga chizilgan arabcha harf yoki qisqa so‘z.
 * Qator emas, harfning o‘zi markazlanadi: ع pastga, ك tepaga qochib ketmaydi. `r`: sig‘ishi kerak bo‘lgan doira radiusi.
 */
export function Ink({ x, y, r, fill = "currentColor", children }: { x: number; y: number; r: number; fill?: string; children: string }) {
  const box = useBox(children);
  if (!box) return null;
  const size = Math.min(r / box.half, r * 1.75);
  return <text x={x - box.x * size} y={y - box.y * size} textAnchor="middle" fontFamily={FONT} fontWeight="400" fontSize={size} fill={fill} direction="rtl">{children}</text>;
}
