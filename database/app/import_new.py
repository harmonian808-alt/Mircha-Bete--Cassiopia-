"""Add data/new_listings.json to the database, then fetch missing photos.
Run from the database folder:  python -m app.import_new
Safe to run again. Existing photos are never overwritten."""
import hashlib, json, time
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup
from sqlalchemy import text
from .build_seed import uid
from .collect import ROOT
from .database import engine

SOURCES = {"Jiji": ("jiji", "https://jiji.com.et/"), "Lembosa": ("lembosa", "https://lembosa.com/"),
           "BetDelala": ("betdelala", "https://betdelala.com/"),
           "Ethiopia Property Centre": ("epc_etb", "https://ethiopiapropertycentre.com/")}

def load(db):
    run = lambda sql, **p: db.execute(text(sql), p)
    ads = json.loads((ROOT / "data/new_listings.json").read_text(encoding="utf-8"))
    for name, (code, home) in SOURCES.items():
        run("INSERT INTO sources (code,name,homepage,kind) VALUES (:c,:n,:h,'website') ON CONFLICT DO NOTHING", c=code, n=name, h=home)
        run("""INSERT INTO dataset_snapshots (id,source_code,captured_at,version,status)
               VALUES (:i,:c,'2026-12-25T00:00:00+00:00',:v,'collected') ON CONFLICT DO NOTHING""",
            i=uid("new-" + code), c=code, v="new-2026-12-25-" + code)
    added = skipped = repeats = 0
    for a in ads:
        url, area = a["advert_link"], a["neighbourhood"] or a["sub_city"]
        if run("SELECT 1 FROM listings WHERE source_url = :u", u=url).first():
            skipped += 1
            continue
        code, ident = SOURCES[a["source"]][0], uid(url)
        price, beds, size, kind = a["monthly_price"], a["bedrooms"], a["size_sqm"], a["property_type"]
        same = run("""SELECT c.id FROM comparable_listings c WHERE c.area = :a AND c.property_type = :t
                      AND c.bedrooms = :b AND c.price_amount = :p AND c.currency = 'ETB'
                      AND c.size_m2 IS NOT DISTINCT FROM CAST(:s AS numeric) LIMIT 1""",
                   a=area, t=kind, b=beds, p=price, s=size).first()
        run("INSERT INTO areas (name) VALUES (:a) ON CONFLICT DO NOTHING", a=area)
        run("INSERT INTO area_aliases (alias,area) VALUES (:a,:a) ON CONFLICT DO NOTHING", a=area)
        run("""INSERT INTO listings (id,source_code,source_url,area,property_type,bedrooms,size_m2,
               confidence,verification_method,review_status,description)
               VALUES (:i,:c,:u,:a,:t,:b,:s,0.7,'manual',:r,:d)""",
            i=ident, c=code, u=url, a=area, t=kind, b=beds, s=size, d=f"{beds}-bedroom {kind} for rent in {area}",
            r="eligible" if 5000 <= price <= 300000 else "review")
        run("""INSERT INTO listing_observations (listing_id,snapshot_id,price_amount,currency,price_period)
               VALUES (:i,:n,:p,'ETB','monthly')""", i=ident, n=uid("new-" + code), p=price)
        if same:
            run("""INSERT INTO duplicate_decisions (candidate_id,canonical_id,decision,reason)
                   VALUES (:i,:o,'candidate','matching_attributes')""", i=ident, o=same[0])
            repeats += 1
        else:
            added += 1
    print(f"New homes: {added} | repeats of a home: {repeats} | link already there: {skipped}")

def photos():
    with engine.connect() as db:
        rows = db.execute(text("""SELECT c.id, c.source_url FROM comparable_listings c
            JOIN listings l ON l.id = c.id WHERE l.photo_url IS NULL AND c.currency = 'ETB'""")).all()
    web = requests.Session()
    web.headers["User-Agent"] = "Mozilla/5.0"
    found, seen, problems = {}, {}, {}
    for ident, url in rows:
        if not url or "jiji.com" in url:
            problems["skipped (no link or Jiji)"] = problems.get("skipped (no link or Jiji)", 0) + 1
            continue
        try:
            time.sleep(1)
            r = web.get(url, timeout=20); r.raise_for_status()
            tag = BeautifulSoup(r.text, "html.parser").find("meta", property="og:image")
            if not tag:
                raise ValueError("page has no photo tag")
            img = web.get(urljoin(url, tag["content"]), timeout=20); img.raise_for_status()
            if not img.headers.get("content-type", "").startswith("image/"):
                raise ValueError("link is not an image")
            digest = hashlib.sha1(img.content).hexdigest()
            seen.setdefault(digest, []).append(ident)
            found[ident] = (digest, img.content)
        except Exception as e:
            why = str(e)[:40]
            problems[why] = problems.get(why, 0) + 1
    (ROOT / "photos").mkdir(exist_ok=True)
    saved = 0
    with engine.begin() as db:
        for ident, (digest, data) in found.items():
            if len(seen[digest]) > 2:  # the same picture on many adverts is a logo
                problems["logo, not a house"] = problems.get("logo, not a house", 0) + 1
                continue
            (ROOT / f"photos/{ident}.jpg").write_bytes(data)
            db.execute(text("UPDATE listings SET photo_url = :p WHERE id = :i"), {"p": f"photos/{ident}.jpg", "i": ident})
            saved += 1
    print(f"Homes without a photo: {len(rows)} | photos added: {saved}")
    for why, n in problems.items():
        print("  ", n, "-", why)

if __name__ == "__main__":
    with engine.begin() as db:
        load(db)
    photos()
