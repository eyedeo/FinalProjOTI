from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.http import HttpResponse
from app1.forms import JoinForm, LoginForm

def home(request):
    return render(request, 'app1/home.html')

def about(request):
    return render(request, 'app1/about.html')

def how_to_play(request):
    return render(request, 'app1/how_to_play.html')

def game(request):
    return render(request, 'app1/game.html')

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