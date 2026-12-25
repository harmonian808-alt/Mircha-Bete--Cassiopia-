import React, { useLayoutEffect, useState } from 'react';
import pages from './stitch-pages.json';
import './stitch.css';
import { loadHomes, liveScript, liveDom } from './live.js';
import { setupExtras } from './extras.js';
import ChatWidget from './ChatWidget.jsx';

const routes = {
  FairRentChecker: 'checker',
  MarketDashboard: 'dashboard',
  AreaExplorer: 'areas',
  ListingsSources: 'sources'
};
const pagePaths = {
  checker: 'FairRentChecker',
  dashboard: 'MarketDashboard',
  areas: 'AreaExplorer',
  sources: 'ListingsSources'
};
let selectedLanguage = 'en';
function currentPage() {
  return routes[window.location.hash.slice(1)] || 'checker';
}

export default function App() {
  const [page, setPage] = useState(currentPage);
  const [homes, setHomes] = useState(null);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    loadHomes().then(list => { if (!list.length) throw new Error('empty'); setHomes(list); })
      .catch(() => setFailed(true));
  }, []);
  useLayoutEffect(() => {
    const onHistory = () => setPage(currentPage());
    window.addEventListener('hashchange', onHistory);
    return () => window.removeEventListener('hashchange', onHistory);
  }, []);
  useLayoutEffect(() => {
    if (!homes && !failed) return;
    const screen = pages[page];
    document.body.className = 'bg-light-surface text-light-on-surface font-body antialiased';
    // Keep the exported screen behavior in its own scope.
    const expose = '\n;Object.assign(window, {' + screen.functions.join(',') + '});';
    const script = homes ? liveScript(screen.script, homes) : screen.script;
    new Function(script + expose)();
    const setScreenLanguage = window.setLanguage;
    window.setLanguage = (language) => {
      selectedLanguage = language;
      setScreenLanguage(language);
      if (homes) { liveDom(homes); setupExtras(homes); }
    };
    if (selectedLanguage !== 'en') window.setLanguage(selectedLanguage);
    else if (homes) { liveDom(homes); setupExtras(homes); }
    return () => {
      for (const name of screen.functions) delete window[name];
    };
  }, [page, homes, failed]);
  function navigate(event) {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const match = link.getAttribute('href').match(/(FairRentChecker|MarketDashboard|AreaExplorer|ListingsSources)\.html(?:$|[?#])/);
    if (!match) return;
    event.preventDefault();
    const next = routes[match[1]];
    if (next !== page) {
      window.location.hash = pagePaths[next];
      setPage(next);
      window.scrollTo(0, 0);
    }
  }
  if (!homes && !failed) return <p style={{ padding: 40 }}>Loading homes…</p>;
   return <>
    {failed && <p role="alert" style={{ background: '#b3261e', color: '#fff', padding: 10, textAlign: 'center' }}>
      Could not load real adverts. The figures below are sample data.</p>}

    <div key={page} data-screen={page} onClick={navigate} dangerouslySetInnerHTML={{ __html: pages[page].html }} />

    <ChatWidget />
  </>;
}
