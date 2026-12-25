import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import apartment from "./assets/apartment-cut.png";
import apartmentLit from "./assets/apartment-lit.png";
import house from "./assets/house-cut.png";
import houseLit from "./assets/house-lit.png";
import condominium from "./assets/condominium-cut.png";
import condominiumLit from "./assets/condominium-lit.png";
import "./MirchaGate.css";

export type HomeType = "condominium" | "apartment" | "house";

// door = entrance position in % of each cut-out. The apartment stays second (middle).
const HOMES = [
  { id: "condominium", en: "Condominium", am: "ኮንዶሚኒየም", src: condominium, lit: condominiumLit, ratio: "738 / 381", door: [65.7, 97.4] },
  { id: "apartment",   en: "Apartment",   am: "አፓርታማ",     src: apartment,   lit: apartmentLit,   ratio: "392 / 507", door: [43.4, 93.1] },
  { id: "house",       en: "House",       am: "ቤት",         src: house,       lit: houseLit,       ratio: "399 / 260", door: [49.6, 76.9] },
] as const;

const TEXT = {
  en: { line: "Choose your home, and check the rent before you agree to it.", dark: "Dark", light: "Light" },
  am: { line: "ቤትዎን ይምረጡ፤ ከመስማማትዎ በፊት ኪራዩን ያረጋግጡ።", dark: "ጨለማ", light: "ብርሃን" },
};

export function Logo({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Mircha Bete">
      <rect width="48" height="48" rx="10" fill="#533426" />
      <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M8 37V24l9-8 9 8v13H8Z" />
        <path d="M22 16v-5h18v26H26" />
      </g>
      <path fill="#fff" d="M15 27h4v10h-4zM31 17h3v3h-3zM31 24h3v3h-3zM31 31h3v3h-3z" />
    </svg>
  );
}

const Tree = ({ className }: { className: string }) => (
  <svg className={`tree ${className}`} viewBox="0 0 80 220" aria-hidden="true">
    <path d="M38 220 40 60h3l2 160Z" fill="var(--trunk)" />
    <g fill="var(--leaf)">
      <ellipse cx="41" cy="48" rx="19" ry="40" /><ellipse cx="27" cy="88" rx="17" ry="30" />
      <ellipse cx="55" cy="100" rx="18" ry="34" /><ellipse cx="33" cy="136" rx="15" ry="24" />
    </g>
  </svg>
);

function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="stars">
        {Array.from({ length: 70 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37.7) % 100}%`, top: `${(i * 19.3) % 55}%`, animationDelay: `${(i % 9) * 0.45}s` }} />
        ))}
      </div>
      <div className="sun"><b /></div>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`cloud c${i}`}><i /><i /><i /><i /></div>)}
      <div className="flock">{[0, 1, 2, 3].map((i) => <svg key={i} className={`bird b${i}`} viewBox="0 0 24 10"><path d="M1 8Q7 0 12 7Q17 0 23 8" /></svg>)}</div>
      <svg className="hills" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
        <path className="h1" d="M0 130Q160 20 360 100T720 80T1200 60V300H0Z" />
        <path className="h2" d="M0 190Q240 100 500 170T900 140T1200 150V300H0Z" />
        <path className="h3" d="M0 240Q300 180 620 232T1200 215V300H0Z" />
      </svg>
    </div>
  );
}

const stored = () => { try { return localStorage.getItem("mb-theme"); } catch { return null; } };

export default function MirchaGate({ onEnter }: { onEnter: (type: HomeType) => void }) {
  const [theme, setTheme] = useState(() => stored() ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [lang, setLang] = useState<"en" | "am">(() => { try { return localStorage.getItem("mb-lang") === "am" ? "am" : "en"; } catch { return "en"; } });
  useEffect(() => { try { localStorage.setItem("mb-lang", lang); } catch { /* storage blocked */ } window.dispatchEvent(new Event("mb-preferences")); }, [lang]);
  const [picked, setPicked] = useState<HomeType>("apartment");
  const [opening, setOpening] = useState(false);
  const [pin, setPin] = useState({ x: 0, y: 0 });
  const cards = useRef<Partial<Record<HomeType, HTMLButtonElement | null>>>({});
  const timer = useRef<number | undefined>(undefined);
  const t = TEXT[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme; // your other pages can style from this too
    try { localStorage.setItem("mb-theme", theme); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("mb-preferences"));
  }, [theme]);

  useLayoutEffect(() => {
    const place = () => {
      const c = cards.current[picked];
      if (c) setPin({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop });
    };
    place();
    const watch = new ResizeObserver(place);
    Object.values(cards.current).forEach((c) => c && watch.observe(c));
    window.addEventListener("resize", place);
    return () => { watch.disconnect(); window.removeEventListener("resize", place); };
  }, [picked]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const choose = (id: HomeType) => {
    if (opening) return;
    setPicked(id);
    setOpening(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => onEnter(id), still ? 0 : 2400);
  };

  return (
    <main className={opening ? "gate opening" : "gate"}>
      <Sky />
      <header>
        <div className="brand"><Logo size={44} /><strong>{lang === "en" ? "Mircha Bete" : "ምርጫ ቤቴ"}</strong></div>
        <div className="tools">
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? `☀ ${t.light}` : `☾ ${t.dark}`}
          </button>
          <button type="button" onClick={() => setLang(lang === "en" ? "am" : "en")}>{lang === "en" ? "አማርኛ" : "EN"}</button>
        </div>
      </header>

      <div className="intro">
        <h1 lang="am">ምርጫ ቤቴ</h1>
        <p>{t.line}</p>
        <div className="chips">
          {HOMES.map((h) => (
            <button key={h.id} type="button" aria-pressed={picked === h.id} onClick={() => choose(h.id)}>
              {lang === "en" ? h.en : h.am}
            </button>
          ))}
        </div>
      </div>

      <div className="street">
        <div className="pin" style={{ transform: `translate(${pin.x}px, ${pin.y}px)` }} aria-hidden="true"><i /></div>
        {HOMES.map((h) => (
          <button key={h.id} type="button" ref={(el) => { cards.current[h.id] = el; }} aria-label={lang === "en" ? h.en : h.am}
            className={`home ${h.id}${picked === h.id ? " picked" : ""}`} onClick={() => choose(h.id)}>
            <span className="photo" style={{ aspectRatio: h.ratio, transformOrigin: `${h.door[0]}% ${h.door[1]}%`, "--mask": `url("${h.src}")` } as CSSProperties}>
              <span className="beam" />
              <img className="base" src={h.src} alt="" />
              <img className="lit" src={h.lit} alt="" />
              <span className="shine" />
              <span className="doves">{[0, 1, 2, 3, 4].map((i) => <svg key={i} className={`d${i}`} viewBox="0 0 24 10"><path d="M1 8Q7 0 12 7Q17 0 23 8" /></svg>)}</span>
              <span className="door" style={{ left: `${h.door[0]}%`, top: `${h.door[1]}%` }}><i /><i /></span>
            </span>
          </button>
        ))}
      </div>
      <div className="ground" aria-hidden="true" />
      <Tree className="t1" /><Tree className="t2" /><Tree className="t3" /><Tree className="t4" />
    </main>
  );
}
