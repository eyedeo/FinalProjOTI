(() => {
  'use strict';
  const CONFIG = Object.freeze({
    counts: [6, 10, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 66],
    seconds: 60,
    thresholds: [70, 80, 90],
    flight: 240,
    intro: 900,
    ending: 2600,
    bins: ['Garbage', 'Compost', 'Recycling'],
    items: [
      {name: 'Chip bag', bin: 0, shape: 'bag', color: '#fb8064'},
      {name: 'Used tissue', bin: 0, shape: 'paper', color: '#ddd6bc'},
      {name: 'Foam cup', bin: 0, shape: 'cup', color: '#f0e9d9'},
      {name: 'Candy wrapper', bin: 0, shape: 'wrapper', color: '#e688d5'},
      {name: 'Banana peel', bin: 1, shape: 'banana', color: '#ffda57'},
      {name: 'Apple core', bin: 1, shape: 'apple', color: '#ff7462'},
      {name: 'Eggshell', bin: 1, shape: 'egg', color: '#fff1cb'},
      {name: 'Tea bag', bin: 1, shape: 'tea', color: '#bb986c'},
      {name: 'Soda can', bin: 2, shape: 'can', color: '#7ad7e9'},
      {name: 'Bottle', bin: 2, shape: 'bottle', color: '#7ae3a0'},
      {name: 'Newspaper', bin: 2, shape: 'paper', color: '#eee9dc'},
      {name: 'Cardboard', bin: 2, shape: 'box', color: '#d7a56c'},
      {name: 'Greasy cardboard', bin: 0, shape: 'box', color: '#c39b66', soiled: true},
      {name: 'Sauce-covered foil', bin: 0, shape: 'paper', color: '#bac6ce', soiled: true},
      {name: 'Dirty plastic container', bin: 0, shape: 'container', color: '#c9d7df', soiled: true},
      {name: 'Oily paper bag', bin: 0, shape: 'bag', color: '#cda778', soiled: true},
      {name: 'Food-soiled paper', bin: 0, shape: 'paper', color: '#e8dcc1', soiled: true},
      {name: 'Dirty disposable cup', bin: 0, shape: 'cup', color: '#e8dcc1', soiled: true},
      {name: 'Plastic fork', bin: 0, shape: 'fork', color: '#e2e5eb'},
      {name: 'Disposable glove', bin: 0, shape: 'glove', color: '#89b9df'},
      {name: 'Broken sponge', bin: 0, shape: 'sponge', color: '#d2bd4c'},
      {name: 'Mixed-material snack wrapper', bin: 0, shape: 'wrapper', color: '#b284cc'},
      {name: 'Orange peel', bin: 1, shape: 'banana', color: '#f5a541'},
      {name: 'Coffee grounds', bin: 1, shape: 'pile', color: '#79513d'},
      {name: 'Carrot scraps', bin: 1, shape: 'carrot', color: '#f5933e'},
      {name: 'Bread crust', bin: 1, shape: 'bread', color: '#bf884e'},
      {name: 'Fallen leaves', bin: 1, shape: 'leaf', color: '#c39040'},
      {name: 'Grass clippings', bin: 1, shape: 'grass', color: '#80b94e'},
      {name: 'Potato peel', bin: 1, shape: 'banana', color: '#b79364'},
      {name: 'Pear core', bin: 1, shape: 'apple', color: '#b7cc59'},
      {name: 'Watermelon rind', bin: 1, shape: 'banana', color: '#70b268'},
      {name: 'Wilted lettuce', bin: 1, shape: 'leaf', color: '#87bb69'},
      {name: 'Clean cardboard', bin: 2, shape: 'box', color: '#d7a56c'},
      {name: 'Clean aluminum foil', bin: 2, shape: 'paper', color: '#bac6ce'},
      {name: 'Clean glass bottle', bin: 2, shape: 'bottle', color: '#8bc8b1'},
      {name: 'Office paper', bin: 2, shape: 'paper', color: '#f6f4e6'},
      {name: 'Clean plastic bottle', bin: 2, shape: 'bottle', color: '#b2ddea'},
      {name: 'Metal food can', bin: 2, shape: 'can', color: '#a6bccb'},
      {name: 'Paperboard cereal box', bin: 2, shape: 'box', color: '#e8ae65'},
      {name: 'Clean glass jar', bin: 2, shape: 'container', color: '#b9dccd'},
      {name: 'Clean paper bag', bin: 2, shape: 'bag', color: '#cda778'},
      {name: 'Empty milk jug', bin: 2, shape: 'bottle', color: '#e5edf0'}
    ]
  });
  const root = document.getElementById('trash-game');
  if (!root) return;
  const panel = document.getElementById('tg-panel');
  const itemElement = document.getElementById('tg-item');
  const canvas = document.getElementById('tg-art');
  const ctx = canvas.getContext('2d');
  const binsElement = document.getElementById('tg-bins');
  let state = 'TITLE', level = 1, records = [], index = 0, busy = false, deadline = 0;
  let timerFrame = 0, remainingMs = 0, activeFlight = null, flightComplete = false;
  const pauseButton = document.getElementById('tg-pause-button');
  const pauseOverlay = document.getElementById('tg-pause');
  const resumeButton = document.getElementById('tg-resume');
  pauseButton.addEventListener('click', togglePause);
  resumeButton.addEventListener('click', togglePause);
  const progress = JSON.parse(document.getElementById('tg-saved').textContent);
  const saveForm = document.getElementById('tg-save');
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  const map = document.getElementById('tg-map');
  document.getElementById('tg-main-menu').addEventListener('click', abandonRound);
  function showMap() {
    if (['PLAYING', 'PAUSED', 'LEVEL_INTRO', 'LEVEL_ENDING'].includes(state)) return;
    setState('LEVEL_SELECT');
    panel.hidden = true;
    map.replaceChildren();
    const heading = document.createElement('h2');
    heading.textContent = 'CHOOSE YOUR SHIFT';
    map.append(heading);
    for (let row = 0; row < CONFIG.counts.length / 5; row++) {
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
    map.querySelector('button:not(:disabled)').focus({preventScroll: true});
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
    pauseButton.hidden = next !== 'PLAYING';
    pauseOverlay.hidden = next !== 'PAUSED';
    map.hidden = next !== 'LEVEL_SELECT';
    buttons.forEach(button => { button.disabled = next !== 'PLAYING' || busy; });
  }
  function stars(accuracy) { return CONFIG.thresholds.filter(threshold => accuracy >= threshold).length; }
  function showPanel(title, detail, label, action) {
    panel.replaceChildren();
    const heading = document.createElement('h2');
    heading.textContent = title;
    const text = document.createElement('p');
    text.textContent = detail;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action, {once: true});
    panel.append(heading, text, button);
    panel.hidden = false;
    button.focus({preventScroll: true});
  }
  function draw(item) {
    ctx.clearRect(0, 0, 24, 24);
    const rect = (x, y, w, h, color = item.color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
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
  function showItem() {
    document.getElementById('tg-progress').textContent = `ITEMS ${index} / ${records.length}`;
    if (index < records.length) {
      draw(records[index].item);
      document.getElementById('tg-name').textContent = records[index].item.name;
    }
  }
  function start() {
    busy = false;
    index = 0;
    records = Array.from({length: CONFIG.counts[level - 1]}, (_, n) => {
      const category = CONFIG.items.filter(item => item.bin === n % CONFIG.bins.length);
      const item = category[Math.floor(Math.random() * category.length)];
      return {item, correctBin: item.bin, selectedBin: null, correct: false, level};
    });
    for (let i = records.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [records[i], records[j]] = [records[j], records[i]];
    }
    buttons.forEach(button => { button.querySelector('.tg-score').textContent = ''; });
    document.getElementById('tg-level').textContent = `LEVEL ${level} / 20`;
    document.getElementById('tg-time').textContent = `TIME ${CONFIG.seconds}`;
    showItem();
    setState('LEVEL_INTRO');
    showPanel(`LEVEL ${level}`, `${records.length} ITEMS · ${CONFIG.seconds} SECONDS`, 'GET READY', () => {});
    setTimeout(() => {
      panel.hidden = true;
      deadline = performance.now() + CONFIG.seconds * 1000;
      setState('PLAYING');
      root.focus({preventScroll: true});
      timerFrame = requestAnimationFrame(tick);
    }, CONFIG.intro);
  }
  function showTitle() {
    setState('TITLE');
    showPanel('TRASH SHIFT', '20 LEVELS. THREE BINS. MAKE EVERY SORT COUNT.', 'LEVEL SELECT', showMap);
  }
  function abandonRound() {
    if (state !== 'PAUSED') return;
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
    if (state === 'PLAYING') {
      remainingMs = deadline - performance.now();
      if (remainingMs <= 0) { end(); return; }
      cancelAnimationFrame(timerFrame);
      activeFlight?.pause();
      setState('PAUSED');
      resumeButton.focus({preventScroll: true});
    } else if (state === 'PAUSED') {
      deadline = performance.now() + remainingMs;
      setState('PLAYING');
      if (flightComplete) finishFlight();
      else activeFlight?.play();
      root.focus({preventScroll: true});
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
    else { showItem(); buttons.forEach(button => { button.disabled = false; }); }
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
        {transform: 'translate(0, 0) scale(1)', opacity: 1},
        {transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top - from.top}px) scale(.15)`, opacity: 0}
      ], {duration: CONFIG.flight, easing: 'ease-in'});
    } catch { /* Advance even when the browser cannot animate this item. */ }
    index++;
    document.getElementById('tg-progress').textContent = `ITEMS ${index} / ${records.length}`;
    activeFlight = animation;
    if (!animation?.finished) { finishFlight(); return; }
    animation.finished.catch(() => {}).then(() => {
      if (activeFlight === animation) finishFlight();
    });
  }

  function end() {
    if (state !== 'PLAYING') return;
    cancelAnimationFrame(timerFrame);
    setState('LEVEL_ENDING');
    setTimeout(results, CONFIG.ending);
  }
  async function results() {
    const accuracies = CONFIG.bins.map((_, bin) => {
      const belonging = records.filter(record => record.correctBin === bin);
      const correct = belonging.filter(record => record.correct).length;
      const accuracy = belonging.length ? correct / belonging.length * 100 : 0;
      buttons[bin].querySelector('.tg-score').textContent = `${correct} / ${belonging.length}\n${accuracy.toFixed(1)}%`;
      return accuracy;
    });
    const accuracy = accuracies.reduce((sum, value) => sum + value, 0) / CONFIG.bins.length;
    const earned = stars(accuracy);
    const bestAccuracy = Math.max(progress.levels[level]?.accuracy ?? 0, accuracy);
    progress.levels[level] = {accuracy: bestAccuracy, stars: stars(bestAccuracy)};
    if (earned) progress.highestUnlocked = Math.max(progress.highestUnlocked, Math.min(level + 1, CONFIG.counts.length));
    let saveMessage = '';
    if (saveForm) {
      const data = new FormData(saveForm);
      data.set('level', level);
      data.set('accuracy', accuracy);
      try {
        const response = await fetch(saveForm.action, {method: 'POST', body: data, signal: AbortSignal.timeout(5000)});
        if (response.status === 403) { location.reload(); return; }
        if (!response.ok) throw new Error('Save failed');
        Object.assign(progress, await response.json());
      } catch {
        saveMessage = ' · PROGRESS NOT SAVED';
      }
    }
    const final = earned > 0 && level === CONFIG.counts.length;
    setState(final ? 'GAME_COMPLETE' : earned ? 'COMPLETE' : 'FAILED');
    showPanel(final ? 'ALL LEVELS COMPLETE' : earned ? 'LEVEL COMPLETE' : 'LEVEL FAILED',
      `ACCURACY ${accuracy.toFixed(1)}% · BEST ${progress.levels[level].accuracy.toFixed(1)}%${saveMessage}`,
      final ? 'PLAY AGAIN' : earned ? 'NEXT LEVEL' : 'TRY AGAIN', () => {
        if (final) level = 1;
        else if (earned) level++;
        start();
      });
    const display = document.createElement('div');
    display.className = 'tg-stars';
    display.setAttribute('aria-label', `${earned} of 3 stars`);
    for (let i = 0; i < 3; i++) {
      const star = document.createElement('span');
      star.className = i < earned ? 'earned' : '';
      star.style.animationDelay = `${i * 140}ms`;
      display.append(star);
    }
    panel.prepend(display);
    const review = document.createElement('section');
    review.className = 'tg-review';
    review.tabIndex = 0;
    review.setAttribute('aria-label', 'Round item review');
    const missed = records.filter(record => record.selectedBin !== null && !record.correct);
    const unsorted = records.filter(record => record.selectedBin === null);
    function listItems(title, entries) {
      const heading = document.createElement('h3');
      heading.textContent = title;
      review.append(heading);
      if (!entries.length) return;
      const list = document.createElement('ul');
      for (const record of entries) {
        const entry = document.createElement('li');
        entry.textContent = record.item.name;
        list.append(entry);
      }
      review.append(list);
    }
    listItems(missed.length ? 'MISSED ITEMS' : 'NO MISSED ITEMS', missed);
    if (unsorted.length) listItems('UNSORTED ITEMS', unsorted);
    const selectButton = document.createElement('button');
    selectButton.type = 'button';
    selectButton.className = 'tg-secondary';
    selectButton.textContent = 'LEVEL SELECT';
    selectButton.addEventListener('click', showMap);
    panel.append(selectButton, review);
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
      if (state !== 'PLAYING' && state !== 'PAUSED') return;
      event.preventDefault();
      event.stopPropagation();
      togglePause();
      return;
    }
    if (state !== 'PLAYING' || busy) return;
    const bin = keyBins.get(event.code) ?? keyBins.get(event.key) ?? keyBins.get(event.keyCode);
    if (bin === undefined) return;
    event.preventDefault();
    sortItem(bin);
  }

  document.addEventListener('keydown', handleGameKey, true);
  // Layout is independent of input initialization. Measure only the truck sprite.
  const truck = root.querySelector('.tg-truck');
  function positionTruck() {
    const bodyWidth = truck.getBoundingClientRect().width;
    const cabOverhang = Math.max(0, -parseFloat(getComputedStyle(truck, '::before').right));
    const renderedWidth = bodyWidth + cabOverhang * bodyWidth / truck.offsetWidth;
    root.style.setProperty('--truck-hidden-x', `${-Math.ceil(renderedWidth) - 12}px`);
  }
  window.addEventListener('resize', positionTruck);
  positionTruck();
  showTitle();
})();
