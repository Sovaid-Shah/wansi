from django.db import models


class Redirect(models.Model):
    from_path = models.CharField(max_length=255, unique=True)
    to_path = models.CharField(max_length=255)
    is_permanent = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.from_path} → {self.to_path}"
