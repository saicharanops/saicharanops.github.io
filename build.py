"""Build the portfolio: copy src/ to dist/ and run publication checks.

Usage:
    python build.py            # build into dist/
    python build.py --serve    # build, then serve dist/ at http://localhost:4173

No third-party packages required (Python 3.8+).
"""
from __future__ import annotations

import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"

# Things that must never appear in the public site.
FORBIDDEN = [
    (r"\b(?:10|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}", "private IP address"),
    (r"AKIA[0-9A-Z]{16}", "AWS access key"),
    (r"(?i)\b(password|passwd|secret_key|api[_-]?key|bearer)\s*[:=]", "credential-like assignment"),
    (r"(?i)rtsp://", "RTSP endpoint"),
    (r"(?i)\.internal\b|\.local\b", "internal hostname"),
    (r"(?i)testimonial", "testimonial"),
]


class Collector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()
        self.dup_ids: set[str] = set()
        self.hrefs: list[str] = []
        self.srcs: list[str] = []
        self.imgs_without_alt = 0
        self.aria_refs: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            (self.dup_ids if a["id"] in self.ids else self.ids).add(a["id"])
        if tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])
        if tag in ("img", "script") and a.get("src"):
            self.srcs.append(a["src"])
        if tag == "link" and a.get("rel") == "stylesheet" and a.get("href"):
            self.srcs.append(a["href"])
        if tag == "img" and not a.get("alt"):
            self.imgs_without_alt += 1
        for key in ("aria-labelledby", "aria-controls", "aria-describedby"):
            if a.get(key):
                self.aria_refs.extend(a[key].split())

    handle_startendtag = handle_starttag


def main() -> int:
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC, DIST)

    errors: list[str] = []
    warnings: list[str] = []

    html = (DIST / "index.html").read_text(encoding="utf-8")

    # Cache-busting: tag local CSS/JS references with a content hash so
    # browsers fetch fresh files after each deploy.
    import hashlib
    def _bust(m):
        attr, path = m.group(1), m.group(2)
        f = DIST / path
        if not f.exists():
            return m.group(0)
        h = hashlib.sha256(f.read_bytes()).hexdigest()[:10]
        return f'{attr}="{path}?v={h}"'
    html = re.sub(r'(href|src)="((?:css|js)/[^"?]+)"', _bust, html)
    (DIST / "index.html").write_text(html, encoding="utf-8")
    c = Collector()
    c.feed(html)

    for href in c.hrefs:
        if href.startswith("#") and len(href) > 1 and href[1:] not in c.ids:
            errors.append(f"broken in-page link: {href}")
    for src in c.srcs:
        if not re.match(r"^(https?:)?//", src) and not (DIST / src.split("?")[0]).exists():
            errors.append(f"missing file: {src}")
    for ref in c.aria_refs:
        if ref not in c.ids:
            errors.append(f"ARIA reference to missing id: {ref}")
    for dup in sorted(c.dup_ids):
        errors.append(f"duplicate id: {dup}")
    if c.imgs_without_alt:
        errors.append(f"{c.imgs_without_alt} <img> without alt text")

    for path in DIST.rglob("*"):
        if path.suffix.lower() not in {".html", ".css", ".js", ".svg"}:
            continue
        text = path.read_text(encoding="utf-8")
        for pattern, label in FORBIDDEN:
            if re.search(pattern, text):
                errors.append(f"{label} found in {path.relative_to(DIST)}")

    cfg = (DIST / "js" / "site.config.js").read_text(encoding="utf-8")
    empty = re.findall(r'(email|linkedin|github):\s*""', cfg)
    if empty:
        warnings.append("contact not configured: " + ", ".join(empty)
                        + " (edit src/js/site.config.js)")

    total = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file())
    print(f"Built {DIST.relative_to(ROOT)}/ - {sum(1 for p in DIST.rglob('*') if p.is_file())} files, {total / 1024:.1f} KB")
    for w in warnings:
        print(f"  warning: {w}")
    for e in errors:
        print(f"  ERROR: {e}")
    if errors:
        return 1
    print("  checks passed: links, files, ARIA ids, alt text, forbidden content")

    if "--serve" in sys.argv:
        import functools
        import http.server
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
        print("Serving at http://localhost:4173 (Ctrl+C to stop)")
        http.server.ThreadingHTTPServer(("127.0.0.1", 4173), handler).serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main())
