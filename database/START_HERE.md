# Mircha Bete database

## 1. Collect the real adverts (do this once, needs internet)
    pip install -r requirements.txt
    python -m app.collect_real
It saves each advert's own link, date and photo, then writes db/seed_real.sql and photos/.

## 2. Start the database and API (needs Docker)
    docker compose up --build
Open http://localhost:8000/docs

## For the frontend
    GET /api/v1/homes?area=Ayat&max_price=50000
Photo address: http://localhost:8000/ + photo_url

## Before the demo
- Open a few links and compare price and bedrooms with the advert.
- Delete photos that show phone numbers or names.
- Mircha_Bete_PostgreSQL.sql is the older 260-record backup, without the new adverts.
- Collecting 50 or more adverts retires the 100 records that had no real advert link.
