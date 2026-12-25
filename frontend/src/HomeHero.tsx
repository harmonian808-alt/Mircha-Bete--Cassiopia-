import { useEffect, useState } from 'react';
import { request } from './api';
import { type Language, type Text } from './i18n';

type Stats = { collected:number; advert_links:number; properties:number; comparable_properties:number;
  example: null | { area:string; advert_count:number; match_reason:string;
    adverts:{source_url:string;source:string}[] } };

export function HomeHero({ lang, t }: { lang:Language; t:Text }) {
  const [stats,setStats] = useState<Stats>();
  const am = lang === 'am';
  useEffect(() => {
    const c = new AbortController();
    request<Stats>('stats',c.signal).then(s => {
      if (typeof s.collected === 'number' && typeof s.properties === 'number') setStats(s);
    }).catch(() => {});
    return () => c.abort();
  }, []);
  function search() { document.getElementById('rental-search')?.scrollIntoView({behavior:'smooth',block:'center'}); }
  return <>
    <section className="mb-architecture-hero">
      <div className="mb-architecture-copy">
        <p className="mb-hero-kicker">{am ? 'አዲስ አበባ · የኪራይ ቤቶች' : 'ADDIS ABABA · RENTAL DISCOVERY'}</p>
        <h1>{am ? 'የሚስማማዎትን ቤት' : 'Find a home'} <em>{am ? 'ያግኙ።' : 'with confidence.'}</em></h1>
        <p>{t.searchText}</p>
        <button className="mb-hero-button" onClick={search}>{t.search} <span aria-hidden="true">↗</span></button>
      </div>
      <div className="mb-tower-art" aria-hidden="true"><span className="mb-cloud mb-cloud-one"/><span className="mb-cloud mb-cloud-two"/>
        <img src="/architecture-tower.svg" alt=""/></div>
      <div className="mb-hero-index" aria-hidden="true">MB / 01</div>
    </section>
    {stats && <section className="mb-evidence-band" aria-label={am ? 'የመረጃ ማጠቃለያ' : 'Listing evidence'}>
      <div><strong>{stats.collected.toLocaleString()}</strong><span>{am ? 'የተሰበሰቡ መዝገቦች' : 'Collected records'}</span></div>
      <div><strong>{stats.advert_links.toLocaleString()}</strong><span>{am ? 'የተለያዩ ማስታወቂያ አገናኞች' : 'Distinct advert links'}</span></div>
      <div><strong>{stats.properties.toLocaleString()}</strong><span>{am ? 'ከተደጋጋሚ ማስታወቂያ በኋላ የቤት ቡድኖች' : 'Estimated property groups'}</span></div>
      <div><strong>{stats.comparable_properties.toLocaleString()}</strong><span>{am ? 'ለዋጋ ንጽጽር የሚያገለግሉ' : 'Comparable properties'}</span></div>
      {stats.example && <details className="mb-evidence-example">
        <summary>{am ? 'የተደመረ ምሳሌ ይመልከቱ' : 'See a grouped example'}</summary>
        <p>{stats.example.area} · {stats.example.advert_count} {am ? 'ማስታወቂያዎች' : 'adverts'} · {am ? 'ተመሳሳይ መረጃ መሠረት' : 'Matched by similar details'}</p>
        <ul>{stats.example.adverts.map(a => <li key={a.source_url}><a href={a.source_url} target="_blank" rel="noreferrer">{a.source} ↗</a></li>)}</ul>
      </details>}
    </section>}
  </>;
}
