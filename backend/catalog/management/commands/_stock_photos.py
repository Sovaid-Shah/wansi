"""Curated free clothing photos (Pexels / Unsplash) for demo listings — real garments, not colour swatches."""

from __future__ import annotations

import urllib.request
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image

# Direct CDN URLs (w=900). Prefer South-Asian / eastern wear where possible.
PEXELS = (
    lambda pid: f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg"
    f"?auto=compress&cs=tinysrgb&w=900"
)
UNSPLASH = lambda photo: f"https://images.unsplash.com/{photo}?w=900&q=80&auto=format&fit=crop"

# slug → (primary_url, detail_url)
PRODUCT_PHOTOS: dict[str, tuple[str, str]] = {
    "embroidered-khaddar-2pc": (
        PEXELS(25184952),  # olive embroidered salwar
        PEXELS(22064199),  # pink embellished kurta
    ),
    "printed-lawn-3pc": (
        PEXELS(19281310),  # kurta shalwar
        PEXELS(20788501),  # kurta + dupatta
    ),
    "solid-linen-shirt": (
        UNSPLASH("photo-1515372039744-b8f02a3ae446"),  # white dress / shirt look
        UNSPLASH("photo-1434389677669-e08b4cac3105"),  # soft knit / top
    ),
    "velvet-embroidered-suit": (
        PEXELS(28213789),  # black salwar kameez
        PEXELS(28512779),
    ),
    "cotton-dupatta": (
        PEXELS(20792015),
        PEXELS(20690517),
    ),
    "cambric-coord-set": (
        UNSPLASH("photo-1496747611176-843222e1e57c"),  # floral dress
        UNSPLASH("photo-1566174053879-31528523f8ae"),  # pink dress
    ),
    "dobby-jacquard-3pc": (
        UNSPLASH("photo-1610030469983-98e550d6193c"),  # ethnic drape
        UNSPLASH("photo-1583391733956-3750e0ff4e8b"),
    ),
    "chiffon-party-shirt": (
        UNSPLASH("photo-1595777457583-95e059d581b8"),  # red dress evening
        PEXELS(22064199),
    ),
    "karandi-printed-suit": (
        PEXELS(20788501),
        PEXELS(19281310),
    ),
    "organza-dupatta": (
        PEXELS(20690517),
        PEXELS(20792015),
    ),
}


def fetch_jpeg(url: str, name: str, timeout: int = 45) -> ContentFile:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "WansiSeed/1.0 (demo catalog; educational)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    # Keep files small: Neon is US-East; PK/Asia clients pay latency on cold origin.
    img.thumbnail((900, 1200), Image.Resampling.LANCZOS)
    buf = BytesIO()
    img.save(buf, format="JPEG", quality=72, optimize=True)
    return ContentFile(buf.getvalue(), name=name)
