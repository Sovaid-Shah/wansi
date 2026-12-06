import math, random
from io import BytesIO
from PIL import Image, ImageDraw, ImageFilter

def _hex(h):
    h = h.lstrip("#"); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def _mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def fabric_image(hex_color, seed=0, detail=False, w=800, h=1000):
    """Editorial fabric-swatch placeholder: soft drape shading + block-print motif + border."""
    rnd = random.Random(seed)
    base = _hex(hex_color)
    lum = sum(base) / 3
    ink = _mix(base, (255, 255, 255), 0.35) if lum < 140 else _mix(base, (40, 25, 35), 0.35)
    gold = (196, 160, 104)
    img = Image.new("RGB", (w, h), base)
    d = ImageDraw.Draw(img)
    # drape: vertical folds
    folds = Image.new("L", (w, h), 0)
    fd = ImageDraw.Draw(folds)
    phase = rnd.random() * 6
    for x in range(w):
        v = (math.sin(x / (55 if not detail else 120) + phase) + 1) / 2
        fd.line([(x, 0), (x, h)], fill=int(v * 38))
    shade = Image.new("RGB", (w, h), (0, 0, 0))
    img = Image.composite(shade, img, folds)
    d = ImageDraw.Draw(img)
    step = 64 if not detail else 120
    r = 9 if not detail else 18
    motif = rnd.choice(["buti", "diamond", "jaal"])
    for row, y in enumerate(range(step // 2, h - (170 if not detail else 0), step)):
        off = (step // 2) if row % 2 else 0
        for x in range(-step + off, w + step, step):
            if motif == "buti":
                for a in range(5):
                    ang = a * 2 * math.pi / 5
                    cx, cy = x + math.cos(ang) * r * 0.9, y + math.sin(ang) * r * 0.9
                    d.ellipse([cx - r * 0.55, cy - r * 0.55, cx + r * 0.55, cy + r * 0.55], fill=ink)
                d.ellipse([x - r * 0.35, y - r * 0.35, x + r * 0.35, y + r * 0.35], fill=gold)
            elif motif == "diamond":
                d.polygon([(x, y - r), (x + r, y), (x, y + r), (x - r, y)], outline=ink, width=2)
                d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=gold)
            else:
                d.arc([x - r * 2, y - r * 2, x + r * 2, y + r * 2], 200, 340, fill=ink, width=2)
                d.ellipse([x - 3, y + r - 3, x + 3, y + r + 3], fill=gold)
    if not detail:
        by = h - 150
        d.rectangle([0, by, w, h], fill=_mix(base, (0, 0, 0), 0.18))
        d.line([(0, by + 10), (w, by + 10)], fill=gold, width=3)
        d.line([(0, h - 14), (w, h - 14)], fill=gold, width=2)
        for x in range(0, w + 40, 40):
            d.polygon([(x, by + 30), (x + 20, by + 75), (x, by + 120), (x - 20, by + 75)], outline=gold, width=2)
            d.ellipse([x + 16, by + 71, x + 24, by + 79], fill=ink)
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    buf = BytesIO()
    img.save(buf, format="JPEG", quality=86)
    return buf.getvalue()
