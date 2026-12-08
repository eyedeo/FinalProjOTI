import math
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST
from .models import LevelBest, LevelConfig, WasteCategory
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.http import HttpResponse
from app1.forms import JoinForm, LoginForm

def home(request):
    return render(request, 'app1/home.html')

def about(request):
    categories = WasteCategory.objects.prefetch_related('items').order_by('bin_index')
    return render(request, 'app1/about.html', {'categories': categories})

def how_to_play(request):
    return render(request, 'app1/how_to_play.html')

def game_progress(user):
    levels = {}
    unlocked = 1
    if user.is_authenticated:
        for best in LevelBest.objects.filter(user=user).order_by('level'):
            stars = sum(best.accuracy >= threshold for threshold in (70, 80, 90))
            levels[best.level] = {'accuracy': best.accuracy, 'stars': stars}
            if stars and best.level == unlocked:
                unlocked = min(11, unlocked + 1)
    return {'highestUnlocked': unlocked, 'levels': levels}


@never_cache
def game(request):
    return render(request, 'app1/game.html', {'game_progress': game_progress(request.user)})


@require_POST
def save_game(request):
    if not request.user.is_authenticated or request.POST.get('player') != str(request.user.pk):
        return JsonResponse({'error': 'Player changed'}, status=403)
    try:
        level = int(request.POST['level'])
        accuracy = float(request.POST['accuracy'])
    except (KeyError, ValueError, OverflowError):
        return JsonResponse({'error': 'Invalid result'}, status=400)
    if not (1 <= level <= game_progress(request.user)['highestUnlocked']
            and math.isfinite(accuracy) and 0 <= accuracy <= 100):
        return JsonResponse({'error': 'Invalid result'}, status=400)
    level_cfg = LevelConfig.objects.filter(number=level).first()
    best, created = LevelBest.objects.get_or_create(
        user=request.user,
        level=level,
        defaults={'accuracy': accuracy, 'level_config': level_cfg},
    )
    if not created:
        updates = {}
        if best.accuracy < accuracy:
            updates['accuracy'] = accuracy
        if level_cfg and best.level_config_id != level_cfg.id:
            updates['level_config'] = level_cfg
        if updates:
            LevelBest.objects.filter(pk=best.pk).update(**updates)
    return JsonResponse(game_progress(request.user))

def lore(request):
    return render(request, 'app1/lore.html')

def join(request):
    if request.method == "POST":
        join_form = JoinForm(request.POST)
        if join_form.is_valid():
            user = join_form.save()
            user.set_password(user.password)
            user.save()
            return redirect("/login/")
        else:
            return render(request, 'app1/join.html', {"join_form": join_form})
    else:
        return render(request, 'app1/join.html', {"join_form": JoinForm()})

def user_login(request):
    error_message = None
    if request.method == 'POST':
        login_form = LoginForm(request.POST)
        if login_form.is_valid():
            username = login_form.cleaned_data["username"]
            password = login_form.cleaned_data["password"]
            user = authenticate(username=username, password=password)
            if user:
                if user.is_active:
                    login(request, user)
                    return redirect("/")
                else:
                    return HttpResponse("Your account is not active.")
            else:
                error_message = "Invalid username or password."
    else:
        login_form = LoginForm()
    return render(request, 'app1/login.html', {"login_form": login_form, "error": error_message})

def user_logout(request):
    logout(request)
    return redirect("/")