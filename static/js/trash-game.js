(() => {
  'use strict';
  const CONFIG = Object.freeze({
    levels: [
      {count: 9,  seconds: 60, soiled: false, swapAt: [],       note: 'CLEAN ITEMS ONLY'},
      {count: 12, seconds: 60, soiled: false, swapAt: [],       note: 'CLEAN ITEMS ONLY'},
      {count: 15, seconds: 55, soiled: true,  swapAt: [],       note: 'SOILED ITEMS INTRODUCED'},
      {count: 18, seconds: 55, soiled: true,  swapAt: [],       note: 'WATCH FOR SOILED TRASH'},
      {count: 21, seconds: 45, soiled: true,  swapAt: [],       note: 'RUSH HOUR · 45 SECONDS'},
      {count: 24, seconds: 45, soiled: true,  swapAt: [],       note: 'RUSH HOUR · 45 SECONDS'},
      {count: 27, seconds: 40, soiled: true,  swapAt: [13],     note: 'BINS SWAP MID-ROUND!'},
      {count: 30, seconds: 40, soiled: true,  swapAt: [15],     note: 'BINS SWAP MID-ROUND!'},
      {count: 33, seconds: 35, soiled: true,  swapAt: [11, 22], note: 'CRUNCH TIME · 2 SWAPS!'},
      {count: 36, seconds: 35, soiled: true,  swapAt: [12, 24], note: 'FINAL SHIFT · 2 SWAPS!'},
      {count: 42, seconds: 40, soiled: true,  swapAt: [14, 28], note: 'BOSS BATTLE'}
    ],
    thresholds: [70, 80, 90],
    flight: 240,
    intro: 900,
    ending: 2600,
    bins: ['Garbage', 'Compost', 'Recycling'],
    items: [
      { name: 'Chip bag', bin: 0, shape: 'bag', color: '#fb8064' },
      { name: 'Used tissue', bin: 0, shape: 'paper', color: '#ddd6bc' },
      { name: 'Foam cup', bin: 0, shape: 'cup', color: '#f0e9d9' },
      { name: 'Candy wrapper', bin: 0, shape: 'wrapper', color: '#e688d5' },
      { name: 'Banana peel', bin: 1, shape: 'banana', color: '#ffda57' },
      { name: 'Apple core', bin: 1, shape: 'apple', color: '#ff7462' },
      { name: 'Eggshell', bin: 1, shape: 'egg', color: '#fff1cb' },
      { name: 'Tea bag', bin: 1, shape: 'tea', color: '#bb986c' },
      { name: 'Soda can', bin: 2, shape: 'can', color: '#7ad7e9' },
      { name: 'Bottle', bin: 2, shape: 'bottle', color: '#7ae3a0' },
      { name: 'Newspaper', bin: 2, shape: 'paper', color: '#eee9dc' },
      { name: 'Cardboard', bin: 2, shape: 'box', color: '#d7a56c' },
      { name: 'Greasy cardboard', bin: 0, shape: 'box', color: '#c39b66', soiled: true },
      { name: 'Sauce-covered foil', bin: 0, shape: 'paper', color: '#bac6ce', soiled: true },
      { name: 'Dirty plastic container', bin: 0, shape: 'container', color: '#c9d7df', soiled: true },
      { name: 'Oily paper bag', bin: 0, shape: 'bag', color: '#cda778', soiled: true },
      { name: 'Food-soiled paper', bin: 0, shape: 'paper', color: '#e8dcc1', soiled: true },
      { name: 'Dirty disposable cup', bin: 0, shape: 'cup', color: '#e8dcc1', soiled: true },
      { name: 'Plastic fork', bin: 0, shape: 'fork', color: '#e2e5eb' },
      { name: 'Disposable glove', bin: 0, shape: 'glove', color: '#89b9df' },
      { name: 'Broken sponge', bin: 0, shape: 'sponge', color: '#d2bd4c' },
      { name: 'Mixed-material snack wrapper', bin: 0, shape: 'wrapper', color: '#b284cc' },
      { name: 'Orange peel', bin: 1, shape: 'banana', color: '#f5a541' },
      { name: 'Coffee grounds', bin: 1, shape: 'pile', color: '#79513d' },
      { name: 'Carrot scraps', bin: 1, shape: 'carrot', color: '#f5933e' },
      { name: 'Bread crust', bin: 1, shape: 'bread', color: '#bf884e' },
      { name: 'Fallen leaves', bin: 1, shape: 'leaf', color: '#c39040' },
      { name: 'Grass clippings', bin: 1, shape: 'grass', color: '#80b94e' },
      { name: 'Potato peel', bin: 1, shape: 'banana', color: '#b79364' },
      { name: 'Pear core', bin: 1, shape: 'apple', color: '#b7cc59' },
      { name: 'Watermelon rind', bin: 1, shape: 'banana', color: '#70b268' },
      { name: 'Wilted lettuce', bin: 1, shape: 'leaf', color: '#87bb69' },
      { name: 'Clean cardboard', bin: 2, shape: 'box', color: '#d7a56c' },
      { name: 'Clean aluminum foil', bin: 2, shape: 'paper', color: '#bac6ce' },
      { name: 'Clean glass bottle', bin: 2, shape: 'bottle', color: '#8bc8b1' },
      { name: 'Office paper', bin: 2, shape: 'paper', color: '#f6f4e6' },
      { name: 'Clean plastic bottle', bin: 2, shape: 'bottle', color: '#b2ddea' },
      { name: 'Metal food can', bin: 2, shape: 'can', color: '#a6bccb' },
      { name: 'Paperboard cereal box', bin: 2, shape: 'box', color: '#e8ae65' },
      { name: 'Clean glass jar', bin: 2, shape: 'container', color: '#b9dccd' },
      { name: 'Clean paper bag', bin: 2, shape: 'bag', color: '#cda778' },
      { name: 'Empty milk jug', bin: 2, shape: 'bottle', color: '#e5edf0' }
    ]
  });
  const root = document.getElementById('trash-game');
  if (!root) return;
  const panel = document.getElementById('tg-panel');
  const itemElement = document.getElementById('tg-item');
  const canvas = document.getElementById('tg-art');
  const ctx = canvas.getContext('2d');
  const binsElement = document.getElementById('tg-bins');
  let state = 'PLAY_PROMPT', level = 1, records = [], index = 0, busy = false, deadline = 0;
  let timerFrame = 0, remainingMs = 0, activeFlight = null, flightComplete = false;
  let activeBoss = null, bossPausedFrom = null;
  function destroyBoss() {
    if (!activeBoss) return;
    activeBoss.destroy();
    activeBoss = null;
    bossPausedFrom = null;
  }
  const introTimers = [];
  function clearIntroTimers() {
    while (introTimers.length) clearTimeout(introTimers.pop());
  }
  const tutTimers = [];
  let tutCursorFrame = 0;
  let tutMusic = null;
  let levelMusic = null;
  let isMuted = false;
  function stopLevelMusic(reset = true) {
    if (!levelMusic) return;
    levelMusic.pause();
    if (reset) levelMusic.currentTime = 0;
  }
  function startLevelMusic() {
    if (!root.dataset.levelMusic) return;
    if (!levelMusic) {
      levelMusic = new Audio(root.dataset.levelMusic);
      levelMusic.loop = true;
      levelMusic.volume = 0.45;
    }
    levelMusic.muted = isMuted;
    levelMusic.play().catch(() => {});
  }
  function stopTutorialMedia() {
    while (tutTimers.length) clearTimeout(tutTimers.pop());
    cancelAnimationFrame(tutCursorFrame);
    if (tutMusic) {
      tutMusic.pause();
      tutMusic.currentTime = 0;
    }
    root.querySelector('.tg-tut-layer')?.remove();
  }
  function playSfx(url) {
    if (!url || isMuted) return;
    try {
      const a = new Audio(url);
      a.volume = 0.7;
      a.play().catch(() => {});
    } catch {}
  }
  const pauseButton = document.getElementById('tg-pause-button');
  const muteButton = document.getElementById('tg-mute-button');
  const pauseOverlay = document.getElementById('tg-pause');
  const resumeButton = document.getElementById('tg-resume');
  function syncMuteUI() {
    if (levelMusic) levelMusic.muted = isMuted;
    if (tutMusic) tutMusic.muted = isMuted;
    activeBoss?.setMuted(isMuted);
    if (muteButton) {
      muteButton.textContent = isMuted ? 'UNMUTE' : 'MUTE';
      muteButton.classList.toggle('is-muted', isMuted);
      muteButton.setAttribute('aria-pressed', String(isMuted));
    }
  }
  muteButton?.addEventListener('click', () => {
    isMuted = !isMuted;
    syncMuteUI();
    root.focus({ preventScroll: true });
  });
  pauseButton.addEventListener('click', togglePause);
  resumeButton.addEventListener('click', togglePause);
  const progress = JSON.parse(document.getElementById('tg-saved').textContent);
  const saveForm = document.getElementById('tg-save');
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  const map = document.getElementById('tg-map');
  document.getElementById('tg-pause-retry').addEventListener('click', retryFromPause);
  document.getElementById('tg-main-menu').addEventListener('click', abandonRound);
  function showMap() {
    if (['PLAYING', 'PAUSED', 'LEVEL_INTRO', 'LEVEL_ENDING'].includes(state)) return;
    setState('LEVEL_SELECT');
    panel.hidden = true;
    map.replaceChildren();
    const heading = document.createElement('h2');
    heading.textContent = 'LEVEL SELECT';
    map.append(heading);
    for (let row = 0; row < 2; row++) {
      const road = document.createElement('div');
      road.className = 'tg-level-row';
      for (let column = 0; column < 5; column++) {
        const number = row * 5 + column + 1;
        const result = progress.levels[number];
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'tg-level-node';
        node.disabled = number > progress.highestUnlocked;
        node.setAttribute('aria-label', `Level ${number}, ${node.disabled ? 'locked' : 'unlocked'}, ${result?.stars ?? 0} stars`);
        const numberLabel = document.createElement('strong');
        numberLabel.textContent = number;
        if (node.disabled) {
          const lock = document.createElement('span');
          lock.className = 'tg-level-lock';
          lock.setAttribute('aria-hidden', 'true');
          lock.innerHTML = '<svg viewBox="0 0 12 14" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="1" width="6" height="5" stroke="#ffe14d" stroke-width="2"/><rect x="1" y="6" width="10" height="7" fill="#ffe14d"/><rect x="5" y="8" width="2" height="3" fill="#14152b"/></svg>';
          numberLabel.append(lock);
        }
        const slots = document.createElement('span');
        slots.className = 'tg-map-stars';
        for (let i = 0; i < 3; i++) {
          const star = document.createElement('span');
          star.textContent = '★';
          if (i < (result?.stars ?? 0)) star.className = 'earned';
          slots.append(star);
        }
        const percentage = document.createElement('span');
        percentage.textContent = result ? `${result.accuracy.toFixed(1)}%` : '--%';
        node.append(numberLabel, slots, percentage);
        node.addEventListener('click', () => {
          if (state !== 'LEVEL_SELECT' || number > progress.highestUnlocked) return;
          level = number;
          start();
        });
        road.append(node);
      }
      map.append(road);
    }
    const bossRow = document.createElement('div');
    bossRow.className = 'tg-boss-row';
    const bossLocked = 11 > progress.highestUnlocked;
    const bossNode = document.createElement('button');
    bossNode.type = 'button';
    bossNode.className = bossLocked ? 'tg-level-node is-locked' : 'tg-level-node';
    bossNode.setAttribute('aria-label', `Boss Level, ${bossLocked ? 'locked' : 'unlocked'}`);
    const bossLabel = document.createElement('strong');
    bossLabel.textContent = '?';
    if (bossLocked) {
      const lock = document.createElement('span');
      lock.className = 'tg-level-lock';
      lock.setAttribute('aria-hidden', 'true');
      lock.innerHTML = '<svg viewBox="0 0 12 14" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="1" width="6" height="5" stroke="#ffe14d" stroke-width="2"/><rect x="1" y="6" width="10" height="7" fill="#ffe14d"/><rect x="5" y="8" width="2" height="3" fill="#14152b"/></svg>';
      bossLabel.append(lock);
    }
    bossNode.append(bossLabel);
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    const ARROW_EMOJI = {
      ArrowUp: '\u2B06\uFE0F',
      ArrowDown: '\u2B07\uFE0F',
      ArrowLeft: '\u2B05\uFE0F',
      ArrowRight: '\u27A1\uFE0F',
    };
    const openBossSecretPrompt = () => {
      const existing = map.querySelector('.tg-boss-pw-modal');
      if (existing) existing.remove();
      const seq = [];
      const modal = document.createElement('div');
      modal.className = 'tg-boss-pw-modal';
      const card = document.createElement('form');
      card.className = 'tg-boss-pw-card';
      const title = document.createElement('h3');
      title.textContent = '???';
      const input = document.createElement('input');
      input.type = 'text';
      input.readOnly = true;
      input.className = 'tg-boss-code-input';
      input.setAttribute('aria-label', '10-character entry field');
      const err = document.createElement('p');
      err.className = 'tg-boss-pw-error';
      const syncDisplay = () => {
        const slots = Array.from({ length: 10 }, (_, idx) => {
          if (idx >= seq.length) return '_';
          const k = seq[idx];
          return ARROW_EMOJI[k] || k.toUpperCase();
        });
        input.value = slots.join(' ');
      };
      syncDisplay();
      const tryUnlock = () => {
        if (seq.length === 10 && seq.every((k, i) => k === KONAMI[i])) {
          modal.remove();
          level = 11;
          start();
          return true;
        }
        return false;
      };
      input.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          modal.remove();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          if (!tryUnlock()) {
            err.textContent = 'LOCKED';
            seq.length = 0;
            syncDisplay();
          }
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          seq.pop();
          err.textContent = '';
          syncDisplay();
          return;
        }
        let token = null;
        if (ARROW_EMOJI[e.key]) {
          token = e.key;
        } else if (/^[a-z0-9]$/i.test(e.key)) {
          token = e.key.toLowerCase();
        }
        if (!token) return;
        e.preventDefault();
        if (seq.length >= 10) return;
        seq.push(token);
        err.textContent = '';
        syncDisplay();
        if (seq.length === 10) {
          setTimeout(() => {
            if (!document.body.contains(modal)) return;
            if (!tryUnlock()) {
              err.textContent = 'LOCKED';
            }
          }, 140);
        }
      });
      const actions = document.createElement('div');
      actions.className = 'tg-boss-pw-actions';
      const enterBtn = document.createElement('button');
      enterBtn.type = 'submit';
      enterBtn.textContent = 'ENTER';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = 'CANCEL';
      cancelBtn.addEventListener('click', () => modal.remove());
      card.addEventListener('submit', e => {
        e.preventDefault();
        if (!tryUnlock()) {
          err.textContent = 'LOCKED';
          seq.length = 0;
          syncDisplay();
          input.focus({ preventScroll: true });
        }
      });
      actions.append(enterBtn, cancelBtn);
      card.append(title, input, err, actions);
      modal.append(card);
      map.append(modal);
      input.focus({ preventScroll: true });
    };
    bossNode.addEventListener('click', () => {
      if (state !== 'LEVEL_SELECT') return;
      if (bossLocked) {
        openBossSecretPrompt();
        return;
      }
      level = 11;
      start();
    });
    bossRow.append(bossNode);
    map.append(bossRow);
    map.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
  const buttons = CONFIG.bins.map((name, bin) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tg-bin tg-bin-${bin}`;
    button.innerHTML = `<span class="tg-bin-art" aria-hidden="true"><span class="tg-bin-icon">${['▤', '♧', '♻'][bin]}</span></span><span class="tg-key" aria-hidden="true">${bin + 1}</span><strong>${name}</strong><span class="tg-score"></span>`;
    button.addEventListener('click', () => sortItem(bin));
    binsElement.append(button);
    return button;
  });
  function setState(next) {
    state = next;
    root.dataset.state = next;
    const showControls = ['PLAYING', 'BOSS_CUTSCENE', 'BOSS_FIGHT'].includes(next);
    pauseButton.hidden = !showControls;
    if (muteButton) muteButton.hidden = !showControls;
    pauseOverlay.hidden = next !== 'PAUSED';
    map.hidden = next !== 'LEVEL_SELECT';
    const helpEl = root.querySelector('.tg-help');
    if (helpEl) {
      helpEl.textContent = next === 'BOSS_FIGHT'
        ? 'A/D or \u2190/\u2192 Move \u00b7 Space Jump \u00b7 E Kick \u00b7 Click Bin to Sort'
        : 'Use 1/2/3 keys to sort trash or click a bin';
    }
    buttons.forEach(button => { button.disabled = next !== 'PLAYING' || busy; });
  }
  function stars(accuracy) { return CONFIG.thresholds.filter(threshold => accuracy >= threshold).length; }
  function showPanel(title, detail, label, action) {
    panel.classList.remove('play');
    panel.replaceChildren();
    const heading = document.createElement('h2');
    heading.textContent = title;
    const text = document.createElement('p');
    text.textContent = detail;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action, { once: true });
    panel.append(heading, text, button);
    panel.hidden = false;
    button.focus({ preventScroll: true });
  }
  function drawItemOn(targetCtx, item) {
    targetCtx.clearRect(0, 0, 24, 24);
    const rect = (x, y, w, h, color = item.color) => { targetCtx.fillStyle = color; targetCtx.fillRect(x, y, w, h); };
    switch (item.shape) {
      case 'bottle': rect(10, 2, 5, 4); rect(8, 6, 9, 15); rect(9, 11, 7, 5, '#e6f2d5'); break;
      case 'can': rect(7, 4, 11, 17); rect(7, 3, 11, 2, '#ecf6ff'); rect(8, 10, 9, 5, '#e94751'); break;
      case 'banana': rect(5, 5, 4, 11); rect(8, 13, 5, 6); rect(12, 15, 7, 4); rect(17, 11, 4, 5); rect(5, 3, 3, 3, '#805c36'); break;
      case 'apple': rect(6, 4, 13, 5); rect(9, 9, 7, 8, '#fff0cb'); rect(6, 17, 13, 4); rect(12, 1, 2, 3, '#685133'); break;
      case 'egg': rect(7, 9, 12, 10); rect(9, 19, 8, 2); rect(7, 6, 3, 5); rect(13, 7, 3, 4); break;
      case 'cup': rect(5, 4, 15, 3); rect(7, 7, 11, 9); rect(9, 16, 7, 5); break;
      case 'wrapper': rect(6, 7, 13, 11); rect(2, 5, 4, 15); rect(19, 5, 3, 15); rect(9, 10, 7, 3, '#fff0cb'); break;
      case 'tea': rect(12, 2, 1, 8, '#fff0cb'); rect(5, 2, 7, 1, '#fff0cb'); rect(3, 3, 4, 5, '#6ed68a'); rect(8, 10, 11, 11); break;
      case 'container': rect(4, 7, 16, 14); rect(3, 5, 18, 3, '#eef3e7'); rect(7, 10, 2, 8, '#ffffff'); break;
      case 'box': rect(3, 5, 18, 16); rect(11, 5, 3, 16, '#f2d6a1'); rect(3, 4, 18, 2, '#825d40'); break;
      case 'bag': rect(5, 5, 14, 16); rect(5, 3, 14, 3, '#e9bd83'); rect(8, 9, 8, 6, '#fff0cb'); break;
      case 'fork': rect(10, 10, 3, 12); rect(5, 3, 2, 8); rect(10, 3, 3, 8); rect(16, 3, 2, 8); rect(5, 10, 13, 3); break;
      case 'glove': rect(7, 9, 11, 11); rect(5, 2, 3, 12); rect(9, 1, 3, 10); rect(13, 3, 3, 9); rect(17, 5, 3, 9); rect(3, 12, 5, 5); break;
      case 'sponge': rect(3, 7, 17, 12); rect(3, 16, 17, 3, '#547b4c'); rect(6, 9, 2, 2, '#93793d'); rect(12, 11, 3, 2, '#93793d'); break;
      case 'pile': rect(3, 17, 19, 4); rect(6, 12, 13, 5); rect(9, 8, 7, 4); break;
      case 'carrot': rect(7, 7, 11, 5); rect(9, 12, 7, 5); rect(11, 17, 3, 5); rect(11, 2, 3, 5, '#81b354'); break;
      case 'bread': rect(4, 6, 16, 15); rect(7, 3, 10, 5); rect(7, 8, 10, 10, '#f0d7a3'); break;
      case 'leaf': rect(4, 9, 16, 7); rect(7, 6, 10, 13); rect(10, 3, 4, 19); rect(11, 8, 2, 14, '#526b38'); break;
      case 'grass': rect(4, 16, 16, 5); rect(4, 8, 3, 9); rect(9, 4, 3, 14); rect(15, 7, 3, 12); rect(19, 12, 2, 8); break;
      default: rect(4, 4, 16, 17); rect(6, 7, 12, 2, '#59586b'); rect(6, 11, 7, 2, '#59586b'); rect(6, 15, 12, 2, '#59586b');
    }
    if (item.soiled) {
      rect(6, 10, 5, 3, '#75452c');
      rect(12, 14, 6, 4, '#9c6234');
      rect(9, 17, 3, 2, '#75452c');
    }
  }
  function draw(item) { drawItemOn(ctx, item); }
  function showItem() {
    document.getElementById('tg-progress').textContent = `ITEMS ${index} / ${records.length}`;
    if (index < records.length) {
      draw(records[index].item);
      document.getElementById('tg-name').textContent = records[index].item.name;
    }
  }
  let binOrder = [0, 1, 2];
  function applyBinOrder() {
    binsElement.replaceChildren(...binOrder.map(bin => buttons[bin]));
    binOrder.forEach((bin, slot) => {
      buttons[bin].querySelector('.tg-key').textContent = String(slot + 1);
    });
  }
  function swapBins() {
    const prev = binOrder.slice();
    do {
      for (let i = binOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [binOrder[i], binOrder[j]] = [binOrder[j], binOrder[i]];
      }
    } while (binOrder.every((b, i) => b === prev[i]));
    applyBinOrder();
  }
  function start() {
    clearTyping();
    clearIntroTimers();
    stopLevelMusic(true);
    destroyBoss();
    if (level === 11 && typeof window.createBossBattle === 'function') {
      panel.hidden = true;
      map.hidden = true;
      setState('BOSS_CUTSCENE');
      activeBoss = window.createBossBattle(root, {
        items: CONFIG.items,
        muted: isMuted,
        drawItem: drawItemOn,
        sprites: {
          idle: root.dataset.bossPlayerIdle || '',
          run: root.dataset.bossPlayerRun || '',
          jump: root.dataset.bossPlayerJump || '',
          slash: root.dataset.bossSlash || '',
          tpose: root.dataset.bossTpose || '',
          handsup: root.dataset.bossHandsup || '',
        },
        sounds: {
          cutsceneMusic: root.dataset.bossCutsceneMusic || '',
          music: root.dataset.bossMusic || '',
          kick: root.dataset.bossKick || '',
          slashSfx: root.dataset.bossSlashSfx || '',
          tposeSfx: root.dataset.bossTposeSfx || '',
          gameoverMusic: root.dataset.bossGameoverMusic || '',
          victoryMusic: root.dataset.bossVictoryMusic || '',
          hamon: root.dataset.bossHamon || '',
          binsBing: root.dataset.bossBinsBing || '',
          pop: root.dataset.popSound || '',
          click: root.dataset.clickSound || '',
        },
        onStateChange(next) {
          setState(next);
        },
        onVictory(bossRecords) {
          records = bossRecords;
          destroyBoss();
          results();
        },
        onExitToMap() {
          destroyBoss();
          setState('TITLE');
          showMap();
        },
      });
      activeBoss.start();
      return;
    }
    busy = false;
    index = 0;
    binOrder = [0, 1, 2];
    applyBinOrder();
    const lvlCfg = CONFIG.levels[level - 1];
    records = Array.from({ length: lvlCfg.count }, (_, n) => {
      const category = CONFIG.items.filter(item => item.bin === n % CONFIG.bins.length && (lvlCfg.soiled || !item.soiled));
      const item = category[Math.floor(Math.random() * category.length)];
      return { item, correctBin: item.bin, selectedBin: null, correct: false, level };
    });
    for (let i = records.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [records[i], records[j]] = [records[j], records[i]];
    }
    buttons.forEach(button => { button.querySelector('.tg-score').textContent = ''; });
    document.getElementById('tg-level').textContent = level === 11 ? 'BOSS' : `LEVEL ${level} / 10`;
    document.getElementById('tg-time').textContent = `TIME ${lvlCfg.seconds}`;
    showItem();
    setState('LEVEL_INTRO');
    const showIntroText = (title, detail) => {
      panel.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = title;
      panel.append(heading);
      if (detail) {
        const text = document.createElement('p');
        text.textContent = detail;
        panel.append(text);
      }
      panel.hidden = false;
    };
    showIntroText(level === 11 ? 'BOSS BATTLE' : `LEVEL ${level}`, `${records.length} ITEMS · ${lvlCfg.seconds}S · ${lvlCfg.note}`);
    introTimers.push(setTimeout(() => {
      if (state !== 'LEVEL_INTRO') return;
      showIntroText('READY?');
    }, 1300));
    introTimers.push(setTimeout(() => {
      if (state !== 'LEVEL_INTRO') return;
      showIntroText('GO!');
    }, 2150));
    introTimers.push(setTimeout(() => {
      if (state !== 'LEVEL_INTRO') return;
      panel.hidden = true;
      deadline = performance.now() + lvlCfg.seconds * 1000;
      setState('PLAYING');
      startLevelMusic();
      root.focus({ preventScroll: true });
      timerFrame = requestAnimationFrame(tick);
    }, 2800));
  }
  const playPrompt = document.createElement('div');
  playPrompt.className = 'tg-play-prompt';
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'tg-play-btn';
  playBtn.setAttribute('aria-label', 'Play');
  const playImg = document.createElement('img');
  playImg.src = root.dataset.playBtn || '';
  playImg.alt = '';
  const playLabel = document.createElement('span');
  playLabel.textContent = 'PLAY';
  playBtn.append(playImg, playLabel);
  playBtn.addEventListener('click', () => startCutscene());
  playPrompt.append(playBtn);
  root.append(playPrompt);

  const cutsceneWrap = document.createElement('div');
  cutsceneWrap.className = 'tg-cutscene';
  cutsceneWrap.hidden = true;
  const cutsceneCanvas = document.createElement('canvas');
  cutsceneCanvas.width = 320;
  cutsceneCanvas.height = 180;
  const cctx = cutsceneCanvas.getContext('2d');
  const cutsceneChar = document.createElement('img');
  cutsceneChar.className = 'tg-cutscene-char';
  cutsceneChar.src = root.dataset.characterSprite || '';
  cutsceneChar.alt = 'Main character';
  const truckBubble = document.createElement('div');
  truckBubble.className = 'tg-cutscene-bubble';
  truckBubble.hidden = true;
  const truckBubbleLine = document.createElement('span');
  truckBubbleLine.className = 'tg-cutscene-bubble-line';
  truckBubbleLine.textContent = 'good luck bud';
  truckBubble.append(truckBubbleLine);
  const charBubble = document.createElement('div');
  charBubble.className = 'tg-cutscene-bubble tg-cutscene-bubble-char';
  charBubble.hidden = true;
  for (const line of ["i've gotta get this", '"sorted" out']) {
    const span = document.createElement('span');
    span.className = 'tg-cutscene-bubble-line';
    span.textContent = line;
    charBubble.append(span);
  }
  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'tg-skip-btn';
  skipBtn.textContent = 'SKIP CUTSCENE';
  skipBtn.addEventListener('click', endCutscene);
  cutsceneWrap.append(cutsceneCanvas, cutsceneChar, truckBubble, charBubble, skipBtn);
  root.append(cutsceneWrap);

  let cutsceneFrame = 0, cutsceneStart = 0, truckTyped = false, charTyped = false;
  const typingTimers = new Set();
  function clearTyping() {
    for (const id of typingTimers) clearInterval(id);
    typingTimers.clear();
  }
  function typeLines(targets, lines, msPerChar = 28) {
    targets.forEach(el => { el.textContent = ''; });
    let li = 0, ci = 0;
    const id = setInterval(() => {
      if (li >= lines.length) {
        clearInterval(id);
        typingTimers.delete(id);
        return;
      }
      ci++;
      targets[li].textContent = lines[li].slice(0, ci);
      if (ci >= lines[li].length) {
        li++;
        ci = 0;
      }
    }, msPerChar);
    typingTimers.add(id);
  }
  const CUT_ITEMS = [
    [['#aab', 4, 3, 8, 11], ['#dde', 4, 3, 8, 2], ['#d33', 4, 7, 8, 3]],
    [['#4a8', 7, 1, 2, 4], ['#4a8', 5, 5, 6, 10], ['#8dc', 6, 7, 1, 6]],
    [['#ddd', 2, 3, 12, 10], ['#555', 4, 5, 8, 1], ['#555', 4, 8, 8, 1]],
    [['#b88a4a', 2, 4, 12, 9], ['#d9a95c', 2, 4, 12, 2], ['#8a6330', 7, 4, 2, 9]],
    [['#ee3', 3, 10, 10, 3], ['#ee3', 11, 6, 3, 5], ['#430', 13, 5, 1, 1]],
    [['#c33', 4, 2, 8, 3], ['#eec', 6, 5, 4, 6], ['#c33', 4, 11, 8, 3]],
    [['#e82', 3, 2, 10, 12], ['#fc4', 5, 6, 6, 3], ['#a50', 3, 2, 10, 1]],
    [['#e4a', 5, 5, 6, 6], ['#fa6', 2, 6, 3, 4], ['#fa6', 11, 6, 3, 4]]
  ];
  function drawCutsceneFrame(t) {
    const W = 320, H = 180;
    const T_DUMP = 1.2, N_TRASH = 14, T_BUB = 2.7, T_LEAVE = 4.0, T_PANIC_END = 4.9, T_SPEECH = 5.8, T_DONE = 7.8;
    const ease = u => 1 - (1 - u) * (1 - u);
    const truckX = s => s < T_DUMP ? -70 + 170 * ease(s / T_DUMP) : s < T_LEAVE ? 100 : 100 + Math.pow(s - T_LEAVE, 2) * 420;
    cctx.fillStyle = '#5b8bd9';
    cctx.fillRect(0, 0, W, H);
    cctx.fillStyle = '#3b3b6b';
    for (let i = 0; i < 9; i++) {
      const bx = i * 38 - 6, bh = 40 + (i * 23) % 30;
      cctx.fillRect(bx, 95 - bh, 32, bh);
      cctx.fillStyle = '#ffd23f';
      for (let r = 0; r < bh - 8; r += 10) {
        for (let k = 0; k < 3; k++) {
          if ((i + r + k) % 3) cctx.fillRect(bx + 5 + k * 9, 95 - bh + 4 + r, 5, 5);
        }
      }
      cctx.fillStyle = '#3b3b6b';
    }
    cctx.fillStyle = '#444';
    cctx.fillRect(0, 95, W, 30);
    cctx.fillStyle = '#ddd';
    for (let x = 0; x < W; x += 24) cctx.fillRect(x, 109, 12, 2);
    cctx.fillStyle = '#9a9a9a';
    cctx.fillRect(0, 125, W, 55);
    cctx.fillStyle = '#777';
    cctx.fillRect(0, 125, W, 3);
    for (let x = 0; x < W; x += 40) cctx.fillRect(x, 150, 1, 30);
    for (let i = 0; i < N_TRASH; i++) {
      const st = T_DUMP + i * 0.09, u = (t - st) / 0.5;
      if (u <= 0) continue;
      const k = Math.min(1, u);
      const px0 = 118 + (i * 53) % 92, py0 = 134 + (i * 29) % 34;
      const startX = truckX(Math.min(t, T_DUMP + 2)) - 26;
      const px = startX + (px0 - startX) * ease(k);
      const py = 88 + (py0 - 88) * k * k - Math.sin(Math.PI * k) * 18;
      const sprites = CUT_ITEMS[(i * 5) % CUT_ITEMS.length];
      for (const [col, a, b, w, h] of sprites) {
        cctx.fillStyle = col;
        cctx.fillRect(Math.round(px - 10 + a * 1.25), Math.round(py - 14 + b * 1.25), Math.ceil(w * 1.25), Math.ceil(h * 1.25));
      }
    }
    const tx = truckX(t);
    if (tx < W + 60) {
      const y = 100;
      cctx.fillStyle = '#2a8a3a'; cctx.fillRect(tx - 46, y - 32, 46, 28);
      cctx.fillStyle = '#1d6a2a'; cctx.fillRect(tx - 46, y - 32, 46, 4);
      cctx.fillStyle = '#e7e7e7'; cctx.fillRect(tx, y - 22, 22, 18);
      cctx.fillStyle = '#9df'; cctx.fillRect(tx + 10, y - 19, 9, 7);
      cctx.fillStyle = '#fff'; cctx.fillRect(tx - 30, y - 22, 10, 2); cctx.fillRect(tx - 30, y - 14, 10, 2);
      cctx.fillRect(tx - 33, y - 18, 2, 2); cctx.fillRect(tx - 19, y - 18, 2, 2);
      cctx.fillStyle = '#111';
      for (const wx of [-34, -20, 10]) cctx.fillRect(tx + wx, y - 6, 10, 10);
    }
    const showTruckBub = t > T_BUB && t < T_LEAVE + 0.3;
    truckBubble.hidden = !showTruckBub;
    if (showTruckBub) {
      truckBubble.style.left = `${Math.max(16, Math.min(84, ((tx + 10) / W) * 100))}%`;
      truckBubble.style.top = '24%';
      if (!truckTyped) {
        truckTyped = true;
        typeLines([truckBubbleLine], ['good luck bud'], 32);
      }
    }
    const showCharBub = t > T_SPEECH && t < T_DONE - 0.1;
    charBubble.hidden = !showCharBub;
    if (showCharBub && !charTyped) {
      charTyped = true;
      typeLines([...charBubble.children], ["i've gotta get this", '"sorted" out'], 28);
    }
    cutsceneChar.classList.toggle('is-panicking', t >= T_DUMP + 0.2 && t < T_PANIC_END);
    return t >= T_DONE;
  }
  function stepCutscene(now) {
    if (state !== 'INTRO') return;
    if (!cutsceneStart) cutsceneStart = now;
    const done = drawCutsceneFrame((now - cutsceneStart) / 1000);
    if (done) endCutscene();
    else cutsceneFrame = requestAnimationFrame(stepCutscene);
  }
  function startCutscene() {
    clearTyping();
    truckTyped = false;
    charTyped = false;
    truckBubbleLine.textContent = '';
    [...charBubble.children].forEach(el => { el.textContent = ''; });
    playPrompt.hidden = true;
    panel.hidden = true;
    truckBubble.hidden = true;
    charBubble.hidden = true;
    cutsceneChar.classList.remove('is-panicking');
    cutsceneWrap.style.display = '';
    cutsceneWrap.hidden = false;
    setState('INTRO');
    cutsceneStart = 0;
    cancelAnimationFrame(cutsceneFrame);
    cutsceneFrame = requestAnimationFrame(stepCutscene);
  }
  function endCutscene() {
    clearTyping();
    cancelAnimationFrame(cutsceneFrame);
    cutsceneFrame = 0;
    truckBubble.hidden = true;
    charBubble.hidden = true;
    cutsceneWrap.hidden = true;
    cutsceneWrap.style.display = 'none';
    showTitle();
  }

  function showPlayPrompt() {
    setState('PLAY_PROMPT');
    panel.hidden = true;
    cutsceneWrap.hidden = true;
    playPrompt.hidden = false;
  }
  function showTitle() {
    playPrompt.hidden = true;
    cutsceneWrap.hidden = true;
    setState('TITLE');
    panel.classList.remove('play');
    panel.replaceChildren();
    const row = document.createElement('div');
    row.className = 'tg-menu-buttons';
    const levelBtn = document.createElement('button');
    levelBtn.type = 'button';
    levelBtn.textContent = 'LEVEL SELECT';
    levelBtn.addEventListener('click', showMap);
    const tutorialBtn = document.createElement('button');
    tutorialBtn.type = 'button';
    tutorialBtn.textContent = 'TUTORIAL';
    tutorialBtn.addEventListener('click', showTutorial);
    row.append(levelBtn, tutorialBtn);
    panel.append(row);
    panel.hidden = false;
  }
  function showTutorial() {
    stopTutorialMedia();
    clearTyping();
    panel.classList.remove('play');
    panel.hidden = true;
    setState('TUTORIAL');

    const tutItems = [
      {name: 'Potato', bin: 1, shape: 'egg', color: '#c89d5c'},
      {name: 'Soda can', bin: 2, shape: 'can', color: '#7ad7e9'},
      {name: 'Chip bag', bin: 0, shape: 'bag', color: '#fb8064'}
    ];
    let tutIndex = 0;
    const drawTutItem = () => {
      document.getElementById('tg-progress').textContent = `ITEMS ${tutIndex} / ${tutItems.length}`;
      if (tutIndex < tutItems.length) {
        draw(tutItems[tutIndex]);
        document.getElementById('tg-name').textContent = tutItems[tutIndex].name;
      }
    };
    const flyTutItem = bin => {
      const from = itemElement.getBoundingClientRect();
      const to = buttons[bin].getBoundingClientRect();
      try {
        itemElement.animate([
          {transform: 'translate(0, 0) scale(1)', opacity: 1},
          {transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top - from.top}px) scale(.15)`, opacity: 0}
        ], {duration: 240, easing: 'ease-in'});
      } catch {}
      tutIndex++;
      setTimeout(drawTutItem, 240);
    };

    document.getElementById('tg-level').textContent = 'LEVEL 1 / 20';
    document.getElementById('tg-time').textContent = 'TIME 60';
    buttons.forEach(button => { button.querySelector('.tg-score').textContent = ''; });
    drawTutItem();

    if (root.dataset.tutorialMusic) {
      tutMusic = new Audio(root.dataset.tutorialMusic);
      tutMusic.loop = true;
      tutMusic.volume = 0.45;
      tutMusic.play().catch(() => {});
    }
    playSfx(root.dataset.popSound);

    const layer = document.createElement('div');
    layer.className = 'tg-tut-layer';
    const gun = document.createElement('img');
    gun.className = 'tg-tut-gun';
    gun.src = root.dataset.gun || '';
    gun.alt = '';
    const actor = document.createElement('img');
    actor.className = 'tg-tut-actor';
    actor.src = root.dataset.trashcan || '';
    actor.alt = 'Trash guide';
    const bubble = document.createElement('div');
    bubble.className = 'tg-tut-bubble';
    const cursor = document.createElement('img');
    cursor.className = 'tg-tut-cursor';
    cursor.src = root.dataset.cursor || '';
    cursor.alt = '';
    cursor.hidden = true;
    layer.append(gun, actor, bubble, cursor);
    root.append(layer);

    let cx = 90, cy = root.clientHeight * 0.22;
    const moveCursorSilly = (targetEl, duration = 850) => {
      cancelAnimationFrame(tutCursorFrame);
      if (!targetEl) return;
      cursor.hidden = false;
      const rootRect = root.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const tx = targetRect.left - rootRect.left + targetRect.width * 0.5;
      const ty = targetRect.top - rootRect.top + targetRect.height * 0.5;
      const sx = cx, sy = cy;
      const startT = performance.now();
      const step = now => {
        if (state !== 'TUTORIAL') return;
        const u = Math.min(1, (now - startT) / duration);
        const ease = 1 - Math.pow(1 - u, 3);
        const wobbleX = Math.sin(u * Math.PI * 3) * 28 * (1 - u);
        const wobbleY = Math.sin(u * Math.PI * 2) * -32 * (1 - u);
        cx = sx + (tx - sx) * ease + wobbleX;
        cy = sy + (ty - sy) * ease + wobbleY;
        cursor.style.left = `${cx}px`;
        cursor.style.top = `${cy}px`;
        if (u < 1) tutCursorFrame = requestAnimationFrame(step);
      };
      tutCursorFrame = requestAnimationFrame(step);
    };

    const say = text => {
      clearTyping();
      typeLines([bubble], [text], 20);
    };
    const sayGpt = onDone => {
      clearTyping();
      bubble.classList.add('is-teal');
      bubble.replaceChildren();
      const pre = document.createTextNode('');
      const bold = document.createElement('strong');
      const post = document.createTextNode('');
      bubble.append(pre, bold, post);
      const parts = [
        {node: pre, text: "⚠️GPT SORTING MODE INITIATED ⚠️ Wow—you just entered a trash sorting rabbit hole! And honestly? I'm impressed ✨. This isn't just about recycling, this is a "},
        {node: bold, text: 'massive'},
        {node: post, text: ' step towards a lifelong habit of pollution prevention.'}
      ];
      let pi = 0, ci = 0;
      const id = setInterval(() => {
        if (state !== 'TUTORIAL') {
          clearInterval(id);
          typingTimers.delete(id);
          return;
        }
        if (pi >= parts.length) {
          clearInterval(id);
          typingTimers.delete(id);
          if (onDone) onDone();
          return;
        }
        ci++;
        parts[pi].node.textContent = parts[pi].text.slice(0, ci);
        if (ci >= parts[pi].text.length) {
          pi++;
          ci = 0;
        }
      }, 16);
      typingTimers.add(id);
    };
    const at = (ms, fn) => tutTimers.push(setTimeout(() => { if (state === 'TUTORIAL') fn(); }, ms));

    say("welcome to the tutorial let's get started");
    at(2200, () => {
      moveCursorSilly(document.getElementById('tg-time'), 900);
      say('this is how much time you have left to sort.. enjoy your nonexistent work-life balance!');
    });
    at(5400, () => {
      moveCursorSilly(document.getElementById('tg-level'), 850);
      say('this is where you are level-wise');
    });
    at(7900, () => {
      moveCursorSilly(document.getElementById('tg-progress'), 850);
      say('this is how many items you have left');
    });
    at(10500, () => {
      moveCursorSilly(itemElement, 900);
      say("this is the current item to sort, let's try sorting it by pressing one of the bins (or their number key)..");
    });
    at(13800, () => moveCursorSilly(buttons[0], 600));
    at(14550, () => moveCursorSilly(buttons[1], 600));
    at(15300, () => moveCursorSilly(buttons[2], 650));
    at(16050, () => {
      say('i think this is here because you can like make electricity with potatoes');
    });
    at(19100, () => {
      playSfx(root.dataset.gunSound);
      gun.classList.add('is-out');
      actor.classList.add('is-nervous');
    });
    at(19900, () => {
      say("i meant to say it's compost!!!!");
      moveCursorSilly(buttons[1], 450);
    });
    at(20450, () => {
      playSfx(root.dataset.clickSound);
      flyTutItem(1);
    });
    at(21300, () => {
      gun.classList.remove('is-out');
      actor.classList.remove('is-nervous');
      say('now we only have two items left to sort! hey chat gpt can you sort these for me');
    });
    at(24600, () => {
      cursor.hidden = true;
      actor.src = root.dataset.robot || '';
      actor.alt = 'ChatGPT robot';
      sayGpt(() => {
        at(450, () => {
          bubble.hidden = true;
          playSfx(root.dataset.clickSound);
          flyTutItem(2);
        });
        at(730, () => {
          playSfx(root.dataset.clickSound);
          flyTutItem(0);
        });
        at(1000, () => {
          stopTutorialMedia();
          setState('TUTORIAL_DONE');
          panel.replaceChildren();
          const heading = document.createElement('h2');
          heading.textContent = 'Tutorial Completed!';
          const row = document.createElement('div');
          row.className = 'tg-menu-buttons';
          const mainBtn = document.createElement('button');
          mainBtn.type = 'button';
          mainBtn.textContent = 'MAIN MENU';
          mainBtn.addEventListener('click', showTitle);
          const levelBtn = document.createElement('button');
          levelBtn.type = 'button';
          levelBtn.textContent = 'LEVEL SELECT';
          levelBtn.addEventListener('click', showMap);
          row.append(mainBtn, levelBtn);
          panel.append(heading, row);
          panel.hidden = false;
        });
      });
    });
  }
  function retryFromPause() {
    if (state !== 'PAUSED') return;
    if (bossPausedFrom && activeBoss) {
      bossPausedFrom = null;
      activeBoss.retry();
      root.focus({ preventScroll: true });
      return;
    }
    clearTyping();
    cancelAnimationFrame(timerFrame);
    const flight = activeFlight;
    activeFlight = null;
    flight?.cancel();
    flightComplete = false;
    busy = false;
    start();
  }
  function abandonRound() {
    if (state !== 'PAUSED') return;
    stopLevelMusic(true);
    destroyBoss();
    clearTyping();
    setState('TITLE');
    cancelAnimationFrame(timerFrame);
    const flight = activeFlight;
    activeFlight = null;
    flight?.cancel();
    flightComplete = false;
    busy = false;
    records = [];
    index = 0;
    deadline = 0;
    remainingMs = 0;
    document.getElementById('tg-level').textContent = '';
    document.getElementById('tg-time').textContent = '';
    document.getElementById('tg-progress').textContent = '';
    showTitle();
  }
  function togglePause() {
    if (state === 'BOSS_CUTSCENE' || state === 'BOSS_FIGHT') {
      bossPausedFrom = state;
      activeBoss?.pause();
      setState('PAUSED');
      resumeButton.focus({ preventScroll: true });
      return;
    }
    if (state === 'PAUSED' && bossPausedFrom) {
      const targetState = bossPausedFrom;
      bossPausedFrom = null;
      setState(targetState);
      activeBoss?.resume();
      root.focus({ preventScroll: true });
      return;
    }
    if (state === 'PLAYING') {
      remainingMs = deadline - performance.now();
      if (remainingMs <= 0) { end(); return; }
      cancelAnimationFrame(timerFrame);
      activeFlight?.pause();
      stopLevelMusic(false);
      setState('PAUSED');
      resumeButton.focus({ preventScroll: true });
    } else if (state === 'PAUSED') {
      deadline = performance.now() + remainingMs;
      setState('PLAYING');
      startLevelMusic();
      if (flightComplete) finishFlight();
      else activeFlight?.play();
      root.focus({ preventScroll: true });
      timerFrame = requestAnimationFrame(tick);
    }
  }
  function finishFlight() {
    // A completion queued just before pause must wait until resume.
    if (state === 'PAUSED') { flightComplete = true; return; }
    activeFlight = null;
    flightComplete = false;
    busy = false;
    if (state !== 'PLAYING') return;
    if (index === records.length) end();
    else {
      if (CONFIG.levels[level - 1].swapAt.includes(index)) swapBins();
      showItem();
      buttons.forEach(button => { button.disabled = false; });
    }
  }
  function tick(now) {
    if (state !== 'PLAYING') return;
    const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
    document.getElementById('tg-time').textContent = `TIME ${remaining}`;
    if (!remaining) end();
    else timerFrame = requestAnimationFrame(tick);
  }
  function sortItem(bin) {
    if (state !== 'PLAYING' || busy) return;
    if (performance.now() >= deadline) { end(); return; }
    busy = true;
    buttons.forEach(button => { button.disabled = true; });
    const record = records[index];
    record.selectedBin = bin;
    record.correct = bin === record.correctBin;
    const from = itemElement.getBoundingClientRect();
    const to = buttons[bin].getBoundingClientRect();
    let animation;
    try {
      animation = itemElement.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top - from.top}px) scale(.15)`, opacity: 0 }
      ], { duration: CONFIG.flight, easing: 'ease-in' });
    } catch { /* Advance even when the browser cannot animate this item. */ }
    index++;
    document.getElementById('tg-progress').textContent = `ITEMS ${index} / ${records.length}`;
    activeFlight = animation;
    if (!animation?.finished) { finishFlight(); return; }
    animation.finished.catch(() => { }).then(() => {
      if (activeFlight === animation) finishFlight();
    });
  }

  function end() {
    if (state !== 'PLAYING') return;
    stopLevelMusic(true);
    cancelAnimationFrame(timerFrame);
    setState('LEVEL_ENDING');
    const expWrap = document.createElement('div');
    expWrap.className = 'tg-explosion';
    const expImg = document.createElement('img');
    expImg.src = `${root.dataset.explosion || ''}?t=${Date.now()}`;
    expImg.alt = 'Explosion';
    expWrap.append(expImg);
    root.append(expWrap);
    if (expImg.animate) {
      expImg.animate([
        { transform: 'scale(0.35)', opacity: 1, offset: 0 },
        { transform: 'scale(2.8)', opacity: 1, offset: 0.45 },
        { transform: 'scale(3.4)', opacity: 0, offset: 1 }
      ], { duration: 750, easing: 'ease-out', fill: 'forwards' });
    }
    setTimeout(() => {
      expWrap.remove();
      setTimeout(results, 500);
    }, 750);
  }
  async function results() {
    const accuracies = CONFIG.bins.map((_, bin) => {
      const belonging = records.filter(record => record.correctBin === bin);
      const correct = belonging.filter(record => record.correct).length;
      const accuracy = belonging.length ? correct / belonging.length * 100 : (level === 11 ? 100 : 0);
      buttons[bin].querySelector('.tg-score').textContent = `${correct} / ${belonging.length}\n${accuracy.toFixed(1)}%`;
      return accuracy;
    });
    const accuracy = accuracies.reduce((sum, value) => sum + value, 0) / CONFIG.bins.length;
    const earned = stars(accuracy);
    const canUnlockOrSave = level <= progress.highestUnlocked;
    const canSaveToServer = Boolean(saveForm && canUnlockOrSave);
    if (canUnlockOrSave) {
      const bestAccuracy = Math.max(progress.levels[level]?.accuracy ?? 0, accuracy);
      progress.levels[level] = { accuracy: bestAccuracy, stars: stars(bestAccuracy) };
      if (earned) progress.highestUnlocked = Math.max(progress.highestUnlocked, Math.min(level + 1, CONFIG.levels.length));
    }
    let saveMessage = '';
    if (canSaveToServer) {
      const data = new FormData(saveForm);
      data.set('level', level);
      data.set('accuracy', accuracy);
      try {
        const response = await fetch(saveForm.action, { method: 'POST', body: data, signal: AbortSignal.timeout(5000) });
        if (response.status === 403) { location.reload(); return; }
        if (!response.ok) throw new Error('Save failed');
        Object.assign(progress, await response.json());
      } catch {
        saveMessage = ' · PROGRESS NOT SAVED';
      }
    }
    const final = earned > 0 && level === CONFIG.levels.length;
    setState(final ? 'GAME_COMPLETE' : earned ? 'COMPLETE' : 'FAILED');
    panel.classList.remove('play');
    panel.replaceChildren();

    const topSection = document.createElement('div');
    topSection.className = 'tg-overview-top';

    const stampRow = document.createElement('div');
    stampRow.className = 'tg-stamp-row';
    const stampMap = [root.dataset.notgood, root.dataset.goodenough, root.dataset.goodgood, root.dataset.verygood];
    const stampImg = document.createElement('img');
    stampImg.className = 'tg-stamp-img';
    stampImg.src = stampMap[earned] || '';
    stampImg.alt = earned === 0 ? 'Not good' : earned === 1 ? 'Good enough' : earned === 2 ? 'Good' : 'Very good';
    stampRow.append(stampImg);

    let stampBubble = null;
    if (earned === 0) {
      stampBubble = document.createElement('div');
      stampBubble.className = 'tg-stamp-bubble';
      stampRow.append(stampBubble);
    }

    const heading = document.createElement('h2');
    heading.textContent = (final || level === 11) ? 'FINAL LEVEL COMPLETED' : earned ? 'LEVEL COMPLETE' : 'LEVEL FAILED';

    const starsRow = document.createElement('div');
    starsRow.className = 'tg-stars';
    starsRow.setAttribute('aria-label', `${earned} of 3 stars`);
    const starEls = [];
    for (let i = 0; i < 3; i++) {
      const star = document.createElement('span');
      star.className = 'tg-star';
      starsRow.append(star);
      starEls.push(star);
    }

    const accuracyLine = document.createElement('p');
    accuracyLine.className = 'tg-accuracy-line';
    accuracyLine.textContent = 'ACCURACY: 0.0%';

    topSection.append(stampRow, heading, starsRow, accuracyLine);

    const overviewBox = document.createElement('div');
    overviewBox.className = 'tg-overview-box';

    const leftCol = document.createElement('div');
    leftCol.className = 'tg-overview-left';

    const catList = document.createElement('div');
    catList.className = 'tg-cat-list';

    const missedBox = document.createElement('div');
    missedBox.className = 'tg-missed-box';
    const defaultPrompt = 'HOVER OVER A CATEGORY TO SEE WHICH ITEMS YOU MISSED';
    missedBox.textContent = defaultPrompt;

    const catRows = [];
    CONFIG.bins.forEach((binName, binIdx) => {
      const belonging = records.filter(record => record.correctBin === binIdx);
      const correctCount = belonging.filter(record => record.correct).length;
      const missedItems = belonging.filter(record => !record.correct).map(record => record.item.name);

      const rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = `tg-cat-row tg-cat-row-${binIdx}`;
      const nameSpan = document.createElement('span');
      nameSpan.textContent = binName.toUpperCase();
      const countSpan = document.createElement('span');
      countSpan.textContent = `${correctCount} / ${belonging.length}`;
      rowBtn.append(nameSpan, countSpan);

      const showMissed = () => {
        catRows.forEach(r => r.classList.remove('is-active'));
        rowBtn.classList.add('is-active');
        missedBox.replaceChildren();
        const label = document.createElement('strong');
        label.textContent = `${binName.toUpperCase()} MISSED:`;
        const detail = document.createElement('span');
        detail.textContent = missedItems.length ? missedItems.join(', ') : 'None';
        missedBox.append(label, detail);
      };
      rowBtn.addEventListener('mouseenter', showMissed);
      rowBtn.addEventListener('focus', showMissed);
      catList.append(rowBtn);
      catRows.push(rowBtn);
    });

    leftCol.append(catList, missedBox);

    const actionsCol = document.createElement('div');
    actionsCol.className = 'tg-overview-actions';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.textContent = 'REPLAY';
    replayBtn.addEventListener('click', () => start());
    actionsCol.append(replayBtn);

    if (final || level === 11) {
      const levelSelectBtn = document.createElement('button');
      levelSelectBtn.type = 'button';
      levelSelectBtn.textContent = 'LEVEL SELECT';
      levelSelectBtn.addEventListener('click', showMap);
      actionsCol.append(levelSelectBtn);
    } else if (earned >= 1) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.textContent = 'NEXT';
      nextBtn.addEventListener('click', () => {
        level++;
        start();
      });
      actionsCol.append(nextBtn);
    }

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.textContent = 'MAIN MENU';
    menuBtn.addEventListener('click', showTitle);
    actionsCol.append(menuBtn);

    overviewBox.append(leftCol, actionsCol);
    panel.append(topSection, overviewBox);
    panel.hidden = false;

    const lit = [false, false, false];
    const openZoomModal = () => {
      const existing = root.querySelector('.tg-zoom-modal');
      if (existing) existing.remove();
      const modal = document.createElement('div');
      modal.className = 'tg-zoom-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      const card = document.createElement('div');
      card.className = 'tg-zoom-card';
      const zoomImg = document.createElement('img');
      zoomImg.src = root.dataset.utriedZoom || root.dataset.utried || '';
      zoomImg.alt = 'At least you tried close-up';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'tg-zoom-close';
      closeBtn.setAttribute('aria-label', 'Close');
      closeBtn.textContent = 'X';
      closeBtn.addEventListener('click', () => modal.remove());
      modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
      card.append(zoomImg, closeBtn);
      modal.append(card);
      root.append(modal);
    };
    const lightStar = idx => {
      if (lit[idx]) return;
      lit[idx] = true;
      if (earned === 1 && idx === 0 && root.dataset.utried) {
        const magnifyBtn = document.createElement('button');
        magnifyBtn.type = 'button';
        magnifyBtn.className = 'tg-magnify-btn';
        magnifyBtn.setAttribute('aria-label', 'Inspect star');
        magnifyBtn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" stroke-width="2"/><path d="M10 10L14.5 14.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>';
        magnifyBtn.addEventListener('click', openZoomModal);
        const utriedImg = document.createElement('img');
        utriedImg.className = 'tg-utried-star';
        utriedImg.src = root.dataset.utried;
        utriedImg.alt = 'At least you tried';
        starsRow.prepend(magnifyBtn);
        starEls[0].replaceWith(utriedImg);
      } else {
        starEls[idx].classList.add('earned');
      }
    };

    const isResultsActive = () => ['COMPLETE', 'FAILED', 'GAME_COMPLETE'].includes(state);
    requestAnimationFrame(() => {
      if (isResultsActive()) heading.classList.add('is-shown');
    });
    setTimeout(() => {
      if (isResultsActive()) starsRow.classList.add('is-shown');
    }, 350);
    const countDelay = 700;
    const countDuration = 850;
    setTimeout(() => {
      if (!isResultsActive()) return;
      accuracyLine.classList.add('is-shown');
      const startTime = performance.now();
      function animateCount(now) {
        if (!isResultsActive()) return;
        const u = Math.min(1, (now - startTime) / countDuration);
        const currentVal = accuracy * u;
        accuracyLine.textContent = `ACCURACY: ${currentVal.toFixed(1)}%${saveMessage}`;
        CONFIG.thresholds.forEach((threshold, i) => {
          if (i < earned && currentVal >= threshold) lightStar(i);
        });
        if (u < 1) {
          requestAnimationFrame(animateCount);
        } else {
          accuracyLine.textContent = `ACCURACY: ${accuracy.toFixed(1)}%${saveMessage}`;
          for (let i = 0; i < earned; i++) lightStar(i);
          // Fast slam reaction PNG down above heading (no screenshake, no ripple)
          stampImg.style.opacity = '1';
          if (stampImg.animate) {
            stampImg.animate([
              { transform: 'scale(3.2)', opacity: 0, offset: 0 },
              { opacity: 1, offset: 0.15 },
              { transform: 'scale(1)', opacity: 1, offset: 0.45, easing: 'ease-out' },
              { transform: 'scale(1.12, 0.82)', offset: 0.55 },
              { transform: 'scale(0.97, 1.04)', offset: 0.72 },
              { transform: 'scale(1)', opacity: 1, offset: 1 }
            ], { duration: 480, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)', fill: 'forwards' });
          }
          // Bottom menu appears -> categories one by one -> missed list box + hoverable -> buttons -> zero-star bubble
          setTimeout(() => {
            if (!isResultsActive()) return;
            overviewBox.classList.add('is-shown');
            const stepDelay = 450;
            catRows.forEach((row, i) => {
              setTimeout(() => {
                if (isResultsActive()) row.classList.add('is-shown');
              }, i * stepDelay);
            });
            const listDelay = catRows.length * stepDelay;
            setTimeout(() => {
              if (!isResultsActive()) return;
              missedBox.classList.add('is-shown');
              catList.classList.add('is-interactive');
            }, listDelay);
            const buttonsDelay = listDelay + 550;
            setTimeout(() => {
              if (!isResultsActive()) return;
              actionsCol.classList.add('is-shown');
              if (stampBubble) {
                setTimeout(() => {
                  if (!isResultsActive()) return;
                  stampBubble.classList.add('is-visible');
                  typeLines([stampBubble], ['my supervisor wont let me go to the next level without at least one star...'], 22);
                }, 350);
              }
            }, buttonsDelay);
          }, 520);
        }
      }
      requestAnimationFrame(animateCount);
    }, countDelay);
  }
  const keyBins = new Map();
  CONFIG.bins.forEach((_, bin) => {
    const digit = String(bin + 1);
    for (const key of [digit, 'Digit' + digit, 'Numpad' + digit, 49 + bin, 97 + bin]) {
      keyBins.set(key, bin);
    }
  });
  function handleGameKey(event) {
    if (event.target?.closest?.('input, textarea, select') || event.target?.isContentEditable ||
      event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (event.key?.toLowerCase() === 'p' || event.code === 'KeyP' || event.key === 'Escape') {
      if (!['PLAYING', 'PAUSED', 'BOSS_CUTSCENE', 'BOSS_FIGHT'].includes(state)) return;
      event.preventDefault();
      event.stopPropagation();
      togglePause();
      return;
    }
    if (state !== 'PLAYING' || busy) return;
    const slot = keyBins.get(event.code) ?? keyBins.get(event.key) ?? keyBins.get(event.keyCode);
    if (slot === undefined) return;
    event.preventDefault();
    sortItem(binOrder[slot]);
  }

  document.addEventListener('keydown', handleGameKey, true);
  showPlayPrompt();
})();
