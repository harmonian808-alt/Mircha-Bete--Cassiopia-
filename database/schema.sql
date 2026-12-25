CREATE TABLE IF NOT EXISTS properties (
  id text PRIMARY KEY,
  match_reason text NOT NULL
);
CREATE TABLE IF NOT EXISTS adverts (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES properties(id),
  source_url text NOT NULL UNIQUE,
  source text NOT NULL,
  area text,
  sub_city text,
  property_type text,
  bedrooms integer CHECK (bedrooms >= 0),
  size_m2 numeric CHECK (size_m2 > 0),
  floor integer,
  price_amount numeric CHECK (price_amount > 0),
  currency text,
  price_period text NOT NULL,
  captured_at timestamptz,
  posted_at timestamptz,
  photo_url text,
  input_count integer NOT NULL DEFAULT 1 CHECK (input_count > 0),
  eligible boolean NOT NULL
);
CREATE INDEX IF NOT EXISTS adverts_property_idx ON adverts(property_id);
CREATE INDEX IF NOT EXISTS adverts_segment_idx ON adverts(area, property_type, bedrooms, currency);
CREATE OR REPLACE VIEW property_listings AS
WITH ranked AS (
  SELECT a.*, row_number() OVER (
    PARTITION BY property_id
    ORDER BY eligible DESC, captured_at DESC NULLS LAST, id
  ) AS rank
  FROM adverts a
)
SELECT r.id, r.property_id, r.source_url, r.source, r.area, r.sub_city,
       r.property_type, r.bedrooms, r.size_m2, r.floor, r.price_amount,
       r.currency, r.price_period, r.captured_at, r.posted_at, r.photo_url, r.eligible,
       p.match_reason, (SELECT count(*) FROM adverts a WHERE a.property_id=r.property_id) AS advert_count
FROM ranked r JOIN properties p ON p.id=r.property_id WHERE r.rank=1;
CREATE OR REPLACE VIEW comparable_properties AS
SELECT * FROM property_listings
WHERE eligible AND price_period='monthly' AND price_amount IS NOT NULL
  AND currency IS NOT NULL AND area IS NOT NULL
  AND bedrooms IS NOT NULL AND property_type IS NOT NULL;
