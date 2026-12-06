from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from catalog.models import Variant


@transaction.atomic
def decrement_stock(variant_id: int, quantity: int) -> Variant:
    variant = Variant.objects.select_for_update().get(pk=variant_id)
    if variant.stock < quantity:
        raise ValidationError(
            {"error": {"code": "out_of_stock", "message": "Variant unavailable", "fields": {}}}
        )
    Variant.objects.filter(pk=variant_id).update(stock=F("stock") - quantity)
    variant.refresh_from_db()
    return variant


@transaction.atomic
def restore_stock(variant_id: int, quantity: int) -> None:
    Variant.objects.filter(pk=variant_id).update(stock=F("stock") + quantity)
