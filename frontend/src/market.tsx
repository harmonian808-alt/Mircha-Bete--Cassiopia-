import { useEffect, useState, type FormEvent } from 'react';
import { request, getHomes, type Home, type Summary, type Source, price, dateLabel, safeLink, canonicalArea, areaLabel } from './api';
import { type Text, translations } from './i18n';
import { Icon } from './icons';

function MarketFields({ t, type, setType, beds, setBeds, currency, setCurrency }:
  { t: Text; type: string; setType: (v: string) => void; beds: string; setBeds: (v: string) => void;
    currency:string; setCurrency:(v:string)=>void }) {
  return <>
    <label>{t.type}<select value={type} onChange={e => setType(e.target.value)}>
      <option value="apartment">{t.apartment}</option><option value="condominium">{t.condominium}</option><option value="house">{t.house}</option>
    </select></label>
    <label>{t === translations.am ? 'ምንዛሬ' : 'Currency'}<select value={currency} onChange={e => setCurrency(e.target.value)}>
      <option value="ETB">ETB</option><option value="USD">USD</option>
    </select></label>
    <label>{t.bedrooms}<input type="number" min="0" max="30" required value={beds} onChange={e => setBeds(e.target.value)}/></label>
  </>;
}
function marketParams(type: string, beds: string, currency: string) {
  return new URLSearchParams({ property_type:type, bedrooms:beds, currency });
}
export function SummaryCard({ data, t }: { data: Summary; t: Text }) {
  const classification = data.classification === 'below' ? t.below : data.classification === 'above' ? t.above : data.classification === 'within' ? t.within : '';
  return <div className="mb-panel">
    {data.status !== 'ok' ? <p>{data.status === 'unsupported_area' ? t.unsupported : t.notEnough}
      {data.count != null && ' · ' + t.count + ': ' + data.count}</p> : <>
      {classification && <h3>{classification}</h3>}
      <dl className="mb-detail-facts">
        <div><dt>{t.median}</dt><dd>{price(data.median,data.filters?.currency || 'ETB')}</dd></div>
        {data.average != null && <div><dt>{t === translations.am ? 'አማካይ ኪራይ' : 'Average rent'}</dt>
          <dd>{price(data.average,data.filters?.currency || 'ETB')}</dd></div>}
        <div><dt>{t.typical}</dt><dd>{price(data.p25,data.filters?.currency || 'ETB')} – {price(data.p75,data.filters?.currency || 'ETB')}</dd></div>
        <div><dt>{t.count}</dt><dd>{data.count ?? '—'}</dd></div>
        <div><dt>{t.period}</dt><dd>{dateLabel(data.first_date)} – {dateLabel(data.last_date)}</dd></div>
      </dl>
      {data.examples?.length ? <><h3>{t.evidence}</h3><ul>{data.examples.map((x,i) =>
        safeLink(x.source_url) && <li key={i}><a href={safeLink(x.source_url)} target="_blank" rel="noreferrer">{price(x.price_amount,x.currency)} · {x.source_code} <Icon name="external" size={15}/></a></li>)}</ul></> : null}
    </>}
  </div>;
}
export function Checker({ t }: { t: Text }) {
  const [area,setArea] = useState(''), [type,setType] = useState('apartment'), [beds,setBeds] = useState('2');
  const [currency,setCurrency] = useState('ETB');
  const [asking,setAsking] = useState(''), [data,setData] = useState<Summary>(), [busy,setBusy] = useState(false), [error,setError] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(false); setData(undefined);
    const p = marketParams(type,beds,currency); p.set('area',canonicalArea(area)); if (asking) p.set('asking_price',asking);
    try { setData(await request<Summary>('benchmarks?' + p)); } catch { setError(true); } finally { setBusy(false); }
  }
  return <section><h1>{t.checker}</h1><p className="mb-muted">{t.marketText}</p>
    <form className="mb-panel mb-form" onSubmit={submit}>
      <label>{t.location}<input required value={area} placeholder={t.selectArea} onChange={e => setArea(e.target.value)}/></label>
      <MarketFields {...{t,type,setType,beds,setBeds,currency,setCurrency}}/>
      <label>{t.asking} ({currency})<input type="number" min="1" value={asking} onChange={e => setAsking(e.target.value)}/></label>
      <button className="mb-btn" disabled={busy}>{busy ? t.load : t.compare}</button>
    </form>
    {error && <p role="alert">{t.error}</p>}{data && <SummaryCard data={data} t={t}/>}
  </section>;
}
export function Market({ t }: { t: Text }) {
  const [type,setType] = useState('apartment'), [beds,setBeds] = useState('2');
  const [currency,setCurrency] = useState('ETB');
  const [areas,setAreas] = useState<Summary[]>(), [busy,setBusy] = useState(false), [error,setError] = useState(false);
  const [area,setArea] = useState(''), [start,setStart] = useState(''), [split,setSplit] = useState(''), [end,setEnd] = useState('');
  const [trend,setTrend] = useState<{status:string; change_percent:number | null}>(), [trendError,setTrendError] = useState('');
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    const c = new AbortController(); setBusy(true); setError(false); setTrend(undefined);
    request<{areas:Summary[]}>('areas?' + marketParams(type,beds,currency),c.signal)
      .then(r => setAreas(r.areas)).catch(() => { if (!c.signal.aborted) { setError(true); setAreas(undefined); } })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [type,beds,currency,revision]);
  function load(e: FormEvent) { e.preventDefault(); setRevision(n => n+1); }
  const maxMedian = Math.max(0,...(areas || []).map(a => a.status === 'ok' ? a.median || 0 : 0));
  async function compare(e: FormEvent) {
    e.preventDefault(); setTrend(undefined); setTrendError('');
    if (!(start < split && split < end)) { setTrendError(t.dateError); return; }
    const p = marketParams(type,beds,currency);
    Object.entries({area:canonicalArea(area),start,split,end}).forEach(([k,v]) => p.set(k,v));
    try { setTrend(await request('trends?' + p)); } catch { setTrendError(t.error); }
  }
  return <section><h1>{t.market}</h1><p className="mb-muted">{t.marketText}</p>
    <form className="mb-panel mb-form" onSubmit={load}><MarketFields {...{t,type,setType,beds,setBeds,currency,setCurrency}}/>
      <button className="mb-btn" disabled={busy}>{busy ? t.load : t.refresh}</button></form>
    {error && <p role="alert">{t.error}</p>}
    {areas && <div className="mb-panel"><h2>{t.areas}</h2>{areas.length ? areas.map((a,i) =>
      <div className="mb-market-entry" key={i}><div className="mb-market-row"><strong>{areaLabel(a.filters?.area || '—',t === translations.am ? 'am' : 'en')}</strong>
        <span>{a.status === 'ok' ? price(a.median,currency) : t.notEnough} · {a.count ?? 0} {t.count}</span></div>
        {a.status === 'ok' && a.median != null && maxMedian > 0 && <div className="mb-bar-track" aria-hidden="true">
          <div style={{width:Math.min(100,100*a.median/maxMedian) + '%'}}/></div>}</div>) : <p>{t.notEnough}</p>}</div>}
    <h2>{t.trend}</h2><form className="mb-panel mb-form" onSubmit={compare}>
      <label>{t.location}<input required value={area} onChange={e => setArea(e.target.value)}/></label>
      {([ [t.start,start,setStart], [t.split,split,setSplit], [t.end,end,setEnd] ] as const).map(([label,v,set]) =>
        <label key={label}>{label}<input type="date" required value={v} onChange={e => set(e.target.value)}/></label>)}
      <button className="mb-btn">{t.showTrend}</button>
    </form>
    {trendError && <p role="alert">{trendError}</p>}{trend && <p>{trend.status === 'ok' && trend.change_percent != null
      ? trend.change_percent.toFixed(1) + '%' : t.noTrend}</p>}
  </section>;
}
export function Sources({ t }: { t: Text }) {
  const [data,setData] = useState<Source[]>(), [error,setError] = useState(false);
  useEffect(() => { const c = new AbortController(); request<{sources:Source[]}>('sources/status',c.signal)
    .then(r => setData(r.sources)).catch(() => { if (!c.signal.aborted) setError(true); }); return () => c.abort(); }, []);
  return <section><h1>{t.sources}</h1><p className="mb-muted">{t.sourceText}</p>
    {error ? <p role="alert">{t.sourceError}</p> : !data ? <p>{t.load}</p> : !data.length ? <p>{t.noSource}</p> :
      <div className="mb-grid">{data.map(s => <article className="mb-panel" key={s.code}><h2>{s.name}</h2>
        <p>{t.records} · {s.stored_listings}</p><p>{t.collected} · {dateLabel(s.last_collected_at)}</p>
        {safeLink(s.homepage) && <a href={safeLink(s.homepage)} target="_blank" rel="noreferrer">{t.source} <Icon name="external" size={16}/></a>}
      </article>)}</div>}
  </section>;
}
export function Dashboard({ t, saved, onNavigate }: { t: Text; saved: number; onNavigate: (r: string) => void }) {
  const [homes,setHomes] = useState<Home[]>(), [error,setError] = useState(false), [revision,setRevision] = useState(0);
  useEffect(() => {
    const c = new AbortController(); setError(false);
    getHomes(undefined,c.signal).then(setHomes).catch(() => { if (!c.signal.aborted) setError(true); });
    return () => c.abort();
  }, [revision]);
  const groups = new Map<string,number>();
  homes?.forEach(h => { if (h.area) groups.set(h.area,(groups.get(h.area) || 0)+1); });
  return <section><h1>{t.dashboard}</h1><p className="mb-muted">{t.limitNote}</p>
    {error ? <div className="mb-empty"><p role="alert">{t.error}</p><button className="mb-btn" onClick={() => setRevision(r => r+1)}>{t.retry}</button></div> :
      !homes ? <p>{t.load}</p> : <>
        <div className="mb-dashboard-stats">{[[t.loaded,homes.length],[t.areasCount,groups.size],[t.saved,saved]].map(([label,n]) =>
          <div className="mb-panel" key={label}><strong>{n}</strong><span>{label}</span></div>)}</div>
        <div className="mb-panel"><h2>{t.areasCount}</h2>{[...groups].sort((a,b) => b[1]-a[1]).map(([area,n]) =>
          <div className="mb-market-row" key={area}><span>{areaLabel(area,t === translations.am ? 'am' : 'en')}</span><strong>{n}</strong></div>)}</div>
      </>}
    <div className="mb-actions"><button className="mb-btn" onClick={() => onNavigate('checker')}>{t.checker}</button>
      <button className="mb-btn mb-secondary" onClick={() => onNavigate('favorites')}>{t.favorites}</button>
      <button className="mb-btn mb-secondary" onClick={() => onNavigate('areas')}>{t.areas}</button></div>
  </section>;
}
