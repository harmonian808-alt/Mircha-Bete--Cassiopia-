// @ts-nocheck
export function mountChecker() {

    let activeLang = 'en';
    let activeArea = 'CMC';

    const I18N = {
      en: {
        hdrSubtitle: 'Check if an Addis Ababa monthly rent is within the typical range',
        navChecker: 'Rent Checker',
        navDashboard: 'Market Dashboard',
        navAreas: 'Areas & Trends',
        navSources: 'Data & Sources',
        heroTitle: 'Is this monthly rent within the typical range?',
        heroSubtitle: 'Compare a home in Addis Ababa against recent comparable ETB adverts by area, bedrooms, and property type.',
        previewBanner: 'Example data',
        checkerHeading: 'Check a comparable home',
        checkerSubheading: 'Enter the home details below. Asking price is optional.',
        lblArea: 'Area / neighborhood',
        lblBeds: 'Bedrooms',
        lblType: 'Property type',
        lblCurrency: 'Currency',
        lblEtbOnly: 'ETB only',
        lblPrice: 'Asking price (optional)',
        btnClearPrice: 'Clear',
        lblPopularAreas: 'Quick areas (EN / አማ):',
        btnCheckRent: 'Check rent',
        lblStatMedian: 'Area median (ETB)',
        lblStatMedianNote: 'Middle comparable advert',
        lblStatRange: 'Typical range (middle 50%)',
        lblStatRangeNote: 'ETB / mo · 25th–75th pct',
        lblStatSample: 'Supporting sample',
        lblStatEntered: 'Your asking price',
        lblWhereSits: 'Where this asking price sits in the market',
        lblExampleAdverts: 'Clickable example adverts',
        lblExampleNote: 'Example adverts',
        compHeading: 'Compare typical rents by area',
        compSubheading: 'Click any area row to load its benchmark above',
        browseHeading: 'Browse sample homes',
        browseSubheading: 'Explore example homes and compare their rents.',
        verdictLow: 'Low rent',
        verdictTypical: 'Typical rent',
        verdictHigh: 'High rent',
        verdictBenchmark: 'Benchmark summary',
        verdictThin: 'Not enough data'
      },
      am: {
        hdrSubtitle: 'በአዲስ አበባ የወር ቤት ኪራይ ከመደበኛው ክልል ውስጥ መሆኑን ያረጋግጡ',
        navChecker: 'የኪራይ ማረጋገጫ',
        navDashboard: 'የገበያ ዳሽቦርድ',
        navAreas: 'አካባቢዎች እና አዝማሚያዎች',
        navSources: 'ምንጮች እና መረጃ',
        heroTitle: 'ይህ የወር ኪራይ ከመደበኛው ክልል ውስጥ ነው?',
        heroSubtitle: 'በአዲስ አበባ ያለን ቤት በአካባቢ፣ በመኝታ ክፍል እና በቤት አይነት ከተመሳሳይ የብር (ETB) ማስታወቂያዎች ጋር ያወዳድሩ።',
        previewBanner: 'የምሳሌ መረጃ',
        checkerHeading: 'ተመሳሳይ ቤት ያረጋግጡ',
        checkerSubheading: 'የቤቱን ዝርዝር ያስገቡ። የተጠየቀው ዋጋ አማራጭ ነው።',
        lblArea: 'አካባቢ / ሰፈር',
        lblBeds: 'መኝታ ክፍሎች',
        lblType: 'የቤት አይነት',
        lblCurrency: 'ገንዘብ',
        lblEtbOnly: 'ብር (ETB) ብቻ',
        lblPrice: 'የተጠየቀ ዋጋ (አማራጭ)',
        btnClearPrice: 'አጽዳ',
        lblPopularAreas: 'ታዋቂ አካባቢዎች:',
        btnCheckRent: 'ኪራይ አረጋግጥ',
        lblStatMedian: 'የአካባቢው መካከለኛ ዋጋ (ETB)',
        lblStatMedianNote: 'መካከለኛ ተመሳሳይ ማስታወቂያ',
        lblStatRange: 'መደበኛ ክልል (መካከለኛ 50%)',
        lblStatRangeNote: 'ETB / በወር · 25%–75%',
        lblStatSample: 'ደጋፊ ናሙና',
        lblStatEntered: 'ያስገቡት ዋጋ',
        lblWhereSits: 'ይህ ዋጋ በገበያው ውስጥ የት እንደሚገኝ',
        lblExampleAdverts: 'ሊጫኑ የሚችሉ የምሳሌ ማስታወቂያዎች',
        lblExampleNote: 'የቅድመ እይታ ምሳሌ አገናኞች',
        compHeading: 'መደበኛ ኪራይን በአካባቢ ያወዳድሩ',
        compSubheading: 'ከላይ ለማየት ማንኛውንም አካባቢ ይጫኑ',
        browseHeading: 'የናሙና ቤቶችን ይመልከቱ (ቅድመ እይታ)',
        browseSubheading: 'የምሳሌ ቤቶችን እና ኪራያቸውን ይመልከቱ።',
        verdictLow: 'ዝቅተኛ ኪራይ',
        verdictTypical: 'መደበኛ ኪራይ',
        verdictHigh: 'ከፍተኛ ኪራይ',
        verdictBenchmark: 'የገበያ ማጠቃለያ',
        verdictThin: 'በቂ መረጃ የለም'
      }
    };

    const AREA_ALIASES = {
      CMC: ['cmc', 'ሲኤምሲ', 'michael', 'meri', 'ሚካኤል', 'ሜሪ'],
      Bole: ['bole', 'ቦሌ', 'medhanialem', 'atlas', 'rwanda', 'መድኃኒዓለም'],
      Ayat: ['ayat', 'አያት', 'zone 2'],
      Kazanchis: ['kazanchis', 'ካዛንቺስ', 'eca', 'uneca', 'ካሳንቺስ'],
      Sarbet: ['sarbet', 'ሳርቤት', 'au'],
      Akaki: ['akaki', 'አቃቂ', 'kality', 'ቃሊቲ']
    };

    const MARKET_DATA = {
      CMC: {
        am: 'ሲኤምሲ',
        median: 42000, low: 35000, high: 50000, count: 38, delta: '+7.7%', window: 'Sep 25 – Dec 24, 2026',
        trend: [39000, 40000, 41000, 42000], counts: [9, 11, 14, 38],
        sources: [
          { source: 'Telegram Public Channel', title: 'CMC Michael · 2BR Apartment', date: 'Dec 22, 2026', price: 'ETB 42,000', url: '#preview-advert-cmc-1' },
          { source: 'Telegram Public Channel', title: 'CMC Meri · 2BR Apartment', date: 'Dec 20, 2026', price: 'ETB 45,000', url: '#preview-advert-cmc-2' },
          { source: 'Ethiopia Property Centre', title: 'CMC Area · 2BR Modern Flat', date: 'Dec 18, 2026', price: 'ETB 48,000', url: '#preview-advert-cmc-3' }
        ]
      },
      Bole: {
        am: 'ቦሌ',
        median: 65000, low: 52000, high: 80000, count: 52, delta: '+9.2%', window: 'Sep 25 – Dec 24, 2026',
        trend: [59500, 61000, 63500, 65000], counts: [12, 15, 19, 52],
        sources: [
          { source: 'Telegram Public Channel', title: 'Bole Medhanialem · 2BR Apartment', date: 'Dec 23, 2026', price: 'ETB 65,000', url: '#preview-advert-bole-1' },
          { source: 'Ethiopia Property Centre', title: 'Bole Atlas · 2BR Furnished Flat', date: 'Dec 21, 2026', price: 'ETB 75,000', url: '#preview-advert-bole-2' },
          { source: 'Telegram Public Channel', title: 'Bole Rwanda · 2BR Apartment', date: 'Dec 19, 2026', price: 'ETB 58,000', url: '#preview-advert-bole-3' }
        ]
      },
      Ayat: {
        am: 'አያት',
        median: 34000, low: 28000, high: 40000, count: 29, delta: '+4.6%', window: 'Sep 25 – Dec 24, 2026',
        trend: [32500, 33000, 33500, 34000], counts: [7, 8, 11, 29],
        sources: [
          { source: 'Telegram Public Channel', title: 'Ayat Condominium · 2BR Apartment', date: 'Dec 22, 2026', price: 'ETB 33,000', url: '#preview-advert-ayat-1' },
          { source: 'Telegram Public Channel', title: 'Ayat Zone 2 · 2BR Ground Floor', date: 'Dec 19, 2026', price: 'ETB 35,000', url: '#preview-advert-ayat-2' },
          { source: 'Ethiopia Property Centre', title: 'Ayat · 2BR Gated Compound', date: 'Dec 15, 2026', price: 'ETB 38,000', url: '#preview-advert-ayat-3' }
        ]
      },
      Kazanchis: {
        am: 'ካዛንቺስ',
        median: 56000, low: 46000, high: 68000, count: 24, delta: '+6.1%', window: 'Sep 25 – Dec 24, 2026',
        trend: [52800, 54000, 55000, 56000], counts: [6, 8, 10, 24],
        sources: [
          { source: 'Telegram Public Channel', title: 'Kazanchis · 2BR Apartment · Near ECA', date: 'Dec 23, 2026', price: 'ETB 56,000', url: '#preview-advert-kaz-1' },
          { source: 'Ethiopia Property Centre', title: 'Kazanchis · 2BR City View', date: 'Dec 20, 2026', price: 'ETB 62,000', url: '#preview-advert-kaz-2' },
          { source: 'Telegram Public Channel', title: 'Kazanchis · 2BR Compact Flat', date: 'Dec 17, 2026', price: 'ETB 48,000', url: '#preview-advert-kaz-3' }
        ]
      },
      Sarbet: {
        am: 'ሳርቤት',
        median: 54000, low: 45000, high: 64000, count: 19, delta: '+5.4%', window: 'Sep 25 – Dec 24, 2026',
        trend: [51200, 52000, 53000, 54000], counts: [5, 7, 9, 19],
        sources: [
          { source: 'Telegram Public Channel', title: 'Sarbet · 2BR Apartment · Quiet street', date: 'Dec 21, 2026', price: 'ETB 54,000', url: '#preview-advert-sar-1' },
          { source: 'Ethiopia Property Centre', title: 'Sarbet · 2BR Modern Unit', date: 'Dec 18, 2026', price: 'ETB 59,000', url: '#preview-advert-sar-2' },
          { source: 'Telegram Public Channel', title: 'Sarbet · 2BR Ground Unit', date: 'Dec 14, 2026', price: 'ETB 46,000', url: '#preview-advert-sar-3' }
        ]
      },
      Akaki: {
        am: 'አቃቂ',
        median: null, low: null, high: null, count: 2, delta: '—', window: 'Sep 25 – Dec 24, 2026',
        trend: [], counts: [], sources: []
      }
    };

    function setLanguage(lang) {
      activeLang = lang;
      const btnEn = document.getElementById('lang-en');
      const btnAm = document.getElementById('lang-am');
      if (lang === 'en') {
        btnEn.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md bg-light-primary text-light-on-primary transition-colors duration-state-change ease-state-change';
        btnAm.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change ease-state-change';
      } else {
        btnAm.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md bg-light-primary text-light-on-primary transition-colors duration-state-change ease-state-change';
        btnEn.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change ease-state-change';
      }

      const t = I18N[lang];
      document.getElementById('hdr-subtitle').textContent = t.hdrSubtitle;
      document.getElementById('nav-checker').textContent = t.navChecker;
      document.getElementById('nav-dashboard').textContent = t.navDashboard;
      document.getElementById('nav-areas').textContent = t.navAreas;
      document.getElementById('nav-sources').textContent = t.navSources;
      document.getElementById('hero-title').textContent = t.heroTitle;
      document.getElementById('hero-subtitle').textContent = t.heroSubtitle;
      document.getElementById('preview-banner-text').textContent = t.previewBanner;
      document.getElementById('checker-heading').textContent = t.checkerHeading;
      document.getElementById('checker-subheading').textContent = t.checkerSubheading;
      document.getElementById('lbl-area').textContent = t.lblArea;
      document.getElementById('lbl-beds').textContent = t.lblBeds;
      document.getElementById('lbl-type').textContent = t.lblType;
      document.getElementById('lbl-currency').textContent = t.lblCurrency;
      document.getElementById('lbl-etb-only').textContent = t.lblEtbOnly;
      document.getElementById('lbl-price').textContent = t.lblPrice;
      document.getElementById('btn-clear-price').textContent = t.btnClearPrice;
      document.getElementById('lbl-popular-areas').textContent = t.lblPopularAreas;
      document.getElementById('btn-check-rent').textContent = t.btnCheckRent;
      document.getElementById('lbl-stat-median').textContent = t.lblStatMedian;
      document.getElementById('lbl-stat-median-note').textContent = t.lblStatMedianNote;
      document.getElementById('lbl-stat-range').textContent = t.lblStatRange;
      document.getElementById('lbl-stat-range-note').textContent = t.lblStatRangeNote;
      document.getElementById('lbl-stat-sample').textContent = t.lblStatSample;
      document.getElementById('lbl-stat-entered').textContent = t.lblStatEntered;
      document.getElementById('lbl-where-sits').textContent = t.lblWhereSits;
      document.getElementById('lbl-example-adverts').textContent = t.lblExampleAdverts;
      document.getElementById('lbl-example-note').textContent = t.lblExampleNote;
      document.getElementById('comp-heading').textContent = t.compHeading;
      document.getElementById('comp-subheading').textContent = t.compSubheading;
      document.getElementById('browse-heading').textContent = t.browseHeading;
      document.getElementById('browse-subheading').textContent = t.browseSubheading;

      renderComparisonTable();
      evaluateCheck();
    }

    function formatEtb(val) {
      if (val === null || val === undefined) return '—';
      return 'ETB ' + Number(val).toLocaleString('en-US');
    }

    function parsePriceInput(raw) {
      const cleaned = String(raw || '').trim().toLowerCase().replace(/,/g, '');
      if (!cleaned) return null;
      if (cleaned.endsWith('k')) {
        const num = parseFloat(cleaned.slice(0, -1));
        return isNaN(num) || num <= 0 ? null : Math.round(num * 1000);
      }
      const num = parseFloat(cleaned);
      return isNaN(num) || num <= 0 ? null : Math.round(num);
    }

    function clearAskingPrice() {
      document.getElementById('input-price').value = '';
      evaluateCheck();
    }

    function resolveAreaAlias(rawArea) {
      const q = String(rawArea || '').trim().toLowerCase();
      if (!q) return String(rawArea || '').trim();
      for (const [area, aliases] of Object.entries(AREA_ALIASES)) {
        if (aliases.some(alias => q.includes(alias.toLowerCase()))) {
          return area;
        }
      }
      return String(rawArea || '').trim();
    }

    function setInputMode(mode) {
      const isStructured = mode === 'structured';
      document.getElementById('panel-structured').hidden = !isStructured;
      document.getElementById('panel-paste').hidden = isStructured;

      const tabS = document.getElementById('tab-structured');
      const tabP = document.getElementById('tab-paste');
      tabS.setAttribute('aria-selected', isStructured ? 'true' : 'false');
      tabP.setAttribute('aria-selected', !isStructured ? 'true' : 'false');

      if (isStructured) {
        tabS.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant transition-colors duration-state-change';
        tabP.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change';
      } else {
        tabP.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant transition-colors duration-state-change';
        tabS.className = 'px-gutter-md py-gutter-xs rounded-sm font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change';
      }
    }

    function quickSelectArea(area) {
      activeArea = area;
      const d = MARKET_DATA[area];
      document.getElementById('input-area').value = activeLang === 'am' && d ? d.am : area;
      document.getElementById('input-bedrooms').value = '2';
      if (d && d.median && document.getElementById('input-price').value.trim() !== '') {
        document.getElementById('input-price').value = d.median;
      }
      document.querySelectorAll('.area-chip').forEach(chip => {
        const isMatch = chip.textContent.trim().startsWith(area);
        chip.className = isMatch
          ? 'area-chip px-gutter-sm py-gutter-xs rounded-full border border-light-primary bg-light-surface-variant text-light-primary font-body text-label-md transition-colors duration-state-change'
          : 'area-chip px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface font-body text-label-md transition-colors duration-state-change';
      });
      evaluateCheck();
    }

    function testThinArea() {
      activeArea = 'Akaki';
      document.getElementById('input-area').value = activeLang === 'am' ? 'አቃቂ' : 'Akaki';
      document.getElementById('input-bedrooms').value = '4';
      evaluateCheck();
    }

    function analyzePastedAdvert() {
  const text = document.getElementById('input-advert-text').value;
  const area = resolveAreaAlias(text);
  const beds = text.match(/(\d+)\s*(?:bed(?:room)?s?|መኝታ)/i);
  const amount = text.match(/(?:ETB|birr|ብር)\s*([\d,]+)|([\d,]+)\s*(?:ETB|birr|ብር)/i);
  document.getElementById('input-area').value = area;
  if (beds) document.getElementById('input-bedrooms').value = beds[1];
  const type = /condo|ኮንዶ/i.test(text) ? 'Condominium' : /house|villa|ቤት/i.test(text) ? 'House' : 'Apartment';
  document.getElementById('input-type').value = type;
  document.getElementById('input-price').value = amount ? (amount[1] || amount[2]).replace(/,/g,'') : '';
  setInputMode('structured');
  evaluateCheck();
}
    function evaluateCheck() {
      const t = I18N[activeLang];
      const normalizedArea = resolveAreaAlias(document.getElementById('input-area').value);
      activeArea = normalizedArea;

      const propType = document.getElementById('input-type').value;
      const bedrooms = document.getElementById('input-bedrooms').value;
      const entered = parsePriceInput(document.getElementById('input-price').value);
      const data = MARKET_DATA[normalizedArea] || { am:'', count:0, median:null, low:null, high:null, window:'', trend:[], sources:[] };

      const areaDisplay = data ? `${normalizedArea} (${data.am})` : normalizedArea;
      document.getElementById('verdict-title').textContent = `${areaDisplay} · ${bedrooms}-Bedroom ${propType}`;
      document.getElementById('verdict-count-text').textContent = `${data.count} unique adverts`;
      document.getElementById('verdict-subtitle').textContent = `ETB comparisons only (separate from USD) · Date window: ${data.window} (90 days)`;

      const pill = document.getElementById('verdict-pill');
      const vIcon = document.getElementById('verdict-icon');
      const vLabel = document.getElementById('verdict-label');

      if (!data || data.count < 5 || !data.median) {
        document.getElementById('verdict-data-body').hidden = true;
        document.getElementById('verdict-thin-body').hidden = false;
        pill.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-body text-label-lg';
        vIcon.textContent = 'info';
        vLabel.textContent = t.verdictThin;
        document.getElementById('thin-heading').textContent = t.verdictThin;
        document.getElementById('thin-data-message').textContent =
          `Only ${data ? data.count : 0} unique comparable adverts match ${areaDisplay} · ${bedrooms}-Bedroom ${propType} in ETB. At least 5 unique comparable adverts are needed before showing a benchmark.`;
        return;
      }

      document.getElementById('verdict-data-body').hidden = false;
      document.getElementById('verdict-thin-body').hidden = true;

      document.getElementById('stat-median').textContent = formatEtb(data.median);
      document.getElementById('stat-range').textContent = `${Number(data.low).toLocaleString('en-US')} – ${Number(data.high).toLocaleString('en-US')}`;
      document.getElementById('stat-unique-count').textContent = `${data.count} unique adverts`;
      document.getElementById('stat-window').textContent = data.window;

      const barWrap = document.getElementById('distribution-bar-wrap');
      if (entered === null) {
        pill.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-label-lg';
        vIcon.textContent = 'analytics';
        vLabel.textContent = t.verdictBenchmark;
        document.getElementById('stat-entered').textContent = 'Optional';
        document.getElementById('stat-delta').textContent = 'Enter asking price to compare';
        barWrap.hidden = true;
      } else {
        barWrap.hidden = false;
        let status = 'typical';
        if (entered < data.low) status = 'low';
        else if (entered > data.high) status = 'high';

        if (status === 'low') {
          pill.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-lg';
          vIcon.textContent = 'south';
          vLabel.textContent = t.verdictLow;
          document.getElementById('range-explanation').textContent = 'Below the middle half of matching adverts';
        } else if (status === 'high') {
          pill.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-body text-label-lg';
          vIcon.textContent = 'north';
          vLabel.textContent = t.verdictHigh;
          document.getElementById('range-explanation').textContent = 'Above the middle half of matching adverts';
        } else {
          pill.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-info-container text-light-on-info-container font-body text-label-lg';
          vIcon.textContent = 'check_circle';
          vLabel.textContent = t.verdictTypical;
          document.getElementById('range-explanation').textContent = 'Inside the middle half of matching adverts';
        }

        const pctDiff = ((entered - data.median) / data.median) * 100;
        const sign = pctDiff >= 0 ? '+' : '';
        document.getElementById('stat-entered').textContent = formatEtb(entered);
        document.getElementById('stat-delta').textContent = `${sign}${pctDiff.toFixed(1)}% vs median`;

        const span = (data.high - data.low) || 1;
        const pos = 25 + ((entered - data.low) / span) * 50;
        const clamped = Math.max(8, Math.min(92, pos));
        document.getElementById('price-marker').style.left = `${clamped}%`;

        document.getElementById('scale-low').textContent = `Low (< ${Number(data.low).toLocaleString('en-US')})`;
        document.getElementById('scale-mid').textContent = `Typical (${Number(data.low).toLocaleString('en-US')} – ${Number(data.high).toLocaleString('en-US')})`;
        document.getElementById('scale-high').textContent = `High (> ${Number(data.high).toLocaleString('en-US')})`;
      }

      // Clickable Example Adverts
      const listEl = document.getElementById('source-links-list');
      listEl.innerHTML = data.sources.map(item => `
        <a
          href="${item.url}"
          data-component-id="card-interactive"
          data-component-type="card"
          data-component-variant="interactive"
          class="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low hover:border-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          <div class="flex items-start justify-between gap-gutter-sm">
            <span class="font-body text-label-md text-light-on-surface" data-design-text-token="label-md">${item.title}</span>
            <span class="material-symbols-outlined text-body-md text-light-primary shrink-0" aria-hidden="true">open_in_new</span>
          </div>
          <div class="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
            <span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${item.source} · ${item.date}</span>
            <span class="font-mono text-mono-md text-light-primary tabular-nums shrink-0" data-design-text-token="mono-md">${item.price}</span>
          </div>
        </a>
      `).join('');

      renderTrendChart(normalizedArea, data);
    }

    function renderComparisonTable() {
      document.getElementById('table-filter-pill').textContent = `2-Bedroom · ETB only`;
      const rows = Object.entries(MARKET_DATA).map(([area, d]) => {
        const isThin = !d.median || d.count < 5;
        return `
          <tr onclick="quickSelectArea('${area}')" class="cursor-pointer hover:bg-light-surface-container-low transition-colors duration-state-change">
            <td class="px-gutter-md py-gutter-sm">
              <div class="flex items-baseline gap-gutter-xs">
                <span class="font-body text-label-lg text-light-on-surface" data-design-text-token="label-lg">${area}</span>
                <span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${d.am}</span>
              </div>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-md text-light-on-surface tabular-nums" data-design-text-token="mono-md">${isThin ? I18N[activeLang].verdictThin : formatEtb(d.median)}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${isThin ? '—' : Number(d.low).toLocaleString('en-US') + ' – ' + Number(d.high).toLocaleString('en-US')}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${d.count}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-tertiary tabular-nums" data-design-text-token="mono-sm">${d.delta}</span>
            </td>
          </tr>
        `;
      }).join('');
      document.getElementById('comparison-tbody').innerHTML = rows;
    }

    function renderTrendChart(area, data) {
      document.getElementById('trend-subtitle').textContent = `${area} (${data.am}) · 2-Bedroom · Monthly median (ETB)`;
      document.getElementById('trend-delta-badge').textContent = `${data.delta} vs Sep`;
      if (!data.trend || data.trend.length === 0) return;

      const minV = Math.min(...data.trend) * 0.94;
      const maxV = Math.max(...data.trend) * 1.04;
      const span = (maxV - minV) || 1;
      const xs = [60, 160, 260, 360];
      const ys = data.trend.map(v => Math.round(105 - ((v - minV) / span) * 75));

      const pts = xs.map((x, i) => `${x},${ys[i]}`).join(' ');
      document.getElementById('trend-line').setAttribute('points', pts);
      document.getElementById('trend-points').innerHTML = xs.map((x, i) =>
        i === xs.length - 1
          ? `<circle cx="${x}" cy="${ys[i]}" r="5" fill="#00309D" stroke="#FFFFFF" stroke-width="2" />`
          : `<circle cx="${x}" cy="${ys[i]}" r="4.5" fill="#FFFFFF" stroke="#00309D" stroke-width="2.5" />`
      ).join('');
      const months = ['Sep', 'Oct', 'Nov', 'Dec'];
      document.getElementById('trend-labels').innerHTML = xs.map((x, i) =>
        `<text x="${x}" y="142" font-size="11">${months[i]} (${data.counts[i]})</text>`
      ).join('');
    }

    const HOME_PROPERTIES = [
      {
        id: 'Sample 01',
        type: 'Apartment',
        area: 'Bole',
        location: 'Bole Medhanialem · ቦሌ',
        title: '2-Bedroom Apartment in Bole',
        beds: 2,
        baths: 2,
        sqm: 115,
        etb: 65000,
        tier: 'high',
        rangeEtb: 'Typical: 52k – 80k',
        verdict: 'Typical',
        verdictTone: 'info',
        desc: 'Example property listing.',
        img: '/images/prop_bole_apt.jpg'
      },
      {
        id: 'Sample 02',
        type: 'House',
        area: 'CMC',
        location: 'CMC Michael · ሲኤምሲ',
        title: 'G+2 Family House in CMC',
        beds: 3,
        baths: 2,
        sqm: 180,
        etb: 42000,
        tier: 'mid',
        rangeEtb: 'Below 48k – 68k',
        verdict: 'Low rent',
        verdictTone: 'low',
        desc: 'Example property listing.',
        img: '/images/prop_cmc_house.jpg'
      },
      {
        id: 'Sample 03',
        type: 'Condominium',
        area: 'Ayat',
        location: 'Ayat Zone 2 · አያት',
        title: '2-Bedroom Ground Unit in Ayat',
        beds: 2,
        baths: 1,
        sqm: 88,
        etb: 35000,
        tier: 'low',
        rangeEtb: 'Typical: 28k – 40k',
        verdict: 'Typical',
        verdictTone: 'info',
        desc: 'Example property listing.',
        img: '/images/prop_ayat_condo.jpg'
      }
    ];

    function resetPropertyFilters() {
      document.getElementById('filter-prop-type').value = 'all';
      document.getElementById('filter-prop-area').value = 'all';
      document.getElementById('filter-prop-beds').value = 'all';
      document.getElementById('filter-prop-price').value = 'all';
      renderPropertyCards();
    }

    function inspectPropertyInChecker(area, type, beds, price) {
      document.getElementById('input-area').value = area;
      document.getElementById('input-type').value = type;
      document.getElementById('input-bedrooms').value = String(beds);
      document.getElementById('input-price').value = String(price);
      evaluateCheck();
      document.getElementById('rent-checker-tool').scrollIntoView({ behavior: 'smooth' });
    }

    function renderPropertyCards() {
      const fType = document.getElementById('filter-prop-type').value;
      const fArea = document.getElementById('filter-prop-area').value;
      const fBeds = document.getElementById('filter-prop-beds').value;
      const fPrice = document.getElementById('filter-prop-price').value;

      const filtered = HOME_PROPERTIES.filter(p => {
        if (fType !== 'all' && p.type !== fType) return false;
        if (fArea !== 'all' && p.area !== fArea) return false;
        if (fBeds !== 'all') {
          if (fBeds === '3' && p.beds < 3) return false;
          if (fBeds !== '3' && String(p.beds) !== fBeds) return false;
        }
        if (fPrice !== 'all' && p.tier !== fPrice) return false;
        return true;
      });

      const grid = document.getElementById('home-properties-grid');
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">No matching sample homes</span>
            <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Try clearing one of your filters.</p>
            <button type="button" onclick="resetPropertyFilters()" class="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-body text-label-md">Reset filters</button>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(p => {
        const priceStr = `ETB ${Number(p.etb).toLocaleString('en-US')}`;
        const verdictBadgeClass = p.verdictTone === 'low'
          ? 'bg-light-secondary-container text-light-on-secondary-container'
          : p.verdictTone === 'high'
            ? 'bg-light-error-container text-light-on-error-container'
            : 'bg-light-info-container text-light-on-info-container';

        return `
          <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between">
            <div class="relative h-44 w-full bg-light-surface-container overflow-hidden">
              <img src="${p.img}" alt="${p.title}" class="w-full h-full object-cover" />
              <div class="absolute top-3 left-3 flex items-center gap-gutter-xs">
                <span class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-mono-sm" data-design-text-token="mono-sm">${p.id}</span>
                <span class="px-gutter-sm py-gutter-xs rounded-sm ${verdictBadgeClass} font-body text-label-sm" data-design-text-token="label-sm">${p.verdict}</span>
              </div>
              <span class="absolute top-3 right-3 px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface" data-design-text-token="label-sm">${p.type}</span>
              <div class="absolute bottom-3 left-3 flex flex-col gap-gutter-xs items-start">
                <span class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-mono-md tabular-nums" data-design-text-token="mono-md">${priceStr}</span>
                <span class="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${p.rangeEtb}</span>
              </div>
            </div>

            <div class="p-gutter-md flex flex-col flex-1 justify-between gap-gutter-md">
              <div class="flex flex-col gap-gutter-sm">
                <div>
                  <h3 class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">${p.title}</h3>
                  <div class="flex items-center gap-gutter-xs pt-gutter-xs">
                    <span class="material-symbols-outlined text-body-md text-light-error" aria-hidden="true">location_on</span>
                    <span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${p.location}</span>
                  </div>
                </div>
                <p class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${p.desc}</p>
              </div>

              <button
                type="button"
                onclick="inspectPropertyInChecker('${p.area}', '${p.type}', ${p.beds}, ${p.etb})"
                class="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm h-10 rounded border border-light-primary bg-light-surface-container-lowest text-light-primary font-body text-label-md hover:bg-light-surface-variant transition-colors duration-state-change"
              >
                <span data-design-text-token="label-md">Check in Rent Checker</span>
              </button>
            </div>
          </article>
        `;
      }).join('');
    }

    renderPropertyCards();
    renderComparisonTable();
    evaluateCheck();
  
return { setLanguage, formatEtb, parsePriceInput, clearAskingPrice, resolveAreaAlias, setInputMode, quickSelectArea, testThinArea, analyzePastedAdvert, evaluateCheck, renderComparisonTable, renderTrendChart, resetPropertyFilters, inspectPropertyInChecker, renderPropertyCards };
}
