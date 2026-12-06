"""Load Neon / local env from repo root before Django settings read os.environ."""

from pathlib import Path

from dotenv import load_dotenv

_ROOT = Path(__file__).resolve().parents[2]
for name in (".env.local", ".env"):
    path = _ROOT / name
    if path.exists():
        load_dotenv(path, override=False)
