import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { areaLabel, canonicalArea, formatDate, formatPrice, safeLink, type Text } from '../i18n';
import type { Language, PropertyListing, SourceStatus, SummaryResponse } from '../types';

export function CheckerView({ t, lang }: { t: Text; lang: Language }) {
  const [area, setArea] = useState('Bole');
  const [type, setType] = useState('apartment');
  const [beds, setBeds] = useState('2');
  const [currency, setCurrency] = useState<'ETB' | 'USD'>('ETB');
  const [asking, setAsking] = useState('');
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    setData(null);
    const params = new URLSearchParams({
      area: canonicalArea(area),
      property_type: type,
      bedrooms: beds,
      currency,
    });
    if (asking) params.set('asking_price', asking);
    try {
      const res = await fetch(`/api/v1/benchmarks?${params.toString()}`);
      if (!res.ok) throw new Error('Request failed');
      setData((await res.json()) as SummaryResponse);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const classLabel =
    data?.classification === 'below'
      ? t.below
      : data?.classification === 'above'
        ? t.above
        : data?.classification === 'within'
          ? t.within
          : '';

  return (
    <section className="mx-auto max-w-4xl">
      <h1 className="font-display text-[32px] font-semibold text-[var(--mb-text)]">{t.checker}</h1>
      <p className="mt-1.5 text-[15px] text-[var(--mb-muted)]">{t.marketText}</p>

      <form
        onSubmit={submit}
        className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{t.location}</span>
          <input
            required
            value={area}
            placeholder={t.selectArea}
            onChange={(e) => setArea(e.target.value)}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{t.type}</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal"
          >
            <option value="apartment">{t.apartment}</option>
            <option value="condominium">{t.condominium}</option>
            <option value="house">{t.house}</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{t.bedrooms}</span>
          <input
            type="number"
            min="0"
            max="30"
            required
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{lang === 'am' ? 'ምንዛሬ' : 'Currency'}</span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as 'ETB' | 'USD')}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal"
          >
            <option value="ETB">ETB</option>
            <option value="USD">USD</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>
            {t.asking} ({currency})
          </span>
          <input
            type="number"
            min="1"
            value={asking}
            onChange={(e) => setAsking(e.target.value)}
            className="h-11 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal tabular-nums"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full cursor-pointer rounded-lg bg-[var(--mb-accent)] px-5 text-[14px] font-semibold text-[var(--mb-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? t.load : t.compare}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-[14px] text-[var(--mb-bad)]">
          {t.error}
        </p>
      )}

      {data && (
        <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-6">
          {data.status !== 'ok' ? (
            <p className="text-[14px] text-[var(--mb-muted)]">
              {data.status === 'unsupported_area' ? t.unsupported : t.notEnough}
              {data.count != null ? ` · ${t.count}: ${data.count}` : ''}
            </p>
          ) : (
            <>
              {classLabel && (
                <p
                  className={`mb-4 text-[15px] font-semibold ${
                    data.classification === 'below'
                      ? 'text-[var(--mb-good)]'
                      : data.classification === 'above'
                        ? 'text-[var(--mb-bad)]'
                        : 'text-[var(--mb-accent)]'
                  }`}
                >
                  {classLabel}
                </p>
              )}
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[12px] text-[var(--mb-muted)]">{t.median}</dt>
                  <dd className="font-mono-num mt-0.5 text-[20px] font-semibold text-[var(--mb-text)]">
                    {formatPrice(data.median, data.filters?.currency || currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--mb-muted)]">{t.average}</dt>
                  <dd className="font-mono-num mt-0.5 text-[20px] font-semibold text-[var(--mb-text)]">
                    {formatPrice(data.average, data.filters?.currency || currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--mb-muted)]">{t.typical}</dt>
                  <dd className="font-mono-num mt-0.5 text-[16px] font-semibold text-[var(--mb-text)]">
                    {formatPrice(data.p25, data.filters?.currency || currency)} –{' '}
                    {formatPrice(data.p75, data.filters?.currency || currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--mb-muted)]">{t.count}</dt>
                  <dd className="font-mono-num mt-0.5 text-[20px] font-semibold text-[var(--mb-text)]">
                    {data.count}
                  </dd>
                </div>
              </dl>

              {data.examples && data.examples.length > 0 && (
                <div className="mt-6 border-t border-[var(--mb-line)] pt-5">
                  <h3 className="text-[14px] font-semibold text-[var(--mb-text)]">{t.evidence}</h3>
                  <ul className="mt-2.5 space-y-2">
                    {data.examples.map((ex) => (
                      <li key={ex.id} className="text-[13px]">
                        <a
                          href={safeLink(ex.source_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[var(--mb-accent)] hover:underline tabular-nums"
                        >
                          <span>
                            {formatPrice(ex.price_amount, ex.currency || currency)} · {ex.source_code}
                          </span>
                          <ArrowUpRight size={13} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

export function DashboardView({
  homes,
  savedCount,
  t,
  lang,
  onNavigate,
}: {
  homes: PropertyListing[];
  savedCount: number;
  t: Text;
  lang: Language;
  onNavigate: (route: string) => void;
}) {
  const counts = new Map<string, number>();
  homes.forEach((h) => {
    if (h.area) counts.set(h.area, (counts.get(h.area) || 0) + 1);
  });
  const sortedAreas = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const maxCount = Math.max(1, sortedAreas[0]?.[1] || 1);

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="font-display text-[32px] font-semibold text-[var(--mb-text)]">{t.dashboard}</h1>
      <p className="mt-1.5 text-[15px] text-[var(--mb-muted)]">
        {lang === 'am' ? 'የተሰበሰቡ የ ETB ዝርዝሮች አጠቃላይ እይታ።' : 'Overview of loaded ETB rental listings from the database.'}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          [t.loaded, homes.length],
          [t.areasCount, counts.size],
          [t.saved, savedCount],
        ].map(([label, n]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5"
          >
            <strong className="font-display block text-[36px] font-semibold leading-tight text-[var(--mb-accent)] tabular-nums">
              {Number(n).toLocaleString()}
            </strong>
            <span className="mt-1 block text-[13px] text-[var(--mb-muted)]">{label}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[18px] font-semibold text-[var(--mb-text)]">{t.areasCount}</h2>
          <button
            type="button"
            onClick={() => onNavigate('checker')}
            className="cursor-pointer text-[13px] font-medium text-[var(--mb-accent)] hover:underline"
          >
            {t.checker}
          </button>
        </div>
        <div className="mt-4 divide-y divide-[var(--mb-line)]">
          {sortedAreas.slice(0, 15).map(([area, n]) => (
            <div key={area} className="py-2.5">
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-[var(--mb-text)]">{areaLabel(area, lang)}</span>
                <span className="font-mono-num text-[var(--mb-muted)]">{n}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--mb-soft)]">
                <div
                  className="h-full rounded-full bg-[var(--mb-accent)]"
                  style={{ width: `${Math.min(100, (n / maxCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AreasView({ t, lang }: { t: Text; lang: Language }) {
  const [type, setType] = useState('apartment');
  const [beds, setBeds] = useState('2');
  const [currency, setCurrency] = useState<'ETB' | 'USD'>('ETB');
  const [areas, setAreas] = useState<SummaryResponse[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({ property_type: type, bedrooms: beds, currency });
    fetch(`/api/v1/areas?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: { areas?: SummaryResponse[] }) => {
        if (Array.isArray(data.areas)) setAreas(data.areas);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [type, beds, currency]);

  const maxMedian = Math.max(0, ...areas.map((a) => a.median ?? 0));

  return (
    <section className="mx-auto max-w-4xl">
      <h1 className="font-display text-[32px] font-semibold text-[var(--mb-text)]">{t.areas}</h1>
      <p className="mt-1.5 text-[15px] text-[var(--mb-muted)]">{t.marketText}</p>

      <div className="mt-6 flex flex-wrap gap-4 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{t.type}</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-10 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal"
          >
            <option value="apartment">{t.apartment}</option>
            <option value="condominium">{t.condominium}</option>
            <option value="house">{t.house}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{t.bedrooms}</span>
          <input
            type="number"
            min="0"
            max="10"
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            className="h-10 w-24 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal tabular-nums"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>{lang === 'am' ? 'ምንዛሬ' : 'Currency'}</span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as 'ETB' | 'USD')}
            className="h-10 rounded-lg border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3 text-[14px] font-normal"
          >
            <option value="ETB">ETB</option>
            <option value="USD">USD</option>
          </select>
        </label>
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-6">
        {loading ? (
          <p className="text-[14px] text-[var(--mb-muted)]">{t.load}</p>
        ) : areas.length === 0 ? (
          <p className="text-[14px] text-[var(--mb-muted)]">{t.notEnough}</p>
        ) : (
          <div className="divide-y divide-[var(--mb-line)]">
            {areas.map((a, idx) => (
              <div key={`${a.filters?.area}-${idx}`} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                  <strong className="text-[var(--mb-text)]">
                    {areaLabel(a.filters?.area || '—', lang)}
                  </strong>
                  <span className="font-mono-num text-[13px] text-[var(--mb-muted)]">
                    {a.status === 'ok' ? formatPrice(a.median, currency) : t.notEnough} · {a.count}{' '}
                    {t.count}
                  </span>
                </div>
                {a.status === 'ok' && a.median != null && maxMedian > 0 && (
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--mb-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--mb-accent)]"
                      style={{ width: `${Math.min(100, (a.median / maxMedian) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function SourcesView({ t, lang }: { t: Text; lang: Language }) {
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/sources/status')
      .then((r) => r.json())
      .then((data: { sources?: SourceStatus[] }) => {
        if (Array.isArray(data.sources)) setSources(data.sources);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="font-display text-[32px] font-semibold text-[var(--mb-text)]">{t.sources}</h1>
      <p className="mt-1.5 text-[15px] text-[var(--mb-muted)]">{t.sourceText}</p>

      {loading ? (
        <p className="mt-6 text-[14px] text-[var(--mb-muted)]">{t.load}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((s) => (
            <article
              key={s.code}
              className="rounded-2xl border border-[var(--mb-line)] bg-[var(--mb-surface)] p-5"
            >
              <h2 className="text-[16px] font-semibold text-[var(--mb-text)]">{s.name}</h2>
              <p className="mt-2 text-[13px] text-[var(--mb-muted)] tabular-nums">
                {t.records} · <strong className="text-[var(--mb-text)]">{s.stored_listings}</strong>
              </p>
              <p className="mt-1 text-[13px] text-[var(--mb-muted)]">
                {t.collected} · {formatDate(s.last_collected_at, lang)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
