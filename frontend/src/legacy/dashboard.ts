// @ts-nocheck
export function mountDashboard() {

    let activeLang = 'en';

    const I18N_DASH = {
      en: {
        hdrSubtitle: 'Check if an Addis Ababa monthly rent is within the typical range',
        navChecker: 'Rent Checker',
        navDashboard: 'Market Dashboard',
        navAreas: 'Areas & Trends',
        navSources: 'Data & Sources',
        dashTitle: 'Addis Ababa Rental Market Overview',
        dashCta: 'Check a rent price',
        kpiRaw: 'Raw adverts',
        kpiDedup: 'Deduplicated homes',
        kpiUsable: 'Usable comparisons',
        kpiMedian: 'City-wide 2BR median',
        barTitle: 'Median 2-bedroom rent by area',
        signalsTitle: 'Market signals & alerts',
        recentTitle: 'Sample homes',
        notEnough: 'Not enough data'
      },
      am: {
        hdrSubtitle: 'በአዲስ አበባ የወር ቤት ኪራይ ከመደበኛው ክልል ውስጥ መሆኑን ያረጋግጡ',
        navChecker: 'የኪራይ ማረጋገጫ',
        navDashboard: 'የገበያ ዳሽቦርድ',
        navAreas: 'አካባቢዎች እና አዝማሚያዎች',
        navSources: 'ምንጮች እና መረጃ',
        dashTitle: 'የአዲስ አበባ የኪራይ ገበያ አጠቃላይ እይታ',
        dashCta: 'የኪራይ ዋጋ አረጋግጥ',
        kpiRaw: 'ጥሬ ማስታወቂያዎች',
        kpiDedup: 'ተመሳሳይ ያልሆኑ ቤቶች',
        kpiUsable: 'ጥቅም ላይ የሚውሉ ንጽጽሮች',
        kpiMedian: 'የከተማው 2-መኝታ መካከለኛ',
        barTitle: 'በአካባቢ መካከለኛ ባለ 2-መኝታ ኪራይ',
        signalsTitle: 'የገበያ ምልክቶች እና ማንቂያዎች',
        recentTitle: 'የናሙና ቤቶች (ቅድመ እይታ)',
        notEnough: 'በቂ መረጃ የለም'
      }
    };

    const DASH_DATA = {
      maxBar: 70000,
      areas: [
        { name: 'Bole', am: 'ቦሌ', median: 65000, adverts: 52, delta: '+9.2%' },
        { name: 'Kazanchis', am: 'ካዛንቺስ', median: 56000, adverts: 24, delta: '+6.1%' },
        { name: 'Sarbet', am: 'ሳርቤት', median: 54000, adverts: 19, delta: '+5.4%' },
        { name: 'CMC', am: 'ሲኤምሲ', median: 42000, adverts: 38, delta: '+7.7%' },
        { name: 'Ayat', am: 'አያት', median: 34000, adverts: 29, delta: '+4.6%' },
        { name: 'Akaki', am: 'አቃቂ', median: null, adverts: 2, delta: '—' }
      ],
      recent: [
        {
          id: 'Sample 01',
          type: 'Apartment',
          title: '2-Bedroom Apartment in Bole Medhanialem',
          location: 'Bole · ቦሌ',
          beds: 2,
          baths: 2,
          sqm: 115,
          desc: 'Example property listing.',
          price: 'ETB 65,000',
          rangeNote: 'Typical: 52k – 80k',
          verdict: 'Typical',
          verdictTone: 'info',
          img: 'https://lh3.googleusercontent.com/aida/ALJJyrALcUmtV_WHwtjocr0EHZ-9qHhLQizMKjDT6ev6Pg8Z7nyCu_25Cxe8sQQdXGX-rhyVPJELvj0uK19TixPkqfYsrd2AegCq3h8KLpRiwD482_GnlL23WhGS1d-TVloHIM4IG5j3qJK66k9ipXE08fQWBApzhLTNNWlqPNplRgP-0TCfxV_GcEfhHzRCpFax-Dhf56x06UShC4oq5vYEPVumi-tmlNLnaGxObPM9GiQ1E6f0o9sH'
        },
        {
          id: 'Sample 02',
          type: 'House',
          title: 'G+2 Family House in CMC Michael',
          location: 'CMC · ሲኤምሲ',
          beds: 3,
          baths: 2,
          sqm: 180,
          desc: 'Example property listing.',
          price: 'ETB 42,000',
          rangeNote: 'Below 48k – 68k',
          verdict: 'Low rent',
          verdictTone: 'low',
          img: 'https://lh3.googleusercontent.com/aida/ALJJyrDFsN_EqA665uVR_XIQnmsvm0z0tQqQThdE0-jTwe4g0UXoV8vPMDpVKW6_oYb2QVjvWS8YRwGA5yQFp540kPgIUPTRxMGtQJSMJSFkoi0_piPZwvQYoAe0SgW7HVolPs3ve4604q45req-P2zR8i1TpdAZiKlN3CR6s_cpngav6FcgpBSg6wesE18olAuB7pthvSbMpOH73sq0kRue6mNzrcZ4iqZoNjQ0Lv2OgTzaNGQEycAPPA'
        },
        {
          id: 'Sample 03',
          type: 'Condominium',
          title: '2-Bedroom Ground Unit in Ayat Zone 2',
          location: 'Ayat · አያት',
          beds: 2,
          baths: 1,
          sqm: 88,
          desc: 'Example property listing.',
          price: 'ETB 35,000',
          rangeNote: 'Typical: 28k – 40k',
          verdict: 'Typical',
          verdictTone: 'info',
          img: 'https://lh3.googleusercontent.com/aida/ALJJyrAf3CDqIZvJoQ3fm5C-bFmHWcIDmrUYprO4c2Yp4ccTxuoSpXHHoPblcIS3bngDejt99RlZh8hGhQYQKLkO1AaWbR6xOkq1OUpy25g5oH9X4B9-5QTLfafz279FsVaz4AETHBYfDGgv5lDEieVTTweVMoLVigJ6z-Mz77eprU28-oCg1PAH1MLEkqR4kz4g5bbsqFTqKAaArm5mzmo_HX6OTycsjbfxMJx3d4MWlCQVfKkYqk1gOeJX'
        }
      ]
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

      const t = I18N_DASH[lang];
      document.getElementById('hdr-subtitle').textContent = t.hdrSubtitle;
      document.getElementById('nav-checker').textContent = t.navChecker;
      document.getElementById('nav-dashboard').textContent = t.navDashboard;
      document.getElementById('nav-areas').textContent = t.navAreas;
      document.getElementById('nav-sources').textContent = t.navSources;
      document.getElementById('dash-title').textContent = t.dashTitle;
      document.getElementById('dash-cta').textContent = t.dashCta;
      document.getElementById('kpi-lbl-raw').textContent = t.kpiRaw;
      document.getElementById('kpi-lbl-dedup').textContent = t.kpiDedup;
      document.getElementById('kpi-lbl-usable').textContent = t.kpiUsable;
      document.getElementById('kpi-lbl-median').textContent = t.kpiMedian;
      document.getElementById('bar-title').textContent = t.barTitle;
      document.getElementById('signals-title').textContent = t.signalsTitle;
      document.getElementById('recent-title').textContent = t.recentTitle;
      renderDashboard();
    }

    function renderDashboard() {
      const t = I18N_DASH[activeLang];
      document.getElementById('area-bars-list').innerHTML = DASH_DATA.areas.map(a => {
        const isThin = !a.median || a.adverts < 5;
        const pct = isThin ? 0 : Math.round((a.median / DASH_DATA.maxBar) * 100);
        return `
          <div class="flex flex-col gap-gutter-xs">
            <div class="flex items-center justify-between gap-gutter-sm">
              <div class="flex items-center gap-gutter-sm">
                <span class="font-body text-label-lg text-light-on-surface" data-design-text-token="label-lg">${a.name} (${a.am})</span>
                <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${a.adverts} unique adverts</span>
              </div>
              <div class="flex items-center gap-gutter-sm">
                <span class="font-mono text-mono-sm text-light-tertiary tabular-nums" data-design-text-token="mono-sm">${a.delta}</span>
                <span class="font-mono text-mono-md ${isThin ? 'text-light-error' : 'text-light-on-surface'} tabular-nums" data-design-text-token="mono-md">${isThin ? t.notEnough : 'ETB ' + a.median.toLocaleString('en-US')}</span>
              </div>
            </div>
            <div class="w-full h-2.5 rounded-full bg-light-surface-container border border-light-outline-variant overflow-hidden">
              <div class="h-full ${isThin ? 'bg-light-error-container' : 'bg-light-primary'} rounded-full" style="width: ${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');

      document.getElementById('recent-listings-grid').innerHTML = DASH_DATA.recent.map(item => {
        const verdictBadgeClass = item.verdictTone === 'low'
          ? 'bg-light-secondary-container text-light-on-secondary-container'
          : item.verdictTone === 'high'
            ? 'bg-light-error-container text-light-on-error-container'
            : 'bg-light-info-container text-light-on-info-container';
        return `
          <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between">
            <div class="relative h-44 w-full bg-light-surface-container overflow-hidden">
              <img src="${item.img}" alt="${item.title}" class="w-full h-full object-cover" />
              <div class="absolute top-3 left-3 flex items-center gap-gutter-xs">
                <span class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-mono-sm" data-design-text-token="mono-sm">${item.id}</span>
                <span class="px-gutter-sm py-gutter-xs rounded-sm ${verdictBadgeClass} font-body text-label-sm" data-design-text-token="label-sm">${item.verdict}</span>
              </div>
              <span class="absolute top-3 right-3 px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface" data-design-text-token="label-sm">${item.type}</span>
              <div class="absolute bottom-3 left-3 flex flex-col gap-gutter-xs items-start">
                <span class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-mono-md tabular-nums" data-design-text-token="mono-md">${item.price}</span>
                <span class="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${item.rangeNote}</span>
              </div>
            </div>

            <div class="p-gutter-md flex flex-col flex-1 justify-between gap-gutter-md">
              <div class="flex flex-col gap-gutter-sm">
                <div>
                  <h3 class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">${item.title}</h3>
                  <div class="flex items-center gap-gutter-xs pt-gutter-xs">
                    <span class="material-symbols-outlined text-body-md text-light-error" aria-hidden="true">location_on</span>
                    <span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${item.location}</span>
                  </div>
                </div>
                <p class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${item.desc}</p>
              </div>

              <a
                href="../fair-rent-checker/FairRentChecker.html"
                class="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm h-10 rounded border border-light-primary bg-light-surface-container-lowest text-light-primary font-body text-label-md hover:bg-light-surface-variant transition-colors duration-state-change"
              >
                <span data-design-text-token="label-md">Open in Rent Checker</span>
              </a>
            </div>
          </article>
        `;
      }).join('');
    }

    renderDashboard();
  
return { setLanguage, renderDashboard };
}
