#!/usr/bin/env python3
"""Bundle the Next.js static export into a single self-contained HTML file."""
import base64
import os
import re
import sys
from pathlib import Path

OUT_DIR = Path(__file__).parent / "out"
INPUT = OUT_DIR / "index.html"
OUTPUT = Path(__file__).parent / "BTO-Dashboard.html"


def resolve(asset_path: str) -> Path:
    # asset_path is like "/_next/static/chunks/foo.js" or "/favicon.ico"
    return OUT_DIR / asset_path.lstrip("/")


def inline_css(css_text: str, css_path: Path) -> str:
    """Inline url(...) references inside CSS — fonts, etc. — as data URIs."""
    def repl(m: re.Match) -> str:
        raw = m.group(1).strip().strip('"').strip("'")
        if raw.startswith("data:") or raw.startswith("http"):
            return m.group(0)
        # Resolve relative to css file
        if raw.startswith("/"):
            target = OUT_DIR / raw.lstrip("/")
        else:
            target = (css_path.parent / raw).resolve()
        if not target.exists():
            print(f"  warn: CSS asset not found: {raw}", file=sys.stderr)
            return m.group(0)
        ext = target.suffix.lower()
        mime = {
            ".woff2": "font/woff2",
            ".woff": "font/woff",
            ".ttf": "font/ttf",
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".svg": "image/svg+xml",
            ".gif": "image/gif",
        }.get(ext, "application/octet-stream")
        data = target.read_bytes()
        b64 = base64.b64encode(data).decode()
        return f'url("data:{mime};base64,{b64}")'

    return re.sub(r'url\(([^)]+)\)', repl, css_text)


def main():
    html = INPUT.read_text()

    # 1. Inline <link rel="stylesheet" href="...">
    def stylesheet_repl(m: re.Match) -> str:
        href = m.group(1)
        css_file = resolve(href)
        if not css_file.exists():
            print(f"  warn: CSS file not found: {href}", file=sys.stderr)
            return m.group(0)
        css = css_file.read_text()
        css = inline_css(css, css_file)
        print(f"  inlined CSS: {href} ({len(css):,} bytes)")
        return f"<style>{css}</style>"

    html = re.sub(
        r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*/?>',
        stylesheet_repl,
        html,
    )
    # Also catch href-first ordering
    html = re.sub(
        r'<link[^>]*href="([^"]+\.css[^"]*)"[^>]*rel="stylesheet"[^>]*/?>',
        stylesheet_repl,
        html,
    )

    # 2. Inline <script src="..." ...></script> — preserve attrs except src
    def script_repl(m: re.Match) -> str:
        full = m.group(0)
        src = m.group(1)
        js_file = resolve(src)
        if not js_file.exists():
            print(f"  warn: JS file not found: {src}", file=sys.stderr)
            return full
        js = js_file.read_text()
        # Preserve other attrs like id, but drop src + async (we're inlining).
        attrs = re.sub(r'\s*src="[^"]*"', "", full[:full.index(">")])
        attrs = re.sub(r'\s*async(?:=""|="async")?', "", attrs)
        attrs = re.sub(r'\s*defer(?:=""|="defer")?', "", attrs)
        attrs = attrs[len("<script"):]
        # Avoid breaking out of script tag in case JS contains </script>
        js = js.replace("</script>", "<\\/script>")
        print(f"  inlined JS:  {src} ({len(js):,} bytes)")
        return f"<script{attrs}>{js}</script>"

    html = re.sub(
        r'<script[^>]*src="([^"]+\.js[^"]*)"[^>]*>\s*</script>',
        script_repl,
        html,
    )

    # 3. Inline <link rel="preload" href="...woff2"> — drop them; fonts are now
    #    inside the CSS as data: URIs, no need to preload.
    html = re.sub(
        r'<link[^>]*rel="preload"[^>]*\.woff2[^>]*/?>',
        "",
        html,
    )
    # Drop other preload links pointing to chunks (already inlined).
    html = re.sub(
        r'<link[^>]*rel="preload"[^>]*/_next/static/chunks/[^>]*/?>',
        "",
        html,
    )

    # 4. Inline favicon (small, harmless).
    def favicon_repl(m: re.Match) -> str:
        href = m.group(1)
        # Strip query string for file lookup
        clean = href.split("?")[0]
        f = resolve(clean)
        if not f.exists():
            return m.group(0)
        b64 = base64.b64encode(f.read_bytes()).decode()
        return m.group(0).replace(href, f"data:image/x-icon;base64,{b64}")

    html = re.sub(
        r'<link[^>]*rel="icon"[^>]*href="([^"]+)"[^>]*/?>',
        favicon_repl,
        html,
    )
    html = re.sub(
        r'<link[^>]*href="([^"]+)"[^>]*rel="icon"[^>]*/?>',
        favicon_repl,
        html,
    )

    OUTPUT.write_text(html)
    size_mb = len(html.encode()) / 1024 / 1024
    print(f"\n✓ wrote {OUTPUT} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
