MENU_ITEMS = [
    {"label": "Home", "url": "/"},
    {"label": "About", "url": "/about/"},
    {"label": "How to Play", "url": "/how-to-play/"},
    {"label": "Game", "url": "/game/"},
    {"label": "Lore", "url": "/lore/"},
]

def menu_items(request):
    current_path = request.path
    normalized_path = current_path if current_path.endswith('/') else current_path + '/'
    items = []
    for item in MENU_ITEMS:
        is_active = (normalized_path == item["url"])
        items.append({
            "label": item["label"],
            "url": item["url"],
            "active": is_active
        })
    return {"menu_items": items}