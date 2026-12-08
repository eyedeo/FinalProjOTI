from django.contrib import admin
from .models import WasteCategory, TrashItem, LevelConfig, LevelBest


admin.site.register(WasteCategory)
admin.site.register(TrashItem)
admin.site.register(LevelConfig)
admin.site.register(LevelBest)
