from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse


class GameProgressTests(TestCase):
    def test_progress_follows_account_and_keeps_best(self):
        player = get_user_model().objects.create_user('player')
        other = get_user_model().objects.create_user('other')
        result = {'player': player.pk, 'level': 1, 'accuracy': 92}
        save = reverse('save_game')
        game = reverse('game')
        self.assertEqual(self.client.post(save, result).status_code, 403)
        self.client.force_login(player)
        self.assertEqual(self.client.post(save, dict(result, level=3)).status_code, 400)
        self.assertEqual(self.client.post(save, result).json()['highestUnlocked'], 2)
        self.client.post(save, dict(result, accuracy=50))
        self.client.get(reverse('logout'))
        fresh = {'highestUnlocked': 1, 'levels': {}}
        self.assertEqual(self.client.get(game).context['game_progress'], fresh)
        self.client.force_login(other)
        self.assertEqual(self.client.get(game).context['game_progress'], fresh)
        self.assertEqual(self.client.post(save, result).status_code, 403)
        self.client.force_login(player)
        self.assertEqual(self.client.get(game).context['game_progress'],
                         {'highestUnlocked': 2, 'levels': {1: {'accuracy': 92, 'stars': 3}}})
