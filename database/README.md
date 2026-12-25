# Mircha Bete database and API

PostgreSQL stores original adverts and their assigned property groups. FastAPI reads the grouped views for listings, rent comparisons, areas and trends.

## Included data

The supplied files yielded 431 records with usable advert links. These represent 412 distinct links and 411 estimated property groups. The snapshot contains 323 eligible groups, of which 316 have the fields required for comparisons. These are estimates, not confirmed unique buildings.

The additional file contained 37 records without an advert link. They were excluded because their original sources cannot be checked. The earlier team_listings.json contained 100 records pointing to only four channel or site homepages, so those were also excluded from property calculations. No phone fields or raw advert descriptions were imported.

The original input files were not independently verified against live websites. See data/grouping-report.json for the counts and the example group.

## How grouping works

Identical source URLs are stored once. Repeated input rows are counted in input_count. Separate links are grouped when the normalized area, property type, bedroom count and currency match, both prices and sizes are known, the prices differ by at most 6%, and sizes differ by at most 6% or 3 square metres, whichever is larger. Known floors must agree. Every member must match every other member, which avoids chains of weak matches. Missing sizes prevent automatic grouping across different links.

These are possible matches. Similar units in the same building can be incorrectly grouped, and repeats with missing details can be missed. Review the example and other groups before treating them as confirmed. All original links remain in adverts. To review a group, inspect its adverts and assign an advert to a new or existing properties.id when appropriate. The views immediately reflect the assignment. Keep match_reason updated during review.

property_listings chooses one eligible, most recently captured advert per group, with a stable ID tie-breaker. Comparable_properties filters for eligible monthly prices with the necessary fields. Benchmarks, quartiles, classifications and trends use that view, so each property group contributes one price. A minimum of five groups is required. Currencies are kept separate. Trend dates use posted_at when present and captured_at otherwise.

## Run locally

Start PostgreSQL 16 with Docker Compose from this folder

    docker compose up -d

The initialization scripts run only on a new volume. If you already have PostgreSQL or Neon, create a fresh database and apply schema.sql followed by seed.sql using your SQL client. Do not run these scripts against an unrelated existing database.

Set DATABASE_URL to your database connection URL. For the included local Compose database, use postgresql://mircha:mircha_local@localhost:5432/mircha_bete

Install Python dependencies and start the API from this folder

    python -m pip install -r requirements.txt
    python -m uvicorn app.main:app --reload --port 8000

Open http://localhost:8000/docs for API documentation. The frontend runs separately. Set MIRCHA_API_TARGET in the frontend environment if the API is on another address.

## Checks and rebuilding

    node --test tests/grouping.test.mjs
    node build.mjs

The build command regenerates seed.sql from data/adverts.json. It is intended for a fresh database. Reapplying the seed does not update existing rows. For new records, review and assign property groups before adding them to an existing database. The API does not automatically regroup new records.

For integration tests, use a disposable seeded PostgreSQL database, set DATABASE_URL and install requirements-dev.txt

    python -m unittest discover -s tests -p "test_*.py"

The API supports grouped homes, source links, stats, benchmarks, areas and trends. The homepage shows ETB listings. The rent checker and area comparisons support ETB and USD separately.

## Verification

Three grouping tests and four FastAPI integration tests passed against a local PostgreSQL instance. The integration tests checked group counts, retained links, benchmark medians and insufficient-data responses. The supplied seed loaded successfully. No existing cloud database was changed.
