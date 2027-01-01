import { useId } from "react";

const paths = {
  book: "M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.3-5.5-1.3-8 .5-2.5-1.8-5.5-1.8-8-.5zM12 6v13.5",
  cards: "M8 4h10a2 2 0 0 1 2 2v11M6 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  pen: "M4 20l1-4.5L16.5 4a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L8.5 19zM14 6.5l3.5 3.5",
  trophy: "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1 4.5 3.8 5M16 6h3.5c0 3-1 4.5-3.8 5M12 14v4M8.5 20h7",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.5 3.8-5 7.5-5s6.7 1.5 7.5 5",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  back: "M14.5 5l-7 7 7 7", next: "M9.5 5l7 7-7 7", up: "M6 14.5l6-6 6 6", down: "M6 9.5l6 6 6-6",
  check: "M5 12.5l4.5 4.5L19 7.5", x: "M6.5 6.5l11 11M17.5 6.5l-11 11", plus: "M12 5v14M5 12h14",
  flame: "M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 1.8 2.5C10 8.5 10.5 5.5 12 3z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  star: "M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z",
  mic: "M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3",
  image: "M5 5h14v14H5zM5 16l4-4 3.5 3.5L15 13l4 4M9.5 9.5h.01", stop: "M8 8h8v8H8z",
  trash: "M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7", settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4", play: "M8 5.5l10 6.5-10 6.5z",
  expand: "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5", shrink: "M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5",
  lock: "M7 11h10v9H7zM9 11V8a3 3 0 0 1 6 0v3", share: "M12 15V4M8 7.5L12 4l4 3.5M6 12v8h12v-8",
  upload: "M12 15.5V4.5M7.5 9L12 4.5 16.5 9M5 15v4h14v-4",
  download: "M12 4.5v11M7.5 11L12 15.5 16.5 11M5 15v4h14v-4",
  chat: "M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5zM8 9.5h8M8 12.8h5",
  retry: "M5 12a7 7 0 1 1 2.2 5.1M5 18.5v-4h4",
  eye: "M3 12c2-4 5.5-6 9-6s7 2 9 6c-2 4-5.5 6-9 6s-7-2-9-6zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
};
export type IconName = keyof typeof paths;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

/** Sakkiz qirrali yulduz (khatam) chizig‘i */
export const khatam = (cx: number, cy: number, r: number, turn = 0) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * i) / 8 + turn, d = i % 2 ? r * 0.7654 : r;
    return `${i ? "L" : "M"}${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join("") + "z";

/** Girih naqshi: uchlari tutashgan sakkiz qirrali yulduzlar, oralarida xoch shakllari hosil bo‘ladi. */
export function Lattice({ className = "" }: { className?: string }) {
  const id = useId(); // sahifada bir nechta naqsh bo‘ladi, yashirin turgani boshqasini o‘chirib qo‘ymasin
  return (
    <svg className={`lattice ${className}`} width="100%" height="100%" aria-hidden>
      <pattern id={id} width="84" height="84" patternUnits="userSpaceOnUse">
        <path d={khatam(42, 42, 42) + khatam(42, 42, 30) + khatam(42, 42, 13, Math.PI / 8)} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d={[[0, 0], [84, 0], [0, 84], [84, 84]].map(([x, y]) => khatam(x, y, 11)).join("")} fill="none" stroke="currentColor" strokeWidth="1.3" />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Mehrob: kartochka ramkasi */
export function Arch() {
  const path = (m: number) => {
    const l = m, r = 300 - m, t = m, b = 400 - m;
    return `M${l} ${b}V${t + 92}C${l} ${t + 48} ${108 + m / 2} ${t + 40} 150 ${t}C${192 - m / 2} ${t + 40} ${r} ${t + 48} ${r} ${t + 92}V${b}z`;
  };
  return (
    <svg className="arch" viewBox="0 0 300 400" preserveAspectRatio="none" fill="currentColor" aria-hidden>
      <path d={path(12)} />
    </svg>
  );
}
