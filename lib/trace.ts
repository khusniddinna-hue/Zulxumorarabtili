/** Barmoq bilan yozilganini shriftdagi harf shakli bilan solishtirish. Hammasi ekran o‘lchamida (CSS piksel). */
export type Point = [x: number, y: number];
type Ctx = CanvasRenderingContext2D;
type Check = { ok: boolean; reason?: "missing" | "shape" };

export type Trace = {
  baseline: number;
  /** Namunani chizadi */
  fill(x: Ctx): void;
  /** Bitta chiziqni barmoq qalinligida chizadi */
  ink(x: Ctx, stroke: Point[], scale?: number): void;
  /** Chiziqning yarmidan ko‘pi namunadan tashqaridami */
  stray(stroke: Point[]): boolean;
  /** Namuna ustidan yozilgani yetarlimi */
  check(strokes: Point[][]): Check;
  /** Yoddan yozilgani: avval namunaga moslab suriladi va kattalashtiriladi */
  checkFree(strokes: Point[][]): Check & { fitted: Point[][] };
};

export function traceGlyph(text: string, w: number, h: number): Trace {
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c.getContext("2d", { willReadFrequently: true })!;
  };
  const mask = (x: Ctx) => { const d = x.getImageData(0, 0, w, h).data; return Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3] > 100 ? 1 : 0)); };
  const sum = (m: Uint8Array) => m.reduce((a, b) => a + b, 0);

  // Shrift o‘lchami: shakl doskaga chetidan joy qoldirib sig‘sin.
  const base = layer();
  const font = (px: number) => `${px}px "Amiri"`;
  const style = (x: Ctx, px: number) => { x.font = font(px); x.direction = "rtl"; x.textAlign = "left"; x.textBaseline = "alphabetic"; };
  style(base, 100);
  const m = base.measureText(text);
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const px = Math.min((w * 0.8) / gw, (h * 0.72) / gh, 3.4) * 100, k = px / 100;
  const left = (w - gw * k) / 2 + m.actualBoundingBoxLeft * k;
  const baseline = (h - gh * k) / 2 + m.actualBoundingBoxAscent * k;

  const fill = (x: Ctx) => { x.save(); style(x, px); x.fillText(text, left, baseline); x.restore(); };
  fill(base);
  const shape = mask(base);
  const pen = Math.max(9, Math.min(24, px * 0.085));
  const line = (x: Ctx, s: Point[], width: number) => {
    x.lineWidth = width; x.lineCap = x.lineJoin = "round";
    x.beginPath(); x.moveTo(...s[0]);
    for (const p of s) x.lineTo(...p);
    if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1]);
    x.stroke();
  };
  const inkMask = (strokes: Point[][], width: number) => { const x = layer(); for (const s of strokes) line(x, s, width); return mask(x); };
  /** Namuna atrofidagi ruxsat etilgan yo‘lak */
  const lane = (width: number) => {
    const x = layer();
    x.save(); style(x, px); x.lineWidth = width; x.lineJoin = "round";
    x.strokeText(text, left, baseline); x.restore(); fill(x);
    return mask(x);
  };
  const near = lane(pen * 2.2);
  const outside = (ink: Uint8Array, allowed: Uint8Array) => { let out = 0; ink.forEach((v, i) => { if (v && !allowed[i]) out++; }); return out / (sum(ink) || 1); };

  /** Bir-biriga tegib turgan piksellarni bo‘laklarga ajratadi. */
  const split = (m: Uint8Array) => {
    const label = new Int32Array(w * h);
    const parts: number[] = [];
    for (let start = 0; start < m.length; start++) {
      if (!m[start] || label[start]) continue;
      const id = parts.length + 1, queue = [start];
      label[start] = id;
      let size = 0;
      while (queue.length) {
        const i = queue.pop()!, cx = i % w;
        size++;
        for (const n of [cx ? i - 1 : -1, cx < w - 1 ? i + 1 : -1, i - w, i + w])
          if (n >= 0 && n < m.length && m[n] && !label[n]) { label[n] = id; queue.push(n); }
      }
      parts.push(size);
    }
    return { label, parts };
  };
  // Harf tanasi va har bir nuqta alohida bo‘lak: hammasi yozilgan bo‘lishi kerak.
  const { label, parts } = split(shape);
  // Shriftda yonma-yon ikki nuqta yopishib turadi, qo‘lda esa ular alohida yoziladi.
  const joined = text.match(/[تثشقية]/g)?.length ?? 0;
  const total = sum(shape);
  const covered = (ink: Uint8Array) => {
    const hit = new Array<number>(parts.length).fill(0);
    ink.forEach((v, i) => { if (v && label[i]) hit[label[i] - 1]++; });
    return { all: hit.reduce((a, b) => a + b, 0) / total, least: Math.min(...hit.map((n, i) => (parts[i] < total * 0.004 ? 1 : n / parts[i]))) };
  };
  /** Har bir pikseldan belgilangan eng yaqin pikselgacha masofa (ikki o‘tishli taxminiy usul). */
  const distance = (m: Uint8Array) => {
    const d = Float32Array.from(m, (v) => (v ? 0 : 1e6));
    const pass = (from: number, to: number, step: number, sides: [number, number, number][]) => {
      for (let i = from; i !== to; i += step) {
        const cx = i % w;
        for (const [dx, n, cost] of sides) if (cx + dx >= 0 && cx + dx < w && n + i >= 0 && n + i < d.length && d[i + n] + cost < d[i]) d[i] = d[i + n] + cost;
      }
    };
    pass(0, d.length, 1, [[-1, -1, 1], [0, -w, 1], [-1, -w - 1, 1.4], [1, -w + 1, 1.4]]);
    pass(d.length - 1, -1, -1, [[1, 1, 1], [0, w, 1], [1, w + 1, 1.4], [-1, w - 1, 1.4]]);
    return d;
  };
  const pick = (m: Uint8Array, d: Float32Array) => { const out: number[] = []; m.forEach((v, i) => { if (v) out.push(d[i]); }); return out.sort((x, y) => x - y); };
  const box = (points: Point[]) => {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, w: x2 - x1, h: y2 - y1 };
  };
  const target = box(Array.from(shape, (v, i): Point | null => (v ? [i % w, Math.floor(i / w)] : null)).filter((p) => p !== null).filter((_, i) => i % 7 === 0));

  const size = Math.max(target.w, target.h), toShape = distance(shape);

  return {
    baseline, fill,
    ink: (x, s) => line(x, s, pen),
    stray: (s) => outside(inkMask([s], pen), near) > 0.5,
    check(strokes) {
      const c = covered(inkMask(strokes, pen * 2));
      if (outside(inkMask(strokes, pen), near) > 0.3) return { ok: false, reason: "shape" };
      return c.all >= 0.86 && c.least >= 0.6 ? { ok: true } : { ok: false, reason: "missing" };
    },
    checkFree(strokes) {
      const own = box(strokes.flat());
      const scale = Math.max(target.w - pen, target.h - pen, 1) / Math.max(own.w, own.h, pen);
      // Eni va bo‘yi biroz farq qilsa ham bo‘ladi: har kimning husnixati har xil.
      const ease = (goal: number, given: number) => (Math.min(goal, given * scale) < pen * 1.5 ? 1 : Math.max(0.8, Math.min(1.25, goal / (given * scale))));
      const kx = scale * ease(target.w - pen, own.w), ky = scale * ease(target.h - pen, own.h);
      const fitted = strokes.map((s) => s.map(([x, y]): Point => [target.cx + (x - own.cx) * kx, target.cy + (y - own.cy) * ky]));
      const ink = inkMask(fitted, 3), toInk = distance(ink);
      const at = (list: number[], q: number) => list[Math.floor((list.length - 1) * q)];
      // Har bir yozilgan bo‘lak namunada bo‘lishi kerak: ortiqcha nuqta boshqa harfni bildiradi.
      const pieces = split(inkMask(fitted, pen * 0.6));
      const off = new Array<number>(pieces.parts.length).fill(0);
      pieces.label.forEach((id, i) => { if (id && toShape[i] > size * 0.035) off[id - 1]++; });
      const extra = off.some((n, i) => n > pieces.parts[i] * 0.55);
      // Nuqtalarni qo‘shib yozish mumkin, lekin bo‘laklar namunadagidan ko‘p yoki nuqtasiz bo‘lmasin.
      const [need, given] = [parts, pieces.parts].map((l) => l.filter((n) => n >= pen).length);
      if (given > need + joined + (need > 5 ? 1 : 0)) return { ok: false, reason: "shape", fitted };
      if (need > 1 && given < 2) return { ok: false, reason: "missing", fitted };
      const stray = pick(ink, toShape), left = pick(shape, toInk);
      const least = parts.map((n, id) => (n < total * 0.004 ? 0 : at(pick(Uint8Array.from(label, (v) => (v === id + 1 ? 1 : 0)), toInk), 0.5)));
      if (extra || at(stray, 0.5) > size * 0.02 || at(stray, 0.9) > size * 0.075) return { ok: false, reason: "shape", fitted };
      if (at(left, 0.92) > size * 0.11 + pen * 0.4 || Math.max(...least) > size * 0.1) return { ok: false, reason: "missing", fitted };
      return { ok: true, fitted };
    },
  };
}
