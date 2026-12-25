import { useEffect, useMemo, useState, type FormEvent } from 'react';
import MirchaGate, { Logo, type HomeType } from './MirchaGate';
import AuthPage from './AuthPage';
import { getHomes, type Home, type Filters, safeLink, areaLabel } from './api';
import { translations, type Language, type Text } from './i18n';
import { Icon } from './icons';
import { emptyFilters, types, matches, PropertyCard, PropertyDetails, PropertyMap } from './listings';
import { Checker, Dashboard, Market, Sources } from './market';
import { LegacyScreen, type LegacyPage } from './LegacyScreen';
import { PolicyPage } from './Policies';
import { HomeHero } from './HomeHero';

const read = (key: string, session = false) => {
  try { return (session ? sessionStorage : localStorage).getItem(key); } catch { return null; }
};
const write = (key: string, value: string, session = false) => {
  try { (session ? sessionStorage : localStorage).setItem(key,value); } catch { /* storage unavailable */ }
};
function favorites(): string[] {
  try { const v: unknown = JSON.parse(read('mb-favorites') || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; }
  catch { return []; }
}
function savedHomes(): Home[] {
  try { const v: unknown = JSON.parse(read('mb-saved-homes') || '[]');
    return Array.isArray(v) ? v.filter(h => h && typeof h.source_url === 'string' && safeLink(h.source_url)) : []; }
  catch { return []; }
}
function go(route: string) { window.location.hash = '/' + route; window.scrollTo(0,0); }
function currentRoute() {
  const route = window.location.hash.replace(/^#\/?/, '') || 'home';
  const previous: Record<string,string> = {
    FairRentChecker:'checker', MarketDashboard:'dashboard', AreaExplorer:'areas', ListingsSources:'sources'
  };
  return previous[route] || route;
}
const getTheme = () => read('mb-theme') === 'dark' ? 'dark' : 'light';
const getLang = (): Language => read('mb-lang') === 'am' ? 'am' : 'en';

function Search({ t, value, onApply }: { t: Text; value: Filters; onApply: (f: Filters) => void }) {
  const [draft,setDraft] = useState(value), [error,setError] = useState('');
  useEffect(() => { setDraft(value); setError(''); }, [value]);
  const change = (key: keyof Filters, v: string) => setDraft(p => ({...p,[key]:v}));
  function submit(e: FormEvent) {
    e.preventDefault();
    if ((draft.min && Number(draft.min) < 0) || (draft.max && Number(draft.max) < 0) ||
      (draft.min && draft.max && Number(draft.min) > Number(draft.max))) { setError(t.priceError); return; }
    setError(''); onApply({...draft,area:draft.area.trim()});
  }
  return <form id="rental-search" className="mb-search mb-panel" onSubmit={submit}>
    <label><span><Icon name="pin"/>{t.location}</span><input placeholder={t.locationHint} value={draft.area} onChange={e => change('area',e.target.value)}/></label>
    <label><span><Icon name="building"/>{t.type}</span><select value={draft.type} onChange={e => change('type',e.target.value)}>
      <option value="">{t.all}</option>{types.map(x => <option value={x} key={x}>{t[x]}</option>)}</select></label>
    <label><span>{t.min} (ETB)</span><input type="number" min="0" value={draft.min} onChange={e => change('min',e.target.value)}/></label>
    <label><span>{t.max} (ETB)</span><input type="number" min="0" value={draft.max} onChange={e => change('max',e.target.value)}/></label>
    <label><span><Icon name="bed"/>{t.bedrooms}</span><select value={draft.beds} onChange={e => change('beds',e.target.value)}>
      <option value="">{t.allBeds}</option>{Array.from({length:10},(_,i) => <option key={i} value={i+1}>{i+1}</option>)}</select></label>
    <div className="mb-actions"><button className="mb-btn" type="submit"><Icon name="filter"/>{t.filters}</button>
      <button className="mb-btn mb-secondary" type="button" onClick={() => { setDraft(emptyFilters); setError(''); onApply(emptyFilters); }}>{t.reset}</button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function App() {
  const [route,setRoute] = useState(currentRoute), [guest,setGuest] = useState(read('mb-guest',true) === 'yes');
  const [lang,setLang] = useState<Language>(getLang), [theme,setTheme] = useState(getTheme);
  const [picked,setPicked] = useState<HomeType>('apartment');
  const [filters,setFilters] = useState<Filters>(emptyFilters), [homes,setHomes] = useState<Home[]>([]);
  const [loading,setLoading] = useState(false), [error,setError] = useState(false), [revision,setRevision] = useState(0);
  const [saved,setSaved] = useState<string[]>(favorites), [menu,setMenu] = useState(false);
  const [snapshots,setSnapshots] = useState<Home[]>(savedHomes), [visible,setVisible] = useState(24);
  const [liveMarket,setLiveMarket] = useState(true);
  const t = translations[lang];
  useEffect(() => {
    const hash = () => { setRoute(currentRoute()); setMenu(false); window.scrollTo(0,0); };
    const prefs = () => { setLang(getLang()); setTheme(getTheme()); };
    window.addEventListener('hashchange',hash); window.addEventListener('mb-preferences',prefs);
    return () => { window.removeEventListener('hashchange',hash); window.removeEventListener('mb-preferences',prefs); };
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.lang = lang; }, [theme,lang]);
  useEffect(() => {
    if (!guest) return;
    let active = true; let controller = new AbortController();
    const load = async () => {
      controller.abort(); controller = new AbortController(); const signal = controller.signal;
      setLoading(true);
      try {
        const [recent, scoped] = await Promise.all([getHomes(undefined,signal),
          filters.area || filters.max ? getHomes(filters,signal) : Promise.resolve([] as Home[])]);
        if (!active || signal.aborted) return;
        const unique = new Map([...scoped,...recent].map(h => [h.source_url,h]));
        setHomes([...unique.values()]); setError(false);
      } catch { if (active && !signal.aborted) setError(true); }
      finally { if (active && !signal.aborted) setLoading(false); }
    };
    void load(); const timer = window.setInterval(load,60000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, [guest,filters.area,filters.max,revision]);
  const results = useMemo(() => homes.filter(h => matches(h,filters)), [homes,filters]);
  const open = (h: Home) => go('property/' + encodeURIComponent(h.source_url));
  const apply = (f: Partial<Filters>) => { setFilters({...emptyFilters,...f}); go('home'); };
  function toggle(h: Home) {
    setSaved(p => { const next = p.includes(h.source_url) ? p.filter(x => x !== h.source_url) : [...p,h.source_url];
      write('mb-favorites',JSON.stringify(next)); return next; });
    setSnapshots(p => {
      const next = saved.includes(h.source_url) ? p.filter(x => x.source_url !== h.source_url)
        : [...p.filter(x => x.source_url !== h.source_url),h];
      write('mb-saved-homes',JSON.stringify(next)); return next;
    });
  }
  useEffect(() => { setVisible(24); }, [filters]);
  function enterGuest() {
    write('mb-guest','yes',true); setGuest(true); setFilters({...emptyFilters,type:picked}); go('home');
  }
  function exitGuest() { write('mb-guest','',true); setGuest(false); setHomes([]); go(''); }
  function changeLang() { const next = lang === 'en' ? 'am' : 'en'; write('mb-lang',next); setLang(next); }
  function changeTheme() { const next = theme === 'light' ? 'dark' : 'light'; write('mb-theme',next); setTheme(next); }
  if (!guest && route !== 'auth' && route !== 'register') return <MirchaGate onEnter={type => { setPicked(type); go('auth'); }}/>;
  if (route === 'auth' || route === 'register') return <AuthPage key={route} homeType={picked}
    initialMode={route === 'register' ? 'signup' : 'signin'} onBack={() => go(guest ? 'home' : '')}
    onDone={enterGuest} onSubmit={async () => { throw new Error(t.accountUnavailable); }}
    onGoogle={async () => { throw new Error(t.googleUnavailable); }}/>;

  const propertyUrl = route.startsWith('property/') ? (() => { try { return decodeURIComponent(route.slice(9)); } catch { return ''; } })() : '';
  const selected = propertyUrl ? homes.find(h => h.source_url === propertyUrl) || snapshots.find(h => h.source_url === propertyUrl) : undefined;
  const cards = (items: Home[]) => <div className="mb-grid">{items.map(h => <PropertyCard key={h.source_url}
    home={h} t={t} saved={saved.includes(h.source_url)} onSave={() => toggle(h)} onOpen={() => open(h)}/>)}</div>;
  const legacyPage = (['checker','dashboard','areas','sources'] as string[]).includes(route) ? route as LegacyPage : null;
  const quick: {label:string; f:Partial<Filters>}[] = [
    {label:t.apartment + ' · ' + areaLabel('Bole',lang),f:{type:'apartment',area:'Bole'}},
    {label:t.house + ' · ' + areaLabel('Ayat',lang),f:{type:'house',area:'Ayat'}},
    {label:t.condominium + ' · ' + areaLabel('CMC',lang),f:{type:'condominium',area:'CMC'}},
    {label:'1 ' + t.bedrooms,f:{beds:'1'}}, {label:'2 ' + t.bedrooms,f:{beds:'2'}}
  ];
  const homePage = <>
    <HomeHero lang={lang} t={t}/>
    <Search t={t} value={filters} onApply={setFilters}/>
    <section className="mb-section"><h2>{t.popular}</h2><p className="mb-muted">{t.popularText}</p>
      <div className="mb-chips">{quick.map(q => <button key={q.label} onClick={() => apply(q.f)}>{q.label}<Icon name="arrow" size={16}/></button>)}</div></section>
    <section className="mb-section"><div className="mb-section-head"><h2>{t.listings}</h2>
      <button className="mb-btn mb-secondary" onClick={() => setRevision(r => r+1)}><Icon name="refresh"/>{t.refresh}</button></div>
      <p className="mb-muted">{results.length} {t.results} · {t.updatedNote}</p>
      <p className="mb-muted">{t.limitNote}</p>
      {loading && !homes.length ? <p role="status">{t.load}</p> : error && !homes.length ? <div className="mb-empty" role="alert">
        <p>{t.error}</p><button className="mb-btn" onClick={() => setRevision(r => r+1)}>{t.retry}</button></div> :
        results.length ? <>{cards(results.slice(0,visible))}{visible < results.length &&
          <button className="mb-btn mb-secondary mb-more" onClick={() => setVisible(n => n+24)}>{t.more}</button>}</>
          : <div className="mb-empty"><p>{t.noResults}</p><p>{t.noResultsHelp}</p></div>}
      {error && homes.length > 0 && <p role="alert">{t.error}</p>}
    </section>
    <section className="mb-section"><h2>{t.mapHome}</h2><PropertyMap homes={results} t={t} onOpen={open}/></section>
  </>;
  let content;
  if (route === 'home' || !route) content = homePage;
  else if (route.startsWith('property/')) content = selected ? <PropertyDetails home={selected} t={t} saved={saved.includes(selected.source_url)}
    onSave={() => toggle(selected)} onFilter={apply} onOpen={open}/> : <div className="mb-empty">
      <p>{loading ? t.load : error ? t.error : t.unavailable}</p><button className="mb-btn" onClick={() => go('home')}>{t.back}</button></div>;
  else if (legacyPage) content = <>
    <div className="mb-data-switch"><div role="group" aria-label={t.marketMenu}>
      <button aria-pressed={!liveMarket} onClick={() => setLiveMarket(false)}>{t.exampleData}</button>
      <button aria-pressed={liveMarket} onClick={() => setLiveMarket(true)}>{t.liveData}</button>
    </div></div>
    {!liveMarket ? <LegacyScreen key={legacyPage} page={legacyPage} lang={lang} t={t} onNavigate={go}/> :
      legacyPage === 'checker' ? <div className="mb-live-page"><Checker t={t}/></div> :
      legacyPage === 'areas' ? <div className="mb-live-page"><Market t={t}/></div> :
      legacyPage === 'dashboard' ? <div className="mb-live-page"><Dashboard t={t} saved={saved.length} onNavigate={go}/></div> :
      <div className="mb-live-page"><Sources t={t}/></div>}
  </>;
  else if (route === 'favorites') {
    const items = saved.map(url => homes.find(h => h.source_url === url) || snapshots.find(h => h.source_url === url)).filter((h): h is Home => Boolean(h));
    content = <section><h1>{t.saved}</h1><p className="mb-muted">{t.savedNote}</p>{loading && !items.length ? <p>{t.load}</p> :
      items.length ? cards(items) : <p className="mb-empty">{t.noFavorites}</p>}</section>;
  } else if (route === 'contact') content = <section className="mb-panel"><h1>{t.contact}</h1><p>{t.contactText}</p>
    <p className="mb-muted">{t.contactNotice}</p><button className="mb-btn" onClick={() => go('home')}>{t.browse}</button></section>;
  else {
    const page = (['privacy','terms','cookies'] as string[]).includes(route) ? route as 'privacy'|'terms'|'cookies' : null;
    content = page ? <PolicyPage page={page} lang={lang} t={t}/>
      : <div className="mb-empty"><p>{t.unavailable}</p><button className="mb-btn" onClick={() => go('home')}>{t.home}</button></div>;
  }
  return <div className="mb-app min-h-screen flex flex-col">
    <header className="mb-header"><div className="mb-header-inner">
      <button className="mb-brand" onClick={() => go('home')}><Logo size={38}/><strong>{t.brand}</strong></button>
      <button className="mb-icon-btn mb-menu-toggle" aria-label={t.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name={menu ? 'close' : 'menu'}/></button>
      <nav className={'mb-nav' + (menu ? ' expanded' : '')} aria-label={t.menu}>
        <button className={route === 'home' ? 'active' : ''} onClick={() => go('home')}>{t.home}</button>
        <button className={route === 'checker' ? 'active' : ''} onClick={() => go('checker')}>{t.checker}</button>
        <details className="mb-nav-group"><summary className={legacyPage && legacyPage !== 'checker' ? 'active' : ''}>{t.marketMenu}</summary>
          <div className="mb-nav-menu">{[['dashboard',t.dashboard],['areas',t.areas],['sources',t.sources]].map(([r,label]) =>
            <button key={r} onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); go(r); }}>{label}</button>)}</div>
        </details>
        <details className="mb-nav-group"><summary>{t.account}</summary>
          <div className="mb-nav-menu">{[['favorites',t.favorites],['auth',t.signIn],['register',t.register]].map(([r,label]) =>
            <button key={r} onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); go(r); }}>{label}</button>)}
            <button onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); exitGuest(); }}>{t.signOut}</button></div>
        </details>
      </nav>
      <div className="mb-preferences">
        <button className="mb-icon-btn" aria-label={t.theme} title={t.theme} onClick={changeTheme}><Icon name={theme === 'dark' ? 'sun' : 'moon'}/></button>
        <button className="mb-icon-btn" aria-label={t.language} title={t.language} onClick={changeLang}>{lang === 'en' ? 'አማርኛ' : 'EN'}</button></div>
    </div></header>
    <main className={'mb-main' + (legacyPage ? ' mb-main-legacy' : '')}>{content}</main>
    <footer className="mb-footer"><div className="mb-footer-inner">
      <div className="mb-footer-about"><div className="mb-brand"><Logo size={36}/><strong>{t.brand}</strong></div><p>{t.footer}</p></div>
      <div className="mb-footer-column"><strong>{t.explore}</strong><div className="mb-footer-links">
        {[['home',t.browseHomes],['checker',t.checker],['dashboard',t.dashboard],['contact',t.contact]].map(([r,label]) =>
          <button key={r} onClick={() => go(r)}>{label}</button>)}</div></div>
      <div className="mb-footer-column"><strong>{t.policies}</strong><div className="mb-footer-links">
        {[['privacy',t.policy],['terms',t.terms],['cookies',t.cookies]].map(([r,label]) =>
          <button key={r} onClick={() => go(r)}>{label}</button>)}</div></div>
      <p className="mb-rights">{t.rights}</p>
    </div></footer>
  </div>;
}
export default App;
