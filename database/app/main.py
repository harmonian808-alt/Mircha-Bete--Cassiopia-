"""Read property groups and calculate rents from one row per property."""
import os
from datetime import date, datetime, time, timezone
from typing import Literal

import psycopg
from psycopg.rows import dict_row
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Mircha Bete", version="2.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://localhost:5174"
).split(","), allow_methods=["GET"], allow_headers=["*"])
Currency = Literal["ETB", "USD"]
Kind = Literal["apartment", "house", "condominium"]
MINIMUM = 5

def query(sql, params=None):
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchall()

@app.get("/health")
def health():
    query("SELECT 1")
    return {"status": "ok"}

@app.get("/api/v1/stats")
def stats():
    counts = query("""SELECT
        (SELECT coalesce(sum(input_count),0) FROM adverts) AS collected,
        (SELECT count(*) FROM adverts) AS advert_links,
        (SELECT count(*) FROM property_listings) AS properties,
        (SELECT count(*) FROM comparable_properties) AS comparable_properties,
        (SELECT max(captured_at) FROM adverts) AS updated""")[0]
    example = query("""SELECT property_id, area, advert_count, match_reason
        FROM property_listings WHERE advert_count>1
        ORDER BY advert_count DESC, property_id LIMIT 1""")
    if example:
        example[0]["adverts"] = links(example[0]["property_id"])
    return {**counts, "example": example[0] if example else None}

def links(property_id):
    return query("""SELECT source_url, source, price_amount, currency, captured_at
        FROM adverts WHERE property_id=%s ORDER BY captured_at DESC NULLS LAST, id""", (property_id,))

@app.get("/api/v1/homes")
def homes(area: str | None = None, max_price: float | None = None):
    rows = query("""SELECT p.*, coalesce((
        SELECT json_agg(json_build_object('source_url', a.source_url, 'source', a.source,
          'price_amount', a.price_amount, 'currency', a.currency) ORDER BY a.id)
        FROM adverts a WHERE a.property_id=p.property_id), '[]'::json) AS adverts
        FROM comparable_properties p
        WHERE currency='ETB' AND (%s::text IS NULL OR lower(area)=lower(%s::text))
          AND (%s::numeric IS NULL OR price_amount<=%s::numeric)
        ORDER BY captured_at DESC NULLS LAST, id""", (area, area, max_price, max_price))
    return {"listings": rows}

def summary(area, beds, currency, kind, start=None, end=None):
    condition = """lower(area)=lower(%s) AND bedrooms=%s AND currency=%s
        AND property_type=%s
        AND (%s::timestamptz IS NULL OR coalesce(posted_at,captured_at)>=%s::timestamptz)
        AND (%s::timestamptz IS NULL OR coalesce(posted_at,captured_at)<%s::timestamptz)"""
    params = (area, beds, currency, kind, start, start, end, end)
    result = query("""SELECT count(*) AS count,
        avg(price_amount) AS average,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY price_amount) AS median,
        percentile_cont(0.25) WITHIN GROUP (ORDER BY price_amount) AS p25,
        percentile_cont(0.75) WITHIN GROUP (ORDER BY price_amount) AS p75,
        min(coalesce(posted_at,captured_at)) AS first_date,
        max(coalesce(posted_at,captured_at)) AS last_date
        FROM comparable_properties WHERE """ + condition, params)[0]
    basis = dict(area=area, bedrooms=beds, currency=currency, property_type=kind)
    if result["count"] < MINIMUM:
        return {"status": "not_enough_data", "count": result["count"],
                "minimum": MINIMUM, "average": None, "median": None, "p25": None, "p75": None,
                "filters": basis, "examples": []}
    examples = query("""SELECT source_url, source AS source_code, price_amount, currency,
        property_id, advert_count FROM comparable_properties WHERE """ + condition +
        " ORDER BY captured_at DESC NULLS LAST, id LIMIT 5", params)
    return {"status": "ok", **result, "filters": basis, "examples": examples}

@app.get("/api/v1/benchmarks")
def benchmark(area: str, property_type: Kind, bedrooms: int = Query(ge=0, le=30),
              currency: Currency = "ETB", asking_price: float | None = Query(None, gt=0)):
    result = summary(area, bedrooms, currency, property_type)
    if result["status"] == "ok" and asking_price is not None:
        result["classification"] = ("below" if asking_price < result["p25"] else
                                    "above" if asking_price > result["p75"] else "within")
    return result

@app.get("/api/v1/areas")
def areas(property_type: Kind, bedrooms: int = Query(ge=0, le=30), currency: Currency = "ETB"):
    names = query("""SELECT DISTINCT area FROM comparable_properties
        WHERE bedrooms=%s AND currency=%s AND property_type=%s ORDER BY area""",
        (bedrooms, currency, property_type))
    return {"areas": [summary(n["area"], bedrooms, currency, property_type) for n in names]}

@app.get("/api/v1/trends")
def trends(area: str, property_type: Kind, start: date, split: date, end: date,
           bedrooms: int = Query(ge=0, le=30), currency: Currency = "ETB"):
    if not start < split < end:
        raise HTTPException(422, "Provide start < split < end")
    a, b, c = (datetime.combine(d, time.min, timezone.utc) for d in (start, split, end))
    first = summary(area, bedrooms, currency, property_type, a, b)
    second = summary(area, bedrooms, currency, property_type, b, c)
    ok = first["status"] == second["status"] == "ok"
    return {"status": "ok" if ok else "not_enough_data", "first": first, "second": second,
            "change_percent": (second["median"] / first["median"] - 1) * 100 if ok else None}

@app.get("/api/v1/sources/status")
def sources():
    return {"sources": query("""SELECT source AS name, source AS code,
        min(split_part(source_url,'/',1)||'//'||split_part(source_url,'/',3)) AS homepage,
        CASE WHEN bool_or(source_url LIKE 'https://t.me/%') THEN 'telegram' ELSE 'website' END AS kind,
        max(captured_at) AS last_collected_at, count(*) AS stored_listings
        FROM adverts GROUP BY source ORDER BY source""")}
