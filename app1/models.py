from django.db import models
from django.conf import settings


class LevelBest(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    level = models.PositiveSmallIntegerField()
    accuracy = models.FloatField()

    class Meta:
        unique_together = [('user', 'level')]
