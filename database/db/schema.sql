CREATE TABLE sources (
  code text PRIMARY KEY,
  name text NOT NULL,
  homepage text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('website','telegram'))
);
CREATE TABLE areas (
  name text PRIMARY KEY
);
CREATE TABLE area_aliases (
  alias text PRIMARY KEY,
  area text NOT NULL REFERENCES areas(name)
);
CREATE TABLE dataset_snapshots (
  id uuid PRIMARY KEY,
  source_code text NOT NULL REFERENCES sources(code),
  captured_at timestamptz NOT NULL,
  version text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('collected','unavailable'))
);
CREATE TABLE listings (
  id uuid PRIMARY KEY,
  source_code text NOT NULL REFERENCES sources(code),
  source_url text NOT NULL UNIQUE,
  area text REFERENCES areas(name),
  original_area text,
  property_type text CHECK (property_type IN ('house','apartment')),
  bedrooms smallint CHECK (bedrooms BETWEEN 0 AND 30),
  size_m2 numeric(12,2) CHECK (size_m2 > 0),
  posted_at timestamptz,
  confidence numeric(4,3) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  verification_method text NOT NULL CHECK (verification_method IN ('public_html','search_index','manual')),
  review_status text NOT NULL CHECK (review_status IN ('eligible','review','excluded'))
);
CREATE TABLE listing_observations (
  listing_id uuid NOT NULL REFERENCES listings(id),
  snapshot_id uuid NOT NULL REFERENCES dataset_snapshots(id),
  price_amount numeric(16,2) CHECK (price_amount > 0),
  currency text CHECK (currency IN ('ETB','USD')),
  price_period text NOT NULL CHECK (price_period IN ('monthly','unknown')),
  PRIMARY KEY (listing_id, snapshot_id)
);
CREATE TABLE duplicate_decisions (
  candidate_id uuid PRIMARY KEY REFERENCES listings(id),
  canonical_id uuid NOT NULL REFERENCES listings(id),
  decision text NOT NULL CHECK (decision IN ('candidate','duplicate','distinct')),
  reason text NOT NULL CHECK (reason IN ('matching_attributes','manual_review')),
  reviewed_at timestamptz,
  CHECK (candidate_id <> canonical_id)
);
CREATE INDEX listings_segment_idx ON listings(area, bedrooms, property_type, review_status);
CREATE INDEX listings_source_idx ON listings(source_code);
CREATE INDEX observations_snapshot_idx ON listing_observations(snapshot_id);
CREATE VIEW current_listings AS
SELECT DISTINCT ON (l.id)
  l.id, l.source_code, l.source_url, l.area, l.original_area, l.property_type,
  l.bedrooms, l.size_m2, l.posted_at, l.confidence, l.verification_method,
  l.review_status, o.price_amount, o.currency, o.price_period,
  s.captured_at, s.version AS snapshot_version
FROM listings l
JOIN listing_observations o ON o.listing_id = l.id
JOIN dataset_snapshots s ON s.id = o.snapshot_id
WHERE s.status = 'collected'
ORDER BY l.id, s.captured_at DESC, s.id DESC;
CREATE VIEW comparable_listings AS
SELECT c.* FROM current_listings c
WHERE c.review_status = 'eligible' AND c.price_period = 'monthly'
  AND c.currency IS NOT NULL AND c.price_amount IS NOT NULL
  AND c.area IS NOT NULL AND c.bedrooms IS NOT NULL AND c.property_type IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM duplicate_decisions d WHERE d.candidate_id = c.id
      AND d.decision IN ('candidate','duplicate')
  );
