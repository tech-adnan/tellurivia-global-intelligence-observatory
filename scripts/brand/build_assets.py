"""Derive TELLURIVIA brand assets from the supplied master artwork (Directive §41.6–41.7).

Input:  assets/brand/tellurivia-logo-supplied.png  (supplied by the product owner, 2172x724 RGBA raster)
Output: public/brand/* and public/favicon.ico

Rules followed: no stretching (all resizes keep aspect ratio), no redesign. The only colour change
is in the *light-background* variant, where the light-grey elements (wordmark and the light crescent
of the symbol) are re-toned so they remain visible on light surfaces. The supplied artwork is raster,
so no SVG is produced (a raster embedded in SVG would misrepresent it as vector artwork).
Requires Pillow. Run: pnpm brand:assets
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets/brand/tellurivia-logo-supplied.png"
OUT = ROOT / "public/brand"
FONTS = ROOT / "node_modules/geist/dist/fonts"
DEEP_SPACE = (7, 11, 18)
SLATE = (130, 144, 163)
LUNAR = (232, 237, 245)
MUTED = (130, 144, 163)
SYMBOL_MAX_X = 560  # columns 77–554 hold the symbol; wordmark starts at 610 (measured from alpha runs)


def trim(im: Image.Image, pad: int = 0) -> Image.Image:
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    l, t, r, b = box
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def fit(im: Image.Image, width: int) -> Image.Image:
    h = round(im.height * width / im.width)
    return im.resize((width, h), Image.LANCZOS)


def square(im: Image.Image, size: int, pad_ratio: float, bg=None) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    inner = round(size * (1 - 2 * pad_ratio))
    scale = inner / max(im.width, im.height)
    sym = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas.alpha_composite(sym, ((size - sym.width) // 2, (size - sym.height) // 2))
    return canvas


def light_variant(im: Image.Image) -> Image.Image:
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            chroma = max(r, g, b) - min(r, g, b)
            if chroma < 48 and (r + g + b) / 3 > 140:  # light neutral pixels only; blue/teal untouched
                px[x, y] = (DEEP_SPACE if x >= SYMBOL_MAX_X else SLATE) + (a,)
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    master = Image.open(SRC).convert("RGBA")
    assert master.size == (2172, 724), master.size
    lockup = trim(master, pad=8)
    fit(lockup, 1200).save(OUT / "tellurivia-logo-transparent.png")
    fit(light_variant(lockup), 1200).save(OUT / "tellurivia-logo-light.png")

    symbol = trim(master.crop((0, 0, SYMBOL_MAX_X, master.height)), pad=4)
    square(symbol, 512, 0.02).save(OUT / "tellurivia-symbol.png")
    square(symbol, 192, 0.12, DEEP_SPACE).save(OUT / "tellurivia-icon-192.png")
    square(symbol, 512, 0.12, DEEP_SPACE).save(OUT / "tellurivia-icon-512.png")
    square(symbol, 180, 0.12, DEEP_SPACE).convert("RGB").save(OUT / "apple-touch-icon.png")
    # Favicon: symbol only, minimal padding for small-size legibility (16/32/48).
    fav = square(symbol, 256, 0.02)
    fav.save(ROOT / "public/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    for s in (16, 32, 48):
        square(symbol, s, 0.02).save(OUT / f"tellurivia-favicon-{s}.png")

    # Open Graph image 1200x630: supplied lockup on Deep Space with the tagline.
    og = Image.new("RGBA", (1200, 630), DEEP_SPACE + (255,))
    d = ImageDraw.Draw(og)
    for i in range(0, 1200, 60):
        d.line([(i, 0), (i, 630)], fill=(16, 25, 37, 255))
    for j in range(0, 630, 60):
        d.line([(0, j), (1200, j)], fill=(16, 25, 37, 255))
    logo = fit(lockup, 760)
    og.alpha_composite(logo, ((1200 - logo.width) // 2, 170))
    f1 = ImageFont.truetype(str(FONTS / "geist-sans/Geist-Regular.ttf"), 40)
    f2 = ImageFont.truetype(str(FONTS / "geist-mono/GeistMono-Regular.ttf"), 20)
    t1 = "See the world as a system."
    w1 = d.textlength(t1, font=f1)
    d.text(((1200 - w1) / 2, 170 + logo.height + 40), t1, font=f1, fill=LUNAR)
    t2 = "GLOBAL SYSTEMS INTELLIGENCE OBSERVATORY"
    w2 = d.textlength(t2, font=f2)
    d.text(((1200 - w2) / 2, 170 + logo.height + 100), t2, font=f2, fill=MUTED)
    og.convert("RGB").save(OUT / "tellurivia-og-image.png")
    print("Brand assets written to", OUT)


if __name__ == "__main__":
    main()
