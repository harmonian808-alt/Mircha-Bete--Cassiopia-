"""Turn data/team_listings.json into db/seed_team.sql."""
import json, re, uuid
from collections import Counter
from .build_seed import insert, uid
from .collect import ROOT

CAPTURED = "2026-12-24T00:00:00+00:00"
SOURCES = {"Kiray": ("kiray", "Kiray", "https://kiray.et/", "website"),
  "Telegram: ADDIS HOMES": ("addishomes", "ADDIS HOMES", "https://t.me/addishomeset", "telegram"),
  "Telegram: KirayAddis": ("kirayaddis_tg", "KirayAddis Telegram", "https://t.me/KirayAddisApp", "telegram"),
  "BetDelala": ("betdelala", "BetDelala", "https://betdelala.com/", "website")}
AREAS = {"Ayat 49": "Ayat", "Hayat": "Ayat", "Figa Mebrat": "Figa", "Jemo 1": "Jemo",
  "Summit 20 Meter": "Summit", "Summit Feyel Bet": "Summit", "Semit CMC": "CMC",
  "CMC Tsehay Real Estate": "CMC", "Lemikura": "Lemi Kura", "Akaki Kality": "Akaki"}
AREAS.pop("Hayat")
TYPES = {"Apartment": "apartment", "Condominium": "apartment", "Studio": "apartment",
  "House": "house", "Ground-floor house": "house"}

def main():
    ads = json.loads((ROOT / "data/team_listings.json").read_text(encoding="utf-8"))
    out = ["ALTER TABLE listings ADD COLUMN IF NOT EXISTS bathrooms smallint;\n",
           "ALTER TABLE listings ADD COLUMN IF NOT EXISTS description text;\n",
           "ALTER TABLE listings ADD COLUMN IF NOT EXISTS photo_url text;\n"]
    for code, name, home, kind in SOURCES.values():
        out.append(insert("sources", ["code","name","homepage","kind"], [code,name,home,kind]))
        out.append(insert("dataset_snapshots", ["id","source_code","captured_at","version","status"],
                          [uid("team-snap-"+code), code, CAPTURED, "team-2026-12-24-"+code, "collected"]))
    seen, counts = {}, Counter()
    for n, a in enumerate(ads, 1):
        code = SOURCES[a["source"]][0]
        area = AREAS.get(a["area"], a["area"])
        out.append(insert("areas", ["name"], [area]))
        for alias in {area, a["area"]}:
            out.append(insert("area_aliases", ["alias","area"], [alias, area]))
        typ, beds, price = TYPES.get(a["type"]), a.get("beds"), a["price"]
        # Very low or very high rents need a human check before they count.
        ok = typ is not None and beds is not None and beds <= 10 and 5000 <= price <= 300000
        url = a["link"].split("#")[0] + f"#team-{n}"
        ident = uid(url)
        about = a.get("about")
        if about: about = re.sub(r"(\+?251|0)[79]\d{8}", "", about).replace(";", ",")
        status = "eligible" if ok else "review"
        out.append(insert("listings", ["id","source_code","source_url","area","original_area","property_type",
            "bedrooms","size_m2","posted_at","confidence","verification_method","review_status",
            "bathrooms","description"],
            [ident,code,url,area,a["area"],typ,beds,a.get("size"),None,0.7,"manual",status,a.get("baths"),about]))
        out.append(insert("listing_observations", ["listing_id","snapshot_id","price_amount","currency","price_period"],
            [ident, uid("team-snap-"+code), price, a["currency"], "monthly"]))
        counts[status] += 1
        key = (area, typ, beds, price, a.get("size"), about)
        if ok and key in seen:
            out.append(insert("duplicate_decisions", ["candidate_id","canonical_id","decision","reason"],
                              [ident, seen[key], "candidate", "matching_attributes"]))
            counts["duplicate"] += 1
        else:
            seen[key] = ident
    (ROOT / "db/seed_team.sql").write_text("".join(out), encoding="utf-8")
    print(len(ads), dict(counts))

if __name__ == "__main__":
    main()
