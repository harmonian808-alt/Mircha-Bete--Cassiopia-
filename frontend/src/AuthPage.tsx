import { useEffect, useRef, useState, type FormEvent } from "react";
import { Logo, type HomeType } from "./MirchaGate";
import "./AuthPage.css";

export type AuthData = { mode: "signin" | "signup"; name?: string; email: string; password: string };

type Props = {
  homeType: HomeType;
  onBack: () => void;                              // back to the entrance
  onDone: () => void;                              // signed in, or continuing as guest
  onSubmit: (data: AuthData) => Promise<void>;     // call your FastAPI; throw Error("message") on failure
  onGoogle: (idToken: string) => Promise<void>;    // send the token to FastAPI and verify it there
  googleClientId?: string;
  initialMode?: "signin" | "signup";
};

const TEXT = {
  en: { in: "Sign in", up: "Create account", hiIn: "Welcome back", hiUp: "Create your account", looking: "Looking for",
    name: "Full name", email: "Email", pass: "Password", again: "Confirm password", show: "Show", hide: "Hide",
    or: "or", google: "Continue with Google", guest: "Continue without an account", back: "Back", night: "Dark", day: "Light",
    min: "Use at least 8 characters.", match: "Passwords do not match.", noGoogle: "Google sign-in is not set up yet.",
    fail: "Something went wrong. Please try again.", wait: "Please wait…",
    home: { condominium: "Condominium", apartment: "Apartment", house: "House" } },
  am: { in: "ግባ", up: "መለያ ፍጠር", hiIn: "እንኳን ደህና መጡ", hiUp: "መለያዎን ይፍጠሩ", looking: "የሚፈልጉት",
    name: "ሙሉ ስም", email: "ኢሜይል", pass: "የይለፍ ቃል", again: "የይለፍ ቃል ያረጋግጡ", show: "አሳይ", hide: "ደብቅ",
    or: "ወይም", google: "በጎግል ይቀጥሉ", guest: "ያለ መለያ ይቀጥሉ", back: "ተመለስ", night: "ጨለማ", day: "ብርሃን",
    min: "ቢያንስ 8 ቁምፊዎች ይጠቀሙ።", match: "የይለፍ ቃሎቹ አይመሳሰሉም።", noGoogle: "የGoogle መግቢያ ገና አልተዘጋጀም።",
    fail: "ችግር ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።", wait: "እባክዎ ይጠብቁ…",
    home: { condominium: "ኮንዶሚኒየም", apartment: "አፓርታማ", house: "ቤት" } },
};

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };

export default function AuthPage({ homeType, onBack, onDone, onSubmit, onGoogle, googleClientId, initialMode = "signin" }: Props) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? read("mb-theme") ?? "light");
  const [lang, setLang] = useState<"en" | "am">(() => (read("mb-lang") === "am" ? "am" : "en"));
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleBox = useRef<HTMLDivElement>(null);
  const t = TEXT[lang];
  const up = mode === "signup";

  useEffect(() => { document.documentElement.dataset.theme = theme; save("mb-theme", theme); window.dispatchEvent(new Event("mb-preferences")); }, [theme]);
  useEffect(() => { save("mb-lang", lang); window.dispatchEvent(new Event("mb-preferences")); }, [lang]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await task(); onDone(); }
    catch (e) { setError(e instanceof Error && e.message ? e.message : t.fail); setBusy(false); }
  };

  // Google's own button (needs a client ID). Without one, a plain button is shown.
  useEffect(() => {
    if (!googleClientId) return;
    const draw = () => {
      const g = (window as any).google?.accounts.id;
      if (!g || !googleBox.current) return;
      g.initialize({ client_id: googleClientId, callback: (r: { credential: string }) => run(() => onGoogle(r.credential)) });
      googleBox.current.innerHTML = "";
      g.renderButton(googleBox.current, { theme: theme === "dark" ? "filled_black" : "outline", size: "large",
        text: "continue_with", shape: "pill", locale: lang, width: Math.min(360, googleBox.current.offsetWidth) });
    };
    if ((window as any).google) { draw(); return; }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = draw;
    document.head.appendChild(s);
  }, [googleClientId, theme, lang]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    if (up && get("password").length < 8) return setError(t.min);
    if (up && get("password") !== get("again")) return setError(t.match);
    run(() => onSubmit({ mode, name: up ? get("name").trim() : undefined, email: get("email").trim(), password: get("password") }));
  };

  const swap = (m: "signin" | "signup") => { setMode(m); setError(""); };

  return (
    <main className="auth">
      <header>
        <button type="button" onClick={onBack}>← {t.back}</button>
        <div>
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? `☀ ${t.day}` : `☾ ${t.night}`}</button>
          <button type="button" onClick={() => setLang(lang === "en" ? "am" : "en")}>{lang === "en" ? "አማርኛ" : "EN"}</button>
        </div>
      </header>

      <section className="card">
        <div className="head">
          <Logo size={52} />
          <h1>{up ? t.hiUp : t.hiIn}</h1>
          <p>{lang === "en" ? "Mircha Bete" : "ምርጫ ቤቴ"} · {t.looking}: <b>{t.home[homeType]}</b></p>
        </div>

        <div className="tabs">
          <button type="button" aria-pressed={!up} onClick={() => swap("signin")}>{t.in}</button>
          <button type="button" aria-pressed={up} onClick={() => swap("signup")}>{t.up}</button>
        </div>

        {googleClientId
          ? <div className="gbox" ref={googleBox} />
          : <button type="button" className="google" disabled={busy}
              onClick={() => setError(t.noGoogle)}>{t.google}</button>}

        <div className="or"><span>{t.or}</span></div>

        <form onSubmit={submit} key={mode}>
          {up && <label>{t.name}<input name="name" autoComplete="name" required /></label>}
          <label>{t.email}<input name="email" type="email" autoComplete="email" required /></label>
          <div className="auth-field"><label htmlFor="mb-password">{t.pass}</label>
            <span className="pw">
              <input id="mb-password" name="password" type={show ? "text" : "password"} autoComplete={up ? "new-password" : "current-password"} required />
              <button type="button" onClick={() => setShow(!show)}>{show ? t.hide : t.show}</button>
            </span>
          </div>
          {up && <label>{t.again}<input name="again" type={show ? "text" : "password"} autoComplete="new-password" required /></label>}
          <p className="error" role="alert">{error}</p>
          <button className="primary" disabled={busy}>{busy ? t.wait : up ? t.up : t.in}</button>
        </form>

        <button type="button" className="guest" onClick={onDone}>{t.guest} →</button>
      </section>
    </main>
  );
}
