import { useEffect, useMemo, useState } from 'react';
import { Heart, Menu, MessageSquare, Moon, Sun, X } from 'lucide-react';
import { translations } from './i18n';
import { Logo } from './components/Logo';
import ChatWidget from './components/ChatWidget';
import {
  emptyFilters,
  HomeHero,
  matchesFilters,
  PropertyCard,
  PropertyDetails,
  SearchBar,
} from './components/ListingsView';
import { AreasView, CheckerView, DashboardView, SourcesView } from './components/MarketViews';
import type { Filters, Language, PropertyListing, Route } from './types';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function readFavorites(): string[] {
  try {
    const raw = JSON.parse(readStorage('mb-favorites') || '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<Route>('home');
  const [lang, setLang] = useState<Language>(() =>
    readStorage('mb-lang') === 'am' ? 'am' : 'en'
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    readStorage('mb-theme') === 'dark' ? 'dark' : 'light'
  );
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [homes, setHomes] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(readFavorites);
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = translations[lang];

  // Sync theme & language on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeStorage('mb-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    writeStorage('mb-lang', lang);
  }, [lang]);

  // Load read-only ETB homes list
  const loadHomes = () => {
    setLoading(true);
    setError(false);
    fetch('/api/v1/homes')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load');
        return res.json();
      })
      .then((data: { listings?: PropertyListing[] }) => {
        setHomes(Array.isArray(data.listings) ? data.listings : []);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHomes();
  }, []);

  const toggleSave = (home: PropertyListing) => {
    setSavedIds((prev) => {
      const next = prev.includes(home.source_url)
        ? prev.filter((id) => id !== home.source_url)
        : [...prev, home.source_url];
      writeStorage('mb-favorites', JSON.stringify(next));
      return next;
    });
  };

  const filteredHomes = useMemo(
    () => homes.filter((h) => matchesFilters(h, filters)),
    [homes, filters]
  );

  const savedHomes = useMemo(
    () => homes.filter((h) => savedIds.includes(h.source_url)),
    [homes, savedIds]
  );

  const navigate = (nextRoute: Route) => {
    setRoute(nextRoute);
    setSelectedProperty(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProperty = (property: PropertyListing) => {
    setSelectedProperty(property);
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<[Route, string]> = [
    ['home', t.home],
    ['checker', t.checker],
    ['dashboard', t.dashboard],
    ['areas', t.areas],
    ['sources', t.sources],
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--mb-bg)] text-[var(--mb-text)]">
      {/* Clean 3-zone sticky header */}
      <header className="sticky top-0 z-30 border-b border-[var(--mb-line)] bg-[var(--mb-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-10">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex cursor-pointer items-center gap-2.5 text-[var(--mb-accent)] whitespace-nowrap shrink-0"
          >
            <Logo size={34} />
            <span className="font-display text-[19px] font-semibold tracking-tight">
              {t.brand}
            </span>
          </button>

          {/* Zone 2: Primary nav links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label={t.menu}>
            {navItems.map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => navigate(r)}
                className={`cursor-pointer text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  route === r && !selectedProperty
                    ? 'text-[var(--mb-accent)] underline decoration-2 underline-offset-[6px]'
                    : 'text-[var(--mb-muted)] hover:text-[var(--mb-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Compact utilities + Ask AI action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('favorites')}
              title={t.favorites}
              aria-label={t.favorites}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--mb-line)] text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)]"
            >
              <Heart size={16} />
              {savedIds.length > 0 && (
                <span className="sr-only">({savedIds.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              title={t.theme}
              aria-label={t.theme}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--mb-line)] text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)]"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
              title={t.language}
              aria-label={t.language}
              className="h-9 cursor-pointer rounded-lg border border-[var(--mb-line)] px-2.5 text-[12px] font-semibold text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)] whitespace-nowrap"
            >
              {lang === 'en' ? 'አማርኛ' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--mb-accent)] px-3.5 text-[13px] font-semibold text-[var(--mb-on-accent)] transition-opacity hover:opacity-90 sm:inline-flex whitespace-nowrap"
            >
              <MessageSquare size={14} />
              <span>{t.askAi}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={t.menu}
              aria-expanded={mobileMenuOpen}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--mb-line)] text-[var(--mb-text)] md:hidden"
            >
              {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Menu */}
        {mobileMenuOpen && (
          <nav
            className="grid grid-cols-2 gap-1.5 border-t border-[var(--mb-line)] bg-[var(--mb-surface)] p-3 md:hidden"
            aria-label={t.menu}
          >
            {navItems.map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => navigate(r)}
                className={`cursor-pointer rounded-lg px-3 py-2 text-left text-[14px] font-medium ${
                  route === r
                    ? 'bg-[var(--mb-soft)] text-[var(--mb-accent)]'
                    : 'text-[var(--mb-text)] hover:bg-[var(--mb-soft)]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
        {selectedProperty ? (
          <PropertyDetails
            home={selectedProperty}
            lang={lang}
            t={t}
            saved={savedIds.includes(selectedProperty.source_url)}
            onToggleSave={toggleSave}
            onBack={() => setSelectedProperty(null)}
            onAskAiAbout={(prompt) => {
              setPendingPrompt(prompt);
              setChatOpen(true);
            }}
          />
        ) : route === 'checker' ? (
          <CheckerView t={t} lang={lang} />
        ) : route === 'dashboard' ? (
          <DashboardView
            homes={homes}
            savedCount={savedIds.length}
            t={t}
            lang={lang}
            onNavigate={(r) => navigate(r as Route)}
          />
        ) : route === 'areas' ? (
          <AreasView t={t} lang={lang} />
        ) : route === 'sources' ? (
          <SourcesView t={t} lang={lang} />
        ) : route === 'favorites' ? (
          <section>
            <h1 className="font-display text-[32px] font-semibold text-[var(--mb-text)]">
              {t.saved}
            </h1>
            {savedHomes.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-8 text-[var(--mb-muted)]">
                <p>{t.noFavorites}</p>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="mt-4 h-10 cursor-pointer rounded-lg bg-[var(--mb-accent)] px-4 text-[13px] font-semibold text-[var(--mb-on-accent)]"
                >
                  {t.search}
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {savedHomes.map((h) => (
                  <PropertyCard
                    key={h.id}
                    home={h}
                    lang={lang}
                    t={t}
                    saved
                    onToggleSave={toggleSave}
                    onOpen={openProperty}
                  />
                ))}
              </div>
            )}
          </section>
        ) : route === 'contact' || route === 'privacy' || route === 'terms' || route === 'cookies' ? (
          <section className="mx-auto max-w-3xl rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-8">
            <h1 className="font-display text-[28px] font-semibold text-[var(--mb-text)]">
              {route === 'contact'
                ? t.contact
                : route === 'privacy'
                  ? t.policy
                  : route === 'terms'
                    ? t.terms
                    : t.cookies}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--mb-muted)]">
              {route === 'contact'
                ? t.contactText
                : 'Mircha Bete provides read-only access to collected Addis Ababa rental advertisements. Language, theme, and saved property preferences are stored only in your browser.'}
            </p>
          </section>
        ) : (
          <>
            <HomeHero lang={lang} t={t} onOpenAi={() => setChatOpen(true)} />
            <SearchBar t={t} value={filters} onApply={setFilters} />

            <section className="mt-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[24px] font-semibold text-[var(--mb-text)]">
                  {t.listings}
                </h2>
                <span className="text-[13px] text-[var(--mb-muted)] tabular-nums">
                  {filteredHomes.length.toLocaleString()} {t.results}
                </span>
              </div>

              {loading ? (
                <p className="mt-6 text-[14px] text-[var(--mb-muted)]">{t.load}</p>
              ) : error ? (
                <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-8">
                  <p className="text-[14px] text-[var(--mb-bad)]">{t.error}</p>
                  <button
                    type="button"
                    onClick={loadHomes}
                    className="mt-4 h-10 cursor-pointer rounded-lg bg-[var(--mb-accent)] px-4 text-[13px] font-semibold text-[var(--mb-on-accent)]"
                  >
                    {t.retry}
                  </button>
                </div>
              ) : filteredHomes.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-8 text-[var(--mb-muted)]">
                  <p className="font-medium text-[var(--mb-text)]">{t.noResults}</p>
                  <p className="mt-1 text-[14px]">{t.noResultsHelp}</p>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredHomes.slice(0, 48).map((home) => (
                    <PropertyCard
                      key={home.id}
                      home={home}
                      lang={lang}
                      t={t}
                      saved={savedIds.includes(home.source_url)}
                      onToggleSave={toggleSave}
                      onOpen={openProperty}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[var(--mb-line)] bg-[var(--mb-surface)]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-10">
          <div>
            <div className="inline-flex items-center gap-2 text-[var(--mb-accent)]">
              <Logo size={30} />
              <strong className="font-display text-[17px] font-semibold">{t.brand}</strong>
            </div>
            <p className="mt-2.5 max-w-xs text-[13px] leading-relaxed text-[var(--mb-muted)]">
              {t.footer}
            </p>
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--mb-text)]">{t.explore}</h3>
            <div className="mt-2.5 flex flex-col items-start gap-1.5 text-[13px] text-[var(--mb-muted)]">
              {([
                ['home', t.home],
                ['checker', t.checker],
                ['dashboard', t.dashboard],
                ['contact', t.contact],
              ] as Array<[Route, string]>).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => navigate(r)}
                  className="cursor-pointer hover:text-[var(--mb-accent)]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--mb-text)]">{t.policies}</h3>
            <div className="mt-2.5 flex flex-col items-start gap-1.5 text-[13px] text-[var(--mb-muted)]">
              {([
                ['privacy', t.policy],
                ['terms', t.terms],
                ['cookies', t.cookies],
              ] as Array<[Route, string]>).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => navigate(r)}
                  className="cursor-pointer hover:text-[var(--mb-accent)]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-[var(--mb-line)] px-4 py-4 text-center text-[12px] text-[var(--mb-muted)]">
          {t.rights}
        </div>
      </footer>

      {/* Conflict-free, side-opening AI Assistant */}
      <ChatWidget
        isOpen={chatOpen}
        onOpenChange={setChatOpen}
        lang={lang}
        onLanguageChange={setLang}
        t={t}
        onSelectProperty={openProperty}
        pendingPrompt={pendingPrompt}
        onPendingPromptConsumed={() => setPendingPrompt(null)}
      />
    </div>
  );
}
