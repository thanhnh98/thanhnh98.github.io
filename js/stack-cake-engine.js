/*
 * Xếp Bánh Chưng: the rules of one round, ported step for step from the Sắp Tết app
 * (Android `app/domain/game/stack/StackEngine.kt`, iOS `StackCore`). The app's shared
 * `stack/fixtures.json` replays here too (test/stack-cake-engine.test.js), so a round on the
 * website plays exactly like a round in the app. No `pow` or `sin` in the rules: speed is an
 * iterative sum and the wind a triangle wave, as in the app.
 *
 * Every x is a fraction of the play width W; speeds are W per second. The page calls
 * `advance(realDt)` every frame and `drop()` for a tap; time moves in fixed 1/60 s steps.
 */
(function attachStackCakeEngine(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StackCakeEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createModule() {
  'use strict';

  const Rules = Object.freeze({
    STEP: 1.0 / 60.0,
    MAX_STEPS_PER_ADVANCE: 5,
    BASE_WIDTH: 0.56,
    OVERSHOOT: 0.12,
    START_SPEED: 0.38,
    SPEED_STEP_EARLY: 0.016,
    SPEED_STEP_LATE: 0.006,
    SPEED_STEP_SWITCH_FLOOR: 50,
    MAX_SPEED: 1.40,
    TOLERANCE_RATIO: 0.06,
    TOLERANCE_MIN: 0.012,
    GROW_FROM_COMBO: 3,
    GROW_STEP: 0.08 * 0.56,
    POINTS_PER_FLOOR: 10,
    COMBO_BONUS_CAP: 5,
    SUNSET_FROM: 15,
    NIGHT_FROM: 30,
    GIAO_THUA_FROM: 50,
    WIND_FROM_FLOOR: 25,
    WIND_CHANCE: 0.25,
    WIND_LATE_FROM_FLOOR: 60,
    WIND_LATE_CHANCE: 0.45,
    WIND_WARNING_STEPS: 36,
    WIND_GUST_STEPS: 90,
    WIND_STRENGTH: 0.25,
    AUTOPLAY_SLOPPY_FROM_FLOOR: 60,
    AUTOPLAY_SLOPPY_TOLERANCES: 1.5,
  });

  const Phase = Object.freeze({ AFTERNOON: 'AFTERNOON', SUNSET: 'SUNSET', NIGHT: 'NIGHT', GIAO_THUA: 'GIAO_THUA' });
  const Mode = Object.freeze({ ENDLESS: 'ENDLESS', DAILY: 'DAILY' });
  const EPSILON = 1e-9;

  function tolerance(topWidth) {
    return Math.max(Rules.TOLERANCE_RATIO * topWidth, Rules.TOLERANCE_MIN);
  }

  function phaseFor(floors) {
    if (floors >= Rules.GIAO_THUA_FROM) return Phase.GIAO_THUA;
    if (floors >= Rules.NIGHT_FROM) return Phase.NIGHT;
    if (floors >= Rules.SUNSET_FROM) return Phase.SUNSET;
    return Phase.AFTERNOON;
  }

  /** Base speed of the block for `floor` (1-based): iterative, clamped every step, as in the app. */
  function speedFor(floor) {
    let speed = Rules.START_SPEED;
    for (let i = 1; i < floor; i++) {
      speed += i <= Rules.SPEED_STEP_SWITCH_FLOOR ? Rules.SPEED_STEP_EARLY : Rules.SPEED_STEP_LATE;
      speed = Math.min(speed, Rules.MAX_SPEED);
    }
    return speed;
  }

  function windChance(floor) {
    return floor >= Rules.WIND_LATE_FROM_FLOOR ? Rules.WIND_LATE_CHANCE : Rules.WIND_CHANCE;
  }

  /** Triangle wave 0 -> 1 -> 0 over WIND_GUST_STEPS steps. */
  function triangle(t) {
    const half = Math.trunc(Rules.WIND_GUST_STEPS / 2);
    const m = t % Rules.WIND_GUST_STEPS;
    return m < half ? m / half : (Rules.WIND_GUST_STEPS - m) / half;
  }

  function windMultiplier(sign, t) {
    return 1.0 + Rules.WIND_STRENGTH * sign * triangle(t);
  }

  /*
   * SplitMix64, bit for bit the app's `StackRandom` (64-bit wrapping maths through BigInt; it
   * only runs when a block spawns, so the cost does not matter).
   */
  const MASK = (1n << 64n) - 1n;
  const GOLDEN_GAMMA = 0x9E3779B97F4A7C15n;
  const MIX_1 = 0xBF58476D1CE4E5B9n;
  const MIX_2 = 0x94D049BB133111EBn;
  const DOUBLE_UNIT = 1.0 / 2 ** 53;

  class StackRandom {
    constructor(seed) {
      this.state = BigInt.asUintN(64, BigInt(seed));
    }

    nextLong() {
      this.state = (this.state + GOLDEN_GAMMA) & MASK;
      let z = this.state;
      z = ((z ^ (z >> 30n)) * MIX_1) & MASK;
      z = ((z ^ (z >> 27n)) * MIX_2) & MASK;
      return z ^ (z >> 31n);
    }

    /** Uniform in [0, 1). */
    nextDouble() {
      return Number(this.nextLong() >> 11n) * DOUBLE_UNIT;
    }

    /** Uniform in [from, through]. */
    nextInt(from, through) {
      return from + Math.trunc(this.nextDouble() * (through - from + 1));
    }
  }

  /** A random 31-bit seed for a new round. */
  function randomSeed() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      return crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
    }
    return Math.floor(Math.random() * 0x7fffffff);
  }

  const WindState = Object.freeze({ IDLE: 0, WARNING: 1, GUST: 2 });

  /**
   * One round. Events are plain objects `{ type, ... }`:
   * spawn {floor, fromLeft}, placed {floor, perfect, cutWidth, cutOnLeft}, combo {count},
   * grew {width}, phase {phase}, windwarn {direction}, windstart, windend, miss, revive,
   * end {summary}.
   */
  class StackEngine {
    constructor(seed, mode = Mode.ENDLESS, autoPlay = false) {
      this.mode = mode;
      this.autoPlay = autoPlay;
      this.random = new StackRandom(seed);
      this.events = [];
      this.blocks = [{ center: 0.5, width: Rules.BASE_WIDTH, floor: 0 }];
      this.movingCenter = 0;
      this.movingWidth = 0;
      this.movingFloor = 0;
      this.movingDir = 1;
      this.movingSpeed = Rules.START_SPEED;
      this.hasMoving = false;
      this.accumulator = 0;
      this.perfects = 0;
      this.maxCombo = 0;
      this.revived = false;
      this.windState = WindState.IDLE;
      this.windStep = 0;
      this.windSign = 1;
      this.score = 0;
      this.combo = 0;
      this.steps = 0;
      this.isOver = false;
      this.spawn(1, Rules.BASE_WIDTH, true);
    }

    get tower() { return this.blocks; }
    get moving() {
      return this.hasMoving ? { center: this.movingCenter, width: this.movingWidth, floor: this.movingFloor } : null;
    }
    get floors() { return this.blocks.length - 1; }
    get phase() { return phaseFor(this.floors); }
    get canRevive() { return this.isOver && !this.revived; }
    get windActive() { return this.windState === WindState.GUST; }
    /** Base speed (W/s) of the moving block, without wind. */
    get speed() { return this.hasMoving ? this.movingSpeed : speedFor(this.floors + 1); }

    /** Runs the fixed steps that fit in `dt` seconds of real time. */
    advance(dt) {
      if (this.isOver) return this.drain();
      this.accumulator = Math.min(this.accumulator + Math.max(dt, 0.0), Rules.MAX_STEPS_PER_ADVANCE * Rules.STEP);
      while (this.accumulator >= Rules.STEP - EPSILON && !this.isOver) {
        this.accumulator -= Rules.STEP;
        this.step();
      }
      this.accumulator = Math.max(this.accumulator, 0.0);
      return this.drain();
    }

    /** Drops the moving block. A no-op once the round is over. */
    drop() {
      if (this.isOver || !this.hasMoving) return [];
      this.place();
      return this.drain();
    }

    /** Spends the one revive (kept for parity with the app; the website does not offer it). */
    revive() {
      if (!this.canRevive) return [];
      this.revived = true;
      this.isOver = false;
      this.events.push({ type: 'revive' });
      this.spawn(this.floors + 1, this.blocks[this.blocks.length - 1].width, false);
      return this.drain();
    }

    summary() {
      return {
        floors: this.floors,
        score: this.score,
        perfects: this.perfects,
        maxCombo: this.maxCombo,
        revived: this.revived,
        mode: this.mode,
      };
    }

    /** Debug: before the first drop, builds `floor` perfect floors without events, score or RNG draws. */
    debugSkipTo(floor) {
      if (this.floors !== 0 || this.steps !== 0 || this.isOver) return;
      const n = Math.max(0, floor | 0);
      for (let f = 1; f <= n; f++) this.blocks.push({ center: 0.5, width: Rules.BASE_WIDTH, floor: f });
      this.events.length = 0;
      this.windState = WindState.IDLE;
      this.spawn(n + 1, Rules.BASE_WIDTH, false);
      this.events.length = 0;
    }

    drain() {
      if (this.events.length === 0) return [];
      const out = this.events;
      this.events = [];
      return out;
    }

    lowBound(width) { return width / 2 - Rules.OVERSHOOT; }
    highBound(width) { return 1 - width / 2 + Rules.OVERSHOOT; }

    spawn(floor, width, rollWind) {
      const fromLeft = floor % 2 === 1;
      this.movingFloor = floor;
      this.movingWidth = width;
      this.movingCenter = fromLeft ? this.lowBound(width) : this.highBound(width);
      this.movingDir = fromLeft ? 1.0 : -1.0;
      this.movingSpeed = speedFor(floor);
      this.hasMoving = true;
      this.events.push({ type: 'spawn', floor, fromLeft });
      if (rollWind && floor >= Rules.WIND_FROM_FLOOR) {
        const hit = this.random.nextDouble() < windChance(floor);
        if (hit && this.windState === WindState.IDLE) {
          this.windSign = this.random.nextInt(0, 1) === 0 ? -1 : 1;
          this.windState = WindState.WARNING;
          this.windStep = 0;
          this.events.push({ type: 'windwarn', direction: this.windSign });
        }
      }
    }

    step() {
      this.steps++;
      const multiplier = this.updateWind();
      const travel = this.movingSpeed * multiplier * Rules.STEP;
      let c = this.movingCenter + this.movingDir * travel;
      const lo = this.lowBound(this.movingWidth);
      const hi = this.highBound(this.movingWidth);
      if (c > hi) {
        c = hi - (c - hi);
        this.movingDir = -1.0;
      } else if (c < lo) {
        c = lo + (lo - c);
        this.movingDir = 1.0;
      }
      this.movingCenter = c;
      if (this.autoPlay && this.shouldAutoDrop()) this.place();
    }

    updateWind() {
      if (this.windState === WindState.WARNING) {
        this.windStep++;
        if (this.windStep >= Rules.WIND_WARNING_STEPS) {
          this.windState = WindState.GUST;
          this.windStep = 0;
          this.events.push({ type: 'windstart' });
        }
        return 1.0;
      }
      if (this.windState === WindState.GUST) {
        const m = windMultiplier(this.windSign, this.windStep);
        this.windStep++;
        if (this.windStep >= Rules.WIND_GUST_STEPS) {
          this.windState = WindState.IDLE;
          this.windStep = 0;
          this.events.push({ type: 'windend' });
        }
        return m;
      }
      return 1.0;
    }

    shouldAutoDrop() {
      const top = this.blocks[this.blocks.length - 1];
      const tol = tolerance(top.width);
      const dx = this.movingCenter - top.center;
      if (this.movingFloor < Rules.AUTOPLAY_SLOPPY_FROM_FLOOR) return Math.abs(dx) <= tol / 2;
      const aim = Rules.AUTOPLAY_SLOPPY_TOLERANCES * tol;
      return this.movingDir > 0 ? dx >= aim : dx <= -aim;
    }

    place() {
      const top = this.blocks[this.blocks.length - 1];
      const dx = this.movingCenter - top.center;
      const overlap = top.width - Math.abs(dx);
      if (overlap <= 0.0) {
        this.miss();
        return;
      }
      const floor = this.movingFloor;
      const perfect = Math.abs(dx) <= tolerance(top.width);
      let placed;
      let cut;
      if (perfect) {
        placed = { center: top.center, width: top.width, floor };
        cut = 0.0;
        this.combo++;
        this.perfects++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      } else {
        placed = { center: top.center + dx / 2, width: overlap, floor };
        cut = Math.abs(dx);
        this.combo = 0;
      }
      this.blocks.push(placed);
      this.hasMoving = false;
      this.score += Rules.POINTS_PER_FLOOR + (perfect ? Rules.POINTS_PER_FLOOR * Math.min(this.combo, Rules.COMBO_BONUS_CAP) : 0);
      this.events.push({ type: 'placed', floor, perfect, cutWidth: cut, cutOnLeft: dx < 0 });
      if (perfect && this.combo >= 2) this.events.push({ type: 'combo', count: this.combo });
      if (perfect && this.combo >= Rules.GROW_FROM_COMBO) {
        const grown = Math.min(placed.width + Rules.GROW_STEP, Rules.BASE_WIDTH);
        if (grown > placed.width) {
          this.blocks[this.blocks.length - 1] = { center: placed.center, width: grown, floor: placed.floor };
          this.events.push({ type: 'grew', width: grown });
        }
      }
      if (phaseFor(floor) !== phaseFor(floor - 1)) this.events.push({ type: 'phase', phase: phaseFor(floor) });
      this.spawn(floor + 1, this.blocks[this.blocks.length - 1].width, true);
    }

    miss() {
      this.combo = 0;
      this.hasMoving = false;
      this.isOver = true;
      this.events.push({ type: 'miss' });
      this.events.push({ type: 'end', summary: this.summary() });
    }
  }

  /*
   * Stages of the sky (drawing only beyond the engine's four phases), as the app's `StackStages`.
   */
  const Stages = Object.freeze([
    Object.freeze({ id: 'afternoon', hudName: 'Chiều', bannerTitle: '', bannerSub: '', musicRate: 1.0 }),
    Object.freeze({ id: 'sunset', hudName: 'Hoàng hôn', bannerTitle: 'Hoàng hôn', bannerSub: 'Chiều 30 Tết buông xuống', musicRate: 1.05 }),
    Object.freeze({ id: 'night', hudName: 'Đêm', bannerTitle: 'Đêm 30 Tết', bannerSub: 'Cẩn thận gió thổi!', musicRate: 1.1 }),
    Object.freeze({ id: 'giao_thua', hudName: 'Giao thừa', bannerTitle: 'Giao thừa!', bannerSub: 'Chúc mừng năm mới', musicRate: 1.15 }),
    Object.freeze({ id: 'mung_mot', hudName: 'Mùng Một', bannerTitle: 'Sáng mùng Một', bannerSub: 'Xuân về, mai nở vàng sân', musicRate: 1.2 }),
    Object.freeze({ id: 'loc_xuan', hudName: 'Lộc xuân', bannerTitle: 'Lộc xuân', bannerSub: 'Lộc vàng rơi đầy mâm', musicRate: 1.2 }),
  ]);
  const MUNG_MOT_FROM = 75;
  const LOC_XUAN_FROM = 100;

  /** Index into `Stages` for a tower of `floors`. */
  function stageIndexFor(floors) {
    if (floors >= LOC_XUAN_FROM) return 5;
    if (floors >= MUNG_MOT_FROM) return 4;
    return ['AFTERNOON', 'SUNSET', 'NIGHT', 'GIAO_THUA'].indexOf(phaseFor(floors));
  }

  /** The late stage (index) that placing `floor` opens, else -1. */
  function lateStageOpenedBy(floor) {
    if (floor === MUNG_MOT_FROM) return 4;
    if (floor === LOC_XUAN_FROM) return 5;
    return -1;
  }

  function petalsPerSecond(floors) {
    if (floors >= MUNG_MOT_FROM) return 5;
    if (floors >= 30) return 1.5;
    return 0;
  }

  /** Side speed streaks: 0 below 1.0 W/s, then 0.45 rising to 1 at the speed cap. */
  function streakStrength(speed) {
    if (speed < 1.0) return 0;
    const t = Math.min(1, Math.max(0, (speed - 1.0) / (Rules.MAX_SPEED - 1.0)));
    return 0.45 + 0.55 * t;
  }

  /*
   * The local record: more points wins; the same points with more floors wins too (the app's
   * `StackRecord.beats`). A tie keeps the earlier record.
   */
  function beats(candidate, record) {
    if (!record) return candidate.score > 0 || candidate.floors > 0;
    if (candidate.score !== record.score) return candidate.score > record.score;
    return candidate.floors > record.floors;
  }

  return {
    Rules, Phase, Mode, Stages, MUNG_MOT_FROM, LOC_XUAN_FROM,
    tolerance, phaseFor, speedFor, windChance, triangle, windMultiplier,
    StackRandom, StackEngine, randomSeed,
    stageIndexFor, lateStageOpenedBy, petalsPerSecond, streakStrength, beats,
  };
});
