/// <reference types="vite/client" />
export type Currency = 'ETB' | 'USD';
export type PropertyType = 'house' | 'apartment';
export type Benchmark = {
  status: 'ok' | 'not_enough_data' | 'unsupported_area';
  count: number;
  median?: number | null;
  p25?: number | null;
  p75?: number | null;
  classification?: 'below' | 'within' | 'above';
  examples?: Array<{
    source_code: string;
    source_url: string;
    price_amount: number;
    currency: Currency;
    posted_at: string | null;
    captured_at: string;
  }>;
};

const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
export async function getBenchmark(input: {
  area: string;
  bedrooms: number;
  currency: Currency;
  propertyType: PropertyType;
  askingPrice?: number;
}): Promise<Benchmark> {
  const params = new URLSearchParams({
    area: input.area, bedrooms: String(input.bedrooms), currency: input.currency
  });
  params.set('property_type', input.propertyType);
  if (input.askingPrice !== undefined) params.set('asking_price', String(input.askingPrice));
  const response = await fetch(base + '/benchmarks?' + params);
  if (!response.ok) throw new Error('Unable to load rent benchmark');
  return response.json() as Promise<Benchmark>;
}
