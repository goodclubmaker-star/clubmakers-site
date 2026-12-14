"""Test the actual hosted browser entry points and linked JS/CSS."""
from html.parser import HTMLParser
from urllib.request import urlopen
from urllib.parse import urljoin, urlsplit
import json
import sys

base = sys.argv[1].rstrip("/") + "/"

class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.urls.append((a["src"], "javascript"))
        if tag == "link" and a.get("rel") in ("stylesheet", "modulepreload") and a.get("href"):
            self.urls.append((a["href"], "css" if a["rel"] == "stylesheet" else "javascript"))

def get(url):
    with urlopen(url, timeout=10) as r:
        assert r.status == 200, url
        return r.headers.get_content_type(), r.read()

assert json.loads(get(urljoin(base, "health"))[1])["status"] == "ok"
for route in ("", "host", "controller/"):
    page = urljoin(base, route)
    kind, body = get(page)
    assert kind == "text/html", page
    parser = Assets()
    parser.feed(body.decode())
    assert any(kind == "javascript" for _, kind in parser.urls), page
    for path, expected in parser.urls:
        url = urljoin(page, path)
        assert urlsplit(url).netloc == urlsplit(base).netloc, url
        content_type, content = get(url)
        assert expected in content_type and content, (url, content_type)
    print("PASS", page, len(parser.urls), "assets")

# HTTP 200 alone is insufficient: the SPA fallback returns index.html for missing files.
for filename in ("logo.svg", "chaecine.png", "nangmanpage.png", "woongto.png", "life4sec.png"):
    kind, body = get(urljoin(base, "brand/" + filename))
    if filename.endswith(".svg"):
        assert kind == "image/svg+xml" and b"<svg" in body[:512], (filename, kind)
    else:
        assert kind == "image/png" and body.startswith(bytes.fromhex("89504e470d0a1a0a")), (filename, kind)
    print("PASS decoded asset signature", filename, kind)
