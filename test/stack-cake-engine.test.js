const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../js/stack-cake-engine');

// Byte copy of the app's shared `stack/fixtures.json` (Android app/src/test/resources/stack/,
// iOS StackCore/Tests/StackCoreTests/Resources/): the website plays the same rounds as the app.
const FIXTURES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/stack-cake/fixtures.json'), 'utf8'));

function line(e) {
  switch (e.type) {
    case 'spawn': return `spawn ${e.floor} ${e.fromLeft ? 'L' : 'R'}`;
    case 'placed': return `placed ${e.floor} ${e.perfect ? 1 : 0} ${e.cutWidth} ${e.cutOnLeft ? 1 : 0}`;
    case 'combo': return `combo ${e.count}`;
    case 'grew': return `grew ${e.width}`;
    case 'phase': return `phase ${e.phase}`;
    case 'windwarn': return `windwarn ${e.direction}`;
    case 'end': {
      const s = e.summary;
      return `end ${s.floors} ${s.score} ${s.perfects} ${s.maxCombo} ${s.revived ? 1 : 0} ${s.mode}`;
    }
    default: return e.type;
  }
}

// Kotlin prints doubles its own way ("0.0", "1.2E-4"): compare numeric tokens by value, exactly.
function sameLine(actual, expected) {
  const a = actual.split(' ');
  const b = expected.split(' ');
  if (a.length !== b.length) return false;
  return a.every((tok, i) => {
    if (tok === b[i]) return true;
    const x = Number(tok);
    const y = Number(b[i]);
    return !Number.isNaN(x) && !Number.isNaN(y) && x === y;
  });
}

function assertLines(name, actual, expected) {
  assert.equal(actual.length, expected.length, `${name}: line count`);
  actual.forEach((l, i) => assert.ok(sameLine(l, expected[i]), `${name} line ${i}: got "${l}", want "${expected[i]}"`));
}

function replay(f) {
  const engine = new S.StackEngine(f.seed, f.mode, f.autoPlay);
  const events = [];
  const snaps = [];
  const collect = (list) => {
    list.forEach((e) => events.push(`${engine.steps} ${line(e)}`));
    if (list.some((e) => e.type === 'placed' || e.type === 'miss')) {
      const t = engine.tower[engine.tower.length - 1];
      snaps.push(`${engine.steps} top ${engine.floors} ${t.center} ${t.width} ${engine.score}`);
    }
  };
  for (const op of f.ops) {
    if (op.op === 'advance') {
      for (let i = 0; i < (op.repeat || 1); i++) collect(engine.advance(op.dt));
    } else if (op.op === 'drop') {
      const m = engine.moving;
      if (m) snaps.push(`${engine.steps} predrop ${m.floor} ${m.center} ${m.width}`);
      collect(engine.drop());
    } else if (op.op === 'revive') {
      collect(engine.revive());
    } else if (op.op === 'skip') {
      engine.debugSkipTo(op.floor);
    } else {
      throw new Error(`unknown op ${op.op}`);
    }
  }
  return { events, snaps, summary: engine.summary() };
}

test('every app fixture replays event for event', () => {
  assert.equal(FIXTURES.length, 6);
  for (const f of FIXTURES) {
    const r = replay(f);
    assertLines(f.name, r.events, f.events);
    assertLines(`${f.name} snapshots`, r.snaps, f.snapshots);
    assert.deepEqual(r.summary, f.summary, f.name);
  }
});

test('speed curve matches the pinned table', () => {
  const want = { 1: 0.38, 11: 0.54, 21: 0.70, 31: 0.86, 41: 1.02, 51: 1.18, 61: 1.24, 71: 1.30, 81: 1.36, 88: 1.40, 200: 1.40 };
  for (const [floor, speed] of Object.entries(want)) {
    assert.ok(Math.abs(S.speedFor(Number(floor)) - speed) < 1e-9, `floor ${floor}`);
  }
});

test('SplitMix64 is the app generator', () => {
  const r = new S.StackRandom(0);
  assert.equal(r.nextLong(), 0xE220A8397B1DCDAFn);
  const d = new S.StackRandom(42).nextDouble();
  assert.ok(d >= 0 && d < 1);
});

test('stages follow the floors', () => {
  assert.deepEqual([0, 14, 15, 30, 50, 74, 75, 99, 100, 300].map(S.stageIndexFor), [0, 0, 1, 2, 3, 3, 4, 4, 5, 5]);
  assert.equal(S.lateStageOpenedBy(75), 4);
  assert.equal(S.lateStageOpenedBy(100), 5);
  assert.equal(S.lateStageOpenedBy(76), -1);
});

test('record: more points, then more floors, a tie keeps the old one', () => {
  assert.ok(S.beats({ score: 20, floors: 2 }, null));
  assert.ok(!S.beats({ score: 0, floors: 0 }, null));
  assert.ok(S.beats({ score: 30, floors: 1 }, { score: 20, floors: 9 }));
  assert.ok(S.beats({ score: 20, floors: 3 }, { score: 20, floors: 2 }));
  assert.ok(!S.beats({ score: 20, floors: 2 }, { score: 20, floors: 2 }));
});

test('dropping far off-centre cuts the tower until a miss ends the round', () => {
  const e = new S.StackEngine(7);
  const types = [];
  let guard = 0;
  while (!e.isOver && guard++ < 200) {
    // Wait at the far end of the slide, then drop: always a big cut, finally a miss.
    const m = e.moving;
    const bound = m.floor % 2 === 1 ? 1 - m.width / 2 + S.Rules.OVERSHOOT : m.width / 2 - S.Rules.OVERSHOOT;
    let steps = 0;
    while (Math.abs(e.moving.center - bound) > 0.02 && steps++ < 2000) e.advance(S.Rules.STEP);
    types.push(...e.drop().map((x) => x.type));
  }
  assert.ok(e.isOver);
  assert.deepEqual(types.slice(-2), ['miss', 'end']);
  assert.deepEqual(e.drop(), []);
  assert.deepEqual(e.advance(1), []);
});
