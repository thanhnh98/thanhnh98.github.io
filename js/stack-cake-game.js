/*
 * Xếp Bánh Chưng on saptet.vn: draws the round of `StackCakeEngine` on a canvas and runs the
 * menus. The drawing follows the app's renderer (Android `StackGameView.kt`): sky stages, the
 * mâm, three-slice cakes, cut pieces, wind, petals, sparkles, streaks and fireworks. The website
 * has no leaderboard, no gold, no revive and no daily challenges: those live in the app, and the
 * result card and the skin sheet invite players to download it.
 */
(function () {
  'use strict';

  const S = window.StackCakeEngine;
  if (!S) return;
  const R = S.Rules;

  const IMG = 'assets/images/xep-banh-chung/';
  const SND = 'assets/sounds/xep-banh-chung/';
  const STORE = {
    android: 'https://play.google.com/store/apps/details?id=com.thanh_nguyen.tet_count_down',
    ios: 'https://apps.apple.com/app/id6743064990',
  };
  const KEY_BEST = 'saptet.stackCake.best';
  const KEY_SOUND = 'saptet.stackCake.sound';
  const KEY_ROUNDS = 'saptet.stackCake.rounds';
  const KEY_GUIDE = 'saptet.stackCake.guideSeen';

  const Palette = {
    GOLD: '#FFD54A',
    PERFECT: '#FFF3B0',
    COMBO: '#FF9F43',
    DANGER: '#FF5A5A',
    WIND: '#E3F2FD',
    OUTLINE: '#3B1F0E',
    MAI_PETAL: '#FFC928',
    MAI_PETAL_LIGHT: '#FFE680',
    MAI_CENTER: '#E07A10',
    SPARKLE: '#FFF6C8',
    SPARKLE_EDGE: '#D9822B',
    FIREWORKS: ['#FFD54A', '#FF5A5A', '#5AD8FF', '#7CE38B', '#FF8AD8'],
    SKY_FALLBACK: [
      ['#9ED4F7', '#FFF1BE'], ['#C27FB0', '#FFB277'], ['#151A4A', '#2E4590'],
      ['#0E0A26', '#3A1E52'], ['#F4A9C0', '#FFE2A6'], ['#F6B93B', '#FFF0C2'],
    ],
  };

  /* The seven skins of the app. Only the default is playable here; the rest invite to the app. */
  const SKINS = [
    { id: 'banh_chung', name: 'Bánh chưng', caps: [0.27, 0.27] },
    { id: 'banh_tet', name: 'Bánh tét', caps: [0.335, 0.345], price: 1500 },
    { id: 'banh_chung_gac', name: 'Bánh chưng gấc', caps: [0.175, 0.165], price: 2500 },
    { id: 'banh_day', name: 'Bánh dày', caps: [0.10, 0.10], price: 3500 },
    { id: 'hop_mut', name: 'Hộp mứt', caps: [0.10, 0.10], price: 5000 },
    { id: 'banh_chung_vang', name: 'Bánh chưng vàng', caps: [0.18, 0.18], vip: true },
    { id: 'banh_dao_tien', name: 'Bánh đào tiên', caps: [0.17, 0.17], vip: true },
  ];

  /** Gold amounts are "{amount} {coin icon}" (app `GoldText`), never "xu". */
  function skinPrice(s) {
    if (s.vip) return 'Trong app · VIP';
    return `Trong app · ${Number(s.price).toLocaleString('vi-VN')} <img class="xbc-coin" src="${IMG}coin.svg" alt="vàng" width="14" height="14">`;
  }

  /* The tray (app `StackTray`). */
  const Tray = {
    INNER_LEFT: 0.046,
    INNER_RIGHT: 0.954,
    SEAT_Y: 0.66,
    LIP_TOP_Y: 0.34,
    LIP_COVER: 0.375,
    REST_ON_TABLE: 0.10,
    width(baseWidth) { return baseWidth / (this.INNER_RIGHT - this.INNER_LEFT); },
    left(baseCenter, baseWidth) { return baseCenter - baseWidth / 2 - this.INNER_LEFT * this.width(baseWidth); },
    height(cakeH) { return this.LIP_COVER * cakeH / (this.SEAT_Y - this.LIP_TOP_Y); },
    top(seat, cakeH) { return seat - this.SEAT_Y * this.height(cakeH); },
    seatAbove(tableTop, cakeH) { return tableTop + this.REST_ON_TABLE * cakeH - (1 - this.SEAT_Y) * this.height(cakeH); },
  };

  const CAMERA_FROM_FLOORS = 5;
  const MENU_LIFT = 1.7;
  const NARROW_END = 0.4;
  const NARROW_FROM = 1.15;
  const TEXT_SECONDS = 1.1;
  const FLASH_SECONDS = 0.35;
  const DROP_SECONDS = 0.09;
  const PERFECT_SECONDS = 0.45;
  const SKY_FADE_SECONDS = 1.6;
  const BANNER_SECONDS = 2.2;
  const STREAK_BAND = 0.16;
  const RESULT_DELAY_MS = 950;
  const FONT = '"Gilroy", "Nunito", system-ui, sans-serif';

  const rand = Math.random;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function loadImage(name) {
    const img = new Image();
    img.decoding = 'async';
    img.src = IMG + name + '.webp';
    return img;
  }
  const ready = (img) => img && img.complete && img.naturalWidth > 0;

  function storageGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* private mode */ }
  }

  function track(action, params) {
    try { window.webAnalytics?.trackGameAction?.('stack_cake', action, params || {}); } catch (_) { /* optional */ }
  }

  const fmt = (n) => Number(n).toLocaleString('vi-VN');

  // ---------------------------------------------------------------------------------------------
  // Sound: Web Audio for the effects, <audio> for the two music loops (keeps pitch on tempo).
  // ---------------------------------------------------------------------------------------------
  const SFX_VOLUME = {
    start: 0.9, drop: 1, cut: 1, piece_fall: 0.9, perfect_1: 1, perfect_2: 1, perfect_3: 1, perfect_4: 1,
    perfect_5: 1, grow: 1, wind_warn: 0.7, wind_gust: 0.8, phase: 0.9, giao_thua: 1, miss: 1,
    new_best: 0.9, game_over: 1,
  };
  const MENU_MUSIC_VOLUME = 0.4;
  const PLAY_MUSIC_VOLUME = 0.15;

  class GameAudio {
    constructor() {
      this.on = storageGet(KEY_SOUND, true) !== false;
      this.ctx = null;
      this.buffers = {};
      this.loading = false;
      this.music = { menu: null, play: null };
      this.current = null;
      this.wanted = null;
      this.rate = 1;
      this.fadeTimer = 0;
    }

    /** Must run inside a user gesture (browsers block audio before one). */
    unlock() {
      if (!this.on) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && Ctx) this.ctx = new Ctx();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (!this.loading && this.ctx) {
        this.loading = true;
        // Three downloads at a time, the most used sounds first (gentle on mobile networks).
        const queue = Object.keys(SFX_VOLUME);
        const next = () => {
          const name = queue.shift();
          if (!name) return;
          fetch(SND + name + '.mp3')
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
            .then((buf) => new Promise((res, rej) => this.ctx.decodeAudioData(buf, res, rej)))
            .then((decoded) => { this.buffers[name] = decoded; })
            .catch(() => {})
            .finally(next);
        };
        next(); next(); next();
      }
      if (!this.music.menu) {
        this.music.menu = this.makeLoop('menu_music');
        this.music.play = this.makeLoop('gameplay_music');
      }
      if (this.wanted) this.playMusic(this.wanted, true);
    }

    makeLoop(name) {
      const a = new window.Audio(SND + name + '.mp3');
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      if ('preservesPitch' in a) a.preservesPitch = true;
      if ('webkitPreservesPitch' in a) a.webkitPreservesPitch = true;
      return a;
    }

    sfx(name, delayMs) {
      if (!this.on || !this.ctx || !this.buffers[name]) return;
      const play = () => {
        if (!this.on || !this.ctx) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers[name];
        const gain = this.ctx.createGain();
        gain.gain.value = SFX_VOLUME[name] ?? 1;
        src.connect(gain).connect(this.ctx.destination);
        src.start();
      };
      if (delayMs) setTimeout(play, delayMs); else play();
    }

    /** 'menu', 'play' or null. Each start ramps in over 400 ms (the loops have no fade). */
    playMusic(which, force) {
      if (this.wanted === which && !force && (which == null || this.current === this.music[which])) return;
      this.wanted = which;
      if (this.current && (!which || this.current !== this.music[which])) {
        this.current.pause();
        this.current = null;
      }
      if (!which || !this.on || !this.music[which]) return;
      const a = this.music[which];
      const target = which === 'play' ? PLAY_MUSIC_VOLUME : MENU_MUSIC_VOLUME;
      this.current = a;
      if (which === 'play') { a.currentTime = 0; this.setRate(1, true); }
      a.volume = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      clearInterval(this.fadeTimer);
      const started = performance.now();
      this.fadeTimer = setInterval(() => {
        const k = Math.min(1, (performance.now() - started) / 400);
        a.volume = target * k;
        if (k >= 1) clearInterval(this.fadeTimer);
      }, 40);
    }

    /** Gameplay tempo follows the stage (1.00 → 1.20), eased over about a second. */
    setRate(rate, snap) {
      const a = this.music.play;
      if (!a) return;
      if (snap) { this.rate = rate; a.playbackRate = rate; return; }
      const from = this.rate;
      this.rate = rate;
      const started = performance.now();
      const tick = () => {
        const k = Math.min(1, (performance.now() - started) / 1000);
        a.playbackRate = from + (rate - from) * k;
        if (k < 1) requestAnimationFrame(tick);
      };
      tick();
    }

    pauseAll() {
      clearInterval(this.fadeTimer);
      if (this.current) this.current.pause();
    }

    resumeMusic() {
      if (this.current && this.on) {
        const p = this.current.play();
        if (p && p.catch) p.catch(() => {});
      }
    }

    toggle() {
      this.on = !this.on;
      storageSet(KEY_SOUND, this.on);
      if (this.on) {
        const wanted = this.wanted;
        this.unlock();
        this.playMusic(wanted, true);
      } else {
        this.pauseAll();
        this.current = null;
      }
      return this.on;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Renderer: the app's StackGameView, in CSS pixels (dp = px).
  // ---------------------------------------------------------------------------------------------
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.g = canvas.getContext('2d');
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.hudBottom = 0;
      this.engine = null;
      this.clock = 0;
      this.cameraY = 0;
      this.skin = { img: loadImage('skin_banh_chung'), caps: SKINS[0].caps };
      this.mamBack = loadImage('mam_back');
      this.mamFront = loadImage('mam_front');
      this.leafImg = loadImage('leaf_scrap');
      this.gustImg = loadImage('wind_gust');
      this.skies = S.Stages.map((s) => (s.id === 'afternoon' ? loadImage('sky_' + s.id) : null));
      this.skyFrom = 0;
      this.skyTo = 0;
      this.skyMix = 1;
      this.clearEffects();
      this.lastMoving = null;
    }

    // ----- geometry
    get playTop() { return this.hudBottom; }
    get playBottom() { return this.height; }
    get playHeight() { return Math.max(1, this.playBottom - this.playTop); }
    get blockH() { return Math.min(this.width * R.BASE_WIDTH / 4, this.playHeight / 11); }
    get step() { return this.blockH * 0.86; }
    get hover() { return this.step * 0.55; }
    get groundY() { return this.playBottom - this.blockH * 0.95; }
    get tableTop() { return this.groundY - this.blockH * 0.12; }
    get seatY() { return Tray.seatAbove(this.tableTop, this.blockH); }
    cameraTarget() {
      const e = this.engine;
      return e == null ? -this.blockH * MENU_LIFT : Math.max(0, e.floors - CAMERA_FROM_FLOORS) * this.step;
    }
    floorBottom(floor) { return this.seatY - (floor - 1) * this.step + this.cameraY; }
    px(x) { return x * this.width; }

    resize(width, height, hudBottom) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);
      this.hudBottom = hudBottom;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.snapCamera();
    }

    snapCamera() { this.cameraY = this.cameraTarget(); }

    /** A new round (or the menu): no effects, sky snaps to the tower. */
    resetScene(engine) {
      this.engine = engine;
      this.clearEffects();
      this.skyFrom = S.stageIndexFor(engine ? engine.floors : 0);
      this.skyTo = this.skyFrom;
      this.skyMix = 1;
      this.lastMoving = null;
      this.ensureSky(this.skyTo);
      this.ensureSky(this.skyTo + 1);
      if (!engine || engine.floors > 0) this.snapCamera();
    }

    ensureSky(i) {
      if (i < 0 || i >= this.skies.length || this.skies[i]) return;
      this.skies[i] = loadImage('sky_' + S.Stages[i].id);
    }

    celebrate() {
      this.celebrateLeft = 2.4;
      this.fireworkTimer = 0;
    }

    clearEffects() {
      this.particles = [];
      this.pieces = [];
      this.leaves = [];
      this.petals = [];
      this.twinkles = [];
      this.streaks = [];
      this.texts = [];
      this.placementText = null;
      this.petalCredit = 0;
      this.twinkleCredit = 0;
      this.streakCredit = 0;
      this.streakStrength = 0;
      this.glowLevel = 0;
      this.dropFloor = -1;
      this.dropAge = 1;
      this.perfectFloor = -1;
      this.perfectAge = 1;
      this.shakeLeft = 0;
      this.flashLeft = 0;
      this.flashColor = Palette.DANGER;
      this.celebrateLeft = 0;
      this.fireworkTimer = 0;
      this.banner = null;
      this.windDir = 1;
      this.windWarnLeft = 0;
      this.windGustLeft = 0;
      this.windText = null;
      this.windTextAge = 0;
      this.leafTimer = 0;
    }

    // ----- events
    showEvents(events) {
      const e = this.engine;
      if (!events.length || !e) return;
      events.forEach((event, i) => {
        switch (event.type) {
          case 'placed': {
            const next = events[i + 1];
            const combo = next && next.type === 'combo' ? next.count : (event.perfect ? 1 : 0);
            this.onPlaced(event, combo);
            break;
          }
          case 'grew': {
            const top = e.tower[e.tower.length - 1];
            this.addText('Nở to!', this.px(top.center), this.floorBottom(top.floor) - this.blockH * 3.5, Palette.GOLD, 18);
            break;
          }
          case 'windwarn':
            this.windDir = event.direction > 0 ? 1 : -1;
            this.windWarnLeft = R.WIND_WARNING_STEPS * R.STEP + 0.25;
            this.windText = event.direction > 0 ? 'Gió xuôi! Bánh trượt nhanh hơn' : 'Gió ngược! Bánh trượt chậm lại';
            this.windTextAge = 0;
            break;
          case 'windstart': this.windGustLeft = R.WIND_GUST_STEPS * R.STEP; break;
          case 'windend': this.windGustLeft = 0; break;
          case 'miss': this.onMissed(); break;
          default: break;
        }
      });
      const stage = S.stageIndexFor(e.floors);
      if (stage !== this.skyTo) this.enterStage(stage);
    }

    enterStage(stage) {
      this.skyFrom = this.skyMix >= 0.5 ? this.skyTo : this.skyFrom;
      this.skyTo = stage;
      this.skyMix = 0;
      this.ensureSky(stage);
      this.ensureSky(stage + 1);
      const s = S.Stages[stage];
      if (s.bannerTitle) this.banner = { title: s.bannerTitle, sub: s.bannerSub, age: 0 };
      if (stage === 3) this.celebrateLeft = 2.2;
    }

    onPlaced(event, combo) {
      const e = this.engine;
      const placed = e.tower[event.floor];
      if (!placed) return;
      this.dropFloor = event.floor;
      this.dropAge = 0;
      const cx = this.px(placed.center);
      const top = this.floorBottom(event.floor) - this.blockH;
      if (event.perfect) {
        const points = R.POINTS_PER_FLOOR * (1 + Math.min(combo, R.COMBO_BONUS_CAP));
        const label = combo >= 2 ? `Khít x${combo}  +${points}` : `Khít!  +${points}`;
        this.addText(label, cx, top - this.blockH * 1.8, combo >= 2 ? Palette.COMBO : Palette.PERFECT, combo >= 3 ? 24 : 21, true);
        this.perfectFloor = event.floor;
        this.perfectAge = 0;
        this.sparkle(cx, top + this.blockH * 0.5, this.px(placed.width) / 2, 18 + 4 * Math.min(combo, 5));
      } else {
        this.addText(`+${R.POINTS_PER_FLOOR}`, cx, top - this.blockH * 1.75, '#FFFFFF', 17, true);
        const cut = event.cutWidth;
        const fullLeft = event.cutOnLeft ? placed.center - placed.width / 2 - cut : placed.center - placed.width / 2;
        const sliceLeft = event.cutOnLeft ? fullLeft : placed.center + placed.width / 2;
        this.addPiece(this.px(fullLeft), this.px(placed.width + cut), this.px(sliceLeft), this.px(cut), top, event.cutOnLeft ? -1 : 1);
        this.puff(event.cutOnLeft ? this.px(sliceLeft + cut) : this.px(sliceLeft), top + this.blockH * 0.8);
      }
    }

    onMissed() {
      const m = this.lastMoving;
      const e = this.engine;
      if (m) {
        const top = this.floorBottom(m.floor) - this.blockH - this.hover;
        const left = this.px(m.center - m.width / 2);
        const towerCenter = e ? e.tower[e.tower.length - 1].center : 0.5;
        this.addPiece(left, this.px(m.width), left, this.px(m.width), top, m.center >= towerCenter ? 1 : -1);
      }
      this.lastMoving = null;
      this.flashColor = Palette.DANGER;
      this.flashLeft = FLASH_SECONDS;
      this.shakeLeft = 0.3;
      this.addText('Hụt rồi!', this.width / 2, this.playTop + this.playHeight * 0.3, Palette.DANGER, 28);
    }

    addPiece(fullLeft, fullWidth, sliceLeft, sliceWidth, top, dir) {
      if (this.pieces.length >= 8) this.pieces.shift();
      this.pieces.push({
        fullLeft, fullWidth, sliceLeft, sliceWidth, top, dx: 0, dy: 0,
        vx: dir * (70 + rand() * 50), vy: -60, angle: 0, spin: dir * (140 + rand() * 120),
      });
    }

    spawnParticle(x, y, vx, vy, life, size, color, gravity, back) {
      if (this.particles.length >= 700) this.particles.shift();
      this.particles.push({ x, y, vx, vy, life, max: life, size, color, gravity, back: !!back });
    }

    sparkle(cx, cy, halfWidth, count) {
      for (let k = 0; k < count; k++) {
        const x = cx + (rand() * 2 - 1) * halfWidth;
        this.spawnParticle(x, cy, (rand() - 0.5) * 80, -(90 + rand() * 140), 0.7 + rand() * 0.4, 1.8 + rand() * 1.8, k % 3 === 0 ? '#FFFFFF' : Palette.GOLD, 260);
      }
    }

    puff(x, y) {
      for (let k = 0; k < 10; k++) {
        const a = rand() * Math.PI + Math.PI;
        this.spawnParticle(x, y, Math.cos(a) * 60, Math.sin(a) * 40, 0.45, 2.6, 'rgba(255,246,224,0.8)', 80);
      }
    }

    firework(x, y) {
      const color = Palette.FIREWORKS[Math.floor(rand() * Palette.FIREWORKS.length)];
      const count = 56;
      for (let k = 0; k < count; k++) {
        const angle = (k / count) * 2 * Math.PI + rand() * 0.25;
        const speed = 190 * (0.6 + rand() * 0.4);
        this.spawnParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 1 + rand() * 0.6, 2.4 + rand() * 1.8, k % 5 === 0 ? '#FFFFFF' : color, 80, true);
      }
      for (let k = 0; k < 3; k++) this.spawnParticle(x, y, 0, 0, 0.2, 5 + 3 * k, '#FFFFFF', 0, true);
    }

    /** Placement labels (Khít / +10) share one slot, so quick drops replace the last one. */
    addText(text, x, y, color, size, placement) {
      const t = { text, x: clamp(x, 90, this.width - 90), y: Math.max(y, this.playTop + 30), color, size, age: 0 };
      if (placement) {
        this.placementText = t;
      } else {
        if (this.texts.length >= 7) this.texts.shift();
        this.texts.push(t);
      }
    }

    addLeaf() {
      if (this.leaves.length >= 14) this.leaves.shift();
      this.leaves.push({
        x: this.windDir > 0 ? -30 : this.width + 30,
        y: this.playTop + this.playHeight * (0.15 + rand() * 0.6),
        vx: this.windDir * (260 + rand() * 160), vy: -30 + rand() * 60,
        angle: rand() * 360, spin: (rand() - 0.5) * 540, size: 18 + rand() * 14,
      });
    }

    addPetal() {
      if (this.petals.length >= 64) this.petals.shift();
      this.petals.push({
        x: rand() * this.width, y: this.playTop - 16, vy: 70 + rand() * 50, sway: 18 + rand() * 22,
        phase: rand() * 6.28, angle: rand() * 360, spin: (rand() - 0.5) * 220, size: 5 + rand() * 4,
        flower: this.petals.length % 4 === 0,
      });
    }

    addTwinkle() {
      if (this.twinkles.length >= 40) this.twinkles.shift();
      this.twinkles.push({
        x: 12 + rand() * (this.width - 24), y: this.playTop + this.playHeight * (0.03 + rand() * 0.62),
        vy: 8 + rand() * 16, age: 0, life: 0.9 + rand() * 0.6, size: 9 + rand() * 7,
      });
    }

    addStreak() {
      if (this.streaks.length >= 16) this.streaks.shift();
      const band = this.width * STREAK_BAND;
      const inBand = 6 + rand() * (band - 6);
      this.streaks.push({
        x: this.streaks.length % 2 === 0 ? inBand : this.width - inBand,
        length: 50 + rand() * 60, y: this.playTop + rand() * this.playHeight * 0.7, vy: 1100 + rand() * 400,
      });
    }

    // ----- frame
    stepEffects(dt) {
      if (dt <= 0) return;
      this.clock += dt;
      const e = this.engine;
      if (e && e.moving) this.lastMoving = e.moving;
      const target = this.cameraTarget();
      const before = this.cameraY;
      this.cameraY += (target - this.cameraY) * Math.min(1, dt * 5);
      if (Math.abs(target - this.cameraY) < 0.5) this.cameraY = target;
      const shift = this.cameraY - before;
      if (shift !== 0) {
        for (const p of this.particles) if (!p.back) p.y += shift;
        for (const p of this.pieces) p.top += shift;
      }

      const drag = Math.max(0, 1 - 1.2 * dt);
      for (const p of this.particles) {
        p.life -= dt;
        p.vx *= drag;
        p.vy = p.vy * drag + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const p of this.pieces) {
        p.vy += 1500 * dt;
        p.dx += p.vx * dt;
        p.dy += p.vy * dt;
        p.angle += p.spin * dt;
      }
      this.pieces = this.pieces.filter((p) => p.top + p.dy <= this.height + 120);
      for (const l of this.leaves) {
        l.x += l.vx * dt;
        l.y += l.vy * dt + Math.sin(this.clock * 5 + l.size) * 40 * dt;
        l.angle += l.spin * dt;
      }
      this.leaves = this.leaves.filter((l) => l.x >= -80 && l.x <= this.width + 80);
      if (this.windWarnLeft > 0 || this.windGustLeft > 0) {
        this.leafTimer -= dt;
        if (this.leafTimer <= 0) {
          this.leafTimer = this.windGustLeft > 0 ? 0.12 : 0.3;
          this.addLeaf();
        }
      }
      this.stepSpeedEffects(dt, e);
      this.windWarnLeft = Math.max(0, this.windWarnLeft - dt);
      this.windGustLeft = Math.max(0, this.windGustLeft - dt);
      if (this.windText) {
        this.windTextAge += dt;
        if (this.windTextAge > 2.2) this.windText = null;
      }
      for (const t of this.texts) t.age += dt;
      this.texts = this.texts.filter((t) => t.age < TEXT_SECONDS);
      if (this.placementText) {
        this.placementText.age += dt;
        if (this.placementText.age >= TEXT_SECONDS) this.placementText = null;
      }
      this.dropAge += dt;
      this.perfectAge += dt;
      this.shakeLeft = Math.max(0, this.shakeLeft - dt);
      this.flashLeft = Math.max(0, this.flashLeft - dt);
      if (this.skyMix < 1) this.skyMix = Math.min(1, this.skyMix + dt / SKY_FADE_SECONDS);
      if (this.banner) {
        this.banner.age += dt;
        if (this.banner.age > BANNER_SECONDS) this.banner = null;
      }
      const giaoThua = this.skyTo === 3;
      if (this.celebrateLeft > 0) this.celebrateLeft -= dt;
      if ((giaoThua && e) || this.celebrateLeft > 0) {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = this.celebrateLeft > 0 ? 0.22 : 0.55 + rand() * 0.5;
          this.firework(this.width * (0.12 + rand() * 0.76), this.playTop + this.playHeight * (0.05 + rand() * 0.3));
        }
      }
    }

    stepSpeedEffects(dt, e) {
      const floors = e ? e.floors : 0;
      this.petalCredit += S.petalsPerSecond(floors) * dt;
      while (this.petalCredit >= 1) { this.petalCredit -= 1; this.addPetal(); }
      for (const p of this.petals) {
        p.y += p.vy * dt;
        p.x += Math.sin(this.clock * 1.4 + p.phase) * p.sway * dt;
        p.angle += p.spin * dt;
      }
      this.petals = this.petals.filter((p) => p.y <= this.playBottom + 20);

      if (e && S.stageIndexFor(floors) === 5) {
        this.twinkleCredit += 7 * dt;
        while (this.twinkleCredit >= 1) { this.twinkleCredit -= 1; this.addTwinkle(); }
      } else {
        this.twinkleCredit = 0;
      }
      for (const t of this.twinkles) { t.age += dt; t.y += t.vy * dt; }
      this.twinkles = this.twinkles.filter((t) => t.age < t.life);

      this.streakStrength = e && e.moving ? S.streakStrength(e.speed) : 0;
      if (this.streakStrength > 0) {
        this.streakCredit += 14 * this.streakStrength * dt;
        while (this.streakCredit >= 1) { this.streakCredit -= 1; this.addStreak(); }
      } else {
        this.streakCredit = 0;
      }
      for (const st of this.streaks) st.y += st.vy * dt;
      this.streaks = this.streaks.filter((st) => st.y - st.length <= this.playBottom);

      const glowWanted = e && !e.isOver && e.combo >= 5;
      this.glowLevel += ((glowWanted ? 1 : 0) - this.glowLevel) * Math.min(1, dt * 6);
    }

    // ----- drawing
    draw() {
      const g = this.g;
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, this.width, this.height);
      this.drawSky();
      this.drawTwinkles();
      this.drawParticles(true);
      this.drawPetals();
      this.drawStreaks();

      const shake = this.shakeLeft > 0 ? (rand() - 0.5) * 8 * (this.shakeLeft / 0.3) : 0;
      g.save();
      g.translate(shake, 0);
      this.drawTable();
      this.drawTray(false);
      const e = this.engine;
      if (!e) {
        this.drawMenuTower();
      } else {
        this.drawGlow(e);
        this.drawTower(e);
        const m = e.moving;
        if (m) {
          const bob = Math.sin(this.clock * 6) * 1.5;
          this.drawCake(this.px(m.center - m.width / 2), this.floorBottom(m.floor) - this.blockH - this.hover + bob, this.px(m.width), this.blockH);
        }
      }
      this.drawTray(true);
      this.drawPieces();
      g.restore();
      this.drawParticles(false);
      this.drawLeaves();
      this.drawWind();
      this.drawTexts();
      this.drawBanner();
      if (this.flashLeft > 0) {
        g.globalAlpha = (90 / 255) * (this.flashLeft / FLASH_SECONDS);
        g.fillStyle = this.flashColor;
        g.fillRect(0, 0, this.width, this.height);
        g.globalAlpha = 1;
      }
    }

    drawSky() {
      if (this.skyMix < 1) this.drawSkyLayer(this.skyFrom, 1);
      this.drawSkyLayer(this.skyTo, this.skyMix < 1 ? this.skyMix : 1);
    }

    drawSkyLayer(i, alpha) {
      const g = this.g;
      const img = this.skies[i];
      g.globalAlpha = alpha;
      if (!ready(img)) {
        const [top, bottom] = Palette.SKY_FALLBACK[i];
        const grad = g.createLinearGradient(0, 0, 0, this.height);
        grad.addColorStop(0, top);
        grad.addColorStop(1, bottom);
        g.fillStyle = grad;
        g.fillRect(0, 0, this.width, this.height);
      } else {
        // Cover, keep the rooftops at the bottom of the view.
        const scale = Math.max(this.width / img.naturalWidth, this.height / img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        g.drawImage(img, (this.width - w) / 2, this.height - h, w, h);
      }
      g.globalAlpha = 1;
    }

    drawTray(front) {
      const img = front ? this.mamFront : this.mamBack;
      if (!ready(img)) return;
      const base = this.engine ? this.engine.tower[0] : null;
      const baseW = this.px(base ? base.width : R.BASE_WIDTH);
      const trayH = Tray.height(this.blockH);
      const top = Tray.top(this.floorBottom(1), this.blockH);
      if (top > this.height || top + trayH < 0) return;
      const left = Tray.left(this.px(base ? base.center : 0.5), baseW);
      const w = Tray.width(baseW);
      if (front) {
        const lip = Math.floor(Tray.LIP_TOP_Y * img.naturalHeight);
        this.g.drawImage(img, 0, lip, img.naturalWidth, img.naturalHeight - lip, left, top + trayH * lip / img.naturalHeight, w, trayH * (img.naturalHeight - lip) / img.naturalHeight);
      } else {
        this.g.drawImage(img, left, top, w, trayH);
      }
    }

    drawGlow(e) {
      if (this.glowLevel < 0.01) return;
      const top = e.tower[e.tower.length - 1];
      if (!top || top.floor === 0) return;
      const g = this.g;
      const left = this.px(top.center - top.width / 2);
      const w = this.px(top.width);
      const cakeTop = this.floorBottom(top.floor) - this.blockH;
      const x0 = left - w * 0.16;
      const y0 = cakeTop - this.blockH * 0.85;
      const x1 = left + w * 1.16;
      const y1 = cakeTop + this.blockH * 1.6;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      g.save();
      g.translate(cx, cy);
      g.scale((x1 - x0) / 2, (y1 - y0) / 2);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, 'rgba(255,213,74,1)');
      grad.addColorStop(0.6, 'rgba(255,213,74,0.8)');
      grad.addColorStop(1, 'rgba(255,213,74,0)');
      g.globalAlpha = clamp(this.glowLevel * (200 + 55 * Math.sin(this.clock * 5)) / 255, 0, 1);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, 1, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    drawPetals() {
      const g = this.g;
      for (const p of this.petals) {
        const s = p.size;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.angle * Math.PI / 180);
        if (p.flower) {
          g.fillStyle = Palette.MAI_PETAL;
          for (let k = 0; k < 5; k++) {
            const a = 2 * Math.PI * k / 5 - Math.PI / 2;
            g.beginPath();
            g.arc(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5, s * 0.42, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = Palette.MAI_CENTER;
          g.beginPath();
          g.arc(0, 0, s * 0.24, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillStyle = Palette.MAI_PETAL;
          g.beginPath();
          g.ellipse(0, 0, s * 0.36, s * 0.62, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = Palette.MAI_PETAL_LIGHT;
          g.beginPath();
          g.ellipse(0, -s * 0.11, s * 0.14, s * 0.31, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }
    }

    starPath(r) {
      const g = this.g;
      g.beginPath();
      g.moveTo(0, -r);
      g.quadraticCurveTo(0, 0, r, 0);
      g.quadraticCurveTo(0, 0, 0, r);
      g.quadraticCurveTo(0, 0, -r, 0);
      g.quadraticCurveTo(0, 0, 0, -r);
      g.closePath();
    }

    drawTwinkles() {
      const g = this.g;
      for (const t of this.twinkles) {
        const k = Math.sin(Math.PI * (t.age / t.life));
        const r = t.size * k;
        if (r < 0.5) continue;
        g.save();
        g.translate(t.x, t.y);
        g.globalAlpha = clamp(k, 0, 1);
        g.fillStyle = Palette.SPARKLE_EDGE;
        this.starPath(r * 1.3);
        g.fill();
        g.fillStyle = Palette.SPARKLE;
        this.starPath(r);
        g.fill();
        g.globalAlpha = clamp(0.9 * k, 0, 1);
        g.fillStyle = '#FFFFFF';
        g.beginPath();
        g.arc(0, 0, r * 0.2, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
    }

    drawStreaks() {
      if (!this.streaks.length) return;
      const g = this.g;
      g.save();
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.globalAlpha = (90 / 255) * Math.max(this.streakStrength, 0.3);
      g.beginPath();
      for (const st of this.streaks) {
        g.moveTo(st.x, Math.max(this.playTop, st.y - st.length));
        g.lineTo(st.x, Math.max(this.playTop, st.y));
      }
      g.stroke();
      g.restore();
    }

    roundRect(x, y, w, h, r) {
      const g = this.g;
      g.beginPath();
      if (g.roundRect) {
        g.roundRect(x, y, w, h, r);
      } else {
        g.rect(x, y, w, h);
      }
    }

    drawTable() {
      const top = this.tableTop + this.cameraY;
      if (top > this.height) return;
      const g = this.g;
      const half = this.width * 0.43;
      const cx = this.width / 2;
      const plank = this.blockH * 0.32;
      const outline = 2.5;
      g.strokeStyle = Palette.OUTLINE;
      g.lineWidth = outline;
      g.fillStyle = '#8A4B22';
      for (const lx of [cx - half * 0.78, cx + half * 0.78 - this.blockH * 0.28]) {
        this.roundRect(lx, top + plank * 0.5, this.blockH * 0.28, this.height + 20 - (top + plank * 0.5), 4);
        g.fill();
        g.stroke();
      }
      this.roundRect(cx - half, top, half * 2, plank, plank / 2.4);
      g.fillStyle = '#B8692E';
      g.fill();
      this.roundRect(cx - half + outline, top + outline, half * 2 - outline * 2, plank * 0.42 - outline, plank / 3);
      g.fillStyle = '#D9894A';
      g.fill();
      this.roundRect(cx - half, top, half * 2, plank, plank / 2.4);
      g.stroke();
    }

    drawTower(e) {
      const g = this.g;
      const tower = e.tower;
      for (let i = 1; i < tower.length; i++) {
        const b = tower[i];
        const bottom = this.floorBottom(b.floor);
        if (bottom < this.playTop - this.blockH * 2 || bottom - this.blockH > this.height) continue;
        let top = bottom - this.blockH;
        if (b.floor === this.dropFloor && this.dropAge < DROP_SECONDS) {
          const t = 1 - this.dropAge / DROP_SECONDS;
          top -= this.hover * t * t;
        }
        const left = this.px(b.center - b.width / 2);
        const w = this.px(b.width);
        this.drawCake(left, top, w, this.blockH);
        if (b.floor === this.perfectFloor && this.perfectAge < PERFECT_SECONDS) {
          const t = this.perfectAge / PERFECT_SECONDS;
          const grow = 10 * t;
          g.strokeStyle = Palette.PERFECT;
          g.globalAlpha = 1 - t;
          g.lineWidth = 3;
          this.roundRect(left - grow, top - grow, w + grow * 2, this.blockH + grow * 2, this.blockH / 2.2);
          g.stroke();
          g.globalAlpha = 1;
        }
      }
    }

    drawMenuTower() {
      const w = this.px(R.BASE_WIDTH);
      const offsets = [0, -0.04, 0.03];
      for (let f = 1; f <= 3; f++) {
        const left = this.width / 2 - w / 2 + offsets[f - 1] * this.width;
        this.drawCake(left, this.floorBottom(f) - this.blockH, w * (1 - 0.08 * (f - 1)), this.blockH);
      }
    }

    /** One cake in three slices: caps keep the art's aspect, the middle stretches (app rule). */
    drawCake(left, top, w, h) {
      const img = this.skin.img;
      if (w <= 0.5 || !ready(img)) return;
      const g = this.g;
      const bw = img.naturalWidth;
      const bh = img.naturalHeight;
      const scale = h / bh;
      const capL = Math.floor(this.skin.caps[0] * bw);
      const capR = Math.floor(this.skin.caps[1] * bw);
      const dl = capL * scale;
      const dr = capR * scale;
      if ((dl + dr) * NARROW_FROM <= w) {
        g.drawImage(img, 0, 0, capL, bh, left, top, dl, h);
        g.drawImage(img, capL, 0, bw - capL - capR, bh, left + dl - 0.5, top, w - dl - dr + 1, h);
        g.drawImage(img, bw - capR, 0, capR, bh, left + w - dr, top, dr, h);
      } else {
        const el = Math.min(dl * NARROW_END, w / 2);
        const er = Math.min(dr * NARROW_END, w / 2);
        const srcEl = clamp(Math.floor(el / scale), 1, capL);
        const srcEr = clamp(Math.floor(er / scale), 1, capR);
        g.drawImage(img, 0, 0, srcEl, bh, left, top, el, h);
        if (w - el - er > 0.5) g.drawImage(img, capL, 0, bw - capL - capR, bh, left + el - 0.5, top, w - el - er + 1, h);
        g.drawImage(img, bw - srcEr, 0, srcEr, bh, left + w - er, top, er, h);
      }
    }

    drawPieces() {
      const g = this.g;
      for (const p of this.pieces) {
        const cx = p.sliceLeft + p.sliceWidth / 2;
        const cy = p.top + this.blockH / 2;
        g.save();
        g.translate(p.dx + cx, p.dy + cy);
        g.rotate(p.angle * Math.PI / 180);
        g.translate(-cx, -cy);
        g.beginPath();
        g.rect(p.sliceLeft, p.top - 2, p.sliceWidth, this.blockH + 4);
        g.clip();
        this.drawCake(p.fullLeft, p.top, p.fullWidth, this.blockH);
        g.restore();
      }
    }

    drawParticles(back) {
      const g = this.g;
      g.save();
      if (!back) g.globalCompositeOperation = 'lighter';
      for (const p of this.particles) {
        if (p.back !== back) continue;
        g.globalAlpha = clamp(p.life / p.max, 0, 1);
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    drawLeaves() {
      if (!ready(this.leafImg)) return;
      const g = this.g;
      for (const l of this.leaves) {
        g.save();
        g.translate(l.x, l.y);
        g.rotate(l.angle * Math.PI / 180);
        g.drawImage(this.leafImg, -l.size / 2, -l.size / 2, l.size, l.size);
        g.restore();
      }
    }

    drawWind() {
      const warn = this.windWarnLeft > 0;
      const gust = this.windGustLeft > 0;
      if (!warn && !gust) return;
      const g = this.g;
      const gw = 120;
      const gh = gw / 2;
      const y = this.playTop + this.playHeight * 0.16;
      let x;
      if (gust) {
        const total = R.WIND_GUST_STEPS * R.STEP;
        const t = 1 - this.windGustLeft / total;
        x = this.windDir > 0 ? -gw + (this.width + gw) * t : this.width - (this.width + gw) * t;
      } else {
        x = (this.width - gw) / 2;
      }
      if (ready(this.gustImg)) {
        const pulse = warn ? 1 + 0.08 * Math.sin(this.clock * 18) : 1;
        g.save();
        g.translate(x + gw / 2, y + gh / 2);
        g.scale(pulse * this.windDir, pulse);
        g.globalAlpha = warn ? 1 : 0.78;
        g.drawImage(this.gustImg, -gw / 2, -gh / 2, gw, gh);
        g.restore();
      }
      if (this.windText) {
        const a = this.windTextAge < 1.8 ? 1 : clamp(1 - (this.windTextAge - 1.8) / 0.4, 0, 1);
        const textY = this.banner ? Math.max(y + gh + 26, this.bannerCenterY + 56) : y + gh + 26;
        this.drawOutlined(this.windText, this.width / 2, textY, Palette.WIND, 17, a);
      }
    }

    drawTexts() {
      const all = this.placementText ? this.texts.concat([this.placementText]) : this.texts;
      for (const t of all) {
        const k = t.age / TEXT_SECONDS;
        const pop = t.age < 0.12 ? 0.7 + 0.3 * (t.age / 0.12) : 1;
        const alpha = k < 0.65 ? 1 : clamp(1 - (k - 0.65) / 0.35, 0, 1);
        this.drawOutlined(t.text, t.x, t.y - 40 * k, t.color, t.size * pop, alpha);
      }
    }

    get bannerCenterY() { return this.playTop + this.playHeight * 0.22; }

    drawBanner() {
      const b = this.banner;
      if (!b) return;
      const g = this.g;
      const t = b.age / BANNER_SECONDS;
      const alpha = clamp(t < 0.12 ? t / 0.12 : t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1, 0, 1);
      const cy = this.bannerCenterY;
      const boxW = Math.min(this.width - 48, 300);
      g.globalAlpha = alpha * 0.8;
      g.fillStyle = 'rgba(42,20,8,0.8)';
      this.roundRect(this.width / 2 - boxW / 2, cy - 36, boxW, 66, 22);
      g.fill();
      g.globalAlpha = alpha / 2;
      g.strokeStyle = Palette.GOLD;
      g.lineWidth = 1.5;
      g.stroke();
      g.globalAlpha = 1;
      this.drawOutlined(b.title, this.width / 2, cy, Palette.GOLD, 26, alpha);
      this.drawOutlined(b.sub, this.width / 2, cy + 21, '#FFFFFF', 14, alpha);
    }

    drawOutlined(text, x, y, color, size, alpha) {
      const g = this.g;
      g.save();
      g.globalAlpha = alpha;
      g.font = `800 ${size}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.lineJoin = 'round';
      g.lineWidth = size * 0.18 * 2;
      g.strokeStyle = Palette.OUTLINE;
      g.strokeText(text, x, y);
      g.fillStyle = color;
      g.fillText(text, x, y);
      g.restore();
    }
  }

  // ---------------------------------------------------------------------------------------------
  // The page: menus, HUD, input and the round's lifecycle.
  // ---------------------------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);

  function platform() {
    const ua = navigator.userAgent || '';
    if (/android/i.test(ua)) return 'android';
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    return 'desktop';
  }

  function init() {
    const root = $('xbc-game');
    const stage = $('xbc-stage');
    const canvas = $('xbc-canvas');
    if (!root || !stage || !canvas) return;

    const renderer = new Renderer(canvas);
    const audio = new GameAudio();
    const ui = {
      start: $('xbc-start'),
      hud: $('xbc-hud'),
      score: $('xbc-score'),
      floors: $('xbc-floors'),
      sky: $('xbc-sky'),
      chips: $('xbc-chips'),
      comboChip: $('xbc-combo-chip'),
      bestChip: $('xbc-best-chip'),
      best: $('xbc-best'),
      bestFloors: $('xbc-best-floors'),
      pause: $('xbc-pause-card'),
      result: $('xbc-result-card'),
      guide: $('xbc-guide-card'),
      skins: $('xbc-skins-card'),
      tapHint: $('xbc-tap-hint'),
    };

    let engine = null;
    let screen = 'menu'; // menu | playing | paused | over
    let pendingTap = false;
    let lastFrame = 0;
    let resultTimer = 0;
    let best = storageGet(KEY_BEST, null);
    let bestAtStart = null;
    let newBestShown = false;
    let musicStage = 0;
    const plat = platform();
    root.dataset.platform = plat;

    function showBest() {
      ui.best.textContent = fmt(best ? best.score : 0);
      ui.bestFloors.textContent = best && best.floors ? `${best.floors} tầng` : 'Chưa có ván nào';
    }

    function layout() {
      const rect = stage.getBoundingClientRect();
      const hudH = screen === 'menu' ? 0 : (ui.hud.offsetHeight || 0) + 8;
      renderer.resize(rect.width, rect.height, hudH);
    }

    function setScreen(next) {
      screen = next;
      root.dataset.screen = next;
      document.body.classList.toggle('xbc-playing', next !== 'menu');
      ui.start.hidden = next !== 'menu';
      ui.hud.hidden = next === 'menu';
      ui.pause.hidden = next !== 'paused';
      ui.result.hidden = next !== 'over';
      requestAnimationFrame(layout);
    }

    function updateHud() {
      if (!engine) return;
      ui.score.textContent = fmt(engine.score);
      ui.floors.textContent = engine.floors;
      ui.sky.textContent = S.Stages[S.stageIndexFor(engine.floors)].hudName;
      const combo = engine.combo;
      ui.comboChip.hidden = combo < 2;
      if (combo >= 2) {
        ui.comboChip.textContent = `Khít x${combo}`;
        ui.comboChip.classList.toggle('is-hot', combo >= 5);
      }
      const beating = bestAtStart && engine.score > bestAtStart.score && bestAtStart.score > 0;
      ui.bestChip.hidden = !beating;
      if (beating && !newBestShown) {
        newBestShown = true;
        ui.bestChip.classList.remove('is-pop');
        void ui.bestChip.offsetWidth;
        ui.bestChip.classList.add('is-pop');
      }
    }

    function startRound() {
      clearTimeout(resultTimer);
      audio.unlock();
      engine = new S.StackEngine(S.randomSeed(), S.Mode.ENDLESS, false);
      bestAtStart = best;
      newBestShown = false;
      musicStage = 0;
      renderer.resetScene(engine);
      setScreen('playing');
      updateHud();
      ui.tapHint.hidden = storageGet(KEY_ROUNDS, 0) > 0;
      audio.sfx('start');
      audio.playMusic('play');
      track('start', { best: best ? best.score : 0 });
      stage.focus({ preventScroll: true });
    }

    function playCues(events) {
      events.forEach((event, i) => {
        switch (event.type) {
          case 'placed':
            if (event.perfect) {
              const next = events[i + 1];
              const combo = next && next.type === 'combo' ? next.count : 1;
              audio.sfx('perfect_' + Math.min(Math.max(combo, 1), 5));
            } else {
              audio.sfx('drop');
              if (event.cutWidth > 0) { audio.sfx('cut'); audio.sfx('piece_fall', 160); }
            }
            if (S.lateStageOpenedBy(event.floor) >= 0) audio.sfx('phase');
            break;
          case 'grew': audio.sfx('grow'); break;
          case 'phase':
            if (event.phase === 'GIAO_THUA') audio.sfx('giao_thua');
            else if (event.phase !== 'AFTERNOON') audio.sfx('phase');
            break;
          case 'windwarn': audio.sfx('wind_warn'); break;
          case 'windstart': audio.sfx('wind_gust'); break;
          case 'miss': audio.sfx('miss'); break;
          default: break;
        }
      });
    }

    function handleEvents(events) {
      if (!events.length) return;
      renderer.showEvents(events);
      playCues(events);
      updateHud();
      if (events.some((e) => e.type === 'placed')) ui.tapHint.hidden = true;
      const stageIdx = S.stageIndexFor(engine.floors);
      if (stageIdx !== musicStage) {
        musicStage = stageIdx;
        audio.setRate(S.Stages[stageIdx].musicRate);
      }
      const end = events.find((e) => e.type === 'end');
      if (end) finishRound(end.summary);
    }

    function finishRound(summary) {
      // Bot rounds (localhost debug only) never count, as in the app.
      if (engine && engine.autoPlay) {
        resultTimer = setTimeout(() => showResult(summary, false), RESULT_DELAY_MS);
        return;
      }
      storageSet(KEY_ROUNDS, storageGet(KEY_ROUNDS, 0) + 1);
      const isRecord = S.beats(summary, best);
      if (isRecord) {
        best = { score: summary.score, floors: summary.floors, at: Date.now() };
        storageSet(KEY_BEST, best);
      }
      track('finish', { score: summary.score, floors: summary.floors, perfects: summary.perfects, record: isRecord ? 1 : 0 });
      resultTimer = setTimeout(() => showResult(summary, isRecord), RESULT_DELAY_MS);
    }

    function reachedLine(floors) {
      if (floors >= R.GIAO_THUA_FROM) return 'Tháp đã chạm tới giao thừa!';
      if (floors >= R.NIGHT_FROM) return `Đêm 30 rồi, còn ${R.GIAO_THUA_FROM - floors} tầng nữa là giao thừa`;
      if (floors >= R.SUNSET_FROM) return 'Trời đã ngả hoàng hôn';
      return 'Chiều 30 Tết, xếp tiếp nào';
    }

    function showResult(summary, isRecord) {
      $('xbc-result-badge').hidden = !isRecord;
      $('xbc-result-title').textContent = `Tháp ${summary.floors} tầng!`;
      $('xbc-result-line').textContent = reachedLine(summary.floors);
      $('xbc-result-score').textContent = fmt(summary.score);
      $('xbc-result-best').textContent = engine && engine.autoPlay
        ? 'Máy tự chơi · không tính'
        : `Kỷ lục: ${fmt(best ? best.score : summary.score)}`;
      $('xbc-result-floors').textContent = summary.floors;
      $('xbc-result-perfects').textContent = summary.perfects;
      $('xbc-result-combo').textContent = summary.maxCombo;
      setScreen('over');
      audio.playMusic('menu');
      audio.sfx(isRecord ? 'new_best' : 'game_over');
      if (isRecord && summary.score > 0) renderer.celebrate();
      showBest();
      setTimeout(() => $('xbc-replay')?.focus({ preventScroll: true }), 50);
    }

    function goMenu() {
      clearTimeout(resultTimer);
      engine = null;
      renderer.resetScene(null);
      setScreen('menu');
      audio.playMusic(audio.ctx ? 'menu' : null);
      showBest();
    }

    function pauseRound() {
      if (screen !== 'playing' || !engine || engine.isOver) return;
      setScreen('paused');
      audio.pauseAll();
      setTimeout(() => $('xbc-resume')?.focus({ preventScroll: true }), 30);
    }

    function resumeRound() {
      if (screen !== 'paused') return;
      setScreen('playing');
      lastFrame = 0;
      audio.resumeMusic();
      stage.focus({ preventScroll: true });
    }

    function tap() {
      if (screen === 'playing' && engine && !engine.isOver) pendingTap = true;
    }

    function openCard(card) {
      card.hidden = false;
      card.querySelector('button, a')?.focus({ preventScroll: true });
    }
    function closeCard(card) {
      card.hidden = true;
    }

    // ----- frame loop
    function frame(now) {
      const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, 0.1) : 0;
      lastFrame = now;
      if (engine && screen === 'playing') {
        if (pendingTap) {
          pendingTap = false;
          handleEvents(engine.drop());
        }
        handleEvents(engine.advance(dt));
      }
      if (screen !== 'paused') renderer.stepEffects(dt);
      renderer.draw();
      requestAnimationFrame(frame);
    }

    // ----- input
    stage.addEventListener('pointerdown', (ev) => {
      if (screen !== 'playing') return;
      if (ev.target.closest('button, a, [data-xbc-card]')) return;
      ev.preventDefault();
      tap();
    });
    window.addEventListener('keydown', (ev) => {
      const typing = ev.target && /input|textarea|select/i.test(ev.target.tagName);
      if (typing) return;
      if (screen === 'playing' && (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'ArrowDown')) {
        if (ev.target.closest && ev.target.closest('button, a')) return;
        ev.preventDefault();
        if (!ev.repeat) tap();
      } else if (ev.code === 'Escape' || ev.code === 'KeyP') {
        if (screen === 'playing') pauseRound();
        else if (screen === 'paused') resumeRound();
        else [ui.guide, ui.skins].forEach((c) => { if (!c.hidden) closeCard(c); });
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (screen === 'playing') pauseRound();
        else audio.pauseAll();
      } else if (screen !== 'paused') {
        lastFrame = 0;
        audio.resumeMusic();
      }
    });
    window.addEventListener('resize', layout);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);

    // ----- buttons
    const on = (id, fn) => $(id)?.addEventListener('click', fn);
    on('xbc-play', startRound);
    on('xbc-replay', () => { track('replay'); startRound(); });
    on('xbc-result-menu', goMenu);
    on('xbc-pause-btn', pauseRound);
    on('xbc-resume', resumeRound);
    on('xbc-restart', () => { track('restart'); startRound(); });
    on('xbc-quit', goMenu);
    on('xbc-guide-btn', () => openCard(ui.guide));
    on('xbc-guide-link', () => openCard(ui.guide));
    on('xbc-skins-btn', () => { track('skins_open'); openCard(ui.skins); });
    document.querySelectorAll('[data-xbc-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('[data-xbc-card]');
        if (!card) return;
        closeCard(card);
        if (card === ui.guide) storageSet(KEY_GUIDE, true);
      });
    });
    [ui.guide, ui.skins].forEach((card) => {
      card.addEventListener('click', (ev) => { if (ev.target === card) closeCard(card); });
    });

    const soundButtons = document.querySelectorAll('[data-xbc-sound]');
    function renderSound() {
      soundButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(audio.on));
        btn.setAttribute('aria-label', audio.on ? 'Tắt âm thanh' : 'Bật âm thanh');
        btn.querySelectorAll('[data-icon-on]').forEach((el) => { el.hidden = !audio.on; });
        btn.querySelectorAll('[data-icon-off]').forEach((el) => { el.hidden = audio.on; });
      });
    }
    soundButtons.forEach((btn) => btn.addEventListener('click', () => {
      audio.toggle();
      if (audio.on && screen === 'menu') audio.playMusic('menu', true);
      if (audio.on && screen === 'paused') audio.pauseAll();
      renderSound();
    }));

    // Store links: the visitor's platform first; every click is tracked with its place.
    document.querySelectorAll('[data-xbc-store]').forEach((a) => {
      const store = a.dataset.xbcStore;
      a.href = store === 'ios' ? STORE.ios : STORE.android;
      if (plat !== 'desktop' && store !== plat) a.classList.add('is-secondary');
      a.addEventListener('click', () => {
        const source = a.dataset.xbcSource || 'page';
        try { window.webAnalytics?.trackDownloadClick?.(store === 'ios' ? 'ios' : 'android', `stack_cake_${source}`); } catch (_) { /* optional */ }
        track('store_click', { store, source });
      });
    });

    // The skin sheet: the app's seven cakes, only the first is playable on the web.
    const grid = $('xbc-skins-grid');
    if (grid) {
      grid.innerHTML = SKINS.map((s, i) => `
        <li class="xbc-skin${i === 0 ? ' is-current' : ''}">
          <img src="${IMG}skin_${s.id}.webp" alt="" width="768" height="192" loading="lazy">
          <strong>${s.name}</strong>
          <span>${i === 0 ? 'Đang dùng' : skinPrice(s)}</span>
        </li>`).join('');
    }

    showBest();
    renderSound();
    setScreen('menu');
    renderer.resetScene(null);
    layout();
    if (document.fonts && document.fonts.load) document.fonts.load(`800 20px ${FONT}`).catch(() => {});
    if (window.ResizeObserver) new ResizeObserver(layout).observe(stage);
    requestAnimationFrame(frame);

    // Menu music starts with the first gesture anywhere on the stage (autoplay rules).
    const firstGesture = () => {
      if (!audio.ctx) audio.unlock();
      if (screen === 'menu') audio.playMusic('menu');
    };
    stage.addEventListener('pointerdown', firstGesture, { once: true });

    if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();

    // Debug on localhost only: ?xbc_floor=N starts with N perfect floors, ?xbc_auto=1 a bot round.
    const params = new URLSearchParams(location.search);
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (params.has('xbc_floor') || params.has('xbc_auto'))) {
      window.__xbc = { renderer, get engine() { return engine; } };
      setTimeout(() => {
        startRound();
        engine = new S.StackEngine(Number(params.get('xbc_seed')) || S.randomSeed(), S.Mode.ENDLESS, params.has('xbc_auto'));
        engine.debugSkipTo(Number(params.get('xbc_floor')) || 0);
        bestAtStart = best;
        renderer.resetScene(engine);
        updateHud();
      }, 300);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
