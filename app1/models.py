from django.db import models
from django.conf import settings


class WasteCategory(models.Model):
    name = models.CharField(max_length=32, unique=True)
    bin_index = models.PositiveSmallIntegerField(unique=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ['bin_index']

    def __str__(self):
        return self.name


class TrashItem(models.Model):
    name = models.CharField(max_length=64, unique=True)
    category = models.ForeignKey(WasteCategory, on_delete=models.CASCADE, related_name='items')
    is_soiled = models.BooleanField(default=False)
    tip = models.CharField(max_length=160, blank=True)

    class Meta:
        ordering = ['category__bin_index', 'name']

    def __str__(self):
        return f"{self.name} ({self.category.name})"


class LevelConfig(models.Model):
    number = models.PositiveSmallIntegerField(unique=True)
    item_count = models.PositiveSmallIntegerField()
    seconds = models.PositiveSmallIntegerField()
    soiled_enabled = models.BooleanField(default=True)
    note = models.CharField(max_length=80, blank=True)
    featured_items = models.ManyToManyField(TrashItem, blank=True, related_name='levels')

    class Meta:
        ordering = ['number']

    def __str__(self):
        return f"Level {self.number}"


class LevelBest(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    level = models.PositiveSmallIntegerField()
    level_config = models.ForeignKey(
        LevelConfig, on_delete=models.SET_NULL, null=True, blank=True, related_name='best_scores'
    )
    accuracy = models.FloatField()

    class Meta:
        unique_together = [('user', 'level')]

    def __str__(self):
        return f"{self.user} - Level {self.level}: {self.accuracy:.1f}%"
