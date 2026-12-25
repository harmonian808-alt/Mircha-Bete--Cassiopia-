// @ts-nocheck
export function mountSources() {

    let activeLang = 'en';

    const I18N_SRC = {
      en: {
        hdrSubtitle: 'Check if an Addis Ababa monthly rent is within the typical range',
        navChecker: 'Rent Checker',
        navDashboard: 'Market Dashboard',
        navAreas: 'Areas & Trends',
        navSources: 'Data & Sources',
        srcTitle: 'Sources & Data Coverage',
        srcRaw: 'Raw adverts',
        srcDedup: 'Deduplicated homes',
        srcUsable: 'Usable comparisons',
        srcTableTitle: 'Sample advert links',
        howWorksTitle: 'How this estimate works'
      },
      am: {
        hdrSubtitle: 'በአዲስ አበባ የወር ቤት ኪራይ ከመደበኛው ክልል ውስጥ መሆኑን ያረጋግጡ',
        navChecker: 'የኪራይ ማረጋገጫ',
        navDashboard: 'የገበያ ዳሽቦርድ',
        navAreas: 'አካባቢዎች እና አዝማሚያዎች',
        navSources: 'ምንጮች እና መረጃ',
        srcTitle: 'ምንጮች እና የመረጃ ሽፋን',
        srcRaw: 'ጥሬ ማስታወቂያዎች',
        srcDedup: 'ተመሳሳይ ያልሆኑ ቤቶች',
        srcUsable: 'ጥቅም ላይ የሚውሉ ንጽጽሮች',
        srcTableTitle: 'የናሙና ማስታወቂያ አገናኞች',
        howWorksTitle: 'ይህ ግምት እንዴት እንደሚሰራ'
      }
    };

    const RECORDS = [
      { date: '2026-12-24', area: 'Bole (ቦሌ)', prop: '2BR Apartment', source: 'Telegram Public Channels', price: 'ETB 65,000', url: '#preview-advert-1' },
      { date: '2026-12-23', area: 'CMC (ሲኤምሲ)', prop: '2BR Apartment', source: 'Telegram Public Channels', price: 'ETB 42,000', url: '#preview-advert-2' },
      { date: '2026-12-22', area: 'Ayat (አያት)', prop: '2BR Condominium', source: 'Telegram Public Channels', price: 'ETB 35,000', url: '#preview-advert-3' },
      { date: '2026-12-21', area: 'Kazanchis (ካዛንቺስ)', prop: '3BR Apartment', source: 'Ethiopia Property Centre', price: 'ETB 76,000', url: '#preview-advert-4' },
      { date: '2026-12-20', area: 'Sarbet (ሳርቤት)', prop: '2BR Apartment', source: 'Telegram Public Channels', price: 'ETB 54,000', url: '#preview-advert-5' }
    ];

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
      const t = I18N_SRC[lang];
      document.getElementById('hdr-subtitle').textContent = t.hdrSubtitle;
      document.getElementById('nav-checker').textContent = t.navChecker;
      document.getElementById('nav-dashboard').textContent = t.navDashboard;
      document.getElementById('nav-areas').textContent = t.navAreas;
      document.getElementById('nav-sources').textContent = t.navSources;
      document.getElementById('src-title').textContent = t.srcTitle;
      document.getElementById('src-lbl-raw').textContent = t.srcRaw;
      document.getElementById('src-lbl-dedup').textContent = t.srcDedup;
      document.getElementById('src-lbl-usable').textContent = t.srcUsable;
      document.getElementById('src-table-title').textContent = t.srcTableTitle;
      document.getElementById('how-works-title').textContent = t.howWorksTitle;
    }

    function renderSourcesTable() {
      document.getElementById('sources-tbody').innerHTML = RECORDS.map(r => `
        <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
          <td class="px-gutter-md py-gutter-sm"><span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${r.date}</span></td>
          <td class="px-gutter-md py-gutter-sm"><span class="font-body text-label-lg text-light-on-surface" data-design-text-token="label-lg">${r.area}</span></td>
          <td class="px-gutter-md py-gutter-sm"><span class="font-body text-body-md text-light-on-surface" data-design-text-token="body-md">${r.prop}</span></td>
          <td class="px-gutter-md py-gutter-sm"><span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${r.source}</span></td>
          <td class="px-gutter-md py-gutter-sm text-right"><span class="font-mono text-mono-md text-light-primary tabular-nums" data-design-text-token="mono-md">${r.price}</span></td>
          <td class="px-gutter-md py-gutter-sm text-right">
            <a href="${r.url}" class="inline-flex items-center gap-gutter-xs font-body text-label-md text-light-primary hover:underline">
              <span data-design-text-token="label-md">Preview link</span>
              <span class="material-symbols-outlined text-body-md" aria-hidden="true">open_in_new</span>
            </a>
          </td>
        </tr>
      `).join('');
    }

    renderSourcesTable();
  
return { setLanguage, renderSourcesTable };
}
