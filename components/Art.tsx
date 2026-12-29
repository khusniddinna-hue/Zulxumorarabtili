import { khatam } from "./icons";

const C = { gold: "#f7c95c", amber: "#e3a432", cream: "#fff5dc", coral: "#ee8465", jade: "#3fae9a", leaf: "#7cc4b2", navy: "#12284f", sky: "#8fb8f2" };
const glyphs = (s: string) => s.replace(/\p{M}/gu, "").length;

function Leaf({ x, y, turn, size = 1, fill = C.leaf }: { x: number; y: number; turn: number; size?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 0C-17-18-17-50 0-72C17-50 17-18 0 0z" fill={fill} /><path d="M0 0V-56M0-16l8-9M0-16l-8-9M0-34l7-8M0-34l-7-8" stroke={C.navy} strokeOpacity=".22" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Yonboshlab yotgan kitob: muqova, varaqlar va xatcho‘p. */
function Book({ x, y, w, h = 24, fill, mark, flip }: { x: number; y: number; w: number; h?: number; fill: string; mark?: string; flip?: boolean }) {
  return (
    <g transform={flip ? `translate(${x + w} ${y}) scale(-1 1)` : `translate(${x} ${y})`}>
      <path d={`M${h / 2} 0H${w}V${h}H${h / 2}A${h / 2} ${h / 2} 0 0 1 ${h / 2} 0z`} fill={fill} />
      <path d={`M${w * 0.3 + h / 2} 4H${w - 1}V${h - 4}H${w * 0.3 + h / 2}A${h / 2 - 4} ${h / 2 - 4} 0 0 1 ${w * 0.3 + h / 2} 4z`} fill={C.cream} />
      <path d={`M${w * 0.42} ${h * 0.42}H${w - 4}M${w * 0.42} ${h * 0.62}H${w - 4}`} stroke={C.navy} strokeOpacity=".16" strokeWidth="1.5" />
      {mark && <path d={`M${w * 0.56} 4h9v${h + 4}l-4.5-5-4.5 5z`} fill={mark} />}
    </g>
  );
}

/** Fonus: sharqona osma chiroq. */
function Lantern({ x, y, size = 1, drop = 40 }: { x: number; y: number; size?: number; drop?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d={`M0 ${-drop}V-6`} stroke={C.amber} strokeWidth="2" /><circle cy="-3" r="4.5" fill="none" stroke={C.amber} strokeWidth="3" />
      <path d="M-15 20C-15 8-5 8 0 1C5 8 15 8 15 20z" fill={C.amber} /><path d="M-17 20h34v5h-34zM-13 58h26l4 7h-34z" fill={C.amber} />
      <path d="M-15 25h30l4 15-6 18h-26l-6-18z" fill={C.gold} /><path d="M0 28c7 7 8 13 8 17s-3 10-8 10-8-6-8-10 1-10 8-17z" fill={C.cream} />
      <path d="M-6 25l-3 15 3 18M6 25l3 15-3 18" stroke={C.amber} strokeWidth="2" fill="none" />
    </g>
  );
}

const Moon = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => <path transform={`translate(${x} ${y}) scale(${size})`} d="M6-17A18 18 0 1 0 17 8A15 15 0 0 1 6-17z" fill={C.gold} />;
const Spark = ({ x, y, r = 6, fill = C.gold }: { x: number; y: number; r?: number; fill?: string }) =>
  <path transform={`translate(${x} ${y}) scale(${r})`} d="M0-1C.15-.25.25-.15 1 0C.25.15.15.25 0 1C-.15.25-.25.15-1 0C-.25-.15-.15-.25 0-1z" fill={fill} />;

function Letter({ x, y, size, fill = "#fff", turn = 0, children }: { x: number; y: number; size: number; fill?: string; turn?: number; children: string }) {
  return <text transform={`translate(${x} ${y}) rotate(${turn})`} textAnchor="middle" fontFamily="Amiri, serif" fontSize={size} fill={fill} direction="rtl">{children}</text>;
}

/** Katta yulduz ichida harf: rasmning markazi. */
function Medal({ x, y, r, glyph }: { x: number; y: number; r: number; glyph: string }) {
  const n = glyphs(glyph), size = r * (glyph === "✓" ? 0.9 : n < 2 ? 1.05 : n < 4 ? 0.72 : 0.52);
  return (
    <g>
      <path d={khatam(x, y, r)} fill={C.gold} /><path d={khatam(x, y, r * 0.84)} fill={C.cream} />
      {glyph === "✓" ? <path d={`M${x - r * 0.3} ${y}l${r * 0.22} ${r * 0.24}l${r * 0.4}-${r * 0.46}`} fill="none" stroke={C.navy} strokeWidth={r * 0.13} strokeLinecap="round" strokeLinejoin="round" />
        : <Letter x={x} y={y + size * 0.24} size={size} fill={C.navy}>{glyph}</Letter>}
    </g>
  );
}

const Books = ({ y = 160 }: { y?: number }) => (
  <>
    <Book x={52} y={y} w={128} h={22} fill={C.coral} mark={C.navy} /><Book x={66} y={y + 22} w={134} h={22} fill={C.navy} flip mark={C.coral} /><Book x={34} y={y + 44} w={164} h={26} fill={C.jade} />
  </>
);

export type SceneKind = "lesson" | "cards" | "pen" | "cup";

/** Tekis (flat) rasmlar: kitoblar, fonus, qalam, kubok va arab harflari. Faqat bezak. */
export function Scene({ kind, glyph = "ع" }: { kind: SceneKind; glyph?: string }) {
  return (
    <svg className="scene" viewBox="0 0 240 232" aria-hidden>
      {kind === "lesson" && <>
        <Leaf x={52} y={214} turn={-42} /><Leaf x={58} y={208} turn={-14} size={1.1} fill={C.jade} /><Leaf x={186} y={214} turn={44} size={1.05} /><Leaf x={180} y={206} turn={16} size={1.15} fill={C.jade} />
        <Medal x={118} y={98} r={66} glyph={glyph} /><Books />
        <Lantern x={212} y={44} drop={50} size={0.95} /><Moon x={28} y={52} size={0.9} />
        <Letter x={36} y={120} size={26} turn={-12}>ت</Letter><Letter x={206} y={146} size={24} turn={10}>ن</Letter>
        <Spark x={62} y={24} r={8} /><Spark x={172} y={22} r={6} fill="#fff" /><Spark x={16} y={92} r={5} fill="#fff" />
      </>}
      {kind === "cards" && <>
        <Leaf x={56} y={206} turn={-38} /><Leaf x={192} y={206} turn={36} size={1.05} fill={C.jade} />
        <g transform="rotate(-13 90 120)"><rect x="42" y="52" width="88" height="122" rx="18" fill={C.coral} /><rect x="51" y="61" width="70" height="104" rx="12" fill={C.cream} /><Letter x={86} y={128} size={56} fill={C.navy}>ج</Letter></g>
        <g transform="rotate(10 156 120)"><rect x="112" y="44" width="92" height="128" rx="18" fill="#1d55a6" /><path d="M124 160V104C124 78 148 78 158 58C168 78 192 78 192 104V160z" fill={C.cream} /><Letter x={158} y={132} size={54} fill={C.navy}>ك</Letter></g>
        <Book x={44} y={186} w={156} h={26} fill={C.navy} mark={C.coral} />
        <Spark x={30} y={44} r={9} fill="#fff" /><Spark x={218} y={34} r={8} fill={C.navy} /><Spark x={108} y={24} r={6} fill="#fff" />
      </>}
      {kind === "pen" && <>
        <Leaf x={60} y={206} turn={-40} fill={C.leaf} /><Leaf x={66} y={206} turn={-12} size={1.1} fill={C.jade} />
        <g transform="rotate(-6 120 120)"><rect x="54" y="44" width="118" height="146" rx="12" fill={C.cream} /><Letter x={113} y={92} size={40} fill={C.navy}>علم</Letter><path d="M72 112h82M72 132h82M94 152h60" stroke={C.sky} strokeWidth="5" strokeLinecap="round" /></g>
        <path d="M150 168C150 156 160 152 162 146V138H200V146C202 152 212 156 212 168V204A10 10 0 0 1 202 214H160A10 10 0 0 1 150 204z" fill={C.navy} /><rect x="156" y="130" width="50" height="12" rx="6" fill={C.amber} /><path d={khatam(181, 182, 17)} fill={C.gold} />
        <path d="M178 134L206 30C210 20 220 22 219 32L190 134z" fill={C.coral} /><path d="M184 134L213 27C218 25 220 28 219 32L190 134z" fill="#fff" fillOpacity=".3" />
        <Book x={40} y={200} w={104} h={22} fill={C.coral} mark={C.navy} /><Spark x={36} y={56} r={9} /><Spark x={186} y={52} r={6} fill="#fff" /><Moon x={30} y={118} size={0.7} />
      </>}
      {kind === "cup" && <>
        <Leaf x={62} y={196} turn={-46} /><Leaf x={66} y={190} turn={-18} size={1.15} fill={C.jade} /><Leaf x={180} y={196} turn={46} /><Leaf x={176} y={190} turn={18} size={1.15} fill={C.jade} />
        <path d="M80 66C48 60 46 112 88 114M160 66C192 60 194 112 152 114" fill="none" stroke={C.amber} strokeWidth="11" strokeLinecap="round" />
        <path d="M74 44H166C166 104 156 134 120 138C84 134 74 104 74 44z" fill={C.gold} /><path d="M140 44H166C166 104 156 134 120 138C136 124 142 92 140 44z" fill={C.amber} /><rect x="68" y="36" width="104" height="14" rx="7" fill={C.cream} />
        <path d={khatam(118, 84, 23)} fill={C.navy} /><Letter x={118} y={91} size={27} fill={C.gold}>١</Letter>
        <path d="M112 136h16l4 26h-24z" fill={C.amber} /><rect x="88" y="160" width="64" height="16" rx="8" fill={C.coral} /><Book x={58} y={176} w={128} h={22} fill={C.navy} mark={C.coral} /><Book x={44} y={198} w={152} h={24} fill={C.jade} flip />
        <Spark x={40} y={36} r={9} /><Spark x={204} y={30} r={8} fill="#fff" /><Spark x={26} y={96} r={5} fill="#fff" /><Spark x={216} y={104} r={6} />
      </>}
    </svg>
  );
}
