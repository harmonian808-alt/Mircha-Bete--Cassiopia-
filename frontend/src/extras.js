// Change over time, CSV download and small fixes for the price checker.
const MIN = 5;
const $ = id => document.getElementById(id);
const median = a => { const p = [...a].sort((x, y) => x - y), m = (p.length - 1) / 2; return (p[Math.floor(m)] + p[Math.ceil(m)]) / 2; };
const etb = n => 'ETB ' + Math.round(n).toLocaleString('en-US');
const month = k => new Date(k + '-15').toLocaleString('en-US', { month: 'short', year: 'numeric' });
const panel = 'margin:16px 0;padding:16px;border:1px solid #d8c4a4;border-radius:8px';

function monthly(list) {
  const groups = {};
  for (const h of list) if (h.posted_at) (groups[h.posted_at.slice(0, 7)] ||= []).push(h.price_amount);
  return Object.entries(groups).sort().slice(-6);
}

function trendHtml(homes, area, beds) {
  const same = homes.filter(h => h.bedrooms === beds);
  let rows = monthly(same.filter(h => h.area === area)), where = area;
  if (rows.filter(([, p]) => p.length >= MIN).length < 2) { rows = monthly(same); where = 'all areas together'; }
  const good = rows.filter(([, p]) => p.length >= MIN);
  let summary = 'Not enough data to show a change yet. We need 5 dated adverts in two different months.';
  if (where !== area && good.length >= 2) {
    summary = 'This area has too little history. The city-wide figures below mix different areas each month, so they do not show a real price change.';
  } else if (good.length >= 2) {
    const [a, b] = [good[0], good[good.length - 1]], pct = (median(b[1]) / median(a[1]) - 1) * 100;
    summary = `Typical asking rent changed ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% from ${month(a[0])} to ${month(b[0])}.`;
  }
  return `<h3><strong>Change over time: ${beds}-bedroom, ${where}</strong></h3><p>${summary}</p><table style="width:100%;text-align:left">
    <tr><th>Month</th><th>Dated adverts</th><th>Typical rent</th></tr>` +
    rows.map(([k, p]) => `<tr><td>${month(k)}</td><td>${p.length}</td><td>${p.length >= MIN ? etb(median(p)) : 'Not enough data'}</td></tr>`).join('') + '</table>';
}

function filtered(homes) {
  const value = id => $(id)?.value || 'all';
  const type = value('filter-prop-type'), area = value('filter-prop-area'), beds = value('filter-prop-beds'), tier = value('filter-prop-price');
  return homes.filter((h, i) => {
    const c = window.__live.cards[i];
    return (type === 'all' || c.type === type) && (area === 'all' || c.area === area) &&
      (beds === 'all' || (beds === '3' ? c.beds >= 3 : String(c.beds) === beds)) && (tier === 'all' || c.tier === tier);
  });
}

function download(homes) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [['area', 'property_type', 'bedrooms', 'size_m2', 'monthly_rent_etb', 'date_posted', 'advert_link'],
    ...filtered(homes).map(h => [h.area, h.property_type, h.bedrooms, h.size_m2, h.price_amount, h.posted_at?.slice(0, 10), h.source_url])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'mircha-bete-homes.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function setupExtras(homes) {
  const grid = $('home-properties-grid');
  if (grid && !$('csv-button')) {
    const b = document.createElement('button');
    b.id = 'csv-button'; b.type = 'button'; b.textContent = 'Download these homes (CSV)';
    b.style.cssText = 'margin:8px 0;padding:10px 16px;border-radius:6px;background:#5e2716;color:#fff;font-weight:600';
    b.onclick = () => download(homes);
    grid.before(b);
  }
  const title = $('verdict-title');
  if (!title || $('trend-panel')) return;
  const box = document.createElement('div');
  box.id = 'trend-panel'; box.style.cssText = panel;
  (title.closest('.rounded-md') || title.parentElement).after(box);
  const draw = () => { box.innerHTML = trendHtml(homes, window.resolveAreaAlias($('input-area').value), Number($('input-bedrooms').value)); };
  new MutationObserver(draw).observe(title, { childList: true });
  draw();
}
