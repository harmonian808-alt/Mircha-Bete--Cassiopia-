
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal
from pathlib import Path
import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import text

from .ai_service import ask_gemini
from .database import engine


app = FastAPI(title="Mircha Bete", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
   allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://mircha-frontend.onrender.com"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Currency = Literal["ETB", "USD"]
PropertyType = Literal["house", "apartment"]
MIN_COUNT = 5


def run(sql, params=None):
    with engine.connect() as conn:
        return [dict(row) for row in conn.execute(text(sql), params or {}).mappings()]


def resolve_area(value):
    rows = run(
        "SELECT area FROM area_aliases WHERE lower(alias)=lower(:value)",
        {"value": value.strip()}
    )
    return rows[0]["area"] if rows else None

def resolve_areas(value):
    canonical = resolve_area(value)

    if not canonical:
        return []

    rows = run(
        """
        SELECT name
        FROM areas
        WHERE LOWER(name) = LOWER(:canonical)
           OR LOWER(name) LIKE LOWER(:canonical) || ' %'
        ORDER BY name
        """,
        {"canonical": canonical}
    )

    return [row["name"] for row in rows]

def summary(area, bedrooms, currency, property_type=None, start=None, end=None):
    params = dict(
        area=area,
        beds=bedrooms,
        currency=currency,
        typ=property_type,
        start=start,
        end=end
    )

    where = """area=:area AND bedrooms=:beds AND currency=:currency
      AND (CAST(:typ AS text) IS NULL OR property_type=CAST(:typ AS text))
      AND (CAST(:start AS timestamptz) IS NULL OR COALESCE(posted_at,captured_at)>=CAST(:start AS timestamptz))
      AND (CAST(:end AS timestamptz) IS NULL OR COALESCE(posted_at,captured_at)<CAST(:end AS timestamptz))"""

    result = run("""SELECT count(*) AS count,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY price_amount) AS median,
      percentile_cont(0.25) WITHIN GROUP (ORDER BY price_amount) AS p25,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY price_amount) AS p75,
      min(COALESCE(posted_at,captured_at)) AS first_date,
      max(COALESCE(posted_at,captured_at)) AS last_date,
      max(captured_at) AS latest_capture
      FROM comparable_listings WHERE """ + where, params)[0]

    count = result["count"]

    basis = dict(
        area=area,
        bedrooms=bedrooms,
        currency=currency,
        property_type=property_type,
        start=start,
        end=end,
        date_basis="posted_at_when_known_else_captured_at"
    )

    if count < MIN_COUNT:
        return dict(
            status="not_enough_data",
            count=count,
            minimum=MIN_COUNT,
            filters=basis,
            median=None,
            p25=None,
            p75=None,
            examples=[]
        )

    examples = run("""SELECT source_code, source_url, price_amount, currency, posted_at, captured_at,
       verification_method FROM comparable_listings WHERE """ + where + " ORDER BY captured_at DESC LIMIT 5", params)

    return dict(status="ok", **result, filters=basis, examples=examples)


@app.get("/health")
def health():
    run("SELECT 1")
    return {"status": "ok"}


@app.get("/api/v1/benchmarks")
def benchmark(
    area: str,
    property_type: PropertyType,
    bedrooms: int = Query(ge=0, le=30),
    currency: Currency = "ETB",
    asking_price: float | None = Query(None, gt=0)
):
    canonical = resolve_area(area)

    if not canonical:
        return {"status": "unsupported_area", "count": 0}

    result = summary(canonical, bedrooms, currency, property_type)

    if result["status"] == "ok" and asking_price is not None:
        result["classification"] = (
            "below" if asking_price < result["p25"] else
            "above" if asking_price > result["p75"] else
            "within"
        )

    return result


@app.get("/api/v1/areas")
def areas(
    property_type: PropertyType,
    bedrooms: int = Query(ge=0, le=30),
    currency: Currency = "ETB"
):
    names = run(
        "SELECT DISTINCT area FROM comparable_listings WHERE bedrooms=:b AND currency=:c ORDER BY area",
        {"b": bedrooms, "c": currency}
    )

    return {
        "areas": [
            summary(n["area"], bedrooms, currency, property_type)
            for n in names
        ]
    }


@app.get("/api/v1/trends")
def trends(
    area: str,
    property_type: PropertyType,
    bedrooms: int = Query(ge=0, le=30),
    start: date | None = None,
    split: date | None = None,
    end: date | None = None,
    currency: Currency = "ETB"
):
    if not start or not split or not end or not start < split < end:
        raise HTTPException(422, "Provide start < split < end. End is exclusive.")

    canonical = resolve_area(area)

    if not canonical:
        return {"status": "unsupported_area"}

    a, b, c = [
        datetime.combine(d, time.min, timezone.utc)
        for d in (start, split, end)
    ]

    first = summary(canonical, bedrooms, currency, property_type, a, b)
    second = summary(canonical, bedrooms, currency, property_type, b, c)

    ok = first["status"] == second["status"] == "ok"

    return {
        "status": "ok" if ok else "not_enough_data",
        "first": first,
        "second": second,
        "change_percent": (
            (second["median"] / first["median"] - 1) * 100
            if ok else None
        )
    }



@app.get("/api/v1/listings")
def listings(
    area: str | None = None,
    currency: Currency | None = None,
    limit: int = Query(20, ge=1, le=100)
):
    params = {
        "currency": currency,
        "limit": limit
    }

    conditions = [
        "(CAST(:currency AS text) IS NULL OR currency = :currency)"
    ]

    if area:
        matching_areas = resolve_areas(area)

        if not matching_areas:
            return {"listings": []}

        area_placeholders = []

        for index, area_name in enumerate(matching_areas):
            parameter_name = f"area_{index}"
            area_placeholders.append(f":{parameter_name}")
            params[parameter_name] = area_name

        conditions.append(
            f"area IN ({', '.join(area_placeholders)})"
        )

    query = f"""
        SELECT
            id,
            source_code,
            source_url,
            area,
            property_type,
            bedrooms,
            size_m2,
            price_amount,
            currency,
            price_period,
            posted_at,
            captured_at,
            verification_method
        FROM comparable_listings
        WHERE {" AND ".join(conditions)}
        ORDER BY captured_at DESC
        LIMIT :limit
    """

    rows = run(query, params)

    return {"listings": rows}



@app.get("/api/v1/sources/status")
def sources():
    return {
        "sources": run("""SELECT s.code, s.name, s.homepage, s.kind,
          max(d.captured_at) FILTER (WHERE d.status='collected') AS last_collected_at,
          count(DISTINCT l.id) AS stored_listings
          FROM sources s LEFT JOIN dataset_snapshots d ON d.source_code=s.code
          LEFT JOIN listings l ON l.source_code=s.code
          GROUP BY s.code, s.name, s.homepage, s.kind ORDER BY s.code""")
    }


# Property photos
_photos = Path(__file__).resolve().parents[1] / "photos"
_photos.mkdir(exist_ok=True)
app.mount("/photos", StaticFiles(directory=_photos), name="photos")


@app.get("/api/v1/homes")
def homes(area: str | None = None, max_price: float | None = None):
    return {
        "listings": run("""SELECT c.source_url, c.area, c.property_type, c.bedrooms, c.size_m2,
            l.bathrooms, l.description, l.photo_url, c.price_amount, c.currency, c.posted_at
            FROM comparable_listings c JOIN listings l ON l.id = c.id
            WHERE c.currency = 'ETB' AND (CAST(:area AS text) IS NULL OR lower(c.area) = lower(CAST(:area AS text)))
            AND (CAST(:max AS numeric) IS NULL OR c.price_amount <= CAST(:max AS numeric))
            ORDER BY c.posted_at DESC NULLS LAST LIMIT 500""",
            {"area": area, "max": max_price}
        )
    }


# AI Chat Assistant
class ChatRequest(BaseModel):
    message: str


@app.post("/api/v1/chat")
def chat(request: ChatRequest):
    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty"
        )

    try:
        reply = ask_gemini(request.message)

        return {"reply": reply}

    except Exception as error:
        # Print the real error in the backend terminal for debugging.
        print("GEMINI CHAT ERROR:", repr(error))

        raise HTTPException(
            status_code=503,
            detail="AI assistant is temporarily unavailable. Check the backend terminal."
        )
