"""Build reproducible PostgreSQL seed SQL and a review CSV from de-identified records."""
import csv, json, math, re, uuid
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit
from .collect import ALIASES, ROOT, safe_slug

SOURCES = [
    ("kirayaddis", "KirayAddis", "https://kirayaddis.com/", "website"),
    ("epc", "Ethiopia Property Centre", "https://ethiopiapropertycentre.com/", "website"),
    ("yourdelala", "YourDelala Property", "https://t.me/YourDelala_Property", "telegram"),
    ("betdelala", "BetDelala", "https://betdelala.com/", "website"),
]
HOSTS = {"kirayaddis": "kirayaddis.com", "epc": "ethiopiapropertycentre.com",
         "yourdelala": "t.me", "betdelala": "betdelala.com"}
FIELDS = ["source", "source_url", "area", "original_area", "property_type", "bedrooms",
          "size_m2", "posted_at", "captured_at", "price_amount", "currency", "price_period",
          "confidence", "verification_method", "review_status"]

def uid(value):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "mircha-bete:" + value))
def quote(value):
    if value is None: return "NULL"
    if isinstance(value, (int, float)):
        if not math.isfinite(value): raise ValueError("Non-finite number")
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"
def insert(table, columns, values, conflict="DO NOTHING"):
    return ("INSERT INTO " + table + " (" + ", ".join(columns) + ") VALUES (" +
            ", ".join(quote(v) for v in values) + ") ON CONFLICT " + conflict + ";\n")

def load_rows():
    rows = []
    names = ["seed_records.json"] if (ROOT / "data/seed_records.json").exists() else ["collected.json", "epc_adjacent.json"]
    for name in names:
        path = ROOT / "data" / name
        if path.exists(): rows.extend(json.loads(path.read_text(encoding="utf8")))
    clean = {}
    for r in rows:
        source, url = r["source"], r["source_url"]
        u = urlsplit(url)
        if source not in HOSTS or u.scheme != "https" or u.netloc != HOSTS[source]:
            continue
        if source != "yourdelala" and not safe_slug(u.path):
            continue
        if "@" in u.path or "%40" in u.path.lower() or ";" in u.path or re.search(r"(?:\d[\s._-]*){9,}", u.path):
            continue
        row = {k: r.get(k) for k in FIELDS}
        row["price_amount"] = r.get("monthly_price", r.get("price_amount"))
        row["price_period"] = r.get("price_period", "monthly")
        row["verification_method"] = r.get("verification_method", "search_index")
        row["review_status"] = r.get("review_status", "review")
        row["original_area"] = r.get("original_area") if r["source"] == "epc" else None
        if row["area"] not in ALIASES:
            row["area"] = None
            if row["review_status"] == "eligible": row["review_status"] = "review"
        clean[url] = row
    return list(clean.values())

def main():
    rows = load_rows()
    lines = ["-- Mircha Bete de-identified seed data.\n"]
    for source in SOURCES:
        lines.append(insert("sources", ["code","name","homepage","kind"], source))
    for area, aliases in ALIASES.items():
        lines.append(insert("areas", ["name"], [area]))
        for alias in dict.fromkeys([area] + aliases):
            lines.append(insert("area_aliases", ["alias","area"], [alias,area]))
    snapshots = set()
    for r in rows:
        snap = uid(r["source"] + ":" + r["captured_at"])
        version = r["source"] + "-" + r["captured_at"]
        if snap not in snapshots:
            lines.append(insert("dataset_snapshots", ["id","source_code","captured_at","version","status"],
                                [snap,r["source"],r["captured_at"],version,"collected"]))
            snapshots.add(snap)
        ident = uid(r["source_url"])
        lines.append(insert("listings", ["id","source_code","source_url","area","original_area",
            "property_type","bedrooms","size_m2","posted_at","confidence","verification_method","review_status"],
            [ident,r["source"],r["source_url"],r["area"],r["original_area"],r["property_type"],
             r["bedrooms"],r["size_m2"],r["posted_at"],r["confidence"],r["verification_method"],r["review_status"]]))
        lines.append(insert("listing_observations", ["listing_id","snapshot_id","price_amount","currency","price_period"],
                            [ident,snap,r["price_amount"],r["currency"],r["price_period"]]))
    groups = defaultdict(list)
    for r in rows:
        if r["review_status"] == "eligible":
            key = tuple(r[k] for k in ("area","property_type","bedrooms","currency","price_amount"))
            if all(x is not None for x in key): groups[key].append(r)
    for group in groups.values():
        if len(group) < 2: continue
        group.sort(key=lambda x: x["source_url"])
        canonical = uid(group[0]["source_url"])
        for other in group[1:]:
            lines.append(insert("duplicate_decisions", ["candidate_id","canonical_id","decision","reason"],
                                [uid(other["source_url"]),canonical,"candidate","matching_attributes"]))
    (ROOT / "db/seed.sql").write_text("".join(lines), encoding="utf8")
    with (ROOT / "data/listings.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader(); writer.writerows(rows)
    print("Seeded", len(rows), "de-identified listings")

if __name__ == "__main__": main()
