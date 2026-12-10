(() => {
  'use strict';

  const W = 320;
  let H = 180;
  const BIN_META = [
    { name: 'GARBAGE', col: '#6b6f76', x: 112 },
    { name: 'COMPOST', col: '#7a4b22', x: 160 },
    { name: 'RECYCLING', col: '#2b6fd6', x: 208 },
  ];
  const EASE = {
    out: u => 1 - (1 - u) ** 3,
    io: u => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2),
    back: u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
    bounce: u => {
      const n = 7.5625;
      const d = 2.75;
      if (u < 1 / d) return n * u * u;
      if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75;
      if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375;
      return n * (u -= 2.625 / d) * u + 0.984375;
    },
  };
  const lin = u => u;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function metrics() {
    return {
      horizon: H - 54,
      groundY: H - 14,
      binY: H - 12,
      curbY: H,
    };
  }

  function lerpColor(a, b, t) {
    const parse = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16));
    const X = parse(a);
    const Y = parse(b);
    return 'rgb(' + X.map((v, i) => Math.round(v + (Y[i] - v) * t)).join(',') + ')';
  }

  function loadImage(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  window.createBossBattle = function createBossBattle(root, options) {
    const ASSETS = window.BOSS_ASSETS;
    const A = {};
    const P = [];
    const tws = [];
    let destroyed = false;
    let paused = false;
    let rafId = 0;
    let lastTime = 0;
    let mode = 'CUTSCENE'; // CUTSCENE | FIGHT | SHIELD_DLG | GAMEOVER | VICTORY
    let cutsceneAbort = false;
    let currentTrack = 'none'; // 'none' | 'cutscene' | 'boss' | 'gameover' | 'victory'
    let muted = Boolean(options.muted);

    const cutsceneAudio = options.sounds.cutsceneMusic ? new Audio(options.sounds.cutsceneMusic) : null;
    if (cutsceneAudio) {
      cutsceneAudio.loop = true;
      cutsceneAudio.volume = 0.48;
    }
    const musicAudio = options.sounds.music ? new Audio(options.sounds.music) : null;
    if (musicAudio) {
      musicAudio.loop = true;
      musicAudio.volume = 0.20;
    }
    const kickAudio = options.sounds.kick ? new Audio(options.sounds.kick) : null;
    if (kickAudio) kickAudio.volume = 0.75;
    const slashSfxAudio = options.sounds.slashSfx ? new Audio(options.sounds.slashSfx) : null;
    if (slashSfxAudio) slashSfxAudio.volume = 0.78;
    const tposeSfxAudio = options.sounds.tposeSfx ? new Audio(options.sounds.tposeSfx) : null;
    if (tposeSfxAudio) tposeSfxAudio.volume = 0.78;
    const gameOverAudio = options.sounds.gameoverMusic ? new Audio(options.sounds.gameoverMusic) : null;
    if (gameOverAudio) {
      gameOverAudio.loop = false;
      gameOverAudio.volume = 0.65;
    }
    const victoryAudio = options.sounds.victoryMusic ? new Audio(options.sounds.victoryMusic) : null;
    if (victoryAudio) {
      victoryAudio.loop = false;
      victoryAudio.volume = 0.65;
    }
    const hamonAudio = options.sounds.hamon ? new Audio(options.sounds.hamon) : null;
    if (hamonAudio) hamonAudio.volume = 0.78;
    const binsBingAudio = options.sounds.binsBing ? new Audio(options.sounds.binsBing) : null;
    if (binsBingAudio) binsBingAudio.volume = 0.78;
    const popAudio = options.sounds.pop ? new Audio(options.sounds.pop) : null;
    if (popAudio) popAudio.volume = 0.65;

    const allAudios = [cutsceneAudio, musicAudio, kickAudio, slashSfxAudio, tposeSfxAudio, gameOverAudio, victoryAudio, hamonAudio, binsBingAudio, popAudio].filter(Boolean);
    function applyMute() {
      for (const a of allAudios) a.muted = muted;
    }
    applyMute();

    let audioCtx = null;
    function playBeep(freq, dur, vol = 0.14) {
      if (muted) return;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur);
      } catch {
        // Ignore audio errors if blocked before interaction.
      }
    }

    function playSound(audio, fallbackFreq) {
      if (audio) {
        try {
          audio.currentTime = 0;
          audio.play().catch(() => {});
          return;
        } catch {
          // Fall back if playback rejected.
        }
      }
      if (fallbackFreq) playBeep(fallbackFreq, 0.12);
    }

    function setTrack(track) {
      currentTrack = track;
      if (cutsceneAudio) {
        if (track === 'cutscene' && !paused) {
          cutsceneAudio.play().catch(() => {});
        } else {
          cutsceneAudio.pause();
          if (track !== 'cutscene') cutsceneAudio.currentTime = 0;
        }
      }
      if (musicAudio) {
        if (track === 'boss' && !paused) {
          musicAudio.play().catch(() => {});
        } else {
          musicAudio.pause();
          if (track !== 'boss') musicAudio.currentTime = 0;
        }
      }
      if (gameOverAudio) {
        if (track === 'gameover' && !paused) {
          gameOverAudio.currentTime = 0;
          gameOverAudio.play().catch(() => {});
        } else {
          gameOverAudio.pause();
          if (track !== 'gameover') gameOverAudio.currentTime = 0;
        }
      }
      if (victoryAudio) {
        if (track === 'victory' && !paused) {
          victoryAudio.currentTime = 0;
          victoryAudio.play().catch(() => {});
        } else {
          victoryAudio.pause();
          if (track !== 'victory') victoryAudio.currentTime = 0;
        }
      }
    }

    // Build DOM overlay inside .tg
    const layer = document.createElement('div');
    layer.className = 'tg-boss-layer';
    layer.innerHTML = `
      <canvas class="tg-boss-canvas" width="960" height="540"></canvas>
      <div class="tg-boss-dlg">
        <img class="tg-boss-port" alt="">
        <div class="tg-boss-box">
          <div class="tg-boss-nm"></div>
          <div class="tg-boss-tx"></div>
          <span class="tg-boss-nx">&#9660;</span>
        </div>
      </div>
      <button type="button" class="tg-boss-skip">SKIP</button>
      <div class="tg-boss-gameover" hidden>
        <div class="tg-boss-go-card">
          <h2>GAME OVER</h2>
          <p>You got prompted to die</p>
          <div class="tg-boss-go-actions">
            <button type="button" class="tg-boss-retry">RETRY</button>
            <button type="button" class="tg-boss-back">LEVEL SELECT</button>
          </div>
        </div>
      </div>
      <div class="tg-boss-victory" hidden>
        <div class="tg-boss-win-card">
          <h2>CONGRATULATIONS!</h2>
          <p>GROKLAUDEMINIGPT RAN OUT OF WATER!</p>
          <button type="button" class="tg-boss-continue">CONTINUE</button>
        </div>
      </div>
      <div class="tg-boss-controls" hidden>
        <div class="tg-boss-ctrl-card">
          <h2>HOW TO <span class="tg-boss-ctrl-strike">FIGHT</span> <span class="tg-boss-ctrl-die">NOT DIE</span></h2>
          <p class="tg-boss-ctrl-sub">FILL BINS WITH TRASH &amp; KICK AT THE AI TO DRAIN ITS WATER!!</p>
          <div class="tg-boss-ctrl-list">
            <div class="tg-boss-ctrl-row"><span class="tg-boss-ctrl-key">A/D or &larr;/&rarr;</span><span>MOVE LEFT / RIGHT</span></div>
            <div class="tg-boss-ctrl-row"><span class="tg-boss-ctrl-key">SPACE</span><span>JUMP</span></div>
            <div class="tg-boss-ctrl-row"><span class="tg-boss-ctrl-key">E (BY FULL BIN)</span><span>KICK BIN</span></div>
            <div class="tg-boss-ctrl-row"><span class="tg-boss-ctrl-key">CLICK A BIN</span><span>SORT ITEM (WHEN ONE APPEARS)</span></div>
          </div>
          <button type="button" class="tg-boss-ctrl-ok">OK</button>
        </div>
      </div>
    `;
    root.append(layer);

    const cv = layer.querySelector('.tg-boss-canvas');
    const c = cv.getContext('2d');
    const dlg = layer.querySelector('.tg-boss-dlg');
    const port = layer.querySelector('.tg-boss-port');
    const nm = layer.querySelector('.tg-boss-nm');
    const tx = layer.querySelector('.tg-boss-tx');
    const nx = layer.querySelector('.tg-boss-nx');
    const skipBtn = layer.querySelector('.tg-boss-skip');
    const goPanel = layer.querySelector('.tg-boss-gameover');
    const retryBtn = layer.querySelector('.tg-boss-retry');
    const backBtn = layer.querySelector('.tg-boss-back');
    const winPanel = layer.querySelector('.tg-boss-victory');
    const winContinueBtn = layer.querySelector('.tg-boss-continue');
    const ctrlPanel = layer.querySelector('.tg-boss-controls');
    const ctrlOkBtn = layer.querySelector('.tg-boss-ctrl-ok');
    const explosions = [];

    const glitchCanvas = document.createElement('canvas');
    const glitchCtx = glitchCanvas.getContext('2d');

    const itemCanvas = document.createElement('canvas');
    itemCanvas.width = 24;
    itemCanvas.height = 24;
    const itemCtx = itemCanvas.getContext('2d');

    function syncCanvasAspect() {
      const rect = layer.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const aspect = rect.width / rect.height;
      const nextH = clamp(Math.round(W / aspect), 165, 250);
      if (nextH !== H) {
        const prevGround = H - 14;
        const nextGround = nextH - 14;
        const delta = nextGround - prevGround;
        H = nextH;
        S.sp.y += delta;
        S.n.y += delta;
      }
      const targetW = W * 3;
      const targetH = H * 3;
      if (cv.width !== targetW || cv.height !== targetH) {
        cv.width = targetW;
        cv.height = targetH;
      }
    }

    const S = {
      time: 0,
      sky: 0,
      flash: 0,
      shake: 0,
      tr: { vis: 0, x: -80, bubble: '' },
      sp: {
        vis: 0,
        x: 36,
        y: H - 14,
        vy: 0,
        grounded: true,
        facing: 1,
        rot: 0,
        sx: 1,
        sy: 1,
        idle: 0,
        runPhase: 0,
        airTime: 0,
        shieldGlow: 0,
        invuln: 0,
      },
      n: { vis: 0, x: 68, y: H - 14, a: 1, glow: 0 },
      bins: [0, 0, 0],
      b: { vis: 0, rise: 0, alpha: 1, nameY: -12, barA: 0, fill: 0, x: 160, glitch: 0, pose: 'idle', poseFrame: 0 },
    };

    const fight = {
      phase: 1,
      hp: 6,
      maxHp: 6,
      shieldUsed: false,
      bins: [],
      flyBins: [],
      stage: 'IDLE',
      timer: 0.6,
      attacksDone: 0,
      attackType: 'slash',
      targetX: 160,
      startX: 160,
      warnDur: 0.72,
      seenSlash: false,
      seenTpose: false,
      warnBanner: '',
      strikeHitApplied: false,
      conjureItem: null,
      conjureTimer: 5.0,
      hoveredBin: -1,
      toasts: [],
      records: [],
    };

    const keys = { left: false, right: false };

    function tw(d, fn, ez = lin) {
      return new Promise(resolve => {
        tws.push({ d, t: 0, fn, ez, r: resolve });
      });
    }
    const wait = d => tw(d, () => {});

    function burst(x, y, col = '#ffe45c', count = 24) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 22 + Math.random() * 54;
        P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22, t: 0, col });
      }
    }

    function addToast(text, x, y, col = '#ffffff', dur = 1.1) {
      fight.toasts.push({ text, x, y, col, t: 0, dur });
    }

    function txt(s, x, y, size, col = '#fff', al = 'center', sh = '#000') {
      c.font = `${size}px ADDSBP, monospace`;
      c.textAlign = al;
      c.textBaseline = 'middle';
      if (sh !== 'none') {
        c.fillStyle = sh;
        c.fillText(s, Math.round(x) + 1, Math.round(y) + 1);
      }
      c.fillStyle = col;
      c.fillText(s, Math.round(x), Math.round(y));
    }

    function disc(cx, cy, r) {
      for (let dy = -r; dy <= r; dy++) {
        const dx = Math.floor(Math.sqrt(r * r - dy * dy));
        c.fillRect(cx - dx, cy + dy, 2 * dx + 1, 1);
      }
    }

    // ---- Dialogue Engine ----
    let adv = null;
    let typing = null;
    let typingFinish = null;
    const WHO = {
      s: { name: 'SPONJA', side: '', t: 'ps_talk', i: 'ps_idle' },
      n: { name: 'NAKI', side: ' r', t: 'pn_talk', i: 'pn_idle' },
      sun: { name: 'NAKI', side: ' r', t: 'sun', i: 'sun' },
    };

    function setPort(k, sm) {
      if (port.dataset.k !== k) {
        port.dataset.k = k;
        port.src = ASSETS.port[k] || ASSETS.sun;
      }
      port.className = sm ? 'tg-boss-port sm' : 'tg-boss-port';
    }

    function say(who, text, o = {}, allowNonCutscene = false) {
      return new Promise(res => {
        if (cutsceneAbort && !allowNonCutscene) return res();
        const d = WHO[who];
        const sm = who === 'sun';
        dlg.className = 'tg-boss-dlg on' + d.side;
        nm.textContent = d.name;
        tx.textContent = '';
        nx.style.visibility = 'hidden';
        setPort(d.i, sm);
        let i = 0;
        const done = () => {
          clearInterval(typing);
          typing = null;
          typingFinish = null;
          tx.textContent = text;
          setPort(d.i, sm);
          nx.style.visibility = o.auto ? 'hidden' : 'visible';
          if (o.auto) setTimeout(res, 900);
          else adv = res;
        };
        typingFinish = done;
        typing = setInterval(() => {
          if (cutsceneAbort && !allowNonCutscene) {
            clearInterval(typing);
            typing = null;
            typingFinish = null;
            return res();
          }
          if (paused) return;
          i++;
          tx.textContent = text.slice(0, i);
          if (i % 4 === 0) setPort(i % 8 === 0 ? d.i : d.t, sm);
          if (i >= text.length) done();
        }, 28);
      });
    }

    function advanceDlg() {
      if (mode !== 'CUTSCENE' && mode !== 'SHIELD_DLG') return;
      if (typingFinish) {
        typingFinish();
      } else if (adv) {
        const f = adv;
        adv = null;
        f();
      }
    }

    function hideDlg() {
      dlg.className = 'tg-boss-dlg';
    }

    async function setBlur(on) {
      cv.classList.toggle('blur', on);
      await wait(0.45);
    }

    // ---- Drawing ----
    function drawScene() {
      const m = metrics();
      const roadTop = m.horizon - 24;
      const p = S.sky;
      c.fillStyle = lerpColor('#5b8bd9', '#a12cff', p);
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) {
        const bx = i * 38 - 6;
        const bh = 38 + (i * 23) % 28;
        c.fillStyle = lerpColor('#3b3b6b', '#2a1459', p);
        c.fillRect(bx, roadTop - bh, 32, bh);
        c.fillStyle = p > 0.5 ? '#ff6bf0' : '#ffd23f';
        for (let r = 0; r < bh - 8; r += 10) {
          for (let k = 0; k < 3; k++) {
            if ((i + r + k) % 3) c.fillRect(bx + 5 + k * 9, roadTop - bh + 4 + r, 5, 5);
          }
        }
      }
      // Road
      c.fillStyle = '#444';
      c.fillRect(0, roadTop, W, 24);
      c.fillStyle = '#ddd';
      for (let x = 0; x < W; x += 24) c.fillRect(x, roadTop + 11, 12, 2);
      // Full-height sidewalk down to the bottom edge
      c.fillStyle = '#9a9a9a';
      c.fillRect(0, m.horizon, W, H - m.horizon);
      c.fillStyle = '#777';
      c.fillRect(0, m.horizon, W, 3);
      for (let x = 0; x < W; x += 40) c.fillRect(x, m.horizon + 22, 1, H - (m.horizon + 22));
    }

    function drawTruck() {
      if (!S.tr.vis || !A.truck) return;
      const m = metrics();
      const im = A.truck;
      const drawX = Math.round(S.tr.x - im.width / 2);
      const drawY = m.horizon - 2 - im.height;
      c.drawImage(im, drawX, drawY);
      if (S.tr.bubble) {
        const bx = Math.round(S.tr.x);
        const by = drawY - 12;
        c.fillStyle = '#fff4ce';
        c.fillRect(bx - 42, by - 9, 84, 15);
        c.strokeStyle = '#14152b';
        c.lineWidth = 1.5;
        c.strokeRect(bx - 42, by - 9, 84, 15);
        txt(S.tr.bubble, bx, by - 1, 6, '#14152b', 'center', 'none');
      }
    }

    function drawNaki() {
      const n = S.n;
      if (!n.vis || !A.naki) return;
      const im = A.naki;
      const w = im.width;
      const h = im.height;
      const x = Math.round(n.x - w / 2);
      const y = Math.round(n.y - h);
      const g = n.glow * (0.85 + 0.15 * Math.sin(S.time * 14));
      c.save();
      if (g > 0) {
        c.fillStyle = '#ffe45c';
        [[24, 0.12], [18, 0.18], [13, 0.28]].forEach(([r, a]) => {
          c.globalAlpha = n.a * a * g;
          disc(Math.round(n.x), y + 16, r);
        });
      }
      c.globalAlpha = n.a;
      c.drawImage(im, x, y, w, h);
      if (g > 0 && A.tint) {
        c.globalAlpha = n.a * Math.min(1, g * 0.9);
        c.drawImage(A.tint, x, y, w, h);
      }
      c.restore();
    }

    function drawBins() {
      const m = metrics();
      BIN_META.forEach((meta, i) => {
        const pop = mode === 'CUTSCENE' ? S.bins[i] : (fight.bins[i]?.present ? fight.bins[i].scale : 0);
        if (pop <= 0) return;
        const binObj = fight.bins[i];
        const s = 0.74 * EASE.back(Math.min(1, pop)) * (binObj && binObj.bounce > 0 ? 1 + 0.15 * binObj.bounce : 1);
        c.save();
        c.translate(meta.x, m.binY);
        c.scale(s, s);
        if (mode === 'FIGHT' && fight.stage === 'CONJURE' && binObj?.present && binObj.count < 3 && fight.hoveredBin === i) {
          c.fillStyle = '#00c2ff';
          c.fillRect(-28, -49, 56, 52);
        }
        c.fillStyle = '#000';
        c.fillRect(-25, -46, 50, 46);
        c.fillStyle = meta.col;
        c.fillRect(-20, -39, 40, 36);
        c.fillStyle = 'rgba(255,255,255,.2)';
        c.fillRect(-16, -36, 3, 30);
        c.fillStyle = '#222';
        c.fillRect(-24, -45, 48, 6);
        c.fillStyle = meta.col;
        c.fillRect(-24, -45, 48, 3);
        txt(meta.name, 0, -20, 5.5, '#fff');
        if ((mode === 'FIGHT' || mode === 'SHIELD_DLG') && binObj) {
          const full = binObj.count >= 3;
          const label = full ? 'FULL!' : `${binObj.count}/3`;
          const badgeCol = full ? '#ffe14d' : '#ffffff';
          const bgCol = full ? '#b82525' : '#14152b';
          c.fillStyle = bgCol;
          c.fillRect(-16, -61, 32, 12);
          c.strokeStyle = badgeCol;
          c.lineWidth = 1.5;
          c.strokeRect(-16, -61, 32, 12);
          txt(label, 0, -55, 6, badgeCol, 'center', '#000');
        }
        c.restore();
      });

      for (const fb of fight.flyBins) {
        c.save();
        c.translate(Math.round(fb.x), Math.round(fb.y));
        c.rotate(fb.t * 16);
        c.scale(0.65, 0.65);
        c.fillStyle = '#000';
        c.fillRect(-22, -22, 44, 44);
        c.fillStyle = fb.col;
        c.fillRect(-18, -18, 36, 36);
        c.restore();
      }
    }

    function getNearestKickableBin() {
      if (mode !== 'FIGHT') return -1;
      let best = -1;
      let bestDist = 24;
      for (let i = 0; i < 3; i++) {
        const b = fight.bins[i];
        if (!b || !b.present || b.count < 3) continue;
        const dist = Math.abs(S.sp.x - BIN_META[i].x);
        if (dist <= bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      return best;
    }

    function drawPlayer() {
      const s = S.sp;
      if (!s.vis || !A.spon) return;
      const inFight = mode === 'FIGHT' || mode === 'SHIELD_DLG';
      const movingHoriz = inFight && s.grounded && (keys.left !== keys.right);
      const shieldAlpha = s.shieldGlow > 0 ? s.shieldGlow : 0;

      c.save();
      if (s.invuln > 0 && Math.floor(S.time * 16) % 2 === 0) {
        c.globalAlpha = 0.55;
      }

      if (shieldAlpha > 0) {
        c.save();
        c.fillStyle = '#ffe45c';
        c.globalAlpha = 0.28 * shieldAlpha * (0.85 + 0.15 * Math.sin(S.time * 20));
        disc(Math.round(s.x), Math.round(s.y - 18), 22);
        c.restore();
      }

      if (inFight && !s.grounded && A.jump) {
        const frameIdx = s.airTime < 0.06 ? 0 : 1;
        const crop = frameIdx === 0
          ? { sx: 96, sy: 96, sw: 305, sh: 416, dw: 29, dh: 39 }
          : { sx: A.jump.width / 2 + 79, sy: 15, sw: 354, sh: 450, dw: 33, dh: 42 };
        c.translate(Math.round(s.x), Math.round(s.y - crop.dh / 2));
        c.scale(s.facing, 1);
        c.imageSmoothingEnabled = true;
        c.drawImage(A.jump, crop.sx, crop.sy, crop.sw, crop.sh, -crop.dw / 2, -crop.dh / 2, crop.dw, crop.dh);
      } else if (movingHoriz && A.run) {
        const frameIdx = Math.floor(s.runPhase) % 2;
        const hw = A.run.width / 2;
        const crop = frameIdx === 0
          ? { sx: 150, sy: 103, sw: 240, sh: 365 }
          : { sx: hw + 149, sy: 103, sw: 241, sh: 365 };
        const dw = 26;
        const dh = 39;
        c.translate(Math.round(s.x), Math.round(s.y - dh / 2));
        c.scale(s.facing, 1);
        c.imageSmoothingEnabled = true;
        c.drawImage(A.run, crop.sx, crop.sy, crop.sw, crop.sh, -dw / 2, -dh / 2, dw, dh);
      } else if (inFight && A.idle) {
        const dw = Math.round(26 * s.sx);
        const wobble = s.idle && s.grounded ? 1 + 0.03 * Math.sin(S.time * 3) : 1;
        const dh = Math.round(39 * s.sy * wobble);
        c.translate(Math.round(s.x), Math.round(s.y - dh / 2));
        c.rotate(s.rot);
        c.scale(s.facing, 1);
        c.imageSmoothingEnabled = true;
        c.drawImage(A.idle, 299, 236, 436, 650, -dw / 2, -dh / 2, dw, dh);
      } else {
        const im = A.spon;
        const w = Math.round(im.width * s.sx);
        const wobble = s.idle && s.grounded ? 1 + 0.03 * Math.sin(S.time * 3) : 1;
        const h = Math.round(im.height * s.sy * wobble);
        c.translate(Math.round(s.x), Math.round(s.y - h / 2));
        c.rotate(s.rot);
        c.scale(s.facing, 1);
        c.drawImage(im, -w / 2, -h / 2, w, h);
      }
      c.restore();

      if (mode === 'FIGHT' && fight.stage !== 'WIN_OUTRO') {
        const kickIdx = getNearestKickableBin();
        if (kickIdx !== -1) {
          const px = Math.round(s.x);
          const py = Math.round(s.y - 52);
          c.fillStyle = '#ffffff';
          c.fillRect(px - 8, py - 9, 16, 13);
          c.strokeStyle = '#080e19';
          c.lineWidth = 1.5;
          c.strokeRect(px - 8, py - 9, 16, 13);
          txt('E', px, py - 2, 8, '#080e19', 'center', 'none');
          txt('kick', px, py + 9, 6, '#ffffff', 'center', '#080e19');
        }
      }
    }

    function drawDangerZones() {
      if (mode !== 'FIGHT') return;
      const m = metrics();
      const slashH = 36;
      const slashTop = m.curbY - slashH;
      if (fight.stage === 'WARN') {
        const progress = clamp(fight.timer / fight.warnDur, 0, 1);
        const pulse = 0.72 + 0.28 * Math.sin(S.time * 28);
        if (fight.attackType === 'slash') {
          const zx = 0;
          const zy = slashTop;
          const zw = W;
          const zh = slashH;
          c.fillStyle = 'rgba(220, 30, 48, 0.26)';
          c.fillRect(zx, zy, zw, zh);
          const fillH = Math.round(zh * progress);
          c.fillStyle = `rgba(255, 42, 62, ${0.28 + 0.36 * progress})`;
          c.fillRect(zx, zy + zh - fillH, zw, fillH);
          c.save();
          c.beginPath();
          c.rect(zx, zy, zw, zh);
          c.clip();
          c.strokeStyle = `rgba(255, 220, 90, ${0.25 + 0.3 * pulse})`;
          c.lineWidth = 2;
          for (let sx = -zh; sx < zw + zh; sx += 18) {
            c.beginPath();
            c.moveTo(sx, zy + zh);
            c.lineTo(sx + zh, zy);
            c.stroke();
          }
          c.restore();
          c.strokeStyle = progress > 0.75 ? '#fff' : '#ff384c';
          c.lineWidth = 2;
          c.strokeRect(zx + 1, zy + 1, zw - 2, zh - 2);
        } else if (fight.attackType === 'tpose') {
          const zw = 64;
          const zx = Math.round(S.b.x - zw / 2);
          const zy = 0;
          const zh = m.curbY;
          c.fillStyle = 'rgba(220, 30, 48, 0.24)';
          c.fillRect(zx, zy, zw, zh);
          const fillW = Math.round(zw * progress);
          c.fillStyle = `rgba(255, 42, 62, ${0.28 + 0.36 * progress})`;
          c.fillRect(Math.round(S.b.x - fillW / 2), zy, fillW, zh);
          c.strokeStyle = progress > 0.75 ? '#fff' : '#ff384c';
          c.lineWidth = 2;
          c.strokeRect(zx + 1, zy + 1, zw - 2, zh - 2);
        }
        if (fight.warnBanner && Math.floor(S.time * 12) % 2 === 0) {
          c.save();
          c.imageSmoothingEnabled = true;
          const bannerSize = fight.warnBanner === 'JUMP!' ? 24 : 18;
          c.font = `900 ${bannerSize}px "ADDSBP", sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.lineJoin = 'round';
          c.lineWidth = 4;
          c.strokeStyle = '#080e19';
          c.strokeText(fight.warnBanner, W / 2, Math.round(H * 0.36));
          c.fillStyle = '#ff2a3e';
          c.fillText(fight.warnBanner, W / 2, Math.round(H * 0.36));
          c.restore();
        }
      } else if (fight.stage === 'STRIKE') {
        const u = clamp(fight.timer / 0.34, 0, 1);
        const alpha = 1 - u * 0.85;
        if (fight.attackType === 'slash') {
          c.save();
          c.globalAlpha = alpha;
          c.fillStyle = '#ff1e38';
          c.fillRect(0, slashTop, W, slashH);
          const sweepX = W * Math.min(1, u * 1.9);
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.moveTo(Math.max(0, sweepX - 180), slashTop + slashH * 0.5);
          c.lineTo(sweepX, slashTop + 3);
          c.lineTo(Math.max(0, sweepX - 180), slashTop + slashH - 4);
          c.closePath();
          c.fill();
          c.strokeStyle = '#ff6b81';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(0, slashTop + slashH * 0.52);
          c.lineTo(W, slashTop + slashH * 0.42);
          c.stroke();
          c.restore();
        } else if (fight.attackType === 'tpose') {
          const zw = 64;
          const zx = Math.round(S.b.x - zw / 2);
          c.save();
          c.globalAlpha = alpha;
          c.fillStyle = '#ff2848';
          c.fillRect(zx, 0, zw, m.curbY);
          c.fillStyle = '#ffffff';
          c.fillRect(zx + 14, 0, zw - 28, m.curbY);
          c.restore();
        }
      }
    }

    function drawBossHud() {
      const b = S.b;
      if (b.nameY > -10) {
        c.save();
        c.imageSmoothingEnabled = true;
        txt('GROKLAUDEMINIGPT', 160, Math.round(b.nameY), 7, '#ffffff', 'center', '#080e19');
        c.restore();
      }
      if (b.barA > 0 && A.bar) {
        const B = ASSETS.bar;
        const bw = 92;
        const x0 = 160 - bw / 2;
        const BK = 0.44;
        const y0 = 12 - (1 - b.barA) * 6;
        c.save();
        c.globalAlpha = b.barA;
        const ix = x0 + B.x0 * (bw / 120);
        const iy = y0 + B.y0 * BK;
        const iw = (B.x1 - B.x0) * (bw / 120);
        const ih = (B.y1 - B.y0) * BK;
        const fw = iw * clamp(b.fill, 0, 1);
        c.fillStyle = '#0b1a2e';
        c.fillRect(ix, iy, iw, ih);
        c.save();
        c.beginPath();
        c.rect(ix, iy, fw, ih);
        c.clip();
        c.fillStyle = fight.phase === 2 ? '#e84364' : '#2d8cf0';
        c.fillRect(ix, iy, fw, ih);
        c.fillStyle = fight.phase === 2 ? '#ff8ca4' : '#6cc4ff';
        c.fillRect(ix, iy, fw, 1.2);
        c.fillStyle = fight.phase === 2 ? '#a31c39' : '#1e5fc0';
        c.fillRect(ix, iy + ih - 1.2, fw, 1.2);
        for (let k = 0; k < 12; k++) {
          const per = 1.1 + (k % 3) * 0.4;
          const ph = ((S.time + k * 0.37) % per) / per;
          const bx = ix + ((k * 0.0831 + 0.07) % 1) * fw + Math.sin(S.time * 4 + k) * 0.7;
          const by = iy + ih - ph * ih;
          c.fillStyle = k % 2 ? '#d6f0ff' : '#9fdcff';
          c.fillRect(bx, by, 1.2, 1.2);
        }
        c.restore();
        c.imageSmoothingEnabled = true;
        c.drawImage(A.bar, x0, y0, bw, B.h * BK);
        c.restore();
      }
    }

    function drawBossSprite() {
      const b = S.b;
      if (!b.vis) return;
      const conjureActive = mode === 'FIGHT' && ['CONJURE_MOVE', 'CONJURE_WINDUP', 'CONJURE'].includes(fight.stage);
      if (conjureActive) drawBossHud();
      const m = metrics();
      const base = m.horizon;
      let img = null;
      let sx = 0;
      let sy = 0;
      let sw = 0;
      let sh = 0;
      let dw = 0;
      let dh = 0;
      let waistRatio = 1;

      const safeSkyH = Math.max(70, base - 24);
      if (b.pose === 'slash' && A.slash) {
        img = A.slash;
        sw = img.width / 2;
        sh = img.height;
        sx = b.poseFrame * sw;
        const sc = Math.min(0.22, Math.max(76, base - 10) / sh);
        dw = Math.round(sw * sc);
        dh = Math.round(sh * sc);
      } else if (b.pose === 'tpose' && A.tpose) {
        img = A.tpose;
        sw = img.width;
        sh = img.height / 2;
        sx = 0;
        sy = b.poseFrame * sh;
        const sc = Math.min(0.21, Math.max(70, base - 22) / sh);
        dw = Math.round(sw * sc);
        dh = Math.round(sh * sc);
        waistRatio = 1;
      } else if (b.pose === 'handsup' && A.handsup) {
        img = A.handsup;
        sw = img.width / 2;
        sh = img.height;
        sx = b.poseFrame * sw;
        const sc = Math.min(0.215, safeSkyH / sh);
        dw = Math.round(sw * sc);
        dh = Math.round(sh * sc);
      } else {
        img = A['b' + [0, 1, 2, 1][Math.floor(S.time * 1.5) % 4]];
        if (!img) return;
        sw = img.width;
        sh = img.height;
        const sc = Math.min(0.25, safeSkyH / sh);
        dw = Math.round(sw * sc);
        dh = Math.round(sh * sc);
      }

      const drawX = Math.round(b.x - dw / 2);
      const anchorH = dh * waistRatio;
      const drawY = Math.round(base - anchorH + (1 - b.rise) * (anchorH + 4));

      c.save();
      c.globalAlpha = b.alpha ?? 1;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.beginPath();
      c.rect(0, 0, W, base);
      c.clip();

      if (b.glitch > 0) {
        const gw = Math.max(1, Math.ceil(dw));
        const gh = Math.max(1, Math.ceil(dh));
        if (glitchCanvas.width !== gw || glitchCanvas.height !== gh) {
          glitchCanvas.width = gw;
          glitchCanvas.height = gh;
        }
        glitchCtx.clearRect(0, 0, gw, gh);
        glitchCtx.globalCompositeOperation = 'source-over';
        glitchCtx.imageSmoothingEnabled = true;
        glitchCtx.drawImage(img, sx, sy, sw, sh, 0, 0, gw, gh);
        glitchCtx.globalCompositeOperation = 'source-atop';
        glitchCtx.fillStyle = `rgba(255,255,255,${Math.min(0.88, b.glitch * 1.15)})`;
        glitchCtx.fillRect(0, 0, gw, gh);

        const slices = 7;
        const sliceH = dh / slices;
        const srcSliceH = gh / slices;
        for (let i = 0; i < slices; i++) {
          const jitter = Math.round((Math.random() - 0.5) * 14 * b.glitch);
          c.drawImage(
            glitchCanvas,
            0,
            i * srcSliceH,
            gw,
            srcSliceH,
            drawX + jitter,
            drawY + i * sliceH,
            dw,
            sliceH
          );
        }
      } else {
        c.drawImage(img, sx, sy, sw, sh, drawX, drawY, dw, dh);
      }
      c.restore();

      // Conjured trash floating right between boss's raised palms (fits neatly below bar & name)
      if (mode === 'FIGHT' && fight.stage === 'CONJURE' && fight.conjureItem) {
        const bob = Math.sin(S.time * 10) * 1.2;
        const ix = Math.round(b.x);
        const iy = Math.round(Math.max(33, drawY + dh * 0.13) + bob);
        const artSz = clamp(Math.round(dh * 0.17), 16, 22);
        const boxW = Math.max(38, Math.round(dw * 0.44));
        const boxH = artSz + 4;
        c.fillStyle = 'rgba(16, 20, 42, 0.9)';
        c.fillRect(ix - Math.round(boxW / 2), iy - Math.round(boxH / 2), boxW, boxH);
        c.strokeStyle = '#00c2ff';
        c.lineWidth = 1.5;
        c.strokeRect(ix - Math.round(boxW / 2), iy - Math.round(boxH / 2), boxW, boxH);
        c.drawImage(itemCanvas, ix - Math.round(artSz / 2) - 4, iy - Math.round(artSz / 2), artSz, artSz);
        const secLeft = Math.max(0, fight.conjureTimer).toFixed(1) + 's';
        txt(secLeft, ix + Math.round(boxW / 2) - 9, iy - 4, 4.5, fight.conjureTimer < 2 ? '#ff5c77' : '#ffffff');
        c.fillStyle = 'rgba(14, 19, 38, 0.94)';
        const pillY = iy + Math.round(boxH / 2) + 1;
        c.fillRect(ix - 44, pillY, 88, 10);
        txt(fight.conjureItem.name.toUpperCase(), ix, pillY + 5, 5, '#ffe14d');
      }

      if (!conjureActive) drawBossHud();
    }

    function drawFX(dt) {
      for (const p of P) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 60 * dt;
        c.globalAlpha = Math.max(0, 1 - p.t / 0.9);
        c.fillStyle = p.t % 0.2 < 0.1 ? p.col : '#fff';
        c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      }
      c.globalAlpha = 1;
      for (let i = P.length - 1; i >= 0; i--) {
        if (P[i].t > 0.9) P.splice(i, 1);
      }
      for (let i = fight.toasts.length - 1; i >= 0; i--) {
        const ts = fight.toasts[i];
        ts.t += dt;
        ts.y -= 10 * dt;
        if (ts.t >= ts.dur) {
          fight.toasts.splice(i, 1);
        } else {
          c.save();
          c.globalAlpha = Math.max(0, 1 - ts.t / ts.dur);
          txt(ts.text, ts.x, ts.y, 7, ts.col, 'center', '#080e19');
          c.restore();
        }
      }
      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        ex.t += dt;
        const u = ex.t / ex.dur;
        if (u >= 1) {
          explosions.splice(i, 1);
          continue;
        }
        const r = Math.round(ex.r * (0.35 + u * 0.95));
        c.save();
        c.globalAlpha = 1 - u * 0.85;
        c.fillStyle = u < 0.3 ? '#ffffff' : u < 0.65 ? '#ffe45c' : '#ff6b2b';
        disc(Math.round(ex.x), Math.round(ex.y), r);
        if (u < 0.5) {
          c.fillStyle = '#ffffff';
          disc(Math.round(ex.x), Math.round(ex.y), Math.max(1, Math.round(r * 0.5)));
        }
        c.restore();
      }
      if (S.flash > 0) {
        c.fillStyle = 'rgba(255,255,255,' + S.flash + ')';
        c.fillRect(0, 0, W, H);
      }
    }

    // ---- Fight State Updates ----
    function initFightState(graceDelay = 0.6) {
      syncCanvasAspect();
      const m = metrics();
      S.sky = 1;
      S.flash = 0;
      S.shake = 0;
      S.tr.vis = 0;
      S.tr.bubble = '';
      S.n.vis = 0;
      S.sp.vis = 1;
      S.sp.x = 36;
      S.sp.y = m.groundY;
      S.sp.vy = 0;
      S.sp.grounded = true;
      S.sp.facing = 1;
      S.sp.rot = 0;
      S.sp.sx = 1;
      S.sp.sy = 1;
      S.sp.idle = 1;
      S.sp.airTime = 0;
      S.sp.shieldGlow = 0;
      S.sp.invuln = 0;
      S.b.vis = 1;
      S.b.rise = 1;
      S.b.alpha = 1;
      S.b.nameY = 6;
      S.b.barA = 1;
      S.b.fill = 1;
      S.b.x = 160;
      S.b.glitch = 0;
      S.b.pose = 'idle';
      S.b.poseFrame = 0;
      explosions.length = 0;
      winPanel.hidden = true;

      fight.phase = 1;
      fight.hp = 6;
      fight.maxHp = 6;
      fight.shieldUsed = false;
      fight.bins = [
        { count: 0, present: true, scale: 1, bounce: 0 },
        { count: 0, present: true, scale: 1, bounce: 0 },
        { count: 0, present: true, scale: 1, bounce: 0 },
      ];
      fight.flyBins = [];
      fight.stage = 'IDLE';
      fight.timer = graceDelay;
      fight.attacksDone = 0;
      fight.seenSlash = false;
      fight.seenTpose = false;
      fight.warnBanner = '';
      fight.conjureItem = null;
      fight.toasts = [];
      fight.records = [];
      keys.left = false;
      keys.right = false;
      cv.classList.remove('blur');
      goPanel.hidden = true;
      winPanel.hidden = true;
      ctrlPanel.hidden = true;
      skipBtn.hidden = true;
      hideDlg();
      mode = 'FIGHT';
      options.onStateChange?.('BOSS_FIGHT');
    }

    let pendingGrace = 1.4;
    function showControlsIntro(graceDelay = 1.4) {
      initFightState(graceDelay);
      pendingGrace = graceDelay;
      mode = 'CONTROLS';
      cv.classList.add('blur');
      ctrlPanel.hidden = false;
      options.onStateChange?.('BOSS_CONTROLS');
      ctrlOkBtn.focus({ preventScroll: true });
    }

    function startFightFromControls() {
      if (mode !== 'CONTROLS') return;
      ctrlPanel.hidden = true;
      cv.classList.remove('blur');
      fight.timer = pendingGrace;
      mode = 'FIGHT';
      options.onStateChange?.('BOSS_FIGHT');
      root.focus({ preventScroll: true });
    }

    function pickConjureItem() {
      const openBins = [0, 1, 2].filter(i => fight.bins[i]?.present && fight.bins[i].count < 3);
      if (!openBins.length) return null;
      const targetBin = openBins[Math.floor(Math.random() * openBins.length)];
      const pool = options.items.filter(it => it.bin === targetBin);
      const item = pool[Math.floor(Math.random() * pool.length)] || options.items[0];
      itemCtx.clearRect(0, 0, 24, 24);
      options.drawItem(itemCtx, item);
      return item;
    }

    function idlePauseDuration() {
      return fight.phase === 1 ? 0.5 : 0.25;
    }

    function startNextAttackOrConjure() {
      const limit = fight.phase === 1 ? 2 : 3;
      if (fight.attacksDone >= limit) {
        const nextItem = pickConjureItem();
        if (nextItem) {
          fight.attacksDone = 0;
          fight.conjureItem = nextItem;
          fight.stage = 'CONJURE_MOVE';
          fight.startX = S.b.x;
          fight.targetX = 160;
          fight.timer = 0;
          S.b.pose = 'idle';
          return;
        }
        addToast('KICK A FULL BIN! [E]', 160, metrics().horizon - 10, '#ffe14d', 1.2);
        fight.attacksDone = 0;
      }
      fight.attackType = Math.random() < 0.5 ? 'slash' : 'tpose';
      fight.warnDur = fight.phase === 1 ? 0.72 : 0.5;
      fight.warnBanner = '';
      fight.startX = S.b.x;
      fight.targetX = fight.attackType === 'slash' ? 160 : clamp(S.sp.x, 42, W - 42);
      fight.stage = 'MOVE';
      fight.timer = 0;
      fight.strikeHitApplied = false;
      S.b.pose = 'idle';
    }

    async function handlePlayerHit() {
      if (mode !== 'FIGHT' || S.sp.invuln > 0) return;

      if (!fight.shieldUsed) {
        fight.shieldUsed = true;
        mode = 'SHIELD_DLG';
        keys.left = false;
        keys.right = false;
        S.sp.shieldGlow = 1.0;
        burst(S.sp.x, S.sp.y - 18, '#ffe45c', 26);
        playSound(hamonAudio, 680);
        await setBlur(true);
        await say('sun', "dude i cant use my powers to shield you anymore my boss is gonna fire me. you're on your own.", {}, true);
        hideDlg();
        await setBlur(false);
        if (destroyed) return;
        S.sp.shieldGlow = 0;
        S.sp.invuln = 1.1;
        S.b.pose = 'idle';
        fight.stage = 'IDLE';
        fight.timer = 0.9;
        mode = 'FIGHT';
        return;
      }

      mode = 'GAMEOVER';
      setTrack('gameover');
      cv.classList.add('blur');
      goPanel.hidden = false;
      options.onStateChange?.('BOSS_GAMEOVER');
      retryBtn.focus({ preventScroll: true });
    }

    async function triggerVictory() {
      mode = 'VICTORY';
      fight.stage = 'WIN_OUTRO';
      keys.left = false;
      keys.right = false;
      S.b.pose = 'idle';
      setTrack('none');
      options.onStateChange?.('BOSS_VICTORY');

      // Hit flash, then boss stands still before explosions erupt across its body
      S.flash = 0.85;
      S.b.glitch = 1.0;
      S.shake = 1.1;
      await wait(0.65);
      if (destroyed) return;

      const m = metrics();
      const totalPopups = 16;
      for (let i = 0; i < totalPopups; i++) {
        const ex = S.b.x + (Math.random() - 0.5) * 68;
        const ey = m.horizon - 10 - Math.random() * 72;
        explosions.push({ x: ex, y: ey, r: 9 + Math.random() * 9, t: 0, dur: 0.42 });
        burst(ex, ey, i % 2 ? '#ffe45c' : '#ff6b2b', 16);
        S.b.glitch = 0.85;
        S.b.alpha = Math.max(0, 1 - (i + 1) / totalPopups);
        S.shake = 0.9;
        playBeep(140 + (i % 5) * 45, 0.12, 0.16);
        await wait(0.14);
        if (destroyed) return;
      }

      S.shake = 0;
      S.b.vis = 0;
      S.b.alpha = 0;
      S.b.glitch = 0;
      S.flash = 0.9;
      await tw(0.6, u => { S.flash = 0.9 * (1 - u); });
      if (destroyed) return;

      // Play 6s victory fanfare alongside Congratulations overlay
      setTrack('victory');
      winPanel.hidden = false;
      winContinueBtn.focus({ preventScroll: true });

      await new Promise(resolve => {
        winContinueBtn.addEventListener('click', resolve, { once: true });
      });
      if (destroyed) return;
      winPanel.hidden = true;
      setTrack('none');
      if (!fight.records.length) {
        fight.records.push({ item: options.items[0], correctBin: 0, selectedBin: 0, correct: true, level: 11 });
      }
      options.onVictory(fight.records);
    }

    function launchBin(binIdx) {
      const bin = fight.bins[binIdx];
      if (!bin || !bin.present || bin.count < 3) return;
      const m = metrics();
      bin.present = false;
      playSound(kickAudio, 260);
      addToast('KICKED!', BIN_META[binIdx].x, m.binY - 38, '#ffe14d', 0.8);
      fight.flyBins.push({
        sx: BIN_META[binIdx].x,
        sy: m.binY - 18,
        x: BIN_META[binIdx].x,
        y: m.binY - 18,
        tx: S.b.x,
        ty: m.horizon - 50,
        t: 0,
        dur: 0.36,
        col: BIN_META[binIdx].col,
      });
    }

    function startTruckRefill() {
      fight.stage = 'REFILL';
      fight.timer = 0;
      S.b.pose = 'idle';
      S.tr.vis = 1;
      S.tr.x = -70;
      S.tr.bubble = '';
      (async () => {
        await tw(0.95, u => { S.tr.x = -70 + 230 * u; }, EASE.out);
        if (destroyed || mode !== 'FIGHT') return;
        S.tr.bubble = 'take these bud';
        await wait(0.55);
        if (destroyed || mode !== 'FIGHT') return;
        for (let i = 0; i < 3; i++) {
          fight.bins[i] = { count: 0, present: true, scale: 0, bounce: 0 };
        }
        await tw(0.7, u => {
          for (let i = 0; i < 3; i++) fight.bins[i].scale = clamp((u - i * 0.16) / 0.45, 0, 1);
        });
        for (let i = 0; i < 3; i++) fight.bins[i].scale = 1;
        await wait(0.35);
        S.tr.bubble = '';
        await tw(0.85, u => { S.tr.x = 160 + u * u * 250; });
        S.tr.vis = 0;
        if (destroyed || mode !== 'FIGHT') return;
        fight.phase = 2;
        fight.attacksDone = 0;
        addToast('PHASE 2!', 160, 48, '#ff5c77', 1.2);
        fight.stage = 'IDLE';
        fight.timer = 0.5;
      })();
    }

    function resolveConjureChoice(binIdx) {
      if (mode !== 'FIGHT' || fight.stage !== 'CONJURE' || !fight.conjureItem) return;
      const m = metrics();
      const item = fight.conjureItem;
      const target = fight.bins[binIdx];
      if (binIdx >= 0 && (!target || !target.present || target.count >= 3)) {
        addToast('BIN UNAVAILABLE!', BIN_META[binIdx].x, m.binY - 40, '#ff5c77', 0.8);
        return;
      }
      const correct = binIdx === item.bin;
      fight.records.push({
        item,
        correctBin: item.bin,
        selectedBin: binIdx >= 0 ? binIdx : null,
        correct,
        level: 11,
      });
      fight.conjureItem = null;
      S.b.pose = 'idle';
      if (correct) {
        target.count += 1;
        target.bounce = 1;
        playSound(popAudio, 660);
        burst(BIN_META[binIdx].x, m.binY - 30, '#60d62e', 14);
        addToast(target.count >= 3 ? 'FULL! PRESS E!' : '+1!', BIN_META[binIdx].x, m.binY - 48, '#60d62e', 1.0);
      } else {
        playBeep(150, 0.22, 0.18);
        burst(S.b.x, 38, '#9aa4b2', 14);
        addToast('what a waste..', S.b.x, 48, '#ff8ca4', 1.1);
      }
      fight.stage = 'IDLE';
      fight.timer = idlePauseDuration();
    }

    function updateFight(dt) {
      const m = metrics();
      const hpTarget = fight.hp / fight.maxHp;
      S.b.fill += (hpTarget - S.b.fill) * Math.min(1, dt * 8);
      if (S.b.glitch > 0) S.b.glitch = Math.max(0, S.b.glitch - dt * 2.1);
      if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.4);
      if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3.0);
      if (S.sp.invuln > 0) S.sp.invuln = Math.max(0, S.sp.invuln - dt);

      for (const b of fight.bins) {
        if (b.bounce > 0) b.bounce = Math.max(0, b.bounce - dt * 4);
      }

      if (fight.stage !== 'WIN_OUTRO') {
        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        if (dir !== 0) {
          S.sp.facing = dir;
          S.sp.x = clamp(S.sp.x + dir * 130 * dt, 14, W - 14);
          if (S.sp.grounded) S.sp.runPhase += dt * 9;
        }
        if (!S.sp.grounded) {
          S.sp.airTime += dt;
          S.sp.vy += 600 * dt;
          S.sp.y += S.sp.vy * dt;
          if (S.sp.y >= m.groundY) {
            S.sp.y = m.groundY;
            S.sp.vy = 0;
            S.sp.grounded = true;
            S.sp.airTime = 0;
            S.sp.sx = 1.12;
            S.sp.sy = 0.86;
          }
        } else {
          S.sp.sx += (1 - S.sp.sx) * Math.min(1, dt * 12);
          S.sp.sy += (1 - S.sp.sy) * Math.min(1, dt * 12);
        }
      }

      for (let i = fight.flyBins.length - 1; i >= 0; i--) {
        const fb = fight.flyBins[i];
        fb.t += dt / fb.dur;
        const u = clamp(fb.t, 0, 1);
        fb.x = fb.sx + (fb.tx - fb.sx) * u;
        fb.y = fb.sy + (fb.ty - fb.sy) * u - Math.sin(Math.PI * u) * 34;
        if (u >= 1) {
          fight.flyBins.splice(i, 1);
          fight.hp = Math.max(0, fight.hp - 1);
          S.b.glitch = 1;
          S.flash = 0.8;
          S.shake = 1.1;
          burst(S.b.x, m.horizon - 52, '#ffffff', 22);
          playBeep(140, 0.16, 0.2);
          if (fight.hp <= 0) {
            triggerVictory();
            return;
          }
          if (!fight.bins.some(b => b.present)) {
            startTruckRefill();
          }
        }
      }

      if (fight.stage === 'IDLE') {
        S.b.pose = 'idle';
        fight.timer -= dt;
        if (fight.timer <= 0) startNextAttackOrConjure();
      } else if (fight.stage === 'MOVE') {
        fight.timer += dt / 0.32;
        const u = clamp(fight.timer, 0, 1);
        S.b.x = fight.startX + (fight.targetX - fight.startX) * EASE.io(u);
        if (u >= 1) {
          fight.stage = 'WARN';
          fight.timer = 0;
          if (fight.attackType === 'slash' && !fight.seenSlash) {
            fight.seenSlash = true;
            fight.warnBanner = 'JUMP!';
          } else if (fight.attackType === 'tpose' && !fight.seenTpose) {
            fight.seenTpose = true;
            fight.warnBanner = 'MOVE ASIDE!';
          } else {
            fight.warnBanner = '';
          }
          S.b.pose = fight.attackType;
          S.b.poseFrame = 0;
          playBeep(fight.phase === 2 ? 780 : 620, 0.08, 0.12);
        }
      } else if (fight.stage === 'WARN') {
        fight.timer += dt;
        if (fight.timer >= fight.warnDur) {
          fight.stage = 'STRIKE';
          fight.timer = 0;
          fight.strikeHitApplied = false;
          S.b.pose = fight.attackType;
          S.b.poseFrame = 1;
          S.shake = 0.7;
          if (fight.attackType === 'slash') {
            playSound(slashSfxAudio, 210);
          } else {
            playSound(tposeSfxAudio, 210);
          }
        }
      } else if (fight.stage === 'STRIKE') {
        fight.timer += dt;
        if (!fight.strikeHitApplied && fight.timer <= 0.22) {
          const hit = fight.attackType === 'slash'
            ? S.sp.y > m.curbY - 26
            : Math.abs(S.sp.x - S.b.x) < 28;
          if (hit) {
            fight.strikeHitApplied = true;
            handlePlayerHit();
            return;
          }
        }
        if (fight.timer >= 0.34) {
          fight.attacksDone += 1;
          fight.stage = 'IDLE';
          fight.timer = idlePauseDuration();
          S.b.pose = 'idle';
        }
      } else if (fight.stage === 'CONJURE_MOVE') {
        fight.timer += dt / 0.34;
        const u = clamp(fight.timer, 0, 1);
        S.b.x = fight.startX + (160 - fight.startX) * EASE.io(u);
        if (u >= 1) {
          fight.stage = 'CONJURE_WINDUP';
          fight.timer = 0;
          S.b.pose = 'handsup';
          S.b.poseFrame = 0;
        }
      } else if (fight.stage === 'CONJURE_WINDUP') {
        fight.timer += dt;
        if (fight.timer >= 0.28) {
          fight.stage = 'CONJURE';
          fight.conjureTimer = 5.0;
          S.b.pose = 'handsup';
          S.b.poseFrame = 1;
          playBeep(520, 0.1, 0.12);
        }
      } else if (fight.stage === 'CONJURE') {
        fight.conjureTimer -= dt;
        if (fight.conjureTimer <= 0) {
          resolveConjureChoice(-1);
        }
      }
    }

    function frame(now) {
      if (destroyed) return;
      syncCanvasAspect();
      const dt = paused ? 0 : Math.min(0.05, (now - lastTime) / 1000 || 0);
      lastTime = now;

      if (!paused) {
        S.time += dt;
        for (let i = tws.length - 1; i >= 0; i--) {
          const t = tws[i];
          t.t += dt;
          const u = Math.min(1, t.t / t.d);
          t.fn(t.ez(u));
          if (u >= 1) {
            tws.splice(i, 1);
            t.r();
          }
        }
        if (mode === 'FIGHT') updateFight(dt);
      }

      c.setTransform(3, 0, 0, 3, 0, 0);
      c.imageSmoothingEnabled = false;
      c.save();
      if (S.shake > 0) {
        c.translate(Math.round((Math.random() - 0.5) * S.shake * 3), Math.round((Math.random() - 0.5) * S.shake * 3));
      }
      drawScene();
      drawBossSprite();
      drawDangerZones();
      drawBins();
      drawNaki();
      drawTruck();
      drawPlayer();
      drawFX(dt);
      c.restore();

      rafId = requestAnimationFrame(frame);
    }

    async function runCutscene() {
      syncCanvasAspect();
      const m = metrics();
      mode = 'CUTSCENE';
      options.onStateChange?.('BOSS_CUTSCENE');
      cutsceneAbort = false;
      skipBtn.hidden = false;
      goPanel.hidden = true;
      winPanel.hidden = true;
      explosions.length = 0;
      cv.classList.remove('blur');
      setTrack('cutscene');

      S.sky = 0;
      S.flash = 0;
      S.shake = 0;
      S.tr = { vis: 1, x: -80, bubble: '' };
      S.sp = {
        vis: 0,
        x: 36,
        y: m.horizon - 20,
        vy: 0,
        grounded: true,
        facing: 1,
        rot: 0,
        sx: 1,
        sy: 1,
        idle: 0,
        runPhase: 0,
        airTime: 0,
        shieldGlow: 0,
        invuln: 0,
      };
      S.n = { vis: 0, x: 68, y: m.groundY, a: 1, glow: 0 };
      S.bins = [0, 0, 0];
      S.b = { vis: 0, rise: 0, alpha: 1, nameY: -12, barA: 0, fill: 0, x: 160, glitch: 0, pose: 'idle', poseFrame: 0 };

      await tw(1.5, u => { S.tr.x = -70 + 220 * u; }, EASE.out);
      if (cutsceneAbort) return;
      await wait(0.4);
      if (cutsceneAbort) return;

      const dropY = metrics().horizon - 20;
      S.sp.vis = 1;
      S.sp.y = dropY;
      await tw(1, u => {
        const gY = metrics().groundY;
        S.sp.x = 132 - 96 * u;
        S.sp.y = dropY + (gY - dropY) * u - Math.sin(Math.PI * u) * 48;
        S.sp.rot = Math.PI * 2 * u;
      });
      if (cutsceneAbort) return;

      S.sp.rot = 0;
      S.sp.y = metrics().groundY;
      S.sp.sx = 1.12;
      S.sp.sy = 0.78;
      S.shake = 1;
      await wait(0.15);
      S.shake = 0;
      await wait(0.25);
      if (cutsceneAbort) return;

      tw(1.8, u => { S.tr.x = 150 + u * u * 260; });
      await wait(0.9);
      if (cutsceneAbort) return;

      S.n.vis = 1;
      S.n.y = -30;
      await tw(0.9, u => { S.n.y = -30 + (metrics().groundY + 30) * u; }, EASE.bounce);
      if (cutsceneAbort) return;
      S.shake = 0.8;
      await wait(0.12);
      S.shake = 0;
      await wait(0.4);
      if (cutsceneAbort) return;

      await tw(0.35, u => {
        S.sp.sx = 1.12 - 0.12 * u;
        S.sp.sy = 0.78 + 0.22 * u + 0.08 * Math.sin(Math.PI * u);
      });
      S.sp.sx = 1;
      S.sp.sy = 1;
      S.sp.idle = 1;
      await wait(0.6);
      if (cutsceneAbort) return;

      await setBlur(true);
      await say('s', 'nice to finally see your face again, brother');
      await say('n', 'something dangerous is coming and i need your help. unfortunately, i only have enough solar energy to produce these..');
      hideDlg();
      await setBlur(false);
      if (cutsceneAbort) return;

      playSound(hamonAudio, 520);
      await tw(0.7, u => { S.n.glow = u; });
      await wait(0.4);
      playSound(binsBingAudio, 680);
      await tw(1.2, u => { S.bins = [0, 1, 2].map(i => clamp((u - i * 0.25) / 0.5, 0, 1)); });
      await tw(0.6, u => { S.n.glow = 1 - u; });
      await wait(0.7);
      if (cutsceneAbort) return;

      await setBlur(true);
      await say('s', "what the- don't you work in solar sales?");
      await say('n', 'the word solar is in the name you dimwit');
      await say('s', 'ok');
      await say('n', "anyway, we really don't have much time so you should prep-", { auto: 1 });
      hideDlg();
      await setBlur(false);
      await wait(0.3);
      if (cutsceneAbort) return;

      S.flash = 1;
      tw(0.8, u => { S.flash = 1 - u; });
      await tw(1.4, u => { S.sky = u; });
      await wait(0.5);
      if (cutsceneAbort) return;

      // Switch from cutscene track ("frisbee") to boss music as the boss rises up!
      S.b.vis = 1;
      S.shake = 0.6;
      setTrack('boss');
      await tw(3.5, u => { S.b.rise = u; }, EASE.io);
      S.shake = 0;
      await wait(0.3);
      if (cutsceneAbort) return;

      await tw(0.9, u => { S.b.nameY = -12 + 18 * u; }, EASE.bounce);
      await wait(0.2);
      await tw(0.5, u => { S.b.barA = u; }, EASE.out);
      await tw(3, u => { S.b.fill = u; }, EASE.io);
      await wait(0.5);
      if (cutsceneAbort) return;

      playSound(hamonAudio, 520);
      await tw(0.9, u => { S.n.glow = u; });
      await wait(0.6);
      burst(68, metrics().groundY - 12);
      S.flash = 0.7;
      tw(0.3, u => { S.flash = 0.7 * (1 - u); });
      await tw(0.5, u => { S.n.a = 1 - u; });
      S.n.vis = 0;
      await wait(0.6);
      if (cutsceneAbort) return;

      await setBlur(true);
      await say('sun', "ill use the sun to communicate from now on. you need to sort trash into the bins until they're full and then kick them towards that thing!! if we spew enough trash at that artificial bozo it'll run out of water and wont be able to function");
      await say('s', 'ummmmmmmm ok yeah that totally make sense');
      hideDlg();
      if (cutsceneAbort) return;

      showControlsIntro(1.4);
    }

    // ---- Events ----
    function canvasPoint(e) {
      const rect = cv.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      return { x, y };
    }

    function hitBinIndex(pt) {
      const m = metrics();
      for (let i = 0; i < 3; i++) {
        const b = fight.bins[i];
        if (!b || !b.present) continue;
        const bx = BIN_META[i].x;
        if (Math.abs(pt.x - bx) <= 23 && pt.y >= m.binY - 50 && pt.y <= m.binY + 10) {
          return i;
        }
      }
      return -1;
    }

    function onPointerMove(e) {
      if (mode !== 'FIGHT' || fight.stage !== 'CONJURE') {
        fight.hoveredBin = -1;
        cv.style.cursor = 'default';
        return;
      }
      const idx = hitBinIndex(canvasPoint(e));
      fight.hoveredBin = idx;
      cv.style.cursor = idx !== -1 && fight.bins[idx]?.count < 3 ? 'pointer' : 'default';
    }

    function onPointerDown(e) {
      if (mode === 'CUTSCENE' || mode === 'SHIELD_DLG') {
        if (e.target !== skipBtn) advanceDlg();
        return;
      }
      if (mode === 'FIGHT' && fight.stage === 'CONJURE') {
        const idx = hitBinIndex(canvasPoint(e));
        if (idx !== -1) resolveConjureChoice(idx);
      }
    }

    function onKeyDown(e) {
      if (destroyed) return;
      if (e.key === 'Escape') return;
      if (mode === 'CONTROLS') {
        if (e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          startFightFromControls();
        }
        return;
      }
      if (mode === 'CUTSCENE' || mode === 'SHIELD_DLG') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          advanceDlg();
        }
        return;
      }
      if (mode !== 'FIGHT' || paused) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        keys.right = true;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!e.repeat && S.sp.grounded) {
          S.sp.grounded = false;
          S.sp.airTime = 0;
          S.sp.vy = -265;
          playBeep(380, 0.08, 0.1);
        }
      } else if (e.key === 'e' || e.key === 'E') {
        if (!e.repeat) {
          const kickIdx = getNearestKickableBin();
          if (kickIdx !== -1) launchBin(kickIdx);
        }
      }
    }

    function onKeyUp(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    }

    ctrlOkBtn.addEventListener('click', startFightFromControls);

    skipBtn.addEventListener('click', () => {
      if (mode !== 'CUTSCENE') return;
      cutsceneAbort = true;
      if (typing) clearInterval(typing);
      typing = null;
      typingFinish = null;
      adv = null;
      tws.length = 0;
      setTrack('boss');
      showControlsIntro(2.0);
    });

    retryBtn.addEventListener('click', () => {
      tws.length = 0;
      P.length = 0;
      setTrack('boss');
      initFightState(1.2);
    });

    backBtn.addEventListener('click', () => {
      options.onExitToMap();
    });

    layer.addEventListener('pointerdown', onPointerDown);
    cv.addEventListener('pointermove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    async function loadAllAssets() {
      const entries = Object.entries(ASSETS.img).map(async ([k, src]) => {
        A[k] = await loadImage(src);
      });
      await Promise.all([
        ...entries,
        loadImage(options.sprites.idle).then(img => { A.idle = img; }),
        loadImage(options.sprites.run).then(img => { A.run = img; }),
        loadImage(options.sprites.jump).then(img => { A.jump = img; }),
        loadImage(options.sprites.slash).then(img => { A.slash = img; }),
        loadImage(options.sprites.tpose).then(img => { A.tpose = img; }),
        loadImage(options.sprites.handsup).then(img => { A.handsup = img; }),
      ]);
      if (A.naki) {
        const t = document.createElement('canvas');
        t.width = A.naki.width;
        t.height = A.naki.height;
        const x = t.getContext('2d');
        x.drawImage(A.naki, 0, 0);
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = '#ffe45c';
        x.fillRect(0, 0, t.width, t.height);
        A.tint = t;
      }
    }

    return {
      async start() {
        await loadAllAssets();
        if (destroyed) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
        runCutscene();
      },
      setMuted(nextMuted) {
        muted = Boolean(nextMuted);
        applyMute();
      },
      pause() {
        paused = true;
        if (cutsceneAudio) cutsceneAudio.pause();
        if (musicAudio) musicAudio.pause();
        if (victoryAudio) victoryAudio.pause();
      },
      resume() {
        paused = false;
        if (currentTrack === 'cutscene' && cutsceneAudio) {
          cutsceneAudio.play().catch(() => {});
        } else if (currentTrack === 'boss' && musicAudio && mode !== 'GAMEOVER' && mode !== 'VICTORY') {
          musicAudio.play().catch(() => {});
        } else if (currentTrack === 'victory' && victoryAudio) {
          victoryAudio.play().catch(() => {});
        }
      },
      retry() {
        paused = false;
        cutsceneAbort = true;
        if (typing) clearInterval(typing);
        typing = null;
        typingFinish = null;
        adv = null;
        tws.length = 0;
        P.length = 0;
        setTrack('boss');
        initFightState(1.2);
      },
      destroy() {
        destroyed = true;
        cutsceneAbort = true;
        cancelAnimationFrame(rafId);
        clearInterval(typing);
        setTrack('none');
        layer.removeEventListener('pointerdown', onPointerDown);
        cv.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        layer.remove();
      },
    };
  };
})();
