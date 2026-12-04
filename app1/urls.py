from django.urls import path
from app1 import views

urlpatterns = [
    path("", views.home, name="home"),
    path("about/", views.about, name="about"),
    path("how-to-play/", views.how_to_play, name="how_to_play"),
    path("game/progress/", views.save_game, name="save_game"),
    path("game/", views.game, name="game"),
    path("lore/", views.lore, name="lore"),
    path("join/", views.join, name="join"),
    path("login/", views.user_login, name="login"),
    path("logout/", views.user_logout, name="logout"),
]