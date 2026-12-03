const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Xếp Bánh Chưng page has one title, canonical, schema and crawlable rules', () => {
  const html = read('xep-banh-chung.html');

  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/saptet\.vn\/xep-banh-chung\.html">/);
  assert.match(html, /<meta name="description" content="[^"]{60,160}">/);
  assert.match(html, /property="og:image" content="https:\/\/saptet\.vn\/assets\/images\/xep-banh-chung\/cover\.webp"/);
  assert.match(html, /"@type":"VideoGame","name":"Xếp Bánh Chưng"/);
  assert.match(html, /<section class="xbc-seo"[\s\S]*Luật chơi Xếp Bánh Chưng/);
  assert.ok(fs.existsSync(path.join(root, 'assets/images/xep-banh-chung/cover.webp')));
});

test('the engine loads before the page controller', () => {
  const html = read('xep-banh-chung.html');
  assert.ok(html.indexOf('js/stack-cake-engine.js') > 0);
  assert.ok(html.indexOf('js/stack-cake-engine.js') < html.indexOf('js/stack-cake-game.js'));
});

test('no leaderboard on the web: the app is promoted instead, with both stores', () => {
  const html = read('xep-banh-chung.html');
  const controller = read('js/stack-cake-game.js');

  // "Bảng xếp hạng" may only appear as an app feature, never as something to open here.
  assert.doesNotMatch(html, /id="[^"]*(leaderboard|bxh|rank)[^"]*"/i);
  const code = controller.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(code, /firebase|firestore|leaderboard|api\.saptet\.vn/i);
  for (const source of ['result', 'skins', 'side']) {
    assert.match(html, new RegExp(`data-xbc-store="android" data-xbc-source="${source}" href="https://play\\.google\\.com/store/apps/details\\?id=com\\.thanh_nguyen\\.tet_count_down"`));
    assert.match(html, new RegExp(`data-xbc-store="ios" data-xbc-source="${source}" href="https://apps\\.apple\\.com/app/id6743064990"`));
  }
  assert.match(html, /Chơi tiếp trên app Sắp Tết/);
});

test('no revive, gold or daily challenge on the web', () => {
  const controller = read('js/stack-cake-game.js');
  assert.doesNotMatch(controller, /engine\.revive\(|StackDaily|dailyClears/);
  // Gold amounts use the coin icon, never "xu".
  assert.doesNotMatch(read('xep-banh-chung.html') + controller, /\d\s*xu\b/);
  assert.match(controller, /coin\.svg/);
});

test('UI uses icons, not emoji', () => {
  const html = read('xep-banh-chung.html');
  const controller = read('js/stack-cake-game.js');
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.doesNotMatch(html, emoji);
  assert.doesNotMatch(controller, emoji);
});

test('the page is listed on the homepage, the games hub, the sitemap and the nav', () => {
  const hub = read('tro-choi-tet.html');
  assert.match(hub, /href="\/xep-banh-chung\.html" data-game-card="stack_cake"/);
  assert.match(hub, /"numberOfItems":4/);
  assert.equal((hub.match(/data-game-card=/g) || []).length, 4);
  assert.match(read('index.html'), /class="home-game-card home-game-card-stack" href="\/xep-banh-chung\.html" data-home-game-entry data-home-game="stack_cake"/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/saptet\.vn\/xep-banh-chung\.html<\/loc>/);
  assert.match(read('js/header-loader.js'), /filename === 'xep-banh-chung\.html'/);
  assert.match(read('js/navigation.js'), /'\/xep-banh-chung\.html': 'xep-banh-chung\.html'/);
});

test('every sound and image the game loads ships with the site', () => {
  const controller = read('js/stack-cake-game.js');
  const sfx = controller.match(/const SFX_VOLUME = \{([\s\S]*?)\};/)[1].match(/([a-z_0-9]+):/g).map((s) => s.slice(0, -1));
  assert.ok(sfx.length >= 17);
  for (const name of sfx.concat(['menu_music', 'gameplay_music'])) {
    assert.ok(fs.existsSync(path.join(root, `assets/sounds/xep-banh-chung/${name}.mp3`)), name);
  }
  const images = ['skin_banh_chung', 'mam_back', 'mam_front', 'leaf_scrap', 'wind_gust', 'icon',
    'sky_afternoon', 'sky_sunset', 'sky_night', 'sky_giao_thua', 'sky_mung_mot', 'sky_loc_xuan',
    'skin_banh_tet', 'skin_banh_chung_gac', 'skin_banh_day', 'skin_hop_mut', 'skin_banh_chung_vang', 'skin_banh_dao_tien'];
  for (const name of images) {
    assert.ok(fs.existsSync(path.join(root, `assets/images/xep-banh-chung/${name}.webp`)), name);
  }
});
