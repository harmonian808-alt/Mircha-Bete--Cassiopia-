import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import screens from './legacy/screens.json';
import { mountChecker } from './legacy/checker';
import { mountDashboard } from './legacy/dashboard';
import { mountAreas } from './legacy/areas';
import { mountSources } from './legacy/sources';
import { type Language, type Text } from './i18n';
import { Icon } from './icons';

export type LegacyPage = 'checker' | 'dashboard' | 'areas' | 'sources';
const mounts = { checker:mountChecker, dashboard:mountDashboard, areas:mountAreas, sources:mountSources };
const oldRoutes: Record<string,LegacyPage> = {
  FairRentChecker:'checker', MarketDashboard:'dashboard', AreaExplorer:'areas', ListingsSources:'sources'
};
export function LegacyScreen({ page, lang, t, onNavigate }: {
  page: LegacyPage; lang: Language; t: Text; onNavigate: (route:string) => void
}) {
  const handlers = useRef<Record<string, (...args: any[]) => any>>({});
  const [example,setExample] = useState('');
  useLayoutEffect(() => {
    const api = mounts[page]();
    handlers.current = api;
    const globals = window as unknown as Record<string,unknown>;
    Object.assign(globals,api);
    return () => {
      Object.entries(api).forEach(([key,value]) => { if (globals[key] === value) delete globals[key]; });
      handlers.current = {};
    };
  }, [page]);
  useLayoutEffect(() => { handlers.current.setLanguage?.(lang); }, [lang,page]);
  useEffect(() => {
    if (!example) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setExample(''); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [example]);
  function follow(e: MouseEvent<HTMLDivElement>) {
    const link = (e.target as Element).closest('a');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const match = href.match(/(FairRentChecker|MarketDashboard|AreaExplorer|ListingsSources)\.html/);
    if (match) { e.preventDefault(); onNavigate(oldRoutes[match[1]]); return; }
    if (href.startsWith('#preview-')) {
      e.preventDefault();
      const row = link.closest('article,tr,li') || link.parentElement;
      setExample(row?.textContent?.trim().replace(/\s+/g,' ').slice(0,450) || t.exampleData);
    }
  }
  return <>
    <div className="mb-legacy" onClickCapture={follow} dangerouslySetInnerHTML={{__html:screens[page]}}/>
    {example && <div className="mb-dialog-backdrop" onClick={() => setExample('')}>
      <section className="mb-dialog" role="dialog" aria-modal="true" aria-label={t.exampleData} onClick={e => e.stopPropagation()}>
        <button className="mb-icon-btn" aria-label={t.close} onClick={() => setExample('')} autoFocus><Icon name="close"/></button>
        <h2>{t.exampleData}</h2><p>{example}</p>
      </section>
    </div>}
  </>;
}
