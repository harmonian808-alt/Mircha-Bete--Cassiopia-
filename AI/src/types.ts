export type Currency = 'ETB' | 'USD';
export type HomeType = 'apartment' | 'condominium' | 'house';
export type Language = 'en' | 'am';
export type Route =
  | 'home'
  | 'checker'
  | 'dashboard'
  | 'areas'
  | 'sources'
  | 'favorites'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cookies';

export interface AdvertRecord {
  id?: string;
  property_id?: string;
  source_url: string;
  source: string;
  source_code?: string;
  area: string | null;
  sub_city: string | null;
  property_type: string | null;
  bedrooms: number | null;
  size_m2: number | null;
  floor: number | null;
  price_amount: number | null;
  currency: string | null;
  price_period: string;
  captured_at: string | null;
  posted_at: string | null;
  photo_url: string | null;
  eligible: boolean;
  input_count?: number;
}

export interface PropertyListing extends AdvertRecord {
  id: string;
  property_id: string;
  source_code: string;
  match_reason: string;
  advert_count: number;
  adverts?: Array<{
    source_url: string;
    source: string;
    price_amount: number | null;
    currency: string | null;
    captured_at: string | null;
  }>;
}

export interface Filters {
  area: string;
  type: string;
  min: string;
  max: string;
  beds: string;
}

export interface StatsResponse {
  collected: number;
  advert_links: number;
  properties: number;
  comparable_properties: number;
  example: null | {
    area: string;
    advert_count: number;
    match_reason: string;
    adverts: Array<{ source_url: string; source: string }>;
  };
}

export interface SummaryResponse {
  status: 'ok' | 'not_enough_data' | 'unsupported_area';
  count: number;
  minimum?: number;
  average?: number | null;
  median: number | null;
  p25: number | null;
  p75: number | null;
  first_date?: string | null;
  last_date?: string | null;
  latest_capture?: string | null;
  classification?: 'below' | 'within' | 'above';
  filters?: {
    area?: string;
    bedrooms?: number;
    currency?: string;
    property_type?: string | null;
    date_basis?: string;
  };
  examples?: Array<{
    id: string;
    source_code: string;
    source: string;
    source_url: string;
    price_amount: number | null;
    currency: string | null;
    posted_at: string | null;
    captured_at: string | null;
  }>;
}

export interface SourceStatus {
  code: string;
  name: string;
  homepage: string | null;
  kind: string;
  last_collected_at: string | null;
  stored_listings: number;
}

export interface ChatStats {
  totalMatched: number;
  currency: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  medianPrice: number | null;
  averagePrice: number | null;
  p25Price: number | null;
  p75Price: number | null;
}

export interface ChatCriteria {
  area: string | null;
  sub_city: string | null;
  property_type: string | null;
  bedrooms: number | null;
  min_price: number | null;
  max_price: number | null;
  currency: string | null;
  sort: string | null;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  listings?: PropertyListing[];
  stats?: ChatStats | null;
  criteria?: ChatCriteria | null;
  isError?: boolean;
  timestamp: number;
}

export interface ChatApiResponse {
  reply: string;
  listings: PropertyListing[];
  stats: ChatStats | null;
  criteria: ChatCriteria | null;
}
