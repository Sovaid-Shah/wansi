"""Phase F: optional Meilisearch indexing hook. MVP uses Postgres FTS/icontains."""

import os


def meili_enabled() -> bool:
    return bool(os.environ.get("MEILI_HOST"))


def index_product(product_id: int) -> None:
    if not meili_enabled():
        return
    # Placeholder — wire Meili client when MEILI_HOST is set in Phase F.
    return None
