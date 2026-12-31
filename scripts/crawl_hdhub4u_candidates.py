#!/usr/bin/env python3
"""Collect title metadata from HDHub4u Hindi-related category archives.

This produces candidates only. A listing label is not proof that an Orvix
stream has Hindi audio; verify mapped TMDB IDs against Orvix playback before
adding them to the user-facing Hindi-available catalog.
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
import json
import re
import sys
import time

BASE = "https://new19.hdhub4u.cl"
CATEGORIES = [
    ("hindi-dubbed", "/category/hindi-dubbed/"),
    ("dual-audio", "/category/dual-audio/"),
    ("hq-hollyhindidubs", "/category/hq-hollyhindidubs/"),
    ("south-hindi-dubs", "/category/unofficial-south-hindi-dubs/"),
    ("south-hindi-voiceover", "/category/south-hindi-dub-voiceover/"),
    ("unofficial-hindi-dubbed", "/category/unofficial-hindi-dubbed/"),
    ("unofficial-hindi-dubbed-series", "/category/unofficial-hindi-dubbed/web-series-unofficial-dubbed/"),
]
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

class ListingParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.page_links = []
        self.current = None
        self.depth = 0
        self.capture_title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        if self.current is None and tag == "li" and "thumb" in classes:
            self.current = {"title": "", "source_url": "", "poster_url": "", "_alt": ""}
            self.depth = 1
            self.capture_title = False
            return
        if self.current is not None:
            if tag not in VOID:
                self.depth += 1
            if tag == "a" and attrs.get("href") and not self.current["source_url"]:
                self.current["source_url"] = urljoin(BASE, attrs["href"])
            elif tag == "img":
                self.current["_alt"] = attrs.get("alt", "")
                self.current["poster_url"] = attrs.get("src", "")
            if tag == "p":
                self.capture_title = True
        if tag == "a":
            href = attrs.get("href", "")
            match = re.search(r"/page/(\d+)/?", urlparse(href).path)
            if match:
                self.page_links.append(int(match.group(1)))

    def handle_endtag(self, tag):
        if self.current is None:
            return
        if tag == "p":
            self.capture_title = False
        if tag not in VOID:
            self.depth -= 1
        if self.depth <= 0:
            self.current["title"] = " ".join((self.current["title"] or self.current["_alt"]).split())
            self.current.pop("_alt", None)
            self.rows.append(self.current)
            self.current = None
            self.depth = 0

    def handle_data(self, data):
        if self.current is not None and self.capture_title and data.strip():
            self.current["title"] = (self.current["title"] + " " + data.strip()).strip()


def fetch(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; OrvixCatalogIndexer/1.0)"})
    with urlopen(request, timeout=25) as response:
        return response.read().decode("utf-8", errors="replace")


def inspect_category(item):
    name, path = item
    url = urljoin(BASE, path)
    try:
        parser = ListingParser()
        parser.feed(fetch(url))
        return name, path, parser, None
    except (HTTPError, URLError, TimeoutError, OSError) as error:
        return name, path, None, str(error)


def inspect_page(job):
    name, page, url = job
    try:
        parser = ListingParser()
        parser.feed(fetch(url))
        time.sleep(0.15)
        return name, page, parser.rows, parser.page_links, None
    except (HTTPError, URLError, TimeoutError, OSError) as error:
        return name, page, [], [], str(error)


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: crawl_hdhub4u_candidates.py OUTPUT.json")
    output = Path(sys.argv[1])
    if output.exists():
        raise SystemExit(f"refusing to overwrite existing output: {output}")

    category_pages = []
    errors = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for name, path, parser, error in pool.map(inspect_category, CATEGORIES):
            if error:
                errors.append({"category": name, "page": 1, "error": error})
                continue
            max_page = max(parser.page_links, default=1)
            category_pages.extend((name, page, urljoin(BASE, path if page == 1 else path.rstrip("/") + f"/page/{page}/")) for page in range(1, max_page + 1))
            print(f"{name}: {max_page} pages", flush=True)

    rows = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(inspect_page, job) for job in category_pages]
        for count, future in enumerate(as_completed(futures), 1):
            name, page, page_rows, page_links, error = future.result()
            if error:
                errors.append({"category": name, "page": page, "error": error})
            rows.extend({**row, "category": name} for row in page_rows)
            if count % 25 == 0 or count == len(futures):
                print(f"Fetched {count}/{len(futures)} listing pages; {len(rows)} entries", flush=True)

    deduped = {}
    for row in rows:
        key = row.get("source_url") or (row.get("category", "") + ":" + row.get("title", ""))
        if key in deduped:
            deduped[key]["categories"].add(row.get("category", ""))
        else:
            deduped[key] = {
                "title": row.get("title", ""),
                "source_url": row.get("source_url", ""),
                "poster_url": row.get("poster_url", ""),
                "categories": {row.get("category", "")},
            }

    result = {
        "source": BASE,
        "scope": "Hindi-related category listing candidates; not playback-verified",
        "listing_pages": len(category_pages),
        "entries_before_deduplication": len(rows),
        "unique_source_pages": len(deduped),
        "entries": [
            {**entry, "categories": sorted(category for category in entry["categories"] if category)}
            for entry in deduped.values()
            if entry["title"] and entry["source_url"]
        ],
        "errors": errors,
    }
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {len(result['entries'])} unique candidates to {output}", flush=True)

if __name__ == "__main__":
    main()
