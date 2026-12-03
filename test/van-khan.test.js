const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { render } = require('../scripts/generate-van-khan');
const { fold, suggestionFor } = require('../js/van-khan');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const data = JSON.parse(read('data/van-khan.json'));
const html = read('van-khan.html');

const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

test('data is the api-v2 van-khan shape with unique ids', () => {
  assert.ok(data.items.length >= 9);
  const ids = new Set();
  for (const item of data.items) {
    for (const key of ['id', 'title', 'group', 'summary']) assert.equal(typeof item[key], 'string', `${item.id}.${key}`);
    assert.ok(Array.isArray(item.paragraphs) && item.paragraphs.length > 3, item.id);
    assert.ok(!ids.has(item.id), `duplicate ${item.id}`);
    ids.add(item.id);
  }
});

test('the page is regenerated from data/van-khan.json (npm run generate-van-khan)', () => {
  assert.equal(render(html, data), html);
});

test('every prayer is pre-rendered in full with an anchor and a table-of-contents link', () => {
  for (const item of data.items) {
    assert.match(html, new RegExp(`<article class="vk-card" id="${item.id}"`));
    assert.ok(html.includes(`<a href="#${item.id}">${escapeHtml(item.title)}</a>`), item.id);
    for (const paragraph of item.paragraphs) {
      const shown = escapeHtml(paragraph).split('…').join('<span class="vk-blank" title="Điền vào chỗ trống">…</span>');
      assert.ok(html.includes(`<p>${shown}</p>`), `${item.id}: ${paragraph}`);
    }
    for (const offering of item.offerings || []) assert.ok(html.includes(`<li>${escapeHtml(offering)}</li>`), offering);
  }
  const list = JSON.parse(html.match(/<script type="application\/ld\+json" id="van-khan-list-schema">([\s\S]*?)<\/script>/)[1]);
  assert.equal(list.numberOfItems, data.items.length);
  assert.equal(list.itemListElement[0].url, `https://saptet.vn/van-khan#${data.items[0].id}`);
  assert.match(html, new RegExp(`<span id="vk-count">${data.items.length}</span>`));
});

test('page head: one h1, canonical, title and description lengths, structured data', () => {
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/saptet\.vn\/van-khan">/);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(title.length <= 60, `title ${title.length}`);
  assert.ok(description.length <= 160, `description ${description.length}`);
  for (const block of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) JSON.parse(block[1]);
  assert.match(html, /"@type": "FAQPage"/);
  assert.match(html, /"@type": "BreadcrumbList"/);
});

test('the page is linked from the sitemap, header, footers and Lịch âm hôm nay', () => {
  assert.match(read('sitemap.xml'), /<loc>https:\/\/saptet\.vn\/van-khan<\/loc>/);
  assert.match(read('components/header.html'), /href="\/van-khan" data-page="van-khan"/);
  assert.match(read('js/header-loader.js'), /normalizedPath === '\/van-khan'/);
  for (const file of ['footer.html', 'js/footer.js', 'index.html', 'lich-am-hom-nay.html']) {
    assert.match(read(file), /href="\/van-khan"/, file);
  }
});

test('today suggestion follows the apps: mùng 1 Tết, ông Táo, Rằm, mùng 1', () => {
  assert.equal(suggestionFor({ day: 1, month: 1, isLeapMonth: false }).id, 'mung1-tet-gia-tien');
  assert.equal(suggestionFor({ day: 23, month: 12, isLeapMonth: false }).id, 'ong-cong-ong-tao');
  assert.equal(suggestionFor({ day: 15, month: 8, isLeapMonth: false }).id, 'ram-gia-tien');
  assert.equal(suggestionFor({ day: 1, month: 4, isLeapMonth: true }).id, 'mung1-gia-tien');
  assert.equal(suggestionFor({ day: 23, month: 12, isLeapMonth: true }), null);
  assert.equal(suggestionFor({ day: 24, month: 10, isLeapMonth: false }), null);
  const ids = new Set(data.items.map((item) => item.id));
  for (const lunar of [{ day: 1, month: 1 }, { day: 23, month: 12 }, { day: 15, month: 3 }, { day: 1, month: 3 }]) {
    assert.ok(ids.has(suggestionFor({ ...lunar, isLeapMonth: false }).id));
  }
});

test('search ignores accents: "ram" finds Rằm, "dia" finds Thổ Địa', () => {
  assert.equal(fold('Văn khấn Rằm'), 'van khan ram');
  assert.ok(fold('Văn khấn Thần Tài, Thổ Địa').includes('tho dia'));
});
