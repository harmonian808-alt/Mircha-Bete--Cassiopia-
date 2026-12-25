
from datetime import date, datetime, time, timezone
from typing import Literal
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import text

from .ai_service import ask_gemini
from .database import engine
from statistics import quantiles
from .dedupe import merge


app = FastAPI(title="Mircha Bete", version="2.0.0")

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
        return [
            dict(row)
            for row in conn.execute(
                text(sql), params or {}
            ).mappings()
        ]


def resolve_area(value):
    if not value:
        return None

    rows = run(
        """
        SELECT DISTINCT area
        FROM comparable_properties
        WHERE LOWER(area) = LOWER(:value)
        LIMIT 1
        """,
        {"value": value.strip()}
    )

    return rows[0]["area"] if rows else None


def resolve_areas(value):
    canonical = resolve_area(value)

    if not canonical:
        return []

    rows = run(
        """
        SELECT DISTINCT area
        FROM comparable_properties
        WHERE LOWER(area) = LOWER(:canonical)
           OR LOWER(area) LIKE LOWER(:canonical) || ' %'
        ORDER BY area
        """,
        {"canonical": canonical}
    )

    return [row["area"] for row in rows]


def summary(area, bedrooms, currency, property_type=None, start=None, end=None):
    rows = run(
        """
        SELECT * FROM property_listings
        WHERE area = :area AND bedrooms = :beds AND currency = :currency
          AND eligible IS NOT FALSE
          AND (CAST(:typ AS text) IS NULL OR property_type = CAST(:typ AS text))
        """,
        {"area": area, "beds": bedrooms, "currency": currency, "typ": property_type},
    )

    def when(r):
        return r["posted_at"] or r["captured_at"]

    rows = [r for r in rows
            if (start is None or when(r) >= start) and (end is None or when(r) < end)]
    houses = merge(rows)
    count = len(houses)
    basis = {"area": area, "bedrooms": bedrooms, "currency": currency,
             "property_type": property_type, "start": start, "end": end}

    if count < MIN_COUNT:
        return {"status": "not_enough_data", "count": count, "minimum": MIN_COUNT,
                "filters": basis, "median": None, "p25": None, "p75": None,
                "examples": []}

    p25, mid, p75 = quantiles([h["price_amount"] for h in houses], n=4, method="inclusive")
    return {"status": "ok", "count": count, "median": mid, "p25": p25, "p75": p75,
            "filters": basis, "examples": houses[:5]}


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
        return {
            "status": "unsupported_area",
            "count": 0
        }

    result = summary(
        canonical, bedrooms, currency, property_type
    )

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
        """
        SELECT DISTINCT area
        FROM comparable_properties
        WHERE bedrooms = :beds
          AND currency = :currency
          AND property_type = :typ
        ORDER BY area
        """,
        {
            "beds": bedrooms,
            "currency": currency,
            "typ": property_type
        }
    )

    return {
        "areas": [
            summary(
                row["area"],
                bedrooms,
                currency,
                property_type
            )
            for row in names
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
        raise HTTPException(
            422,
            "Provide start < split < end. End is exclusive."
        )

    canonical = resolve_area(area)

    if not canonical:
        return {"status": "unsupported_area"}

    a, b, c = [
        datetime.combine(d, time.min, timezone.utc)
        for d in (start, split, end)
    ]

    first = summary(
        canonical, bedrooms, currency, property_type, a, b
    )

    second = summary(
        canonical, bedrooms, currency, property_type, b, c
    )

    ok = (
        first["status"] == "ok"
        and second["status"] == "ok"
    )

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
        """
        (CAST(:currency AS text) IS NULL
        OR currency = :currency)
        """
    ]

    if area:
        matching_areas = resolve_areas(area)

        if not matching_areas:
            return {"listings": []}

        placeholders = []

        for index, area_name in enumerate(matching_areas):
            key = f"area_{index}"
            placeholders.append(f":{key}")
            params[key] = area_name

        conditions.append(
            f"area IN ({', '.join(placeholders)})"
        )

    query = f"""
        SELECT
            id,
            source,
            source AS source_code,
            source_url,
            area,
            property_type,
            bedrooms,
            size_m2,
            floor,
            price_amount,
            currency,
            price_period,
            posted_at,
            captured_at,
            photo_url,
            eligible,
            match_reason,
            advert_count
        FROM property_listings
        WHERE {" AND ".join(conditions)}
        ORDER BY captured_at DESC NULLS LAST
        LIMIT :limit
    """

    return {"listings": merge(run(query, params))}


@app.get("/api/v1/sources/status")
def sources():
    rows = run(
        """
        SELECT
            source AS code,
            source AS name,
            MAX(captured_at) AS last_collected_at,
            COUNT(DISTINCT id) AS stored_listings
        FROM adverts
        GROUP BY source
        ORDER BY source
        """
    )

    return {
        "sources": [
            {
                **row,
                "homepage": None,
                "kind": "listing_source"
            }
            for row in rows
        ]
    }


# Property photos
_photos = Path(__file__).resolve().parents[1] / "photos"
_photos.mkdir(exist_ok=True)

app.mount(
    "/photos",
    StaticFiles(directory=_photos),
    name="photos"
)


@app.get("/api/v1/homes")
def homes(
    area: str | None = None,
    max_price: float | None = None
):
    rows = run(
        """
        SELECT
            id,
            source,
            source_url,
            area,
            sub_city,
            property_type,
            bedrooms,
            size_m2,
            floor,
            photo_url,
            price_amount,
            currency,
            price_period,
            posted_at,
            captured_at,
            eligible,
            match_reason,
            advert_count
        FROM property_listings
        WHERE currency = 'ETB'
          AND (
              CAST(:area AS text) IS NULL
              OR LOWER(area) = LOWER(CAST(:area AS text))
          )
          AND (
              CAST(:max AS numeric) IS NULL
              OR price_amount <= CAST(:max AS numeric)
          )
        ORDER BY posted_at DESC NULLS LAST,
                 captured_at DESC NULLS LAST
        """,
        {"area": area, "max": max_price}
    )

    return {"listings": merge(rows)}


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
        houses = merge(run("SELECT * FROM property_listings WHERE currency = 'ETB' AND eligible IS NOT FALSE"))
        keys = {(h["area"], h["bedrooms"], h["property_type"]) for h in houses}
        facts = []
        for area, beds, kind in sorted(keys, key=str):
            s = summary(area, beds, "ETB", kind)
            price = f"typical ETB {s['median']:,.0f}" if s["median"] else "not enough data for a typical rent"
            facts.append(f"{area}, {beds} bedroom {kind}: {s['count']} different houses, {price}")
        reply = ask_gemini(
            "Verified data (repeated adverts counted once). Use only this for prices, "
            "and say how many houses each figure is based on.\n"
            + "\n".join(facts) + "\n\nQuestion: " + request.message
        )
        return {"reply": reply}

    except Exception as error:
        print("GEMINI CHAT ERROR:", repr(error))

        raise HTTPException(
            status_code=503,
            detail="AI assistant is temporarily unavailable. Check the backend terminal."
        )
