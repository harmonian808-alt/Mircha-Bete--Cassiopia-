import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { type Home, type Filters, hasPoint, photo, price, safeLink, dateLabel, canonicalArea, areaLabel } from './api';
import { type Text, translations } from './i18n';
import { Icon } from './icons';

export const emptyFilters: Filters = { area:'', type:'', min:'', max:'', beds:'' };
export const types = ['apartment', 'condominium', 'house'] as const;
export const typeLabel = (value: string, t: Text) => types.includes(value as typeof types[number])
  ? t[value as typeof types[number]] : t.unknown;
export const title = (h: Home, t: Text) =>
  [h.bedrooms != null ? String(h.bedrooms) + ' ' + t.bedrooms : '', typeLabel(h.property_type, t),
    h.area ? areaLabel(h.area,t === translations.am ? 'am' : 'en') : ''].filter(Boolean).join(' · ');
export function statusLabel(h: Home, t: Text) {
  const s = h.availability?.toLowerCase();
  return s === 'closed' || s === 'unavailable' ? t.closed : s === 'available' || s === 'open' ? t.available : t.unconfirmed;
}
export function matches(h: Home, f: Filters) {
  return (!f.area || h.area?.toLowerCase().includes(canonicalArea(f.area).toLowerCase())) &&
    (!f.type || h.property_type?.toLowerCase() === f.type) &&
    (!f.beds || h.bedrooms === Number(f.beds)) &&
    (!f.min || (h.price_amount != null && h.price_amount >= Number(f.min))) &&
    (!f.max || (h.price_amount != null && h.price_amount <= Number(f.max)));
}
export function PropertyPhoto({ home, t }: { home: Home; t: Text }) {
  const [failed, setFailed] = useState(false);
  const src = photo(home.photo_url);
  useEffect(() => { setFailed(false); }, [src]);
  return src && !failed ? <img className="mb-property-photo" src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
    : <div className="mb-photo-empty"><Icon name="image" size={30}/><span>{t.photoMissing}</span></div>;
}
export function PropertyCard({ home: h, t, saved, onSave, onOpen }:
  { home: Home; t: Text; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="mb-property-card" onClick={onOpen}>
    <button className="mb-card-main" type="button" aria-label={t.viewDetails + ': ' + title(h,t)} onClick={e => { e.stopPropagation(); onOpen(); }}>
      <PropertyPhoto home={h} t={t}/>
      <span className="mb-card-body"><strong>{title(h,t)}</strong><span className="mb-muted mb-inline"><Icon name="pin" size={17}/>{h.area ? areaLabel(h.area,t === translations.am ? 'am' : 'en') : t.unknown}</span></span>
    </button>
    <button className={'mb-heart' + (saved ? ' is-saved' : '')} type="button" aria-label={saved ? t.unsave : t.save}
      aria-pressed={saved} onClick={e => { e.stopPropagation(); onSave(); }}><Icon name="heart"/></button>
    <div className="mb-card-extra">
      <div className="mb-facts">
        <span><Icon name="bed" size={18}/>{h.bedrooms ?? '—'} {t.bedrooms}</span>
        <span><Icon name="bath" size={18}/>{h.bathrooms ?? '—'} {t.bathrooms}</span>
      </div>
      <div className="mb-card-bottom"><strong className="mb-price">{price(h.price_amount)}</strong><span className="mb-badge">{statusLabel(h,t)}</span></div>
      {(h.advert_count || 0) > 1 && <p className="mb-muted">{h.advert_count} {t === translations.am ? 'ተመሳሳይ ማስታወቂያዎች' : 'similar adverts'}</p>}
      <a className="mb-btn mb-secondary" href={safeLink(h.source_url)} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>
        {t.view}<Icon name="external" size={17}/>
      </a>
    </div>
  </article>;
}
export function PropertyMap({ homes, t, onOpen, single = false }:
  { homes: Home[]; t: Text; onOpen: (h: Home) => void; single?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const openRef = useRef(onOpen);
  useEffect(() => { openRef.current = onOpen; }, [onOpen]);
  const points = homes.filter(hasPoint);
  const pointKey = JSON.stringify(points.map(h => [h.latitude,h.longitude,h.source_url,h.area,h.price_amount]));
  useEffect(() => {
    if (!container.current || !points.length) return;
    const map = L.map(container.current, { scrollWheelZoom:false });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:'&copy; OpenStreetMap contributors', maxZoom:19
    }).addTo(map);
    const icon = L.divIcon({ className:'mb-map-pin', html:'<span>⌂</span>', iconSize:[34,34], iconAnchor:[17,34] });
    const bounds: L.LatLngExpression[] = [];
    points.forEach(h => {
      const point: L.LatLngExpression = [h.latitude!, h.longitude!];
      bounds.push(point);
      const popup = document.createElement('div');
      const label = document.createElement('p');
      label.textContent = (h.area || '') + ' · ' + price(h.price_amount);
      const button = document.createElement('button');
      button.textContent = t.viewDetails;
      button.addEventListener('click', () => openRef.current(h));
      popup.append(label,button);
      L.marker(point, { icon }).addTo(map).bindPopup(popup);
    });
    if (bounds.length === 1) map.setView(bounds[0], 14);
    else map.fitBounds(L.latLngBounds(bounds), { padding:[25,25], maxZoom:14 });
    const timer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => { window.clearTimeout(timer); map.remove(); };
    // Rebuild only when the displayed points or language changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey, t]);
  return points.length ? <div className="mb-map" ref={container} aria-label={single ? t.map : t.mapHome}/>
    : <div className="mb-empty"><Icon name="map" size={24}/><p>{single ? t.mapMissing : t.mapHomeMissing}</p></div>;
}
export function PropertyDetails({ home: h, t, saved, onSave, onFilter, onOpen }:
  { home: Home; t: Text; saved: boolean; onSave: () => void; onFilter: (f: Partial<Filters>) => void; onOpen: (h: Home) => void }) {
  const rows: [string,string | number][] = [
    [t.bedrooms,h.bedrooms ?? t.unknown], [t.bathrooms,h.bathrooms ?? t.unknown],
    ...((h.property_type === 'apartment' || h.property_type === 'condominium') && h.floor != null ? [[t.floor,h.floor] as [string,number]] : []),
    [t.availability,statusLabel(h,t)], ...(h.size_m2 != null ? [[t.size,String(h.size_m2) + ' m²'] as [string,string]] : [])
  ];
  const source = safeLink(h.source_url);
  const sourceName = source ? new URL(source).hostname.replace(/^www\./,'') : '';
  return <section className="mb-detail">
    <nav className="mb-breadcrumb" aria-label={t.home}>
      <button onClick={() => onFilter({})}>{t.brand}</button> / 
      <button onClick={() => onFilter({type:h.property_type})}>{typeLabel(h.property_type,t)}</button> /
      <button onClick={() => onFilter({area:h.area})}>{areaLabel(h.area,t === translations.am ? 'am' : 'en')}</button>
    </nav>
    <div className="mb-detail-photo"><PropertyPhoto home={h} t={t}/>
      <button className={'mb-heart' + (saved ? ' is-saved' : '')} aria-label={saved ? t.unsave : t.save}
        aria-pressed={saved} onClick={onSave}><Icon name="heart"/></button>
    </div>
    <div className="mb-detail-layout">
      <div className="mb-detail-content">
        <h1>{title(h,t)}</h1>
        <p className="mb-inline mb-muted"><Icon name="pin"/>{h.area ? areaLabel(h.area,t === translations.am ? 'am' : 'en') : t.unknown}</p>
        <h2>{t.details}</h2>
        <dl className="mb-detail-facts">{rows.map(([label,value]) => <div key={label}><dt className="mb-inline">
          {label === t.bedrooms && <Icon name="bed" size={18}/>} {label === t.bathrooms && <Icon name="bath" size={18}/>}
          {label === t.floor && <Icon name="building" size={18}/>} {label}</dt><dd>{value}</dd></div>)}</dl>
        {h.description && <p className="mb-description" dir="auto">{h.description}</p>}
        {h.captured_at && <p className="mb-muted">{t.updated}: {dateLabel(h.captured_at)}</p>}
        {(h.adverts?.length || 0) > 1 && <section className="mb-panel"><h2>{t === translations.am ? 'ተመሳሳይ ማስታወቂያዎች' : 'Similar adverts'}</h2>
          <p>{t === translations.am ? 'እነዚህ ማስታወቂያዎች አንድ ቤት ሊሆኑ ይችላሉ።' : 'These adverts may refer to the same property.'}</p>
          <ul>{h.adverts?.map(a => safeLink(a.source_url) && <li key={a.source_url}>
            <a href={safeLink(a.source_url)} target="_blank" rel="noreferrer">{a.source} · {price(a.price_amount,a.currency)} ↗</a>
          </li>)}</ul></section>}
        <h2>{t.map}</h2><PropertyMap homes={[h]} t={t} onOpen={onOpen} single/>
      </div>
      <aside className="mb-detail-summary">
        <span className="mb-muted">{t.price}</span>
        <p className="mb-price mb-large">{price(h.price_amount)} <small>{t.monthly}</small></p>
        <p className="mb-badge">{statusLabel(h,t)}</p>
        {source && <><p className="mb-muted">{t.source} · {sourceName}</p>
          <a className="mb-btn" href={source} target="_blank" rel="noreferrer">{t.view}<Icon name="external"/></a></>}
      </aside>
    </div>
  </section>;
}
