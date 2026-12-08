from django.db import migrations


def seed_game_data(apps, schema_editor):
    WasteCategory = apps.get_model('app1', 'WasteCategory')
    TrashItem = apps.get_model('app1', 'TrashItem')
    LevelConfig = apps.get_model('app1', 'LevelConfig')
    LevelBest = apps.get_model('app1', 'LevelBest')

    categories = {
        0: WasteCategory.objects.create(
            name='Garbage',
            bin_index=0,
            description='Unusables, wrappers, foam, and food-soiled containers.',
        ),
        1: WasteCategory.objects.create(
            name='Compost',
            bin_index=1,
            description='Food scraps, yard waste, eggshells, and compostable organics.',
        ),
        2: WasteCategory.objects.create(
            name='Recycling',
            bin_index=2,
            description='Clean bottles, cans, cardboard, glass jars, and dry paper.',
        ),
    }

    seed_items = [
        ('Chip bag', 0, False),
        ('Used tissue', 0, False),
        ('Foam cup', 0, False),
        ('Candy wrapper', 0, False),
        ('Greasy cardboard', 0, True),
        ('Sauce-covered foil', 0, True),
        ('Dirty plastic container', 0, True),
        ('Oily paper bag', 0, True),
        ('Banana peel', 1, False),
        ('Apple core', 1, False),
        ('Eggshell', 1, False),
        ('Tea bag', 1, False),
        ('Soda can', 2, False),
        ('Bottle', 2, False),
        ('Newspaper', 2, False),
        ('Cardboard', 2, False),
        ('Clean glass jar', 2, False),
    ]
    created_items = []
    for name, bin_idx, soiled in seed_items:
        item = TrashItem.objects.create(
            name=name,
            category=categories[bin_idx],
            is_soiled=soiled,
        )
        created_items.append(item)

    levels = [
        (1, 9, 60, False, 'CLEAN ITEMS ONLY'),
        (2, 12, 60, False, 'CLEAN ITEMS ONLY'),
        (3, 15, 55, True, 'SOILED ITEMS INTRODUCED'),
        (4, 18, 55, True, 'WATCH FOR SOILED TRASH'),
        (5, 21, 45, True, 'RUSH HOUR'),
        (6, 24, 45, True, 'RUSH HOUR'),
        (7, 27, 40, True, 'BINS SWAP MID-ROUND'),
        (8, 30, 40, True, 'BINS SWAP MID-ROUND'),
        (9, 33, 35, True, 'CRUNCH TIME - 2 SWAPS'),
        (10, 36, 35, True, 'FINAL SHIFT - 2 SWAPS'),
        (11, 18, 40, True, 'BOSS BATTLE'),
    ]
    for number, item_count, seconds, soiled_enabled, note in levels:
        cfg = LevelConfig.objects.create(
            number=number,
            item_count=item_count,
            seconds=seconds,
            soiled_enabled=soiled_enabled,
            note=note,
        )
        matching = [it for it in created_items if soiled_enabled or not it.is_soiled]
        cfg.featured_items.add(*matching)
        LevelBest.objects.filter(level=number, level_config__isnull=True).update(level_config=cfg)


def unseed_game_data(apps, schema_editor):
    apps.get_model('app1', 'LevelConfig').objects.all().delete()
    apps.get_model('app1', 'TrashItem').objects.all().delete()
    apps.get_model('app1', 'WasteCategory').objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('app1', '0002_levelconfig_trashitem_wastecategory_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_game_data, unseed_game_data),
    ]
