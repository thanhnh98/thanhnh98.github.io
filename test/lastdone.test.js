const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const landing = require('../js/lastdone.js');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.tlife.lastdone';

test('monthly interval clamps to the last day of the month, like the app', () => {
  assert.equal(landing.addMonths(new Date(2027, 0, 31, 9, 0), 1).getDate(), 28);
  assert.equal(landing.addMonths(new Date(2028, 0, 31, 9, 0), 1).getDate(), 29);
  assert.equal(landing.addMonths(new Date(2026, 10, 30, 9, 0), 3).getMonth(), 1);
  assert.equal(landing.addMonths(new Date(2026, 10, 30, 9, 0), 3).getDate(), 28);
});

test('demo card reads like the app: day count, overdue status, then "Vừa xong" after a log', () => {
  const now = new Date(2026, 11, 2, 21, 0);
  const start = landing.demoStart(now);
  const before = landing.cardText(start, now);
  assert.equal(before.elapsed, '104');
  assert.equal(before.unit, 'ngày trước');
  assert.match(before.meta, /^T5, 20 thg 8 2026, 20:30 · Mỗi 3 tháng · Quá hạn\u00a0· 12\u00a0ngày$/);

  const after = landing.cardText(now, new Date(now.getTime() + 20000));
  assert.equal(after.elapsed, 'Vừa xong');
  assert.equal(after.unit, '');
  assert.match(after.meta, /Đến hạn sau 90\u00a0ngày$/);

  assert.deepEqual(
    [landing.cardText(now, new Date(now.getTime() + 9 * 60000)).elapsed, landing.cardText(now, new Date(now.getTime() + 9 * 60000)).unit],
    ['9', 'phút trước']
  );
});

test('page is indexable, linked from the sitemap and points at the real Play listing', () => {
  const html = read('lastdone/index.html');
  assert.match(html, /<link rel="canonical" href="https:\/\/saptet\.vn\/lastdone\/">/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/saptet\.vn\/lastdone\/<\/loc>/);
  assert.ok(html.split(PLAY_URL).length - 1 >= 3, 'hero, final CTA and JSON-LD link to Play');
  for (const image of ['today', 'quick-log', 'detail', 'today-dark']) {
    assert.match(html, new RegExp(`/assets/images/lastdone/${image}\\.webp`));
    assert.ok(fs.existsSync(path.join(root, `assets/images/lastdone/${image}.webp`)), `${image}.webp exists`);
  }
  assert.ok(fs.existsSync(path.join(root, 'assets/images/og/lastdone.jpg')));
});

test('copy matches what the shipped app does: free, no ads, no account, Android only', () => {
  const html = read('lastdone/index.html');
  assert.doesNotMatch(html, /App Store|iOS 1\d|apps\.apple\.com/);
  assert.doesNotMatch(html, /Last Done Plus|mua một lần/i);
  assert.match(html, /Không tài khoản\./);
  assert.match(html, /Android 8\.0 trở lên/);
  assert.doesNotMatch(html, /[\u{1F300}-\u{1FAFF}✨]/u, 'no emoji, same rule as the app');
});
