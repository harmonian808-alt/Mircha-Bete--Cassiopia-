# The same house advertised many times is shown and counted once.
from statistics import median

SAME = ("area", "bedrooms", "property_type", "price_amount",
        "currency", "price_period", "size_m2", "floor")


def merge(rows):
    groups = {}
    for row in rows:
        if row.get("price_amount") is None:
            continue
        key = tuple(row.get(field) for field in SAME)
        groups.setdefault(key, []).append(row)

    houses = []
    for group in groups.values():
        house = dict(group[0])
        house["price_amount"] = median(float(r["price_amount"]) for r in group)
        house["advert_count"] = sum(r.get("advert_count") or 1 for r in group)
        house["source_urls"] = list(dict.fromkeys(r["source_url"] for r in group))
        house["photo_url"] = next((r["photo_url"] for r in group if r.get("photo_url")), None)
        houses.append(house)
    return houses