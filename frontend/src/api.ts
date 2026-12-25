export type HomeType = 'apartment' | 'condominium' | 'house';
export type Home = {
  source_url: string;
  area: string;
  property_type: string;
  bedrooms: number | null;
  bathrooms?: number | null;
  floor?: number | null;
  size_m2?: number | null;
  price_amount: number | null;
  currency: string;
  posted_at?: string | null;
  captured_at?: string | null;
  description?: string | null;
  photo_url?: string | null;
  availability?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  property_id?: string;
  advert_count?: number;
  match_reason?: string;
  adverts?: { source_url:string; source:string; price_amount:number; currency:string }[];
};
export type Filters = { area: string; type: string; min: string; max: string; beds: string };
export type Summary = {
  status: string; count?: number; average?: number | null; median?: number | null; p25?: number | null; p75?: number | null;
  first_date?: string | null; last_date?: string | null; latest_capture?: string | null;
  classification?: string; filters?: { area?: string; currency?: string; property_type?: string; bedrooms?: number };
  examples?: { source_url: string; price_amount: number; currency: string; source_code: string }[];
};
export type Source = { code: string; name: string; homepage: string; kind: string;
  last_collected_at: string | null; stored_listings: number };
const areaNames: Record<string,string> = {
  Bole:'ቦሌ', Ayat:'አያት', CMC:'ሲኤምሲ', Saris:'ሳሪስ', Megenagna:'መገናኛ',
  Kazanchis:'ካዛንቺስ', Summit:'ሰሚት', Gerji:'ገርጂ', Lebu:'ለቡ', Piazza:'ፒያሳ',
  Lafto:'ላፍቶ', Jemo:'ጀሞ', Sarbet:'ሳርቤት', Figa:'ፊጋ',
  'Addis Ababa':'አዲስ አበባ'
};
export function canonicalArea(value: string) {
  const trimmed = value.trim();
  return Object.entries(areaNames).reduce((s,[en,am]) => s.replace(am,en), trimmed);
}
export function areaLabel(value: string, language: 'en' | 'am') {
  return language === 'am' ? Object.entries(areaNames).reduce((s,[en,am]) => s.replace(new RegExp('\\b' + en + '\\b','gi'),am),value) : value;
}
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/v1/${path}`, { signal });
  if (!response.ok) throw new Error('Request failed');
  return response.json() as Promise<T>;
}
export async function getHomes(filters?: Partial<Filters>, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (filters?.area?.trim()) params.set('area', canonicalArea(filters.area));
  if (filters?.max) params.set('max_price', filters.max);
  const result = await request<{ listings: Home[] }>('homes?' + params, signal);
  return result.listings.filter(h => h.currency === 'ETB' && Boolean(safeLink(h.source_url)));
}
export function safeLink(value?: string | null) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}
export function photo(value?: string | null) {
  if (!value) return '';
  if (value.startsWith('/listing-photos/')) return value;
  const external = safeLink(value);
  if (external) return external;
  const path = value.replace(/^\/?photos\//, '').replace(/^\/+/, '');
  return path && !path.includes('..') ? '/photos/' + path : '';
}
export function price(value?: number | null, currency = 'ETB') {
  return value == null ? '—' : Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + currency;
}
export function dateLabel(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(document.documentElement.lang === 'am' ? 'am-ET' : 'en-US',
    { day: 'numeric', month: 'short', year: 'numeric' });
}
export function hasPoint(h: Home) {
  return typeof h.latitude === 'number' && typeof h.longitude === 'number' &&
    Math.abs(h.latitude) <= 90 && Math.abs(h.longitude) <= 180;
}
