"""Collect real rental adverts (own link, date, photo) and write db/seed_real.sql.
Run from the database folder:  python -m app.collect_real
Only public pages. Names, phone numbers and advert text are never saved."""
import json, re, time
from datetime import datetime, timezone
import requests
from bs4 import BeautifulSoup
from .build_seed import insert, uid
from .collect import ROOT

CHANNELS = {"betdelalarent": "Bet Delala Rent", "YourDelala_Property": "YourDelala Property",
            "digitalmarker": "digitalmarker"}
PAGES = 15
AREAS = {"Ayat": ["ayat","አያት"], "Bole Bulbula": ["bole bulbula","ቡልቡላ"], "Summit": ["summit","ሰሚት"],
 "CMC": ["cmc","ሲኤምሲ"], "Figa": ["figa","ፊጋ"], "Lemi Kura": ["lemi kura","lemikura","ለሚ ኩራ"],
 "Jemo": ["jemo","ጀሞ"], "Lafto": ["lafto","ላፍቶ"], "Lebu": ["lebu","ለቡ"], "Gerji": ["gerji","ገርጂ"],
 "Megenagna": ["megenagna","መገናኛ"], "Sarbet": ["sarbet","ሳርቤት"], "Kazanchis": ["kazanchis","ካዛንቺስ"],
 "Koye Fiche": ["koye","ኮዬ"], "Meskel Flower": ["meskel flower"], "Gurd Shola": ["gurd shola","ጉርድ ሾላ"],
 "Bole": ["bole","ቦሌ"]}  # "Bole" stays last so specific places win
session = requests.Session()
session.headers["User-Agent"] = "Mozilla/5.0"

def get(url):
    time.sleep(1)
    r = session.get(url, timeout=30); r.raise_for_status()
    return r

def number(pattern, text):
    m = re.search(pattern, text, re.I)
    return int(next(g for g in m.groups() if g)) if m else None

def price_of(text):
    if re.search(r"\$|usd", text, re.I): return None
    unit = r"(k\b|ሺ|million|ሚሊ)?"
    for pattern in (rf"(\d[\d,.]*)\s*{unit}\s*(?:birr|etb|ብር)",
                    rf"(?:price|ዋጋ|ኪራይ|rent)\D{{0,15}}?(\d[\d,.]*)\s*{unit}"):
        for m in re.finditer(pattern, text, re.I):
            try: value = float(m[1].replace(",", "").strip("."))
            except ValueError: continue
            u = (m[2] or "").lower()
            value *= 1000 if u in ("k", "ሺ") else 1_000_000 if u else 1
            if 3000 <= value <= 500000: return int(value)
    return None

def parse(text):
    """Return fields for a rental advert, or None."""
    low = text.lower()
    if not re.search(r"rent|ኪራይ|የሚከራይ", low) or re.search(r"for sale|ሽያጭ|የሚሸጥ", low): return None
    area = next((a for a, names in AREAS.items() if any(n in low for n in names)), None)
    price = price_of(text)
    if not area or not price: return None
    return dict(area=area, price=price,
        beds=number(r"(\d+)\s*-?\s*(?:bed|br\b|መኝታ)|(?:ባለ|bedrooms?\s*[:=-])\s*(\d+)", text),
        baths=number(r"(\d+)\s*-?\s*(?:bath|መታጠቢያ|ሻወር)|bathrooms?\s*[:=-]\s*(\d+)", text),
        size=number(r"(\d{2,4})\s*(?:sqm|m2|m²|ካሬ|square)", text),
        type="house" if re.search(r"villa|ቪላ|ground.floor|g\+\d house", low) else "apartment")

def telegram():
    for channel in CHANNELS:
        before, found = None, 0
        for _ in range(PAGES):
            try: page = BeautifulSoup(get(f"https://t.me/s/{channel}" + (f"?before={before}" if before else "")).text, "html.parser")
            except Exception as e: print(channel, "failed:", e); break
            posts = page.select("[data-post]")
            if not posts: break
            for post in posts:
                body, stamp = post.select_one(".tgme_widget_message_text"), post.select_one("time[datetime]")
                if not body: continue
                text = body.get_text("\n")
                pic = post.select_one(".tgme_widget_message_photo_wrap")
                pic = re.search(r"url\('([^']+)'\)", pic.get("style", "")) if pic else None
                base = dict(posted=stamp["datetime"] if stamp else None, photo=pic[1] if pic else None)
                site = re.search(r"https://betdelala\.com/property/[^\s\"'<]+", str(body))
                row = parse(text)
                if row:
                    found += 1
                    yield dict(row, source=channel, url=f"https://t.me/{post['data-post']}", **base)
                if site:  # the same home on the website: kept, then counted once
                    web = website(site[0], base["posted"])
                    if web: yield web
            ids = [int(p["data-post"].split("/")[1]) for p in posts]
            if min(ids) <= 1 or min(ids) == before: break
            before = min(ids)
        print(channel, found, "rental adverts")

def website(url, posted=None):
    try: page = BeautifulSoup(get(url).text, "html.parser")
    except Exception as e: print("website failed:", e); return None
    meta = lambda k: (page.find("meta", property=k) or {}).get("content", "")
    row = parse(meta("og:title") + "\n" + meta("og:description")) or parse(page.get_text(" ")[:3000])
    return dict(row, source="betdelala", url=url, posted=posted, photo=meta("og:image") or None) if row else None

def save(rows):
    rows = list({r["url"]: r for r in rows}.values())
    print("Collected", len(rows), "adverts")
    if not rows: return print("Nothing collected, database files unchanged.")
    (ROOT / "photos").mkdir(exist_ok=True)
    now = datetime.now(timezone.utc).isoformat()
    out = [f"ALTER TABLE listings ADD COLUMN IF NOT EXISTS {c};\n" for c in ("bathrooms smallint","description text","photo_url text")]
    homes = {"betdelala": ("BetDelala","https://betdelala.com/","website"),
             **{c: (n, f"https://t.me/{c}", "telegram") for c, n in CHANNELS.items()}}
    for code, info in homes.items():
        out.append(insert("sources", ["code","name","homepage","kind"], [code, *info]))
        out.append(insert("dataset_snapshots", ["id","source_code","captured_at","version","status"],
                          [uid(now+code), code, now, f"real-{now}-{code}", "collected"]))
    seen = {}
    for r in rows:
        ident, photo = uid(r["url"]), None
        if r["photo"]:
            try:
                name = f"photos/{ident}.jpg"
                (ROOT / name).write_bytes(get(r["photo"]).content); photo = name
            except Exception as e: print("photo failed:", e)
        about = f"{r['beds'] or '?'}-bedroom {r['type']} for rent in {r['area']}"
        out.append(insert("areas", ["name"], [r["area"]]))
        for alias in [r["area"], *AREAS[r["area"]]]:
            out.append(insert("area_aliases", ["alias","area"], [alias, r["area"]]))
        out.append(insert("listings", ["id","source_code","source_url","area","property_type","bedrooms","size_m2",
            "posted_at","confidence","verification_method","review_status","bathrooms","description","photo_url"],
            [ident, r["source"], r["url"], r["area"], r["type"], r["beds"] if (r["beds"] or 0) <= 10 else None, r["size"],
             r["posted"], 0.7, "public_html", "eligible" if r["beds"] else "review", r["baths"], about, photo]))
        out.append(insert("listing_observations", ["listing_id","snapshot_id","price_amount","currency","price_period"],
                          [ident, uid(now+r["source"]), r["price"], "ETB", "monthly"]))
        key = (r["area"], r["type"], r["beds"], r["price"], r["size"])
        if r["beds"] and key in seen and seen[key] != ident:
            out.append(insert("duplicate_decisions", ["candidate_id","canonical_id","decision","reason"],
                              [ident, seen[key], "candidate", "matching_attributes"]))
        else: seen[key] = ident
    if len(rows) >= 50:  # retire the old records that have no real advert link
        out.append("UPDATE listings SET review_status = 'excluded' WHERE source_url LIKE '%#team-%';\n")
    (ROOT / "db/seed_real.sql").write_text("".join(out), encoding="utf-8")
    print("Wrote db/seed_real.sql. Now load it: python -m app.seed (or docker compose up --build)")

if __name__ == "__main__":
    save(telegram())
