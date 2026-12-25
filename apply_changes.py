"""Run once from the main project folder: python apply_changes.py"""
import re
from pathlib import Path

MAIN = Path("database/app/main.py")
LIVE = Path("frontend/src/live.js")
DEDUPE = Path("database/app/dedupe.py")

DEDUPE_CODE = '''# One house counts once, however many times it was advertised.
from statistics import median


def close(a, b, tol):
    if a is None or b is None:
        return False
    a, b = float(a), float(b)
    return abs(a - b) <= tol * max(a, b)


def same_house(a, b):
    for key in ("area", "bedrooms", "property_type", "currency", "price_period"):
        if a.get(key) != b.get(key):
            return False
    if None not in (a.get("floor"), b.get("floor")) and a["floor"] != b["floor"]:
        return False
    sizes = (a.get("size_m2"), b.get("size_m2"))
    if None not in sizes and not close(*sizes, 0.05):
        return False
    if a.get("photo_url") and a.get("photo_url") == b.get("photo_url"):
        return close(a["price_amount"], b["price_amount"], 0.10)
    return close(*sizes, 0.05) and close(a["price_amount"], b["price_amount"], 0.05)


def merge(rows):
    groups = []
    for row in sorted(rows, key=lambda r: str(r["id"])):
        for group in groups:
            if same_house(group[0], row):
                group.append(row)
                break
        else:
            groups.append([row])

    houses = []
    for group in groups:
        house = dict(group[0])
        house["price_amount"] = median(float(r["price_amount"]) for r in group)
        house["advert_count"] = sum(r.get("advert_count") or 1 for r in group)
        house["source_urls"] = list(dict.fromkeys(r["source_url"] for r in group))
        house["photo_url"] = next((r["photo_url"] for r in group if r.get("photo_url")), None)
        houses.append(house)
    return houses
'''

SUMMARY_CODE = '''def summary(area, bedrooms, currency, property_type=None, start=None, end=None):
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


'''

CHAT_CODE = '''houses = merge(run("SELECT * FROM property_listings WHERE currency = 'ETB' AND eligible IS NOT FALSE"))
        keys = {(h["area"], h["bedrooms"], h["property_type"]) for h in houses}
        facts = []
        for area, beds, kind in sorted(keys, key=str):
            s = summary(area, beds, "ETB", kind)
            price = f"typical ETB {s['median']:,.0f}" if s["median"] else "not enough data for a typical rent"
            facts.append(f"{area}, {beds} bedroom {kind}: {s['count']} different houses, {price}")
        reply = ask_gemini(
            "Verified data (repeated adverts counted once). Use only this for prices, "
            "and say how many houses each figure is based on.\\n"
            + "\\n".join(facts) + "\\n\\nQuestion: " + request.message
        )'''


def swap(code, pattern, new, label):
    code, n = re.subn(pattern, lambda m: new, code, count=1, flags=re.S)
    if n != 1:
        raise SystemExit(f"Stopped, nothing changed. Could not find: {label}")
    return code


main = MAIN.read_text(encoding="utf-8")
live = LIVE.read_text(encoding="utf-8")
if "from .dedupe import merge" in main or "source_urls" in live:
    raise SystemExit("Some changes are already there. Nothing changed. Send this message to Claude.")

main = swap(main, r"from \.database import engine",
            "from .database import engine\nfrom statistics import quantiles\nfrom .dedupe import merge", "imports")
main = swap(main, r'def summary\(.*?(?=@app\.get\("/health"\))', SUMMARY_CODE, "summary function")
main = swap(main, r"[ \t]*LIMIT 500[ \t]*\n", "", "LIMIT 500")
main = swap(main, r'return \{"listings": rows\}', 'return {"listings": merge(rows)}', "homes result")
main = swap(main, r'return \{"listings": run\(query, params\)\}',
            'return {"listings": merge(run(query, params))}', "listings result")
main = swap(main, r"reply = ask_gemini\(request\.message\)", CHAT_CODE, "chat line")

live = swap(live, r"homes\.filter\(h => h\.area === area &&",
            "homes.filter(h => h.eligible !== false && h.area === area &&", "area filter")
live = swap(live, r"similar adverts`", "different houses`", "range text")
live = swap(live, r"desc: `.*?`,\s*img: h\.photo_url",
            "desc: `${h.advert_count > 1 ? `${h.advert_count} similar adverts found. ` : ''}"
            "${h.source_urls.map((u, n) => `<a href=\"${u}\" target=\"_blank\" rel=\"noopener\">Original advert ${n + 1}</a>`).join(' · ')}`, img: h.photo_url",
            "card description")
live = swap(live, r"text\('hdr-preview-pill'.*?\n\s*text\('preview-banner-text'.*?\n",
            "const total = homes.reduce((n, h) => n + h.advert_count, 0);\n"
            "  text('hdr-preview-pill', `${homes.length} different houses`);\n"
            "  text('preview-banner-text', `We collected ${total} adverts; after removing repeats we have ${homes.length} different houses`);\n",
            "header text")

DEDUPE.write_text(DEDUPE_CODE, encoding="utf-8")
MAIN.write_text(main, encoding="utf-8")
LIVE.write_text(live, encoding="utf-8")
print("Done: repeated adverts now count once, and the AI receives your data.")
