import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { APP_NAME } from "./brand";

const W = 1600, H = 1130;
const FONTS = ["Onest-400.ttf", "Onest-700.ttf", "Amiri-700.ttf", "Amiri-latin-700.ttf"].map((f) => path.join(process.cwd(), "assets/fonts", f));
const BLUE = "#1b4b8f", DEEP = "#0f2a57", GOLD = "#c9973b", MUTED = "#5c687d";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u001f]/g, " ");
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * i) / 8, d = i % 2 ? r * 0.7654 : r;
    return `${i ? "L" : "M"}${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join("") + "z";

/** Matn sig‘maguncha shrift kichrayadi (Onest harfining o‘rtacha eni taxminan 0.6 em). */
const fit = (text: string, max: number, width: number) => Math.min(max, Math.floor(width / (Math.max(1, [...text].length) * 0.6)));

export type CertificateData = { name: string; title: string; arabic: string; code: string; date: string };

/** Sertifikat PNG. Arabcha matn harflari ulanib chiqishi uchun SVG resvg bilan chiziladi (next/og arabchani ulamaydi). */
export function certificatePng({ name, title, arabic, code, date }: CertificateData) {
  const text = (y: number, size: number, s: string, extra = "") => `<text x="${W / 2}" y="${y}" font-size="${size}" text-anchor="middle" ${extra}>${esc(s)}</text>`;
  const corner = (x: number, y: number) => `<path d="${star(x, y, 58)}" fill="#fffdf7" stroke="${GOLD}" stroke-width="4"/><path d="${star(x, y, 40)}" fill="${BLUE}"/><path d="${star(x, y, 18)}" fill="#f0cf86"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Onest" fill="#141d2e">
<defs><pattern id="g" width="84" height="84" patternUnits="userSpaceOnUse"><path d="${star(42, 42, 42)}${star(42, 42, 30)}" fill="none" stroke="#f0cf86" stroke-width="1.6" opacity=".5"/></pattern></defs>
<rect width="${W}" height="${H}" fill="${DEEP}"/><rect width="${W}" height="${H}" fill="url(#g)"/>
<rect x="64" y="64" width="${W - 128}" height="${H - 128}" fill="#fffdf7" stroke="${GOLD}" stroke-width="5"/>
<rect x="84" y="84" width="${W - 168}" height="${H - 168}" fill="none" stroke="${GOLD}" stroke-width="1.5"/>
${corner(64, 64)}${corner(W - 64, 64)}${corner(64, H - 64)}${corner(W - 64, H - 64)}
${arabic ? text(222, 84, arabic, `font-family="Amiri" font-weight="700" direction="rtl" fill="${GOLD}"`) : `<path d="${star(W / 2, 192, 56)}" fill="${GOLD}"/>`}
${text(356, 88, "SERTIFIKAT", `font-weight="700" letter-spacing="10" fill="${BLUE}"`)}
${text(436, 30, "Ushbu sertifikat", `fill="${MUTED}"`)}
${text(532, fit(name, 70, 1240), name, 'font-weight="700"')}
<path d="M400 566H1200" stroke="${GOLD}" stroke-width="3"/>
${text(634, 30, "arab tili kursining quyidagi bo‘limini to‘liq tugatgani uchun beriladi", `fill="${MUTED}"`)}
${text(716, fit(title, 48, 1300), title, `font-weight="700" fill="${BLUE}"`)}
<text x="170" y="936" font-size="28" font-weight="700">${esc(date)}</text><text x="170" y="976" font-size="22" fill="${MUTED}">№ ${esc(code)}</text>
<text x="1250" y="957" font-size="34" font-weight="700" text-anchor="end">${esc(APP_NAME)}</text>
<path d="${star(1350, 945, 78)}" fill="${GOLD}"/><path d="${star(1350, 945, 70)}" fill="${BLUE}"/>
<text x="1342.5" y="945" font-size="64" font-family="Amiri" font-weight="700" fill="#fff" text-anchor="middle">ع</text>
</svg>`;
  return new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Onest" } }).render().asPng();
}
