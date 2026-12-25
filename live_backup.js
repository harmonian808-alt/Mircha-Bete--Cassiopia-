// Replaces the screens' sample data with adverts from the backend.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export async function loadHomes() {
  const res = await fetch(`${API_BASE_URL}/api/v1/homes`);
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).listings;
}

const AM = { Ayat: 'አያት', Bole: 'ቦሌ', CMC: 'ሲኤምሲ', Lebu: 'ለቡ', Lafto: 'ላፍቶ', Jemo: 'ጀሞ', Gerji: 'ገርጂ', Summit: 'ሰሚት', Sarbet: 'ሳርቤት', Kazanchis: 'ካዛንቺስ', Megenagna: 'መገናኛ', Figa: 'ፊጋ' };
const MIN = 5;
const money = n => 'ETB ' + Math.round(n).toLocaleString('en-US');
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : 'Home';
const source = url => url.includes('t.me/') ? 'Telegram' : url.includes('betdelala') ? 'BetDelala' : 'Website';
const day = d => d ? d.slice(0, 10) : 'No date';
const q = (p, f) => { const i = (p.length - 1) * f, l = Math.floor(i); return p[l] + ((p[l + 1] ?? p[l]) - p[l]) * (i - l); };
const noPhoto = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#eee4da"/><text x="200" y="105" text-anchor="middle" font-family="sans-serif" fill="#6b5548">No photo</text></svg>');

function prepare(homes) {
  const names = [...new Set(homes.map(h => h.area))].sort();
  const stats = (area, beds, type) => {
    const t = type && (/house|villa/i.test(type) ? 'house' : /apartment|condo/i.test(type) ? 'apartment' : null);
    const list = homes.filter(h => h.eligible !== false && h.area === area && (!beds || h.bedrooms === Number(beds)) && (!t || h.property_type === t));
    const p = list.map(h => h.price_amount).sort((a, b) => a - b);
    const enough = p.length >= MIN;
    return { am: AM[area] || '', count: p.length, median: enough ? q(p, 0.5) : null, low: enough ? q(p, 0.25) : null, high: enough ? q(p, 0.75) : null,
      delta: '', trend: [], counts: [], window: 'Adverts collected December 2026',
      sources: list.slice(0, 3).map(h => ({ source: source(h.source_url), title: `${area} · ${h.bedrooms}BR ${cap(h.property_type)}`, date: day(h.posted_at), price: money(h.price_amount), url: h.source_url })) };
  };
  const cards = homes.map((h, i) => {
    const s = stats(h.area, h.bedrooms), v = !s.median ? 'Not enough data' : h.price_amount < s.low ? 'Below typical' : h.price_amount > s.high ? 'Above typical' : 'Typical';
    return { id: `#${i + 1}`, type: cap(h.property_type), area: h.area, location: `${h.area} · ${AM[h.area] || ''}`,
      title: `${h.bedrooms}-Bedroom ${cap(h.property_type)} in ${h.area}`, beds: h.bedrooms, baths: h.bathrooms ?? '–', sqm: h.size_m2 ?? '–',
      etb: h.price_amount, tier: h.price_amount < 35000 ? 'low' : h.price_amount < 60000 ? 'mid' : 'high',
      rangeEtb: s.median ? `Typical: ${money(s.low)} – ${money(s.high)}` : `Only ${s.count} different houses`,
      verdict: v, verdictTone: v === 'Below typical' ? 'low' : v === 'Above typical' ? 'high' : 'info',
      desc: `${h.advert_count > 1 ? `${h.advert_count} similar adverts found. ` : ''}${h.source_urls.map((u, n) => `<a href="${u}" target="_blank" rel="noopener">Original advert ${n + 1}</a>`).join(' · ')}`, img: h.photo_url
  ? new URL(h.photo_url, API_BASE_URL || window.location.origin).href
  : noPhoto };
  });
  return {
    names, stats, cards,
    market: Object.fromEntries(names.map(n => [n, stats(n, 2)])),
    dash: { maxBar: Math.max(1, ...names.map(n => stats(n, 2).median || 0)), areas: names.map(n => ({ name: n, am: AM[n] || '', median: stats(n, 2).median, adverts: stats(n, 2).count, delta: '' })),
      recent: cards.slice(0, 6).map(c => ({ ...c, price: money(c.etb), rangeNote: c.rangeEtb })) },
    areas: names.map(n => ({ en: n, am: AM[n] || '', aliases: `${n.toLowerCase()} ${AM[n] || ''}`, delta: '–',
      adverts: homes.filter(h => h.area === n).length,
      etb: Object.fromEntries([1, 2, 3].map(b => [b, stats(n, b).median])), range: Object.fromEntries([1, 2, 3].map(b => [b, stats(n, b)])) })),
    records: homes.map(h => ({ date: day(h.posted_at), area: h.area, prop: `${h.bedrooms}BR ${cap(h.property_type)}`, source: source(h.source_url), price: money(h.price_amount), url: h.source_url }))
  };
}

export function liveScript(script, homes) {
  const d = prepare(homes);
  window.__live = d;
  const swap = (s, name, value) => s.replace(new RegExp(`(^[ \\t]*)const ${name} = [\\[{][\\s\\S]*?\\n\\1[\\]}];`, 'm'), `$1const ${name} = ${value};`);
  for (const [name, key] of [['MARKET_DATA', 'market'], ['HOME_PROPERTIES', 'cards'], ['DASH_DATA', 'dash'], ['AREAS_DB', 'areas'], ['RECORDS', 'records']])
    script = swap(script, name, `window.__live.${key}`);
  // Areas we don't know must show "not enough data", never another area's figures.
  script = script.replace(/function resolveAreaAlias[\s\S]*?(?=function setInputMode)/, `function resolveAreaAlias(raw) {
      const q = String(raw || '').trim().toLowerCase();
      if (!q) return 'CMC';
      const has = word => word && q.includes(word.toLowerCase());
      const known = [...window.__live.names].sort((a, b) => b.length - a.length)
        .find(n => has(n) || has(window.__live.stats(n).am));
      if (known) return known;
      const alias = Object.entries(AREA_ALIASES).find(([, list]) => list.some(has));
      return alias ? alias[0] : String(raw).trim().replace(/[<>&"']/g, '');
    }

    `);
  // Read the pasted advert instead of showing a fixed example.
  script = script.replace(/function analyzePastedAdvert[\s\S]*?(?=function evaluateCheck)/, `function analyzePastedAdvert() {
      const field = document.querySelector('#panel-paste textarea');
      const raw = field ? field.value : '';
      const low = raw.toLowerCase();
      const area = [...window.__live.names].sort((a, b) => b.length - a.length)
        .find(n => low.includes(n.toLowerCase()) || (window.__live.stats(n).am && low.includes(window.__live.stats(n).am)));
      const beds = low.match(/([1-4])\\s*-?\\s*(?:bed|br|መኝታ)/) || low.match(/ባለ\\s*([1-4])/);
      const price = low.match(/(\\d[\\d,.]*)\\s*(k|ሺ)?\\s*(?:birr|etb|ብር)/) || low.match(/(?:price|rent|ዋጋ)\\D{0,10}(\\d[\\d,.]*)\\s*(k|ሺ)?/);
      if (!area || !beds || !price) return alert('Could not read the area, bedrooms and price. Please use the form instead.');
      setInputMode('structured');
      document.getElementById('input-area').value = area;
      document.getElementById('input-bedrooms').value = beds[1];
      document.getElementById('input-type').value = /villa|house|ቪላ/.test(low) ? 'House' : 'Apartment';
      document.getElementById('input-price').value = Math.round(parseFloat(price[1].replace(/,/g, '')) * (price[2] ? 1000 : 1));
      evaluateCheck();
    }

    `);
  return script
    .replace('`${normalizedArea} (${data.am})`', '`${normalizedArea}${data.am ? ` (${data.am})` : ""}`')
    .replace('const data = MARKET_DATA[normalizedArea];', 'const data = window.__live.stats(normalizedArea, bedrooms, propType);')
    .replace('Math.round(val * 0.82)', 'a.range[br].low').replace('Math.round(val * 1.18)', 'a.range[br].high');
}

export function liveDom(homes) {
  const d = window.__live, $ = id => document.getElementById(id);
  const card = el => el?.closest('article, .rounded-md');
  const text = (id, value) => { if ($(id)) $(id).textContent = value; };
  const total = homes.reduce((n, h) => n + h.advert_count, 0);
  text('hdr-preview-pill', `${homes.length} different houses`);
  text('preview-banner-text', `We collected ${total} adverts; after removing repeats we have ${homes.length} different houses`);
  // No price history yet, and no raw counts from the API: hide those boxes.
  for (const id of ['trend-line', 'signals-title', 'exp-chart-title', 'kpi-lbl-raw', 'kpi-lbl-dedup', 'src-lbl-raw', 'src-lbl-dedup'])
    if (card($(id))) card($(id)).style.display = 'none';
  const two = homes.filter(h => h.bedrooms === 2).map(h => h.price_amount).sort((a, b) => a - b);
  for (const [id, value] of [['kpi-lbl-usable', homes.length], ['src-lbl-usable', homes.length], ['kpi-lbl-median', two.length >= MIN ? money(q(two, 0.5)) : 'Not enough data']]) {
    const box = card($(id));
    if (box) box.innerHTML = `<span id="${id}">${box.querySelector('#' + id).textContent}</span><strong style="font-size:1.6rem">${value}</strong>`;
  }
  if ($('filter-prop-type')) [...$('filter-prop-type').options].forEach(o => { if (o.value === 'Condominium') o.remove(); });
  // The design had fixed counts on these buttons: show the real 2-bedroom counts.
  document.querySelectorAll('button').forEach(b => {
    const name = b.textContent.match(/View (CMC|Bole)/)?.[1];
    if (name) b.textContent = `View ${name} (${d.stats(name, 2).count} adverts)`;
  });
  if ($('filter-prop-area')) $('filter-prop-area').innerHTML = '<option value="all">All areas</option>' + d.names.map(n => `<option>${n}</option>`).join('');
  // Remove the design-preview wording now that the data is real.
  const walk = document.createTreeWalker(document.body, 4);
  for (let node; (node = walk.nextNode());) {
    if (/Design preview|Placeholder/.test(node.nodeValue)) node.nodeValue = node.nodeValue
      .replace(/Placeholder counts & links|Sample ETB data/g, 'Collected adverts')
      .replace(/Placeholder sample data & links/g, 'Collected public adverts')
      .replace(/\s*\(Design preview\)|\s*·?\s*Design preview( sample data\.)?(\s*·)?/g, '')
      .replace(/Placeholder( sample| preview)?/g, 'Collected');
  }
}
