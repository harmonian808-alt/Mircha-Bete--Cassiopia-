// @ts-nocheck
export function mountAreas() {

    let activeLang = 'en';

    const I18N_EXP = {
      en: {
        hdrSubtitle: 'Check if an Addis Ababa monthly rent is within the typical range',
        navChecker: 'Rent Checker',
        navDashboard: 'Market Dashboard',
        navAreas: 'Areas & Trends',
        navSources: 'Data & Sources',
        expTitle: 'Areas & Rent Trends',
        expChartTitle: '90-day median rent trajectory (ETB)',
        expTableTitle: 'All tracked Addis Ababa areas',
        notEnough: 'Not enough data',
        sufficient: 'Sufficient'
      },
      am: {
        hdrSubtitle: 'በአዲስ አበባ የወር ቤት ኪራይ ከመደበኛው ክልል ውስጥ መሆኑን ያረጋግጡ',
        navChecker: 'የኪራይ ማረጋገጫ',
        navDashboard: 'የገበያ ዳሽቦርድ',
        navAreas: 'አካባቢዎች እና አዝማሚያዎች',
        navSources: 'ምንጮች እና መረጃ',
        expTitle: 'አካባቢዎች እና የኪራይ አዝማሚያዎች',
        expChartTitle: 'የ90 ቀን መካከለኛ ኪራይ አዝማሚያ (ETB)',
        expTableTitle: 'ሁሉም የአዲስ አበባ አካባቢዎች',
        notEnough: 'በቂ መረጃ የለም',
        sufficient: 'በቂ መረጃ'
      }
    };

    const AREAS_DB = [
      { en: 'Bole', am: 'ቦሌ', aliases: 'bole medhanialem atlas rwanda ቦሌ', etb: { 1: 42000, 2: 65000, 3: 88000 }, adverts: 52, delta: '+9.2%' },
      { en: 'CMC', am: 'ሲኤምሲ', aliases: 'cmc michael meri ሲኤምሲ ሚካኤል', etb: { 1: 28000, 2: 42000, 3: 58000 }, adverts: 38, delta: '+7.7%' },
      { en: 'Ayat', am: 'አያት', aliases: 'ayat zone 2 አያት', etb: { 1: 22000, 2: 34000, 3: 46000 }, adverts: 29, delta: '+4.6%' },
      { en: 'Kazanchis', am: 'ካዛንቺስ', aliases: 'kazanchis eca uneca ካዛንቺስ ካሳንቺስ', etb: { 1: 38000, 2: 56000, 3: 76000 }, adverts: 24, delta: '+6.1%' },
      { en: 'Sarbet', am: 'ሳርቤት', aliases: 'sarbet au ሳርቤት', etb: { 1: 36000, 2: 54000, 3: 72000 }, adverts: 19, delta: '+5.4%' },
      { en: 'Summit', am: 'ሰሚት', aliases: 'summit ሰሚት', etb: { 1: 24000, 2: 36000, 3: 49000 }, adverts: 16, delta: '+3.8%' },
      { en: 'Yeka', am: 'የካ', aliases: 'yeka megenagna የካ መገናኛ', etb: { 1: 26000, 2: 39000, 3: 53000 }, adverts: 14, delta: '+4.1%' },
      { en: 'Akaki', am: 'አቃቂ', aliases: 'akaki አቃቂ', etb: { 1: null, 2: null, 3: null }, adverts: 2, delta: '—' },
      { en: 'Kality', am: 'ቃሊቲ', aliases: 'kality ቃሊቲ', etb: { 1: null, 2: null, 3: null }, adverts: 3, delta: '—' }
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
      const t = I18N_EXP[lang];
      document.getElementById('hdr-subtitle').textContent = t.hdrSubtitle;
      document.getElementById('nav-checker').textContent = t.navChecker;
      document.getElementById('nav-dashboard').textContent = t.navDashboard;
      document.getElementById('nav-areas').textContent = t.navAreas;
      document.getElementById('nav-sources').textContent = t.navSources;
      document.getElementById('exp-title').textContent = t.expTitle;
      document.getElementById('exp-chart-title').textContent = t.expChartTitle;
      document.getElementById('exp-table-title').textContent = t.expTableTitle;
      renderExplorerTable();
    }

    function renderExplorerTable() {
      const t = I18N_EXP[activeLang];
      const q = document.getElementById('area-search').value.trim().toLowerCase();
      const br = document.getElementById('bedroom-filter').value;
      document.getElementById('explorer-filter-badge').textContent = `${br}-Bedroom · ETB only`;

      const filtered = AREAS_DB.filter(a =>
        !q || a.en.toLowerCase().includes(q) || a.am.includes(q) || a.aliases.includes(q)
      );

      document.getElementById('explorer-tbody').innerHTML = filtered.map(a => {
        const val = a.etb[br];
        const isThin = !val || a.adverts < 5;
        const low = isThin ? null : Math.round(val * 0.82);
        const high = isThin ? null : Math.round(val * 1.18);
        const statusBadge = isThin
          ? `<span class="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm" data-design-text-token="label-sm">${t.notEnough}</span>`
          : `<span class="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm" data-design-text-token="label-sm">${t.sufficient}</span>`;

        return `
          <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
            <td class="px-gutter-md py-gutter-sm">
              <div class="flex items-baseline gap-gutter-sm">
                <span class="font-body text-label-lg text-light-on-surface" data-design-text-token="label-lg">${a.en}</span>
                <span class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${a.am}</span>
              </div>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-md text-light-on-surface tabular-nums" data-design-text-token="mono-md">${isThin ? t.notEnough : 'ETB ' + val.toLocaleString('en-US')}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${isThin ? '—' : low.toLocaleString('en-US') + ' – ' + high.toLocaleString('en-US')}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" data-design-text-token="mono-sm">${a.adverts}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">
              <span class="font-mono text-mono-sm text-light-tertiary tabular-nums" data-design-text-token="mono-sm">${a.delta}</span>
            </td>
            <td class="px-gutter-md py-gutter-sm text-right">${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }

    renderExplorerTable();
  
return { setLanguage, renderExplorerTable };
}
