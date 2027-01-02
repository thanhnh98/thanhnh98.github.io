const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const page = fs.readFileSync(path.resolve(__dirname, '..', 'lich-van-nien.html'), 'utf8');
const css = fs.readFileSync(path.resolve(__dirname, '..', 'css', 'lich-van-nien.css'), 'utf8');

test('lich van nien uses a compact workspace layout', () => {
  assert.match(page, /calendar-hero--compact/);
  assert.match(page, /class="calendar-workspace"/);
  assert.match(page, /class="calendar-panel"/);
  assert.match(page, /class="calendar-sidebar"/);
});

test('date details and event lists live in the sidebar', () => {
  const sidebar = page.match(/<aside class="calendar-sidebar"[\s\S]*?<\/aside>/)?.[0] || '';

  assert.match(sidebar, /id="calendarDetailSection"/);
  assert.match(sidebar, /id="eventsUpcomingWrap"/);
  assert.match(sidebar, /id="eventsYearListWrap"/);
});

test('selecting a date updates inline detail instead of opening a modal', () => {
  const selectDateBody = page.match(/const selectDay = \(\) => \{[\s\S]*?\n\s*\};/)?.[0] || '';

  assert.doesNotMatch(selectDateBody, /openDialog\(\)/);
});

test('calendar colors use shared brand tokens with accessible day states', () => {
  assert.match(css, /--calendar-primary:\s*var\(--brand-red/);
  assert.match(css, /--calendar-primary-strong:\s*var\(--brand-red-deep/);
  assert.match(css, /--calendar-text:\s*var\(--brand-ink/);
  assert.match(css, /\.calendar-day\.other-month\s*\{[\s\S]*?opacity:\s*1;/);
  assert.match(css, /\.calendar-day\.selected \.day-number,[\s\S]*?color:\s*#fff !important;/);
  assert.match(css, /outline:\s*3px solid var\(--calendar-accent\)/);
});

const { load } = require('cheerio');
const { calculateLunarDate } = require('../js/lunar-calendar');
const $ = load(page);

test('2027 lunar calendar has consistent searchable metadata and internal links', () => {
  const title = $('title').text();
  const description = $('meta[name=description]').attr('content');
  const schema = JSON.parse($('script[type="application/ld+json"]').text());
  assert.match(title, /^Lịch Vạn Niên 2027/);
  assert.match(title, /lịch âm dương/i);
  assert.match(description, /lịch âm 2027/i);
  assert.equal($('h1').length, 1);
  assert.equal($('h1').text(), 'Lịch Vạn Niên 2027');
  assert.equal(schema.about.name, $('h1').text());
  assert.equal($('meta[property="og:url"]').attr('content'), schema.url);
  assert.equal($('.calendar-links a[href="/lich-am-hom-nay"]').text(), 'Lịch âm hôm nay');
  assert.equal(schema.name, title);
  assert.equal(schema.description, description);
  assert.equal(schema.url, 'https://saptet.vn/lich-van-nien.html');
  assert.equal($('link[rel=canonical]').attr('href'), schema.url);
  for (const [key, value] of Object.entries({title, description})) {
    assert.equal($(`meta[property="og:${key}"]`).attr('content'), value);
    assert.equal($(`meta[name="twitter:${key}"]`).attr('content'), value);
  }
  for (const source of ['index.html', 'lich-am-hom-nay.html']) {
    const sourcePage = load(fs.readFileSync(path.join(__dirname, '..', source), 'utf8'));
    assert.match(sourcePage('a[href="/lich-van-nien.html"]').text(), /lịch âm 2027/i);
  }
});

test('each lunar month has selectable first, full moon and last dates in the static HTML', () => {
  const rows = $('#lich-am-2027 tbody tr');
  assert.equal(rows.length, 13);
  rows.each((index, row) => {
    const dates = $(row).find('button time');
    const length = Number.parseInt($(row).find('th small').text(), 10);
    assert.ok([29, 30].includes(length));
    assert.equal(dates.length, 3);
    dates.each((column, element) => {
      const [year, month, day] = $(element).attr('datetime').split('-').map(Number);
      const lunar = calculateLunarDate(new Date(year, month - 1, day));
      assert.equal($(element).text(), [day, month, year].map(n => String(n).padStart(2, '0')).join('/'));
      assert.equal(year, index === 12 && column > 0 ? 2028 : 2027);
      assert.equal(lunar.year, index === 0 ? 2026 : 2027);
      assert.equal(lunar.month, index || 12);
      assert.equal(lunar.day, [1, 15, length][column]);
      assert.equal(lunar.isLeapMonth, false);
      if (column === 2) assert.equal(calculateLunarDate(new Date(year, month - 1, day + 1)).day, 1);
    });
  });
});

test('holiday links resolve and match Vietnamese lunar dates', () => {
  const dates = [[12,23], [1,1], [1,15], [3,10], [5,5], [7,15], [8,15]];
  const holidays = $('#ngay-le-2027 li');
  assert.equal(holidays.length, dates.length);
  holidays.each((index, row) => {
    const link = $(row).find('a').attr('href');
    assert.ok(fs.existsSync(path.join(__dirname, '..', link, 'index.html')), link);
    const [year, month, day] = $(row).find('time').attr('datetime').split('-').map(Number);
    const lunar = calculateLunarDate(new Date(year, month - 1, day));
    assert.deepEqual([lunar.month, lunar.day], dates[index]);
  });
});
