#!/usr/bin/env python3
"""Read-only GEO deployment smoke test. No crawler submission and no customer records."""
import argparse, csv, io, json, pathlib, re, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urlparse
SITE = "https://myclubmakers.com"
PAGES = ("/", "/about/", "/book/", "/topics/", "/fitting/", "/workshop/", "/reviews/", "/journal/", "/journal/measurements/", "/journal/iron-head-weight/")
PRIVATE = re.compile(r"^/(?:studio|write|swing-care|nangman|blue-christmas)(?:[/.-]|$)")
ap = argparse.ArgumentParser()
ap.add_argument("--live", action="store_true", help="Check the actual public host instead of built dist")
ap.add_argument("--dist", default="dist")
args = ap.parse_args()
root = pathlib.Path(args.dist)
passed = 0
def check(condition, label):
    global passed
    assert condition, label
    passed += 1

def read(path):
    if args.live:
        req = urllib.request.Request(SITE + path, headers={"User-Agent": "Clubmakers-GEO-Verification/1.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            check(r.status == 200 and r.url == SITE + path, "Public URL: " + path)
            return r.read().decode("utf-8-sig")
    p = root / path.lstrip("/")
    if path.endswith("/"):
        p /= "index.html"
    return p.read_text(encoding="utf-8-sig")

class Document(HTMLParser):
    def __init__(self, body):
        super().__init__(); self.canonical=[]; self.hrefs=[]; self.robots=[]; self.feed(body)
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=="link" and a.get("rel")=="canonical": self.canonical.append(a.get("href"))
        if tag=="a": self.hrefs.append(a.get("href"))
        if tag=="meta" and a.get("name")=="robots": self.robots.append(a.get("content",""))

def schema(body):
    return [json.loads(x) for x in re.findall(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', body, re.S)]

docs = {p: read(p) for p in PAGES}
for p, body in docs.items():
    doc = Document(body)
    check(doc.canonical == [SITE + p], "Canonical: " + p)
    check(not any("noindex" in x for x in doc.robots), "Indexable: " + p)
    graph = schema(body)
    check(bool(graph), "JSON-LD parse: " + p)
    check(not any("aggregateRating" in x for x in graph), "No self-rating: " + p)
    check(not any(x.get("foundingDate") == "1985" for x in graph), "No conflated founding date: " + p)

sitemap = ET.fromstring(read("/sitemap-index.xml"))
maps = [el.text for el in sitemap.findall(".//{*}loc")]
check(bool(maps), "Sitemap index")
urls = set()
for m in maps:
    check(m.startswith(SITE + "/"), "Sitemap host")
    urls.update(el.text for el in ET.fromstring(read(urlparse(m).path)).findall(".//{*}loc"))
check(all(SITE+p in urls for p in PAGES), "Core pages in sitemap")
check(not any(PRIVATE.match(urlparse(u).path) for u in urls), "Private/personal routes excluded")
robots = read("/robots.txt")
check("User-agent: OAI-SearchBot\nAllow: /" in robots, "AI search crawler allowed")
check("Sitemap: " + SITE + "/sitemap-index.xml" in robots, "robots sitemap")
for p in ("/llms.txt", "/llms-journal.txt"):
    body = read(p)
    check(SITE + "/journal/measurements/" in body, "Hub in " + p)
    check(SITE + "/journal/iron-head-weight.csv" in body, "CSV in " + p)
for p in ("/", "/journal/", "/journal/iron-head-weight/"):
    check("/journal/measurements/" in Document(docs[p]).hrefs, "Hub link from " + p)

rows = list(csv.DictReader(io.StringIO(read("/journal/iron-head-weight.csv"))))
check(bool(rows), "CSV has observations")
check(len({(r["source_url"],r["club"]) for r in rows})==len(rows), "CSV unique work-record/club keys")
for r in rows:
    check(float(r["measured_head_weight_g"])>0, "Positive observed weight")
    check(r["source_url"] in urls, "Published source in sitemap")
check(any(r["model"]=="포틴 TB-7" and r["club"]=="7번" and float(r["measured_head_weight_g"])==264 and float(r["published_spec_loft_deg"])==30 for r in rows), "TB-7 observed vs published specification")
hub=docs["/journal/measurements/"]
for value in ("285","332","96 → 91","43 → 6","42 → 10","단위","발행일"):
    check(value in hub, "Hub verified sample: "+value)
ds=[x for x in schema(docs["/journal/iron-head-weight/"]) if x.get("@type")=="Dataset"]
check(len(ds)==1 and ds[0]["distribution"][0]["contentUrl"]==SITE+"/journal/iron-head-weight.csv", "Dataset CSV distribution")
check(len(set(re.findall('id="card-([0-9]+)"',docs["/topics/"])))==12, "12 actual diagnosis categories")
check("14 PART" in docs["/book/"] and "14 PART" in docs["/about/"] and "15 PART" not in docs["/about/"], "Published book PART count consistent")
for patent in ("KR101084295B1","KR100963427B1","KR101059933B1"):
    check(any(patent in str(h) for h in Document(docs["/about/"]).hrefs), "Patent document link "+patent)
print(f"GEO checks: {passed} passed; {len(rows)} head measurements, {len({r['model'] for r in rows})} models; {len(urls)} sitemap URLs.")
if args.live:
    print("HTTP availability is not evidence of Google/Bing/Naver indexing or AI citation.")
