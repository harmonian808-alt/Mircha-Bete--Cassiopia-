import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Building2,
  Heart,
  MapPin,
  Maximize2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  areaLabel,
  formatDate,
  formatPrice,
  resolvePhotoUrl,
  safeLink,
  type Text,
} from '../i18n';
import type { Filters, Language, PropertyListing, StatsResponse } from '../types';

export const emptyFilters: Filters = {
  area: '',
  type: '',
  min: '',
  max: '',
  beds: '',
};

const QUICK_AREAS = ['Bole', 'Ayat', 'Megenagna', 'Kazanchis', 'Gerji', 'CMC', 'Kirkos', 'Lafto'];

export function matchesFilters(h: PropertyListing, f: Filters): boolean {
  if (f.area.trim()) {
    const q = f.area.trim().toLowerCase();
    if (!h.area || !h.area.toLowerCase().includes(q)) return false;
  }
  if (f.type && h.property_type !== f.type) return false;
  if (f.beds && h.bedrooms !== Number(f.beds)) return false;
  if (f.min && (h.price_amount == null || Number(h.price_amount) < Number(f.min))) return false;
  if (f.max && (h.price_amount == null || Number(h.price_amount) > Number(f.max))) return false;
  return true;
}

export function HomeHero({
  lang,
  t,
  onOpenAi,
}: {
  lang: Language;
  t: Text;
  onOpenAi: () => void;
}) {
  const [stats, setStats] = useState<StatsResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/stats', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: StatsResponse | null) => {
        if (data && typeof data.collected === 'number') setStats(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const scrollToSearch = () => {
    document.getElementById('rental-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      <section className="hero-dot-grid relative grid min-h-[380px] grid-cols-1 items-center overflow-hidden rounded-2xl border border-[#543a28] md:grid-cols-2">
        <div className="relative z-10 p-8 sm:p-12 lg:p-16">
          <p className="mb-4 text-[12px] font-medium tracking-[0.14em] text-[#efbd8d]">
            {t.heroKicker}
          </p>
          <h1 className="font-display max-w-[12ch] text-balance text-[clamp(2.4rem,4.8vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.03em] text-[var(--mb-hero-text)]">
            {t.heroTitleStart}{' '}
            <em className="italic text-[var(--mb-accent-warm)]">{t.heroTitleEnd}</em>
          </h1>
          <p className="mt-5 max-w-[40ch] text-[15px] leading-relaxed text-[var(--mb-hero-muted)]">
            {t.searchText}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={scrollToSearch}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--mb-accent-warm)] px-5 py-2.5 text-[14px] font-semibold text-[#28180e] transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              <span>{t.search}</span>
              <ArrowUpRight size={16} />
            </button>
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-[14px] font-medium text-[var(--mb-hero-text)] transition-colors hover:bg-white/15 whitespace-nowrap"
            >
              <span>{t.askAi}</span>
            </button>
          </div>
        </div>

        <div className="relative hidden h-full min-h-[380px] overflow-hidden md:block" aria-hidden="true">
          <span className="mb-cloud top-[36%] left-[8%]" />
          <span className="mb-cloud top-[18%] right-[12%] scale-75" />
          <img
            src="/architecture-tower.svg"
            alt=""
            className="absolute bottom-[-6%] left-1/2 h-[108%] w-auto max-w-none -translate-x-1/2"
          />
        </div>
      </section>

      {stats && (
        <section
          aria-label={lang === 'am' ? 'የመረጃ ማጠቃለያ' : 'Database summary'}
          className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] md:grid-cols-4"
        >
          {[
            [stats.collected, lang === 'am' ? 'የተሰበሰቡ መዝገቦች' : 'Collected records'],
            [stats.advert_links, lang === 'am' ? 'የተለያዩ ማስታወቂያ አገናኞች' : 'Distinct advert links'],
            [stats.properties, lang === 'am' ? 'የቤት ቡድኖች' : 'Property groups'],
            [stats.comparable_properties, lang === 'am' ? 'ለንጽጽር ብቁ የሆኑ' : 'Comparable properties'],
          ].map(([value, label], idx) => (
            <div
              key={String(label)}
              className={`px-5 py-4 ${idx < 3 ? 'md:border-r md:border-[var(--mb-line)]' : ''} ${
                idx < 2 ? 'border-b border-[var(--mb-line)] md:border-b-0' : ''
              } ${idx % 2 === 0 ? 'border-r border-[var(--mb-line)] md:border-r' : ''}`}
            >
              <strong className="font-display block text-[clamp(1.7rem,2.6vw,2.35rem)] font-semibold leading-tight text-[var(--mb-accent)] tabular-nums">
                {Number(value).toLocaleString()}
              </strong>
              <span className="mt-0.5 block text-[13px] text-[var(--mb-muted)]">{label}</span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

export function SearchBar({
  t,
  value,
  onApply,
}: {
  t: Text;
  value: Filters;
  onApply: (next: Filters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(value);
    setError('');
  }, [value]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (
      (draft.min && Number(draft.min) < 0) ||
      (draft.max && Number(draft.max) < 0) ||
      (draft.min && draft.max && Number(draft.min) > Number(draft.max))
    ) {
      setError(t.priceError);
      return;
    }
    setError('');
    onApply({ ...draft, area: draft.area.trim() });
  }

  return (
    <form
      id="rental-search"
      onSubmit={submit}
      className="mt-7 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--mb-text)]">
          <span>{t.location}</span>
          <input
            type="text"
            placeholder={t.locationHint}
            value={draft.area}
            onChange={(e) => setDraft((p) => ({ ...p, area: e.target.value }))}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal text-[var(--mb-text)] placeholder:text-[var(--mb-muted)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--mb-text)]">
          <span>{t.type}</span>
          <select
            value={draft.type}
            onChange={(e) => setDraft((p) => ({ ...p, type: e.target.value }))}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal text-[var(--mb-text)]"
          >
            <option value="">{t.all}</option>
            <option value="apartment">{t.apartment}</option>
            <option value="condominium">{t.condominium}</option>
            <option value="house">{t.house}</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--mb-text)]">
          <span>{t.min} (ETB)</span>
          <input
            type="number"
            min="0"
            value={draft.min}
            onChange={(e) => setDraft((p) => ({ ...p, min: e.target.value }))}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal text-[var(--mb-text)] tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--mb-text)]">
          <span>{t.max} (ETB)</span>
          <input
            type="number"
            min="0"
            value={draft.max}
            onChange={(e) => setDraft((p) => ({ ...p, max: e.target.value }))}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal text-[var(--mb-text)] tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--mb-text)]">
          <span>{t.bedrooms}</span>
          <select
            value={draft.beds}
            onChange={(e) => setDraft((p) => ({ ...p, beds: e.target.value }))}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal text-[var(--mb-text)]"
          >
            <option value="">{t.allBeds}</option>
            {Array.from({ length: 10 }, (_, i) => (
              <option key={i + 1} value={String(i + 1)}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[var(--mb-muted)]">{t.popular}:</span>
          {QUICK_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => onApply({ ...draft, area })}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                draft.area.toLowerCase() === area.toLowerCase()
                  ? 'border-[var(--mb-accent)] bg-[var(--mb-soft)] text-[var(--mb-accent)]'
                  : 'border-[var(--mb-line)] bg-transparent text-[var(--mb-muted)] hover:border-[var(--mb-accent)] hover:text-[var(--mb-text)]'
              }`}
            >
              {area}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(emptyFilters);
              setError('');
              onApply(emptyFilters);
            }}
            className="h-10 cursor-pointer rounded-lg border border-[var(--mb-line)] bg-transparent px-4 text-[13px] font-medium text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)] whitespace-nowrap"
          >
            {t.reset}
          </button>
          <button
            type="submit"
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--mb-accent)] px-5 text-[13px] font-semibold text-[var(--mb-on-accent)] transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <SlidersHorizontal size={14} />
            <span>{t.filters}</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-[var(--mb-bad)]">
          {error}
        </p>
      )}
    </form>
  );
}

export function PropertyCard({
  home,
  lang,
  t,
  saved,
  onToggleSave,
  onOpen,
}: {
  home: PropertyListing;
  lang: Language;
  t: Text;
  saved: boolean;
  onToggleSave: (home: PropertyListing) => void;
  onOpen: (home: PropertyListing) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = resolvePhotoUrl(home.photo_url);
  const showPhoto = Boolean(photo) && !imgFailed;
  const typeLabel =
    home.property_type === 'apartment'
      ? t.apartment
      : home.property_type === 'condominium'
        ? t.condominium
        : home.property_type === 'house'
          ? t.house
          : home.property_type || 'Property';
  const title = home.bedrooms != null ? `${home.bedrooms}-BR ${typeLabel}` : typeLabel;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] transition-colors hover:border-[var(--mb-accent)]">
      <button
        type="button"
        onClick={() => onToggleSave(home)}
        aria-label={saved ? t.unsave : t.save}
        aria-pressed={saved}
        className="absolute top-3 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--mb-line)] bg-[var(--mb-surface)]/95 text-[var(--mb-accent)] transition-colors hover:bg-[var(--mb-soft)]"
      >
        <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
      </button>

      <button
        type="button"
        onClick={() => onOpen(home)}
        className="flex flex-1 cursor-pointer flex-col text-left"
      >
        <div className="h-44 w-full overflow-hidden bg-[var(--mb-soft)]">
          {showPhoto ? (
            <img
              src={photo}
              alt={title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--mb-muted)]">
              <Building2 size={24} strokeWidth={1.5} aria-hidden="true" />
              <span className="text-[12px]">{t.photoMissing}</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-[12px] text-[var(--mb-muted)]">
            {home.area ? areaLabel(home.area, lang) : t.unknown}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {home.source}
          </p>
          <h3 className="mt-1 text-[16px] font-semibold leading-snug text-[var(--mb-text)]">
            {title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--mb-muted)] tabular-nums">
            {home.bedrooms != null && (
              <span className="inline-flex items-center gap-1">
                <BedDouble size={14} aria-hidden="true" />
                {home.bedrooms}
              </span>
            )}
            {home.size_m2 != null && (
              <span className="inline-flex items-center gap-1">
                <Maximize2 size={13} aria-hidden="true" />
                {home.size_m2} m²
              </span>
            )}
            {home.sub_city && (
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin size={13} aria-hidden="true" />
                {home.sub_city}
              </span>
            )}
          </div>

          <div className="mt-auto flex items-baseline justify-between gap-2 border-t border-[var(--mb-line)] pt-3">
            <p className="font-mono-num text-[17px] font-semibold text-[var(--mb-accent)]">
              {formatPrice(home.price_amount, home.currency || 'ETB')}
            </p>
            <span className="text-[12px] text-[var(--mb-muted)]">{t.monthly}</span>
          </div>
        </div>
      </button>
    </article>
  );
}

export function PropertyDetails({
  home,
  lang,
  t,
  saved,
  onToggleSave,
  onBack,
  onAskAiAbout,
}: {
  home: PropertyListing;
  lang: Language;
  t: Text;
  saved: boolean;
  onToggleSave: (home: PropertyListing) => void;
  onBack: () => void;
  onAskAiAbout: (prompt: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = resolvePhotoUrl(home.photo_url);
  const showPhoto = Boolean(photo) && !imgFailed;
  const link = safeLink(home.source_url);
  const typeLabel =
    home.property_type === 'apartment'
      ? t.apartment
      : home.property_type === 'condominium'
        ? t.condominium
        : home.property_type === 'house'
          ? t.house
          : home.property_type || 'Property';
  const title = home.bedrooms != null ? `${home.bedrooms}-BR ${typeLabel}` : typeLabel;

  return (
    <article className="mx-auto max-w-5xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[var(--mb-muted)] hover:text-[var(--mb-accent)]"
      >
        <ArrowLeft size={16} />
        <span>{t.back}</span>
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-soft)]">
            {showPhoto ? (
              <img
                src={photo}
                alt={title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--mb-muted)]">
                <Building2 size={36} strokeWidth={1.5} />
                <span className="text-[14px]">{t.photoMissing}</span>
              </div>
            )}
          </div>

          <h1 className="font-display mt-6 text-[32px] font-semibold leading-tight text-[var(--mb-text)]">
            {title}
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--mb-muted)]">
            {home.area ? areaLabel(home.area, lang) : t.unknown}
            {home.sub_city ? ` · ${home.sub_city}` : ''}
            {` · ${home.source}`}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5 sm:grid-cols-3">
            {[
              [t.type, typeLabel],
              [t.bedrooms, home.bedrooms != null ? String(home.bedrooms) : t.unknown],
              [t.size, home.size_m2 != null ? `${home.size_m2} m²` : t.unknown],
              [t.floor, home.floor != null ? String(home.floor) : t.unknown],
              [t.updated, formatDate(home.captured_at, lang)],
              ['Records grouped', String(home.advert_count || 1)],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt className="text-[12px] text-[var(--mb-muted)]">{label}</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-[var(--mb-text)] tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {home.adverts && home.adverts.length > 1 && (
            <section className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5">
              <h2 className="text-[16px] font-semibold text-[var(--mb-text)]">
                Grouped adverts ({home.adverts.length})
              </h2>
              <p className="mt-1 text-[13px] text-[var(--mb-muted)]">{home.match_reason}</p>
              <ul className="mt-3 space-y-2">
                {home.adverts.map((a) => (
                  <li key={a.source_url} className="text-[13px]">
                    <a
                      href={safeLink(a.source_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--mb-accent)] hover:underline"
                    >
                      <span>
                        {a.source} · {formatPrice(a.price_amount, a.currency || 'ETB')}
                      </span>
                      <ArrowUpRight size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-6 lg:sticky lg:top-24">
          <p className="text-[12px] text-[var(--mb-muted)]">{t.price}</p>
          <p className="font-mono-num mt-1 text-[28px] font-semibold text-[var(--mb-accent)]">
            {formatPrice(home.price_amount, home.currency || 'ETB')}
          </p>
          <p className="text-[13px] text-[var(--mb-muted)]">{t.monthly}</p>

          <div className="mt-6 flex flex-col gap-2.5">
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--mb-accent)] px-4 text-[14px] font-semibold text-[var(--mb-on-accent)] transition-opacity hover:opacity-90"
              >
                <span>{t.source}</span>
                <ArrowUpRight size={15} />
              </a>
            )}
            <button
              type="button"
              onClick={() => onToggleSave(home)}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--mb-line)] bg-transparent px-4 text-[14px] font-medium text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)]"
            >
              <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
              <span>{saved ? t.unsave : t.save}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAskAiAbout(
                  `Compare ${home.bedrooms ?? ''}-bedroom ${home.property_type || 'property'} listings in ${home.area || 'Addis Ababa'} around ${home.price_amount ?? ''} ${home.currency || 'ETB'}`
                )
              }
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-soft)] px-4 text-[14px] font-medium text-[var(--mb-accent)] transition-opacity hover:opacity-85"
            >
              <span>
                {lang === 'am' ? 'በ AI አወዳድር' : 'Ask AI about this price'}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </article>
  );
}
