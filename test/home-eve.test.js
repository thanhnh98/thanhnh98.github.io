const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const clock = require('../js/home-eve.js');

test('the stage uses Vietnam midnight even in a different timezone', () => {
  assert.equal(new Date(clock.midnight).toISOString(), '2027-02-05T17:00:00.000Z');
  for (const [ms, expected] of [
    [-3720001, 'off'], [-3720000, 'off'], [-3600001, 'off'],
    [-3600000, 'countdown'], [-1, 'countdown'], [0, 'greeting'], [1499, 'greeting'],
    [1500, 'celebrate'], [60000, 'celebrate'], [121499, 'celebrate'], [121500, 'card'], [86399999, 'card'], [86400000, 'off']
  ]) assert.equal(clock.phase(ms), expected, String(ms));
});

test('homepage redirects from 23:30 until 06:00 in Vietnam, with an explicit way back', () => {
  for (const path of ['/', '/index.html']) {
    for (const ms of [-3600000, -1800001, 21600000, 21600001, 86400000]) assert.equal(clock.redirect(path, ms), null);
    for (const ms of [-1800000, -1, 0, 1500, 121500, 21599999]) {
      assert.equal(clock.redirect(path, ms), '/giao-thua/');
      assert.equal(clock.redirect(path, ms, true), null);
    }
  }
  for (const path of ['/giao-thua/', '/giao-thua', '/giao-thua/index.html']) {
    assert.equal(clock.redirect(path, -3600001), '/');
    for (const ms of [-3600000, -1800000, -1, 0, 121500, 86399999]) assert.equal(clock.redirect(path, ms), null);
    assert.equal(clock.redirect(path, 86400000), '/');
  }
  assert.equal(clock.redirect('/loi-chuc-tet.html', -1000), null);
});

test('morning decorations start at 06:00 and change at Vietnam midnight through mùng 7', () => {
  const six = Date.parse('2027-02-06T06:00:00+07:00') - clock.midnight;
  assert.equal(clock.tetDay(six - 1), 0);
  assert.equal(clock.tetDay(six), 1);
  assert.equal(clock.redirect('/', six - 1), '/giao-thua/');
  assert.equal(clock.redirect('/', six), null);
  assert.equal(clock.redirect('/giao-thua/', six), null);
  for (let day = 1; day <= 7; day++) {
    assert.equal(clock.tetDay(day * 86400000 - 1), day);
    assert.equal(clock.tetDay(day * 86400000), day === 7 ? 0 : day + 1);
  }
});

test('the ad-free stage is a separate document with a clean canonical URL', () => {
  const stage = fs.readFileSync(path.join(__dirname, '../giao-thua/index.html'), 'utf8');
  assert.match(stage, /rel="canonical" href="https:\/\/saptet\.vn\/giao-thua\/"/);
  assert.doesNotMatch(stage, /adsbygoogle|googlesyndication|doubleclick|home-ads|analytics\.js/i);
  const home = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.match(home, /id="eve-open" hidden/);
  assert.doesNotMatch(home, /home-eve\.css|eve-stage|eve\/stage\.js/);
});

test('no early zero, each of the final ten numbers occupies a full second', () => {
  const label = ms => clock.display(clock.secondsLeft(ms));
  assert.equal(label(-3600000), '01:00:00');
  assert.equal(label(-3599000), '59:59');
  assert.equal(label(-60000), '01:00');
  assert.equal(label(-31000), '00:31');
  assert.equal(label(-30000), '30');
  assert.equal(label(-10001), '11');
  for (let i = 10; i > 0; i--) {
    assert.equal(label(-i * 1000), String(i));
    assert.equal(label(-i * 1000 + 999), String(i));
  }
  assert.equal(label(0), '0');
  assert.equal(label(20100), '0');
});

test('full hour visits all 18 scenes exactly once, late arrivals go straight to the correct chapter', () => {
  const seen = [];
  for (let second = -3600; second < 122; second++) {
    const index = clock.scene(second * 1000);
    if (index !== seen[seen.length - 1]) seen.push(index);
  }
  assert.deepEqual(seen, Array.from({ length: 18 }, (_, i) => i));
  for (const [seconds, expected] of [[-2700,4],[-1500,9],[-600,14],[-300,17],[-4,17],[3,17]]) {
    assert.equal(clock.scene(seconds * 1000), expected);
  }
  const stage = fs.readFileSync(path.join(__dirname, '../js/eve/stage.js'), 'utf8');
  const names = [...stage.matchAll(/^  \['([a-z-]+)', '/gm)].map(m => m[1]);
  assert.equal(new Set(names).size, 18);
  assert.equal(names[17], 'hoi-an');
  for (const name of names) assert.ok(fs.existsSync(path.join(__dirname, '../assets/images/eve', name + '.webp')));
});

test('time simulation is local-only and never alters the actual clock', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const delta = (hostname, search) => clock.previewOffset({ hostname, search }, now);
  for (const host of ['saptet.vn', 'www.saptet.vn', 'localhost.example', '127.0.0.1.example']) {
    assert.equal(delta(host, '?eve=0'), 0);
  }
  assert.equal(delta('127.0.0.1', '?eve=15') + now, clock.midnight - 15000);
  assert.equal(delta('localhost', '?eve=-20') + now, clock.midnight + 20000);
  for (const q of ['', '?eve=', '?eve=3721', '?eve=NaN', '?eve=-604801']) assert.equal(delta('localhost', q), 0);
});

test('normal visits download no stage assets and schedule a bounded recheck', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/home-eve.js'), 'utf8');
  const timers = [];
  const context = {
    window: { addEventListener() {} }, location: {hostname: 'saptet.vn', pathname: '/', search: '?eve=10'},
    URLSearchParams,
    Date: {parse: Date.parse, now: () => clock.midnight - 3600 * 24 * 1000},
    clearTimeout() {},
    setTimeout: (_, delay) => timers.push(delay),
    document: {
      body: { classList: { contains: () => false } },
      getElementById: id => id === 'eve-open' ? { removeAttribute() {} } : null,
      addEventListener() {},
      createElement() { assert.fail('early asset request'); }
    }
  };
  vm.runInNewContext(source, context);
  assert.deepEqual(timers, [3600000]);
});

function stageModule(name) {
  const source = fs.readFileSync(path.join(__dirname, '../js/eve', name + '.js'));
  return import('data:text/javascript;base64,' + source.toString('base64'));
}

test('the first volley waits for the MC and fireworks cover the entire two minutes', async () => {
  const { choreography } = await stageModule('sky');
  const plan = choreography();
  assert.equal(clock.fireworksMs, 120000);
  assert.equal(clock.endMs, clock.greetingMs + clock.fireworksMs);
  assert.equal(plan[0].at, 0);
  assert.equal(plan.filter(e => e.at === 0).length, 3);
  let previous = 0;
  for (const { at } of plan) {
    assert.ok(at >= previous && at - previous < .75, 'gap at ' + at);
    assert.ok(at < clock.fireworksMs / 1000);
    previous = at;
  }
  assert.ok(plan.some(e => e.willow && e.at + 3.8 >= clock.fireworksMs / 1000));
});

test('audio uses one timeline across the greeting, resyncs after hiding and restarts cleanly', async t => {
  const { createSound } = await stageModule('sound');
  const calls = [], requests = [];
  let ms = -130000;
  class Context {
    currentTime = 0;
    state = 'running';
    resume() { return Promise.resolve(); }
    close() { return Promise.resolve(); }
    decodeAudioData(data) { return { duration: data[0] ? 120 : 61.5 }; }
    createBufferSource() {
      return {
        connect() {},
        start(at, offset) { calls.push({ at, offset }); },
        stop(end) { if (end != null) calls.at(-1).end = end; },
        disconnect() { this.disconnected = true; }
      };
    }
  }
  const original = global.fetch;
  t.after(() => { delete global.window; delete global.document; global.fetch = original; });
  global.window = { AudioContext: Context };
  global.document = { hidden: false };
  global.fetch = async url => {
    requests.push(url);
    return { ok: true, arrayBuffer: () => [url.endsWith('troi-xuan.mp3')] };
  };
  const audio = createSound(clock, () => assert.fail('could not schedule audio'));
  assert.ok(await audio.toggle(() => ms));
  assert.equal(requests.length, 0);
  const tick = async time => {
    ms = time;
    audio.tick(ms);
    await new Promise(resolve => setImmediate(resolve));
  };
  await tick(-120000);
  assert.equal(calls.length, 0);
  await tick(-65000);
  await tick(-65000);
  assert.deepEqual(calls, [{ at: 5, offset: 0, end: 66.5 }, { at: 66.5, offset: 0, end: 186.5 }]);
  document.hidden = true;
  audio.visibility();
  await tick(5000);
  assert.equal(calls.length, 2);
  document.hidden = false;
  audio.visibility();
  await tick(90000);
  assert.deepEqual(calls.slice(2), [{ at: 0, offset: 88.5, end: 31.5 }]);
  audio.reset();
  await tick(-10000);
  assert.deepEqual(calls.slice(3), [{ at: 0, offset: 50, end: 11.5 }, { at: 11.5, offset: 0, end: 131.5 }]);
  audio.stop();
  await tick(-5000);
  assert.equal(calls.length, 5);
  assert.equal(requests.length, 2);
  for (const url of requests) assert.ok(fs.statSync(path.join(__dirname, '..', url)).size > 0);
});
