"""Collect a bounded set of public pages. Raw text is never written to disk."""
from __future__ import annotations
from collections import Counter
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit, unquote
from urllib.request import Request, urlopen
import json, re, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALIASES = {
    "Bole": ["Bole", "ቦሌ"], "Ayat": ["Ayat", "አያት"],
    "CMC": ["CMC", "ሲኤምሲ"], "Kazanchis": ["Kazanchis", "Kazan­chis", "ካዛንቺስ"],
    "Sarbet": ["Sarbet", "Saar Bet", "ሳርቤት"], "Akaki": ["Akaki", "አቃቂ"],
    "Jemo": ["Jemo", "ጀሞ"], "Lafto": ["Lafto", "ላፍቶ"],
    "Kera": ["Kera", "ቄራ"], "Meskelflower": ["Meskelflower", "Meskel Flower"],
    "Megenagna": ["Megenagna", "መገናኛ"], "Gerji": ["Gerji", "ገርጂ"],
    "Summit": ["Summit"], "Lebu": ["Lebu", "ለቡ"],
    "Kirkos": ["Kirkos", "ቂርቆስ"], "4 Kilo": ["4 kilo", "4 ኪሎ"],
    "Arat Kilo": ["Arat Kilo", "4 Arat Kilo", "አራት ኪሎ"],
    "Piassa": ["Piassa"], "Gurd Shola": ["Gurd Shola"],
    "Hana Mariyam": ["Hana Mariyam", "ሃና ማሪያም"],
}
SAFE_SLUG_WORDS = set("""modern apartment apartments house houses rent rental for in at near around
located spacious furnished unfurnished luxury new compound villa condo condominium condominiums
bed beds bedroom bedrooms bath bathroom bathrooms floor floors size sqm m2 ethiopia addis ababa
property properties real estate g plus entire home studio single double class building commercial
office family traditional kitchen parking beautiful large small renovated guest with and the room
rooms available fully clean nice residential suitable main balcony ground high standing only sale
ኮንዶሚኒየም አፓርታማ ቤት ኪራይ የሚከራይ ለኪራይ ስቱዲዮ ባለ መኝታ ዘመናዊ""".split())
for _area, _aliases in ALIASES.items():
    for _alias in [_area] + _aliases:
        SAFE_SLUG_WORDS.update(re.findall(r"\w+", _alias.lower()))

def safe_slug(path):
    slug = unquote(path).rstrip("/").split("/")[-1].lower()
    return all(word.isdigit() or word in SAFE_SLUG_WORDS for word in re.findall(r"\w+", slug))
def area_in(text):
    matches = []
    for area, aliases in ALIASES.items():
        if any(re.search(r"(?<!\w)" + re.escape(a) + r"(?!\w)", text, re.I) for a in aliases):
            matches.append(area)
    return matches[0] if len(matches) == 1 else None

class Node:
    def __init__(self, tag="", attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.parts = tag, dict(attrs), parent, []
    def walk(self):
        yield self
        for part in self.parts:
            if isinstance(part, Node):
                yield from part.walk()
    def text(self):
        if self.tag in ("script", "style", "noscript"):
            return ""
        return " ".join(p.text() if isinstance(p, Node) else p for p in self.parts).strip()
    def cls(self, value):
        return value in self.attrs.get("class", "").split()
    def find(self, tag=None, cls=None):
        return next((n for n in self.walk() if (tag is None or n.tag == tag)
                     and (cls is None or n.cls(cls))), None)
class Tree(HTMLParser):
    def __init__(self):
        super().__init__(); self.root = self.cur = Node()
    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur); self.cur.parts.append(n)
        if tag not in "area base br col embed hr img input link meta param source track wbr".split():
            self.cur = n
    def handle_endtag(self, tag):
        n = self.cur
        while n.parent:
            if n.tag == tag:
                self.cur = n.parent; return
            n = n.parent
    def handle_data(self, data):
        self.cur.parts.append(data)

def fetch(url):
    req = Request(url, headers={"User-Agent": "MirchaBeteResearch/1.0"})
    with urlopen(req, timeout=35) as response:
        return response.read(5_000_000).decode("utf-8", "replace")
def tree(html):
    p = Tree(); p.feed(html); return p.root
def url_safe(url, host):
    p = urlsplit(url)
    if (p.scheme != "https" or p.netloc != host or re.search(r"@|\d{9,}", p.path)
            or not safe_slug(p.path)):
        return None
    return urlunsplit((p.scheme, p.netloc, p.path, "", ""))
def kind(text):
    if re.search(r"\b(apartment|condominium|condo)\b|ኮንዶሚኒየም|አፓርታማ", text, re.I): return "apartment"
    if re.search(r"\b(house|villa)\b|ቪላ", text, re.I): return "house"
    return None
def numeric(text):
    m = re.search(r"(?<!\d)(\d[\d,]*(?:\.\d+)?)(?!\d)", text)
    return float(m.group(1).replace(",", "")) if m else None
def iso_time(value):
    if not value: return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return dt.isoformat() if dt.tzinfo else None
    except ValueError: return None
def record(source, url, area, typ, beds, price, currency, captured, posted=None,
           method="public_html", confidence=0.85, period="monthly", allow_missing=False):
    if not url or (price is None and not allow_missing): return None
    if price is not None and not 0 < price < 100_000_000: return None
    valid = area and typ and beds is not None and 0 <= beds <= 30 and price and currency and period == "monthly"
    return dict(source=source, source_url=url, area=area, original_area=area,
                property_type=typ, bedrooms=beds, size_m2=None, monthly_price=price,
                currency=currency, price_period=period, posted_at=posted, captured_at=captured,
                confidence=confidence, verification_method=method,
                review_status="eligible" if valid and method == "public_html" else "review")

def epc(captured, page_number=45):
    base = "https://ethiopiapropertycentre.com"
    page = base + "/for-rent/houses/addis-ababa/showtype?page=" + str(page_number)
    html = fetch(page)
    root = tree(html)
    cards = [n for n in root.walk() if n.tag == "article"]
    rows = []
    for card in cards:
        link = card.find("a")
        price = next((n for n in card.walk() if "text-[1.375rem]" in n.attrs.get("class", "")), None)
        loc = card.find("span", "truncate")
        counts = [n for n in card.walk() if n.tag == "span" and n.cls("inline-flex")
                  and re.search(r"\b(?:beds?|bedrooms?)\b", n.text(), re.I) and numeric(n.text()) is not None]
        url = url_safe(urljoin(base, link.attrs.get("href", "")), "ethiopiapropertycentre.com") if link else None
        if not url or not price: continue
        # Each detail page must explicitly identify the currency and monthly period.
        time.sleep(1.5)
        try:
            detail = fetch(url)
            currency = re.search(r'"priceCurrency"\s*:\s*"(USD|ETB)"', detail)
            visible = tree(detail).text()
            monthly = bool(re.search(r"\b(monthly|per month|/month)\b", visible, re.I))
            code = currency.group(1) if currency else None
            amount = numeric(price.text())
            typ = kind(card.find("p").text()) if card.find("p") else None
            beds = int(numeric(counts[0].text())) if counts else None
            r = record("epc", url, area_in(loc.text()) if loc else None, typ, beds, amount,
                       code, captured, period="monthly" if monthly else "unknown")
            if r: rows.append(r)
        except Exception as exc:
            if getattr(exc, "code", None) in (403, 429):
                break
            continue
    return rows

def bet(captured):
    base = "https://betdelala.com"
    root = tree(fetch(base + "/home-list/home-for-rent"))
    rows = []
    for heading in [n for n in root.walk() if n.tag == "h3" and n.find("a")]:
        if re.search(r"guest house|hotel|office|commercial|room share|short.stay|daily|weekly", heading.text(), re.I):
            continue
        card = heading
        while card.parent and not (card.find("data") and card.find("dl")):
            card = card.parent
        link, price = heading.find("a"), card.find("data")
        if not link or not price: continue
        url = url_safe(urljoin(base, link.attrs.get("href", "")), "betdelala.com")
        loc = next((n for n in card.walk() if n.tag == "span" and n.cls("truncate") and n.cls("text-gray-700")), None)
        beds = None
        for n in card.walk():
            if n.tag == "dt" and n.text().lower() == "bedrooms" and n.parent:
                dd = n.parent.find("dd")
                if dd: beds = int(numeric(dd.text())) if numeric(dd.text()) is not None else None
                break
        amount = numeric(price.text())
        currency = "ETB" if re.search(r"\bETB\b", price.text()) else None
        monthly = bool(re.search(r"\bmonth\b", card.text(), re.I))
        posted = card.find("time")
        area = (area_in(loc.text()) if loc else None) or area_in(heading.text()) or area_in(card.text())
        typ = kind(heading.text()) or kind(card.text())
        r = record("betdelala", url, area, typ,
                   beds, amount, currency, captured, iso_time(posted.attrs.get("datetime")) if posted else None,
                   period="monthly" if monthly else "unknown")
        if r: rows.append(r)
    return rows

def telegram(captured):
    rows = []
    page = "https://t.me/s/YourDelala_Property"
    messages = []
    for _ in range(20):
        try:
            root = tree(fetch(page))
        except (OSError, TimeoutError):
            break
        messages.extend(n for n in root.walk() if "data-post" in n.attrs)
        previous = next((n.attrs["href"] for n in root.walk() if n.tag == "a"
                         and re.fullmatch(r"/s/YourDelala_Property\?before=\d+", n.attrs.get("href",""))), None)
        if not previous: break
        page = "https://t.me" + previous
        time.sleep(2)
    for msg in messages:
        body, time_node = msg.find("div", "tgme_widget_message_text"), msg.find("time")
        if not body: continue
        text = body.text()
        if not re.search(r"\brent\b|ኪራይ|የሚከራይ|ለኪራይ", text, re.I): continue
        if re.search(r"\bfor sale\b|ለሽያጭ|ሽያጭ", text, re.I): continue
        prices = re.findall(r"(?<!\d)(\d{1,3}(?:,\d{3})+|\d{1,6})(?:\s*(ሺ|k))?\s*(ብር|ETB|USD)\b", text, re.I)
        prefix = re.findall(r"\b(ETB|USD)\s*(\d{1,3}(?:,\d{3})+|\d{1,6})(?:\s*(k))?\b", text, re.I)
        prices += [(value, mult, cur) for cur, value, mult in prefix]
        amount = cur = None
        if len(prices) == 1 and not re.search(r"\d[\d,]*\s*[-–]\s*\d", text):
            value, mult, cur = prices[0]
            amount = float(value.replace(",", "")) * (1000 if mult else 1)
        bed = re.search(r"(?<!\d)(\d{1,2})\s*(?:bed(?:room)?s?\b|መኝታ)", text, re.I)
        monthly = bool(re.search(r"\bmonthly\b|per month|/month|በወር|ወርሃዊ", text, re.I))
        post = msg.attrs["data-post"]
        if not re.fullmatch(r"YourDelala_Property/\d+", post): continue
        r = record("yourdelala", "https://t.me/" + post, area_in(text), kind(text),
                   int(bed.group(1)) if bed else None, amount,
                   ("USD" if cur.upper() == "USD" else "ETB") if cur else None, captured,
                   iso_time(time_node.attrs.get("datetime")) if time_node else None,
                   confidence=0.75, period="monthly" if monthly else "unknown", allow_missing=True)
        if r: rows.append(r)
    return rows

def main():
    captured = datetime.now(timezone.utc).isoformat()
    rows = []
    status = {}
    for source, fn in [("epc", epc), ("betdelala", bet), ("yourdelala", telegram)]:
        try:
            found = fn(captured); rows.extend(found)
            status[source] = "collected" if found else "no_matching_records"
            print(source, len(found))
        except Exception as exc:
            status[source] = "unavailable"
            print(source, "unavailable", type(exc).__name__)
    rows = list({r["source_url"]: r for r in rows if r}.values())
    incoming = ROOT / "data/incoming"
    incoming.mkdir(exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    (incoming / (stamp + ".json")).write_text(
        json.dumps({"captured_at": captured, "status": status, "listings": rows},
                   ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved de-identified records", len(rows), Counter(r["source"] for r in rows))
if __name__ == "__main__": main()
