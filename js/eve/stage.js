import { createSky } from './sky.js';
import { createSound } from './sound.js';

const scenes = [
  ['pho-den', 'Phố vừa lên đèn'],
  ['cho-hoa', 'Chợ hoa chiều cuối năm'],
  ['pho-hang-ma', 'Qua phố Hàng Mã'],
  ['ngo-den', 'Ngõ nhỏ dẫn về nhà'],
  ['la-dong', 'Lá dong xanh, nếp mới'],
  ['banh-chung', 'Gói trọn một năm'],
  ['banh-tet', 'Đòn bánh tét quê mình'],
  ['bep-lua', 'Cùng thức bên nồi bánh'],
  ['am-tra', 'Ấm trà đêm cuối năm'],
  ['ngu-qua', 'Mâm ngũ quả đầy nhà'],
  ['cam-mai', 'Một nhành mai đón Tết'],
  ['don-chau', 'Ông bà ơi, con về rồi!'],
  ['li-xi', 'Lì xì lấy may'],
  ['sum-hop', 'Đủ mặt là Tết'],
  ['ban-cong', 'Ra hiên chờ giao thừa'],
  ['hoa-dang', 'Điều ước trên sông'],
  ['ben-song', 'Cả nhà cùng ngắm trời đêm'],
  ['hoi-an', 'Hội An đêm giao thừa']
];

const icons = {
  mute: 'M11 4 5 9H2v6h3l6 5z M16 10l5 5m0-5-5 5',
  sound: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8m3-11q7 7 0 14',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  close: 'M6 6l12 12M18 6 6 18',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'
};

function control(button, icon, label, pressed) {
  button.title = label;
  button.setAttribute('aria-label', label);
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[icon] + '"/></svg>';
}

export function mount(clock, river) {
  const dialog = document.createElement('dialog');
  dialog.id = 'eve-stage';
  dialog.lang = 'vi';
  dialog.autofocus = true;
  dialog.setAttribute('aria-label', 'Đón giao thừa Đinh Mùi 2027');
  dialog.innerHTML = `
    <div class="eve-art" aria-hidden="true"></div>
    <div class="eve-haze" aria-hidden="true"></div>
    <canvas aria-hidden="true"></canvas>
    <div class="eve-halo" aria-hidden="true"></div>
    <div class="eve-face">
      <div class="eve-kicker">Đón giao thừa</div>
      <div class="eve-time" role="timer"></div>
      <div class="eve-year">Đinh Mùi 2027</div>
    </div>
    <div class="eve-wish" hidden>
      <div>CHÚC MỪNG NĂM MỚI</div>
      <strong>ĐINH MÙI <span>2027</span></strong>
    </div>
    <div class="eve-caption"></div>
    <div class="eve-toolbar">
      <span class="eve-brand">Sắp Tết</span>
      <span class="eve-replay-label" hidden>Xem lại</span>
      <div class="eve-tools">
        <button class="eve-audio" type="button"></button>
        <button class="eve-wake" type="button"></button>
        <button class="eve-full" type="button"></button>
      </div>
      <button class="eve-close" type="button"></button>
    </div>
    <div class="eve-actions" hidden>
      <button class="eve-replay" type="button">Xem lại từ 10</button>
      <a href="/loi-chuc-tet.html">Gửi lời chúc</a>
      <button class="eve-back" type="button">Về trang chủ</button>
    </div>
    <div class="eve-status" role="status"></div>`;
  document.body.append(dialog);
  const el = selector => dialog.querySelector(selector);
  const art = el('.eve-art'), face = el('.eve-face'), timer = el('.eve-time');
  const caption = el('.eve-caption'), wish = el('.eve-wish'), status = el('.eve-status');
  const actions = el('.eve-actions'), replay = el('.eve-replay-label');
  const close = el('.eve-close'), audio = el('.eve-audio'), wake = el('.eve-wake'), full = el('.eve-full');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = createSky(el('canvas'), clock);
  let noticeTimer;
  function notify(message) {
    clearTimeout(noticeTimer);
    status.textContent = message;
    status.classList.add('eve-notice');
    noticeTimer = setTimeout(() => status.classList.remove('eve-notice'), 3600);
  }
  const sound = createSound(clock, () => notify('Không phát được âm thanh. Hãy thử bật lại loa.'));
  let replayStart = null, frame, timeout, hideTools;
  let scene = -1, second = null, nextImage, wakeLock, wantWake = false;

  function imageFor(index) {
    if (index === scenes.length - 1) return river;
    const image = new Image();
    image.decoding = 'async';
    image.src = '/assets/images/eve/' + scenes[index][0] + '.webp';
    return image;
  }

  function changeScene(index) {
    const previous = scene;
    scene = index;
    const [name, title] = scenes[index];
    const isRiver = index === scenes.length - 1;
    caption.textContent = title;
    dialog.classList.toggle('eve-story', !isRiver);
    dialog.dataset.scene = name;
    const image = previous + 1 === index && nextImage ? nextImage : imageFor(index);
    nextImage = null;
    image.alt = '';
    image.className = isRiver ? 'eve-river' : 'eve-picture';
    const show = () => {
      if (scene !== index) return;
      const old = art.lastElementChild;
      image.classList.remove('eve-fade');
      art.append(image);
      if (old && old !== image) {
        old.classList.add('eve-fade');
        setTimeout(() => { if (old !== art.lastElementChild) old.remove(); }, 1900);
      }
      if (!isRiver && dialog.open) nextImage = imageFor(index + 1);
    };
    if (image.complete && image.naturalWidth) show();
    else {
      image.onload = show;
      image.onerror = () => { if (scene === index) art.replaceChildren(); };
      if (image.complete) image.onerror();
    }
  }

  function showTools() {
    dialog.classList.remove('eve-idle');
    clearTimeout(hideTools);
    hideTools = setTimeout(() => dialog.classList.add('eve-idle'), 4200);
  }
  for (const event of ['pointermove', 'pointerdown', 'keydown', 'focusin']) {
    dialog.addEventListener(event, showTools);
  }
  control(close, 'close', 'Về trang chủ');
  control(audio, 'mute', 'Bật âm thanh', false);
  audio.hidden = !sound.supported;
  audio.onclick = async () => {
    status.classList.remove('eve-notice');
    const on = await sound.toggle(elapsed);
    if (!dialog.open) return sound.stop();
    control(audio, on ? 'sound' : 'mute', on ? 'Tắt âm thanh' : 'Bật âm thanh', on);
    if (on && elapsed() < -60000) notify('Âm thanh sẽ bắt đầu từ phút cuối.');
  };

  full.hidden = !document.fullscreenEnabled || !document.documentElement.requestFullscreen;
  function syncFull() {
    const on = !!document.fullscreenElement;
    control(full, on ? 'shrink' : 'expand', on ? 'Thoát toàn màn hình' : 'Toàn màn hình');
  }
  syncFull();
  document.addEventListener('fullscreenchange', syncFull);
  // A modal dialog cannot itself be the Fullscreen API target.
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { status.textContent = 'Không thể bật toàn màn hình trên trình duyệt này.'; }
  };
  wake.hidden = !navigator.wakeLock;
  control(wake, 'sun', 'Giữ màn hình sáng', false);
  async function syncWake() {
    if (!wantWake || !dialog.open || document.hidden) {
      wakeLock?.release().catch(() => {});
      wakeLock = null;
    } else if (!wakeLock) {
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (!dialog.open || !wantWake || document.hidden || wakeLock) return lock.release();
        wakeLock = lock;
        lock.addEventListener('release', () => {
          if (wakeLock !== lock) return;
          wakeLock = null;
          control(wake, 'sun', 'Giữ màn hình sáng', false);
        });
      } catch {
        wantWake = false;
        status.textContent = 'Thiết bị không cho phép giữ màn hình sáng.';
      }
    }
    control(wake, 'sun', wakeLock ? 'Tắt giữ màn hình sáng' : 'Giữ màn hình sáng', !!wakeLock);
  }
  wake.onclick = () => { wantWake = !wantWake; syncWake(); };

  function stopFrame() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
  }
  function elapsed() {
    return replayStart === null ? clock.now() : performance.now() - replayStart - 10000;
  }
  function render() {
    stopFrame();
    if (!dialog.open || document.hidden) return;
    const ms = elapsed();
    const left = clock.secondsLeft(ms);
    const index = clock.scene(ms);
    if (scene !== index) changeScene(index);
    if (ms >= -120000 && ms < clock.endMs) sound.prepare();
    const reduced = motion.matches;
    const finished = ms >= clock.endMs;
    const showActions = ms >= clock.greetingMs + 20000;
    if (second !== left) {
      second = left;
      dialog.toggleAttribute('data-first', left === 3600);
      timer.textContent = clock.display(left);
      dialog.dataset.mode = ms >= 0 ? 'wish' : left <= 10 ? 'last' : left <= 30 ? 'seconds' : 'clock';
      dialog.classList.toggle('eve-minute', left <= 60);
      dialog.classList.toggle('eve-final', left <= 3);
      if (left === 60 || left === 10 || !left) status.classList.remove('eve-notice');
      if (left === 60 || left === 10) status.textContent = 'Còn ' + left + ' giây đến giao thừa.';
      if (!left) status.textContent = 'Chúc mừng năm mới Đinh Mùi 2027!';
    }
    // Do not animate the greeting from the beginning when returning to a background tab.
    dialog.classList.toggle('eve-shine', !reduced && ms >= clock.greetingMs && ms < clock.greetingMs + 1850);
    const zero = ms >= 0 && ms < 360 && !reduced;
    face.hidden = ms >= 0 && !zero;
    wish.hidden = ms < 0;
    actions.hidden = !showActions;
    dialog.classList.toggle('eve-finished', finished);
    if (ms >= -10000 && ms < 1200) {
      const beat = (ms + left * 1000) / 1000;
      const scale = ms < 0 ? 1 + .12 * Math.exp(-beat * 17) : 1 + ms / 360;
      timer.style.transform = reduced ? '' : 'scale(' + scale + ')';
      timer.style.opacity = zero ? Math.max(0, 1 - ms / 360) : 1;
      if (ms >= 0) {
        const progress = reduced ? 1 : Math.min(1, ms / 900);
        wish.style.opacity = .05 + .95 * progress;
        wish.style.transform = 'translateY(' + (18 * (1 - progress)) + '%) scale(' + (.86 + .14 * progress) + ')';
      }
    } else {
      timer.style.transform = timer.style.opacity = wish.style.opacity = wish.style.transform = '';
    }
    sky.draw(ms, reduced || finished);
    sound.tick(ms);
    if (finished) return;
    if (reduced || ms < -60000) {
      const untilNext = ms < 0 ? -ms % 1000 || 1000 : Math.min(1000, (ms < clock.greetingMs ? clock.greetingMs : clock.endMs) - ms);
      const delay = reduced ? untilNext : 80;
      timeout = setTimeout(() => { frame = requestAnimationFrame(render); }, delay);
    } else frame = requestAnimationFrame(render);
  }

  function show(isReplay) {
    replayStart = isReplay ? performance.now() : null;
    if (isReplay) clock.replayUntil = replayStart + 10000 + clock.endMs;
    sound.reset();
    replay.hidden = !isReplay;
    second = null;
    if (!dialog.open) dialog.showModal();
    dialog.focus({ preventScroll: true });
    showTools();
    render();
  }
  close.onclick = el('.eve-back').onclick = () => dialog.close();
  el('.eve-replay').onclick = () => show(true);
  dialog.addEventListener('close', () => {
    stopFrame();
    clearTimeout(hideTools);
    clearTimeout(noticeTimer);
    sound.stop();
    clock.goHome();
  });

  function resume() {
    if (!dialog.open) return;
    syncWake();
    sound.visibility();
    render();
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('pagehide', () => {
    stopFrame();
    sound.stop();
    control(audio, 'mute', 'Bật âm thanh', false);
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  });
  window.addEventListener('resize', () => { if (dialog.open) render(); });
  motion.addEventListener?.('change', () => { if (dialog.open) render(); });
  show(clock.now() >= clock.endMs && location.hash === '#xem-lai');
  document.getElementById('eve-loading').hidden = true;
}
