// Tiny homepage clock. The stage, art and effects are only needed on New Year's Eve.
(function () {
  'use strict';
  const midnight = Date.parse('2027-02-06T00:00:00+07:00');
  const opens = -3600000;
  const autoStart = -1800000;
  const autoEnd = 6 * 3600000;
  const dayMs = 86400000;
  const closes = dayMs; // The separate replay page stays available for all of mùng 1.
  // Same first week of Tết as home-retention.js.
  const wishes = [
    'Vạn sự như ý', 'Gia đình an khang', 'Phúc lộc đầy nhà', 'Du xuân bình an',
    'Khai xuân đắc lộc', 'Công việc hanh thông', 'Cả năm sung túc'
  ];
  function tetDay(ms) {
    return ms >= autoEnd && ms < wishes.length * dayMs ? Math.floor(ms / dayMs) + 1 : 0;
  }
  const stagePath = '/giao-thua/';
  // The MC starts at midnight. The first orchestral hit follows the last syllable.
  const greetingMs = 1500;
  const fireworksMs = 120000;
  const endMs = greetingMs + fireworksMs;
  function previewOffset(location, time) {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return 0;
    const value = new URLSearchParams(location.search).get('eve');
    if (!value || !/^-?\d+$/.test(value) || value > 3720 || value < -wishes.length * 86400) return 0;
    return midnight - Number(value) * 1000 - time;
  }
  function phase(ms) {
    if (ms < opens || ms >= closes) return 'off';
    if (ms < 0) return 'countdown';
    if (ms < greetingMs) return 'greeting';
    return ms < endMs ? 'celebrate' : 'card';
  }
  function secondsLeft(ms) {
    return Math.max(0, Math.ceil(-ms / 1000));
  }
  function display(seconds) {
    if (seconds <= 30) return String(seconds);
    if (seconds === 3600) return '01:00:00';
    return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  }
  // Each chapter has its own pace. The last five minutes hold on the river.
  const chapters = [[0, 4], [900, 5], [2100, 5], [3000, 3], [3300, 1]];
  function scene(ms) {
    const elapsed = Math.max(0, 3600 + ms / 1000);
    let index = 0;
    for (let i = 0; i < chapters.length - 1; i++) {
      const [start, count] = chapters[i];
      const end = chapters[i + 1][0];
      if (elapsed < end) return index + Math.floor((elapsed - start) * count / (end - start));
      index += count;
    }
    return index;
  }
  function redirect(path, ms, stay) {
    if ([stagePath, stagePath + 'index.html', '/giao-thua'].includes(path)) {
      return phase(ms) === 'off' ? '/' : null;
    }
    if ((path === '/' || path === '/index.html') && !stay && ms >= autoStart && ms < autoEnd) return stagePath;
    return null;
  }
  const clock = { midnight, redirect, tetDay, greetingMs, fireworksMs, endMs, phase, secondsLeft, display, scene, previewOffset };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = clock;
    return;
  }
  const offset = previewOffset(location, Date.now());
  clock.now = () => Date.now() + offset - midnight;
  window.HomeEve = clock;

  // Production URLs stay clean. Only the local preview carries its time across pages.
  function link(path) {
    if (!offset) return path;
    const url = new URL(path, location.origin);
    url.searchParams.set('eve', String(Math.ceil(-clock.now() / 1000)));
    return url.pathname + url.search;
  }
  clock.goHome = () => location.replace(link(clock.now() < autoEnd ? '/?stay=1' : '/'));
  const stay = new URLSearchParams(location.search).get('stay') === '1';
  const isHome = location.pathname === '/' || location.pathname === '/index.html';
  // An overnight tab returns to the decorated home. Opening a replay after
  // 06:00 is intentional, and a replay already in progress can finish first.
  const overnight = !isHome && clock.now() < autoEnd;
  let timer, renderedDay = 0, restoreHero;
  function updateHero(newYear) {
    if (document.body.classList.contains('eve-new-year') === newYear) return;
    document.body.classList.toggle('eve-new-year', newYear);
    if (newYear) {
      const title = document.title;
      const info = document.querySelector('.preview-info');
      const label = info.getAttribute('aria-label');
      const text = [
        ['#preview-title span', 'Chúc mừng năm mới'],
        ['#preview-title strong', 'Tết 2027'],
        ['.preview-brand small', 'Xuân Đinh Mùi'],
        ['.preview-info h2', 'Mùng 1 Tết Đinh Mùi']
      ];
      const originals = text.map(([selector, value]) => {
        const element = document.querySelector(selector);
        const nodes = [...element.childNodes];
        element.textContent = value;
        return () => element.replaceChildren(...nodes);
      });
      restoreHero = () => {
        originals.forEach(restore => restore());
        info.setAttribute('aria-label', label);
        document.title = title;
      };
    } else restoreHero?.();
  }
  function check() {
    if (clock.redirecting) return;
    clearTimeout(timer);
    const ms = clock.now();
    const target = redirect(location.pathname, ms, stay);
    if (target) {
      clock.redirecting = true;
      location.replace(link(target));
      return;
    }
    if (!isHome) {
      if (overnight) {
        const left = Math.max(autoEnd - ms, (clock.replayUntil || 0) - performance.now());
        if (left > 0) timer = setTimeout(check, left);
        else clock.goHome();
      }
      return;
    }
    const open = document.getElementById('eve-open');
    if (!open) return;
    open.hidden = phase(ms) === 'off';
    if (open.hidden) open.removeAttribute('href');
    else {
      open.textContent = ms >= endMs ? 'Xem lại giao thừa' : 'Vào xem giao thừa';
      const replay = ms >= endMs ? '#xem-lai' : '';
      open.href = link(stagePath) + replay;
      if (offset) open.onclick = () => { open.href = link(stagePath) + replay; };
    }
    const day = tetDay(ms);
    const newYear = ms >= 0 && ms < wishes.length * dayMs;
    const refreshDate = day !== renderedDay || document.body.classList.contains('eve-new-year') !== newYear;
    updateHero(newYear);
    if (day !== renderedDay) {
      renderedDay = day;
      const scroll = document.getElementById('tet-scroll');
      document.body.classList.toggle('tet-morning', day > 0);
      scroll.hidden = !day;
      if (day) {
        scroll.querySelector('h2').textContent = 'Mùng ' + day + ' Tết';
        scroll.querySelector('p').textContent = wishes[day - 1];
        document.querySelector('.preview-info').setAttribute('aria-label', 'Lịch Tết Đinh Mùi');
        document.title = 'Mùng ' + day + ' Tết Đinh Mùi 2027 | Sắp Tết';
      }
    }
    if (refreshDate) document.dispatchEvent(new Event('eve-midnight'));
    const next = day ? day * dayMs : [opens, autoStart, 0, endMs, autoEnd].find(boundary => boundary > ms);
    if (next !== undefined) timer = setTimeout(check, Math.min(3600000, next - ms));
  }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  check();

  if (!isHome && !clock.redirecting && document.getElementById('eve-loading')) {
    const river = new Image();
    river.src = '/assets/images/eve/hoi-an.webp';
    import('./eve/stage.js').then(stage => stage.mount(clock, river)).catch(error => {
      console.warn('Không thể mở màn hình giao thừa', error);
      document.querySelector('#eve-loading p').textContent = 'Không thể mở màn hình giao thừa. Hãy tải lại trang.';
    });
  }
})();
