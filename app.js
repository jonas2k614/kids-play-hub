export const GAMES = {
  'zhuyin-play': {
    id: 'zhuyin-play',
    title: '注音符號小樂園',
    entry: './games/zhuyin-play/index.html',
  },
  'tinytalk-pwa': {
    id: 'tinytalk-pwa',
    title: 'TinyTalk 兒童英語',
    entry: './games/tinytalk-pwa/index.html',
  },
};

export function readZhuyinStars(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return 0;
  try {
    const raw = storage.getItem('zhuyin_play_state_v1');
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.progress) return 0;
    return Object.values(parsed.progress).reduce((sum, item) => sum + (Number(item?.stars) || 0), 0);
  } catch {
    return 0;
  }
}

class KidsPlayHub {
  constructor() {
    this.activeGameId = null;
    this.returnArmed = false;
    this.returnTimer = 0;
    this.toastTimer = 0;

    this.el = {
      lobbyView: document.getElementById('lobby-view'),
      gameStage: document.getElementById('game-stage'),
      gameFrame: document.getElementById('game-frame'),
      btnReturnLobby: document.getElementById('btn-return-lobby'),
      hubToast: document.getElementById('hub-toast'),
      offlinePill: document.getElementById('hub-offline-pill'),
      zhuyinStarsChip: document.getElementById('zhuyin-stars-chip'),
    };
  }

  init() {
    this.registerServiceWorker();
    this.bindEvents();
    this.refreshProgressBadges();
    this.syncOfflineBadge();

    // Support direct deep link e.g. #game=zhuyin-play
    const hashMatch = window.location.hash.match(/^#game=([a-z0-9-]+)$/i);
    if (hashMatch && GAMES[hashMatch[1]]) {
      this.openGame(hashMatch[1], false);
    }
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Hub ServiceWorker registration failed:', err);
        });
      });
    }
  }

  bindEvents() {
    document.querySelectorAll('.game-card[data-game]').forEach((card) => {
      card.addEventListener('click', () => {
        const gameId = card.dataset.game;
        if (GAMES[gameId]) {
          this.openGame(gameId, true);
        }
      });
    });

    // Anti-accidental-touch double-tap return to lobby
    this.el.btnReturnLobby.addEventListener('click', () => {
      if (!this.returnArmed) {
        this.returnArmed = true;
        this.el.btnReturnLobby.classList.add('is-armed');
        this.showToast('再按一次回遊戲大廳', 3000);
        clearTimeout(this.returnTimer);
        this.returnTimer = setTimeout(() => {
          this.disarmReturn();
        }, 3000);
      } else {
        this.disarmReturn();
        this.hideToast();
        this.closeGame(true);
      }
    });

    // Android hardware/gesture Back button support via History API
    window.addEventListener('popstate', () => {
      if (this.activeGameId) {
        this.closeGame(false);
      }
    });

    window.addEventListener('online', () => this.syncOfflineBadge());
    window.addEventListener('offline', () => this.syncOfflineBadge());
  }

  disarmReturn() {
    this.returnArmed = false;
    this.el.btnReturnLobby.classList.remove('is-armed');
    clearTimeout(this.returnTimer);
  }

  openGame(gameId, pushHistory = true) {
    const game = GAMES[gameId];
    if (!game) return;

    this.activeGameId = gameId;
    this.disarmReturn();
    this.el.gameFrame.title = game.title;
    this.el.gameFrame.src = game.entry;

    this.el.lobbyView.classList.add('hidden');
    this.el.gameStage.classList.remove('hidden');
    this.el.gameStage.setAttribute('aria-hidden', 'false');

    if (pushHistory) {
      history.pushState({ gameId }, '', `#game=${gameId}`);
    }
  }

  closeGame(syncHistory = false) {
    this.activeGameId = null;
    this.disarmReturn();
    this.el.gameFrame.src = 'about:blank';
    this.el.gameStage.classList.add('hidden');
    this.el.gameStage.setAttribute('aria-hidden', 'true');
    this.el.lobbyView.classList.remove('hidden');

    this.refreshProgressBadges();

    if (syncHistory && window.location.hash.startsWith('#game=')) {
      history.back();
    }
  }

  refreshProgressBadges() {
    const stars = readZhuyinStars();
    if (stars > 0) {
      this.el.zhuyinStarsChip.textContent = `⭐ ${stars} 顆星`;
      this.el.zhuyinStarsChip.classList.remove('hidden');
    } else {
      this.el.zhuyinStarsChip.classList.add('hidden');
    }
  }

  syncOfflineBadge() {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    this.el.offlinePill.classList.toggle('hidden', !offline);
  }

  showToast(message, durationMs = 2600) {
    this.el.hubToast.textContent = message;
    this.el.hubToast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.hideToast(), durationMs);
  }

  hideToast() {
    this.el.hubToast.classList.add('hidden');
  }
}

if (typeof document !== 'undefined') {
  const hub = new KidsPlayHub();
  hub.init();
}
