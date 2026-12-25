import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdvertRecord,
  ChatCriteria,
  ChatStats,
  PropertyListing,
  SourceStatus,
  StatsResponse,
  SummaryResponse,
} from '../types.ts';

const MIN_COUNT = 5;

const norm = (s: unknown): string =>
  String(s || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const hash = (s: string): string =>
  crypto.createHash('sha256').update(s).digest('hex').slice(0, 24);

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const value of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(value);
    }
  }
  return obj;
}

/**
 * Exact advert matching logic from database/build.mjs — read-only.
 */
function recordsMatch(a: AdvertRecord, b: AdvertRecord): boolean {
  if (
    !a.eligible ||
    !b.eligible ||
    !norm(a.area) ||
    norm(a.area) !== norm(b.area) ||
    !a.property_type ||
    norm(a.property_type) !== norm(b.property_type) ||
    a.bedrooms == null ||
    a.bedrooms !== b.bedrooms ||
    !a.currency ||
    a.currency !== b.currency ||
    a.price_period !== 'monthly' ||
    b.price_period !== 'monthly' ||
    !a.price_amount ||
    !b.price_amount ||
    !a.size_m2 ||
    !b.size_m2
  ) {
    return false;
  }
  if (a.floor != null && b.floor != null && a.floor !== b.floor) return false;
  return (
    Math.abs(a.price_amount - b.price_amount) / Math.min(a.price_amount, b.price_amount) <= 0.06 &&
    Math.abs(a.size_m2 - b.size_m2) <= Math.max(3, Math.min(a.size_m2, b.size_m2) * 0.06)
  );
}

function loadReadOnlyDatabase() {
  const dataPath = path.resolve(process.cwd(), 'src/data/adverts.json');
  const raw: AdvertRecord[] = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

  // Deduplicate by exact source_url (mirrors database/build.mjs)
  const uniqueMap = new Map<string, AdvertRecord>();
  for (const r of raw) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(r.source_url);
    } catch {
      continue;
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) continue;
    const key = parsedUrl.href;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, { ...r, source_url: key, input_count: 1 });
    } else {
      const prior = uniqueMap.get(key)!;
      const newer = (r.captured_at || '') > (prior.captured_at || '');
      const primary = newer ? r : prior;
      const secondary = newer ? prior : r;
      const merged: AdvertRecord = {
        ...primary,
        source_url: key,
        input_count: (prior.input_count || 1) + 1,
      };
      for (const [k, v] of Object.entries(secondary)) {
        if ((merged as unknown as Record<string, unknown>)[k] == null && v != null) {
          (merged as unknown as Record<string, unknown>)[k] = v;
        }
      }
      uniqueMap.set(key, merged);
    }
  }

  const uniqueAdverts = [...uniqueMap.values()].sort((a, b) =>
    a.source_url.localeCompare(b.source_url)
  );

  // Group duplicate adverts into properties (mirrors database/build.mjs)
  const groups: AdvertRecord[][] = [];
  for (const r of uniqueAdverts) {
    const group = groups.find((g) => g.every((x) => recordsMatch(x, r)));
    if (group) group.push(r);
    else groups.push([r]);
  }

  const propertyListings: PropertyListing[] = groups.map((group) => {
    const ranked = [...group].sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      const dateCmp = (b.captured_at || '').localeCompare(a.captured_at || '');
      if (dateCmp !== 0) return dateCmp;
      return a.source_url.localeCompare(b.source_url);
    });
    const top = ranked[0];
    const propertyId = `prop_${hash(group.map((g) => g.source_url).sort().join('|'))}`;
    const advertId = `adv_${hash(top.source_url)}`;
    const matchReason =
      group.length > 1
        ? 'Matched by area, property type, bedrooms, floor, currency, price (±6%), and size (±6%)'
        : 'Single unique advert';

    return {
      ...top,
      id: advertId,
      property_id: propertyId,
      source_code: top.source,
      match_reason: matchReason,
      advert_count: group.length,
      adverts: ranked.map((a) => ({
        source_url: a.source_url,
        source: a.source,
        price_amount: a.price_amount,
        currency: a.currency,
        captured_at: a.captured_at,
      })),
    };
  });

  const comparableProperties = propertyListings.filter(
    (p) =>
      p.eligible &&
      p.price_period === 'monthly' &&
      p.price_amount != null &&
      p.currency != null &&
      p.area != null &&
      p.bedrooms != null &&
      p.property_type != null
  );

  // Freeze all structures so nothing can mutate the loaded database at runtime
  return deepFreeze({
    collectedCount: raw.length,
    uniqueAdverts,
    propertyListings,
    comparableProperties,
  });
}

// Immutable read-only in-memory snapshot of database/data/adverts.json
export const DB = loadReadOnlyDatabase();

function percentile(sorted: number[], p: number): number | null {
  if (!sorted.length) return null;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function resolveArea(value?: string | null): string | null {
  if (!value) return null;
  const target = norm(value);
  const exact = DB.comparableProperties.find((p) => norm(p.area) === target);
  if (exact?.area) return exact.area;
  const exactAny = DB.propertyListings.find((p) => norm(p.area) === target);
  return exactAny?.area ?? null;
}

export function resolveAreas(value?: string | null): string[] {
  const canonical = resolveArea(value);
  if (!canonical) {
    if (!value) return [];
    const target = norm(value);
    return [
      ...new Set(
        DB.propertyListings
          .map((p) => p.area)
          .filter((a): a is string => Boolean(a) && norm(a).includes(target))
      ),
    ].sort();
  }
  const lower = norm(canonical);
  const matches = new Set<string>();
  for (const p of DB.propertyListings) {
    if (!p.area) continue;
    const pa = norm(p.area);
    if (pa === lower || pa.startsWith(`${lower} `) || pa.startsWith(`${lower},`)) {
      matches.add(p.area);
    }
  }
  return [...matches].sort();
}

export function getStats(): StatsResponse {
  const grouped = DB.propertyListings.find((p) => p.advert_count > 1);
  return {
    collected: DB.collectedCount,
    advert_links: DB.uniqueAdverts.length,
    properties: DB.propertyListings.length,
    comparable_properties: DB.comparableProperties.length,
    example: grouped
      ? {
          area: grouped.area || 'Unknown',
          advert_count: grouped.advert_count,
          match_reason: grouped.match_reason,
          adverts: (grouped.adverts || []).map((a) => ({
            source_url: a.source_url,
            source: a.source,
          })),
        }
      : null,
  };
}

export function getSummary(
  area: string,
  bedrooms: number,
  currency: string,
  propertyType?: string | null,
  start?: Date | null,
  end?: Date | null
): SummaryResponse {
  const matching = DB.comparableProperties.filter((p) => {
    if (norm(p.area) !== norm(area)) return false;
    if (p.bedrooms !== bedrooms) return false;
    if (p.currency !== currency) return false;
    if (propertyType && norm(p.property_type) !== norm(propertyType)) return false;
    const dateVal = p.posted_at || p.captured_at;
    if (start && dateVal && new Date(dateVal) < start) return false;
    if (end && dateVal && new Date(dateVal) >= end) return false;
    return true;
  });

  const basis = {
    area,
    bedrooms,
    currency,
    property_type: propertyType ?? null,
    date_basis: 'posted_at_when_known_else_captured_at',
  };

  if (matching.length < MIN_COUNT) {
    return {
      status: 'not_enough_data',
      count: matching.length,
      minimum: MIN_COUNT,
      filters: basis,
      median: null,
      p25: null,
      p75: null,
      examples: [],
    };
  }

  const prices = matching.map((m) => Number(m.price_amount)).sort((a, b) => a - b);
  const dates = matching
    .map((m) => m.posted_at || m.captured_at)
    .filter((d): d is string => Boolean(d))
    .sort();
  const capturedDates = matching
    .map((m) => m.captured_at)
    .filter((d): d is string => Boolean(d))
    .sort();

  const avg = prices.reduce((acc, n) => acc + n, 0) / prices.length;
  const examples = [...matching]
    .sort((a, b) => (b.captured_at || '').localeCompare(a.captured_at || ''))
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      source_code: m.source_code,
      source: m.source,
      source_url: m.source_url,
      price_amount: m.price_amount,
      currency: m.currency,
      posted_at: m.posted_at,
      captured_at: m.captured_at,
    }));

  return {
    status: 'ok',
    count: matching.length,
    average: Math.round(avg * 100) / 100,
    median: percentile(prices, 0.5),
    p25: percentile(prices, 0.25),
    p75: percentile(prices, 0.75),
    first_date: dates[0] ?? null,
    last_date: dates[dates.length - 1] ?? null,
    latest_capture: capturedDates[capturedDates.length - 1] ?? null,
    filters: basis,
    examples,
  };
}

export function getHomes(area?: string | null, maxPrice?: number | null): PropertyListing[] {
  return DB.propertyListings
    .filter((p) => {
      if (p.currency !== 'ETB') return false;
      if (area && norm(p.area) !== norm(area)) {
        // Also allow prefix matching for sub-areas (e.g. "Bole" matches "Bole Atlas")
        if (!p.area || !norm(p.area).includes(norm(area))) return false;
      }
      if (maxPrice != null && Number.isFinite(maxPrice)) {
        if (p.price_amount == null || Number(p.price_amount) > maxPrice) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const pCmp = (b.posted_at || '').localeCompare(a.posted_at || '');
      if (pCmp !== 0) return pCmp;
      return (b.captured_at || '').localeCompare(a.captured_at || '');
    })
    .slice(0, 500);
}

export function getSourcesStatus(): SourceStatus[] {
  const bySource = new Map<string, { count: number; latest: string | null }>();
  for (const a of DB.uniqueAdverts) {
    const cur = bySource.get(a.source) || { count: 0, latest: null };
    cur.count += 1;
    if (a.captured_at && (!cur.latest || a.captured_at > cur.latest)) {
      cur.latest = a.captured_at;
    }
    bySource.set(a.source, cur);
  }
  return [...bySource.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([code, meta]) => ({
      code,
      name: code,
      homepage: null,
      kind: 'listing_source',
      last_collected_at: meta.latest,
      stored_listings: meta.count,
    }));
}

export function getAreasForSegment(propertyType: string, bedrooms: number, currency: string): SummaryResponse[] {
  const areaSet = new Set<string>();
  for (const p of DB.comparableProperties) {
    if (p.bedrooms === bedrooms && p.currency === currency && norm(p.property_type) === norm(propertyType) && p.area) {
      areaSet.add(p.area);
    }
  }
  return [...areaSet]
    .sort()
    .map((area) => getSummary(area, bedrooms, currency, propertyType))
    .sort((a, b) => (b.median ?? 0) - (a.median ?? 0));
}

// =====================================================================
// READ-ONLY AI RETRIEVAL ENGINE
// Extracts structured query filters (English & Amharic) and builds a
// strictly verified database context packet for Gemini.
// =====================================================================

const AMHARIC_AREA_ALIASES: Array<[string, string]> = [
  ['ቦሌ ቡልቡላ', 'Bole Bulbula'],
  ['ቦሌ', 'Bole'],
  ['አያት', 'Ayat'],
  ['ሲኤምሲ', 'CMC'],
  ['ካዛንቺስ', 'Kazanchis'],
  ['መገናኛ', 'Megenagna'],
  ['ገርጂ', 'Gerji'],
  ['ለቡ', 'Lebu'],
  ['ላፍቶ', 'Lafto'],
  ['ጀሞ', 'Jemo'],
  ['ሳርቤት', 'Sarbet'],
  ['ሰሚት', 'Summit'],
  ['ፊጋ', 'Figa'],
  ['ቂርቆስ', 'Kirkos'],
  ['ፒያሳ', 'Piassa'],
  ['ጎሮ', 'Goro'],
  ['ሜክሲኮ', 'Mexico'],
  ['የካ', 'Yeka'],
  ['ልደታ', 'Lideta'],
  ['ለሚ ኩራ', 'Lemikura'],
  ['አሮጌው አየር ማረፊያ', 'Old Airport'],
  ['ጉርድ ሾላ', 'Gurd Shola'],
  ['መስቀል ፍላወር', 'Meskel Flower'],
  ['ወሎ ሰፈር', 'Wello Sefer'],
  ['4 ኪሎ', '4 Kilo'],
  ['አራት ኪሎ', '4 Kilo'],
];

const KNOWN_AREAS = [...new Set(DB.propertyListings.map((p) => p.area).filter((a): a is string => Boolean(a)))].sort(
  (a, b) => b.length - a.length
);

const KNOWN_SUB_CITIES = [
  ...new Set(DB.propertyListings.map((p) => p.sub_city).filter((a): a is string => Boolean(a))),
].sort((a, b) => b.length - a.length);

function parseMoney(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim().toLowerCase();
  const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*(k|thousand|m|million)?$/);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (match[2] === 'k' || match[2] === 'thousand') return num * 1000;
  if (match[2] === 'm' || match[2] === 'million') return num * 1_000_000;
  return num;
}

export function extractQueryCriteria(question: string): ChatCriteria {
  const q = question.normalize('NFKC').trim();
  const lower = q.toLowerCase();

  // 1. Area extraction (Amharic aliases first, then longest exact English area name)
  let area: string | null = null;
  for (const [amAlias, canonical] of AMHARIC_AREA_ALIASES) {
    if (q.includes(amAlias)) {
      area = canonical;
      break;
    }
  }
  if (!area) {
    for (const candidate of KNOWN_AREAS) {
      if (candidate.length < 3) continue;
      // Avoid matching generic word "Real" unless user says "real estate" isn't confused
      if (candidate.toLowerCase() === 'real') continue;
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
      if (regex.test(lower)) {
        area = candidate;
        break;
      }
    }
  }

  // 2. Sub-city extraction (only when not identical to area)
  let sub_city: string | null = null;
  for (const sc of KNOWN_SUB_CITIES) {
    const escaped = sc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
    if (regex.test(lower) && (!area || norm(sc) !== norm(area))) {
      sub_city = sc;
      break;
    }
  }

  // 3. Property type
  let property_type: string | null = null;
  if (/condominium|condo|ኮንዶሚኒየም|ኮንዶ/i.test(q)) {
    property_type = 'condominium';
  } else if (/apartment|apt|flat|አፓርታማ/i.test(q)) {
    property_type = 'apartment';
  } else if (/house|villa|home|ቤት|ቪላ/i.test(q)) {
    // Only lock to 'house' when explicitly asked for house/villa (avoid matching generic "homes" in "how many homes")
    if (/\b(house|houses|villa|villas)\b|ቪላ/i.test(q) || (!/ኪራይ\s*ቤት|ቤቶች/.test(q) && /ቤት/.test(q) && !/መኝታ\s*ቤት/.test(q))) {
      property_type = 'house';
    }
  }

  // 4. Bedroom count
  let bedrooms: number | null = null;
  const bedPatterns = [
    /(\d+)\s*[-\s]?(?:bed(?:room)?s?|br|bdr)\b/i,
    /ባለ\s*(\d+)\s*መኝታ/,
    /(\d+)\s*መኝታ/,
    /\bstudio\b|ስቱዲዮ/i,
  ];
  for (const pat of bedPatterns) {
    const m = q.match(pat);
    if (m) {
      bedrooms = m[1] !== undefined ? Number(m[1]) : 0;
      break;
    }
  }

  // 5. Currency
  let currency: string | null = null;
  if (/\busd\b|\$|dollar|ዶላር/i.test(q)) {
    currency = 'USD';
  } else if (/\betb\b|\bbirr\b|ብር/i.test(q)) {
    currency = 'ETB';
  }

  // 6. Budget / price range
  let min_price: number | null = null;
  let max_price: number | null = null;

  const betweenMatch = lower.match(
    /(?:between|from)\s+(\d[\d,]*(?:\.\d+)?\s*(?:k|thousand|m|million)?)\s*(?:etb|birr|usd|\$)?\s*(?:and|to|-)\s*(\d[\d,]*(?:\.\d+)?\s*(?:k|thousand|m|million)?)/i
  );
  if (betweenMatch) {
    min_price = parseMoney(betweenMatch[1]);
    max_price = parseMoney(betweenMatch[2]);
  } else {
    const maxMatch = q.match(
      /(?:under|below|max|maximum|less than|up to|at most|<=|ከ)\s*(\d[\d,]*(?:\.\d+)?\s*(?:k|thousand|m|million)?)(?:\s*(?:etb|birr|usd|\$|ብር))?(?:\s*በታች)?/i
    );
    if (maxMatch) {
      const hasMaxHint =
        /under|below|max|maximum|less than|up to|at most|<=|በታች/i.test(maxMatch[0]);
      if (hasMaxHint) max_price = parseMoney(maxMatch[1]);
    }
    const minMatch = q.match(
      /(?:over|above|min|minimum|more than|at least|>=|ከ)\s*(\d[\d,]*(?:\.\d+)?\s*(?:k|thousand|m|million)?)(?:\s*(?:etb|birr|usd|\$|ብር))?(?:\s*በላይ)?/i
    );
    if (minMatch) {
      const hasMinHint = /over|above|min|minimum|more than|at least|>=|በላይ/i.test(minMatch[0]);
      if (hasMinHint) min_price = parseMoney(minMatch[1]);
    }
    // Budget shorthand like "budget 60000" or "around 50k"
    if (max_price == null && min_price == null) {
      const budgetMatch = lower.match(
        /(?:budget|around|about|approx(?:imately)?)\s*(?:of|is|:)?\s*(\d[\d,]*(?:\.\d+)?\s*(?:k|thousand|m|million)?)/i
      );
      if (budgetMatch) {
        const val = parseMoney(budgetMatch[1]);
        if (val) {
          min_price = Math.round(val * 0.8);
          max_price = Math.round(val * 1.2);
        }
      }
    }
  }

  // 7. Sort intent
  let sort: string | null = null;
  if (/cheapest|lowest|most affordable|least expensive|ርካሽ|ዝቅተኛ/i.test(q)) {
    sort = 'price_asc';
  } else if (/most expensive|highest|priciest|luxury|ውድ|ከፍተኛ/i.test(q)) {
    sort = 'price_desc';
  } else if (/largest|biggest|most spacious|ሰፊ|ትልቅ/i.test(q)) {
    sort = 'size_desc';
  }

  // Default currency hint when price filter is clearly ETB scale
  if (!currency && (max_price != null || min_price != null)) {
    const refPrice = max_price ?? min_price ?? 0;
    if (refPrice >= 10000) currency = 'ETB';
  }

  return {
    area,
    sub_city,
    property_type,
    bedrooms,
    min_price,
    max_price,
    currency,
    sort,
  };
}

function buildOverviewStats() {
  const areaCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  const currencyCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();
  let withPhoto = 0;

  for (const p of DB.propertyListings) {
    if (p.area) areaCounts.set(p.area, (areaCounts.get(p.area) || 0) + 1);
    const t = p.property_type || 'unspecified';
    typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
    const c = p.currency || 'unspecified';
    currencyCounts.set(c, (currencyCounts.get(c) || 0) + 1);
    sourceCounts.set(p.source, (sourceCounts.get(p.source) || 0) + 1);
    if (p.photo_url) withPhoto += 1;
  }

  const topAreas = [...areaCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([name, count]) => ({ name, count }));

  const etbPrices = DB.comparableProperties
    .filter((p) => p.currency === 'ETB' && p.price_amount != null)
    .map((p) => Number(p.price_amount))
    .sort((a, b) => a - b);

  const usdPrices = DB.comparableProperties
    .filter((p) => p.currency === 'USD' && p.price_amount != null)
    .map((p) => Number(p.price_amount))
    .sort((a, b) => a - b);

  return {
    total_raw_adverts: DB.collectedCount,
    unique_advert_links: DB.uniqueAdverts.length,
    property_groups: DB.propertyListings.length,
    eligible_comparable_properties: DB.comparableProperties.length,
    listings_with_photos: withPhoto,
    unique_areas_count: areaCounts.size,
    by_property_type: Object.fromEntries(typeCounts),
    by_currency: Object.fromEntries(currencyCounts),
    by_source: Object.fromEntries(
      [...sourceCounts.entries()].sort((a, b) => b[1] - a[1])
    ),
    top_areas_by_listing_count: topAreas,
    overall_comparable_etb: etbPrices.length
      ? {
          count: etbPrices.length,
          min: etbPrices[0],
          median: percentile(etbPrices, 0.5),
          max: etbPrices[etbPrices.length - 1],
        }
      : null,
    overall_comparable_usd: usdPrices.length
      ? {
          count: usdPrices.length,
          min: usdPrices[0],
          median: percentile(usdPrices, 0.5),
          max: usdPrices[usdPrices.length - 1],
        }
      : null,
  };
}

export function queryDatabaseForAI(question: string) {
  const criteria = extractQueryCriteria(question);
  const overview = buildOverviewStats();

  // Filter read-only propertyListings
  const matchedAll = DB.propertyListings.filter((p) => {
    if (criteria.area) {
      if (!p.area) return false;
      const pa = norm(p.area);
      const ca = norm(criteria.area);
      if (!(pa === ca || pa.startsWith(`${ca} `) || pa.startsWith(`${ca},`) || pa.includes(ca))) {
        return false;
      }
    }
    if (criteria.sub_city) {
      if (!p.sub_city || !norm(p.sub_city).includes(norm(criteria.sub_city))) return false;
    }
    if (criteria.property_type) {
      if (!p.property_type || norm(p.property_type) !== norm(criteria.property_type)) return false;
    }
    if (criteria.bedrooms != null) {
      if (p.bedrooms !== criteria.bedrooms) return false;
    }
    if (criteria.currency) {
      if (p.currency !== criteria.currency) return false;
    }
    if (criteria.min_price != null) {
      if (p.price_amount == null || Number(p.price_amount) < criteria.min_price) return false;
    }
    if (criteria.max_price != null) {
      if (p.price_amount == null || Number(p.price_amount) > criteria.max_price) return false;
    }
    return true;
  });

  // Sort results
  const sorted = matchedAll.slice().sort((a, b) => {
    if (criteria.sort === 'price_asc') {
      const av = a.price_amount ?? Number.POSITIVE_INFINITY;
      const bv = b.price_amount ?? Number.POSITIVE_INFINITY;
      return av - bv;
    }
    if (criteria.sort === 'price_desc') {
      const av = a.price_amount ?? -1;
      const bv = b.price_amount ?? -1;
      return bv - av;
    }
    if (criteria.sort === 'size_desc') {
      const av = a.size_m2 ?? -1;
      const bv = b.size_m2 ?? -1;
      return bv - av;
    }
    // Prefer eligible, priced, photo-bearing, newest listings
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    const ap = a.price_amount != null ? 1 : 0;
    const bp = b.price_amount != null ? 1 : 0;
    if (ap !== bp) return bp - ap;
    return (b.captured_at || '').localeCompare(a.captured_at || '');
  });

  const hasSpecificFilter = Boolean(
    criteria.area ||
      criteria.sub_city ||
      criteria.property_type ||
      criteria.bedrooms != null ||
      criteria.min_price != null ||
      criteria.max_price != null ||
      criteria.currency ||
      criteria.sort
  );

  // Compute summary stats strictly for the dominant currency of matched records
  const etbMatched = sorted.filter((p) => p.currency === 'ETB' && p.price_amount != null);
  const usdMatched = sorted.filter((p) => p.currency === 'USD' && p.price_amount != null);
  const statPool =
    criteria.currency === 'USD'
      ? usdMatched
      : criteria.currency === 'ETB'
        ? etbMatched
        : etbMatched.length >= usdMatched.length
          ? etbMatched
          : usdMatched;
  const statCurrency =
    statPool.length > 0 ? (statPool[0].currency || 'ETB') : criteria.currency || null;
  const prices = statPool.map((p) => Number(p.price_amount)).sort((a, b) => a - b);

  const stats: ChatStats | null = hasSpecificFilter
    ? {
        totalMatched: sorted.length,
        currency: statCurrency,
        minPrice: prices.length ? prices[0] : null,
        maxPrice: prices.length ? prices[prices.length - 1] : null,
        medianPrice: percentile(prices, 0.5),
        averagePrice: prices.length
          ? Math.round(prices.reduce((acc, n) => acc + n, 0) / prices.length)
          : null,
        p25Price: percentile(prices, 0.25),
        p75Price: percentile(prices, 0.75),
      }
    : null;

  // For broad/meta questions (e.g. "which areas have the most listings?"), avoid dumping random listings
  const isOverviewOnly =
    !hasSpecificFilter &&
    /how many|total|which areas|most listings|sources|overview|summary|statistics|stats|ስንት|የትኞቹ አካባቢዎች|ምንጮች/i.test(
      question
    );

  // Return top cards for UI display (capped cleanly)
  const listingsForCards = isOverviewOnly ? [] : sorted.slice(0, hasSpecificFilter ? 8 : 5);

  // Context records sent to Gemini (compact, strictly factual, zero invention)
  const contextRecords = sorted.slice(0, 20).map((p) => ({
    id: p.id,
    area: p.area,
    sub_city: p.sub_city,
    property_type: p.property_type,
    bedrooms: p.bedrooms,
    size_m2: p.size_m2,
    floor: p.floor,
    price_amount: p.price_amount,
    currency: p.currency,
    price_period: p.price_period,
    source: p.source,
    source_url: p.source_url,
    eligible: p.eligible,
    advert_count: p.advert_count,
  }));

  return {
    criteria,
    stats,
    listings: listingsForCards,
    context: {
      database_mode: 'READ_ONLY',
      extracted_filters: criteria,
      matched_count: sorted.length,
      matched_stats_etb: etbMatched.length
        ? {
            count: etbMatched.length,
            min: Math.min(...etbMatched.map((p) => Number(p.price_amount))),
            median: percentile(
              etbMatched.map((p) => Number(p.price_amount)).sort((a, b) => a - b),
              0.5
            ),
            p25: percentile(
              etbMatched.map((p) => Number(p.price_amount)).sort((a, b) => a - b),
              0.25
            ),
            p75: percentile(
              etbMatched.map((p) => Number(p.price_amount)).sort((a, b) => a - b),
              0.75
            ),
            max: Math.max(...etbMatched.map((p) => Number(p.price_amount))),
          }
        : null,
      matched_stats_usd: usdMatched.length
        ? {
            count: usdMatched.length,
            min: Math.min(...usdMatched.map((p) => Number(p.price_amount))),
            median: percentile(
              usdMatched.map((p) => Number(p.price_amount)).sort((a, b) => a - b),
              0.5
            ),
            max: Math.max(...usdMatched.map((p) => Number(p.price_amount))),
          }
        : null,
      matched_listings_sample: contextRecords,
      database_overview: overview,
    },
  };
}
