# Mircha Bete database and API

PostgreSQL is the system of record. The JSON files are de-identified seed snapshots, and the CSV is for review. The API reads PostgreSQL tables and views through SQLAlchemy.

## Start with Docker

From this folder, run

~~~sh
docker compose up --build
~~~

The API is available at http://localhost:8000/docs. PostgreSQL data persists in the named volume. The included credentials are for local development only. Set private credentials and restrict network access before deploying.

## Restore the database dump instead

Create an empty PostgreSQL database, then run

~~~sh
psql -d mircha_bete -v ON_ERROR_STOP=1 -f Mircha_Bete_PostgreSQL.sql
~~~

The dump includes the schema, data, views, indexes and Alembic version. It was restored into a second PostgreSQL 16 database during validation. Run the API with DATABASE_URL pointing at that database.

## Run without Docker

~~~sh
python -m venv .venv
# Activate the virtual environment for your operating system.
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
~~~

Set DATABASE_URL to your PostgreSQL connection URL before running these commands. The local default is documented in app/database.py. Use an empty database for the initial migration. The seed can be imported repeatedly without duplicating rows.

## Dataset coverage

See data/validation_summary.json and data/listings.csv for the exact snapshot.

- Ethiopia Property Centre supplied 112 listings from public rental pages 40–45. Prices were kept in the source currency, USD.
- BetDelala supplied 6 listings after conservative URL privacy filtering.
- KirayAddis supplied 3 indexed public listing records. They are marked for review because the site requires JavaScript to render its listings.
- The public YourDelala Telegram preview supplied 39 rental posts. Their fields are incomplete, so they remain under review. None currently qualifies for a benchmark.

There are 160 stored listings, 56 comparable listings after duplicate-candidate exclusion, and 3 supported segments. The supported segments are Bole houses with 3, 4 or 5 bedrooms in USD. ETB and Telegram coverage still need more verified records. No currency conversion is applied. The sample is not representative of all Addis Ababa rents.

Prices are advertised asking prices. Unknown posting dates remain null. Capture dates record when the source or search index was consulted. A minimum of five comparable listings is required for an answer. Candidate duplicates are excluded pending review. The dataset contains no seller-name, phone, handle or raw-description fields. Public source links may lead to pages that display contact information.

## API

Examples

~~~text
GET /api/v1/benchmarks?area=Bole&bedrooms=3&property_type=house&currency=USD&asking_price=3000
GET /api/v1/areas?bedrooms=3&property_type=house&currency=USD
GET /api/v1/trends?area=Bole&bedrooms=3&property_type=house&currency=USD&start=2026-01-01&split=2026-07-01&end=2027-01-01
GET /api/v1/listings?currency=USD
GET /api/v1/sources/status
~~~

Trends require five listings in each period. End dates are exclusive. Date filters use the posting date when known, otherwise the capture date. An insufficient-data response is expected when history is sparse.

The TypeScript client in client/mircha-api.ts is ready to copy into the React app. The existing Stitch frontend still uses its preview data until its controls are wired to the API. Set VITE_API_BASE_URL to the API base and CORS_ORIGINS on the backend to the frontend origin.

## Collection and review

The source URLs are recorded per listing. Review source terms and robots guidance before refreshing. The collector uses public pages and the public Telegram web preview, with delays between requests. It does not access private channels or bypass sign-in.

~~~sh
python -m app.collect
~~~

New de-identified results go to data/incoming without replacing the frozen seed. KirayAddis requires a separate review of public indexed listing pages. Review new records, resolve duplicate candidates in duplicate_decisions, and explicitly update the seed snapshot before importing it. The current seed is data/seed_records.json. Run python -m app.build_seed to regenerate db/seed.sql and the review CSV.

Price calculations use PostgreSQL percentiles. The database keeps observations separate from listings and retains capture timestamps. No raw advert text is persisted.
