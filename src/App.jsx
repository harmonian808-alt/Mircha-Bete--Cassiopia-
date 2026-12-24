import React, { useLayoutEffect, useState } from 'react';
import pages from './stitch-pages.json';
import './stitch.css';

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
  useLayoutEffect(() => {
    const onHistory = () => setPage(currentPage());
    window.addEventListener('hashchange', onHistory);
    return () => window.removeEventListener('hashchange', onHistory);
  }, []);
  useLayoutEffect(() => {
    const screen = pages[page];
    document.body.className = 'bg-light-surface text-light-on-surface font-body antialiased';
    // Keep the exported screen behavior in its own scope.
    const expose = '\n;Object.assign(window, {' + screen.functions.join(',') + '});';
    new Function(screen.script + expose)();
    const setScreenLanguage = window.setLanguage;
    window.setLanguage = (language) => {
      selectedLanguage = language;
      setScreenLanguage(language);
    };
    if (selectedLanguage !== 'en') window.setLanguage(selectedLanguage);
    return () => {
      for (const name of screen.functions) delete window[name];
    };
  }, [page]);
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
  return <div key={page} data-screen={page} onClick={navigate} dangerouslySetInnerHTML={{ __html: pages[page].html }} />;
}
