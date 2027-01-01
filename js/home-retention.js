(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.HomeRetention = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var TIME_ZONE = 'Asia/Ho_Chi_Minh';
  var STATE_KEY = 'saptet_home_retention_v1';
  var TET_DATE_KEY = '2027-02-06';
  var TET_DATE_TIME = new Date(globalThis.HomeEve?.midnight ?? '2027-02-06T00:00:00+07:00');
  var DAY_MS = 24 * 60 * 60 * 1000;
  var ANDROID_APP_URL = 'https://play.google.com/store/apps/details?id=com.thanh_nguyen.tet_count_down';
  var IOS_APP_URL = 'https://apps.apple.com/gb/app/s%E1%BA%AFp-t%E1%BA%BFt-%C4%91%E1%BA%BFm-ng%C6%B0%E1%BB%A3c-t%E1%BA%BFt-2027/id6743064990?platform=iphone';
  var dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  var discoverySuggestions = [
    { title: 'Xem lịch âm hôm nay', description: 'Tra cứu ngày âm, giờ hoàng đạo và việc nên làm trong ngày.', href: '/lich-am-hom-nay', action: 'Xem lịch hôm nay' },
    { title: 'Chuẩn bị một lời chúc', description: 'Lưu sẵn một câu chúc ấm áp để gửi tới người thân khi Tết đến.', href: '/loi-chuc-tet.html', action: 'Chọn lời chúc' },
    { title: 'Khám phá một món Tết', description: 'Mỗi vùng miền có một hương vị riêng cho mâm cơm sum họp.', href: '/mon-an-tet.html', action: 'Xem món Tết' },
    { title: 'Chơi một ván nối chữ', description: 'Một thử thách ngắn để thư giãn và làm nóng không khí Tết.', href: '/noi-chu.html', action: 'Chơi ngay' },
    { title: 'Xem sự kiện sắp tới', description: 'Đừng bỏ lỡ những ngày lễ và cột mốc đáng nhớ trong năm.', href: '/su-kien-quan-trong.html', action: 'Xem sự kiện' },
    { title: 'Lên ngân sách lì xì', description: 'Ước tính trước khoản lì xì để việc chuẩn bị nhẹ nhàng hơn.', href: '/may-tinh-li-xi.html', action: 'Tính thử' }
  ];

  var preparationTasks = [
    'Lập danh sách những người bạn muốn chúc Tết.',
    'Kiểm tra lịch nghỉ và dự kiến ngày về quê.',
    'Dọn một ngăn tủ nhỏ để bắt đầu làm mới nhà cửa.',
    'Lên ngân sách lì xì phù hợp với gia đình.',
    'Chọn một món Tết muốn tự tay chuẩn bị.',
    'Kiểm tra lại đồ trang trí có thể tái sử dụng.',
    'Ghi lại những món cần mua trước khi đông đúc.',
    'Chuẩn bị một lời chúc riêng cho người quan trọng.',
    'Lên lịch thăm hỏi họ hàng và bạn bè.',
    'Dành 15 phút sắp xếp khu vực đón khách.',
    'Kiểm tra phương tiện hoặc vé cho chuyến đi Tết.',
    'Chọn một hoạt động cả gia đình có thể làm cùng nhau.'
  ];

  var tetCustoms = [
    { title: 'Mùng 1 · Chúc Tết gia đình', description: 'Bắt đầu năm mới bằng lời chúc bình an, sức khỏe và sum vầy.', href: '/loi-chuc-tet.html', action: 'Chọn lời chúc' },
    { title: 'Mùng 2 · Thăm hỏi người thân', description: 'Dành thời gian kết nối với họ hàng, bạn bè và những người bạn trân quý.', href: '/loi-chuc-tet.html', action: 'Gửi lời chúc' },
    { title: 'Mùng 3 · Gìn giữ nếp nhà', description: 'Cùng gia đình chia sẻ một món ăn, câu chuyện hoặc trò chơi truyền thống.', href: '/tro-choi-tet.html', action: 'Chơi cùng nhau' },
    { title: 'Mùng 4 · Du xuân nhẹ nhàng', description: 'Chọn một điểm đến gần và giữ nhịp nghỉ ngơi thoải mái cho cả nhà.', href: '/tin-tuc/', action: 'Xem gợi ý' },
    { title: 'Mùng 5 · Khai mở điều mới', description: 'Viết xuống một điều nhỏ bạn muốn duy trì trong năm Đinh Mùi.', href: '/tin-tuc/', action: 'Đọc bài mới' },
    { title: 'Mùng 6 · Sắp lại nhịp sống', description: 'Chuẩn bị lịch làm việc và giữ lại một chút không khí Tết cho tuần mới.', href: '/lich-am-hom-nay', action: 'Xem lịch' },
    { title: 'Mùng 7 · Khép tuần đầu năm', description: 'Nhìn lại những khoảnh khắc vui và gửi thêm một lời cảm ơn chân thành.', href: '/loi-chuc-tet.html', action: 'Chọn lời nhắn' }
  ];

  function detectAppPlatform(navigatorLike) {
    var value = navigatorLike || {};
    var userAgent = String(value.userAgent || '');
    var platform = String((value.userAgentData && value.userAgentData.platform) || value.platform || '');
    if (/android/i.test(userAgent) || /android/i.test(platform)) return 'android';
    if (/iphone|ipad|ipod/i.test(userAgent) || /iphone|ipad|ipod/i.test(platform)) return 'ios';
    if (/mac/i.test(platform) && Number(value.maxTouchPoints || 0) > 1) return 'ios';
    return 'web';
  }

  function getVietnamParts(date) {
    var values = {};
    dateFormatter.formatToParts(date).forEach(function (part) {
      if (part.type !== 'literal') values[part.type] = Number(part.value);
    });
    return { year: values.year, month: values.month, day: values.day };
  }

  function getVietnamDateKey(date) {
    var parts = getVietnamParts(date);
    return String(parts.year) + '-' + String(parts.month).padStart(2, '0') + '-' + String(parts.day).padStart(2, '0');
  }

  function parseDateKey(key) {
    var parts = String(key || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(function (value) { return !Number.isFinite(value); })) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }

  function daysBetweenKeys(fromKey, toKey) {
    var from = parseDateKey(fromKey);
    var to = parseDateKey(toKey);
    if (from === null || to === null) return null;
    return Math.round((to - from) / DAY_MS);
  }

  function normalizeState(value) {
    var state = value && typeof value === 'object' ? value : {};
    return {
      version: 1,
      lastVisitDate: typeof state.lastVisitDate === 'string' ? state.lastVisitDate : '',
      visitStreak: Number.isInteger(state.visitStreak) && state.visitStreak > 0 ? state.visitStreak : 0,
      completedTaskIds: Array.isArray(state.completedTaskIds)
        ? state.completedTaskIds.filter(function (item) { return typeof item === 'string'; }).slice(-120)
        : []
    };
  }

  function readStoredState(storage) {
    var raw = storage.getItem(STATE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : normalizeState(null);
  }

  function saveStoredState(storage, state) {
    storage.setItem(STATE_KEY, JSON.stringify(normalizeState(state)));
  }

  function updateVisitState(storage, now) {
    var date = now instanceof Date ? now : new Date();
    var todayKey = getVietnamDateKey(date);
    var state;
    var storageAvailable = true;

    try {
      state = readStoredState(storage);
    } catch (error) {
      storageAvailable = false;
      state = normalizeState(null);
    }

    var previousDate = state.lastVisitDate;
    var difference = previousDate ? daysBetweenKeys(previousDate, todayKey) : null;
    var isNewVisitDay = !previousDate || difference !== 0;
    var isReturningVisit = Boolean(previousDate && difference !== 0);

    if (!previousDate) state.visitStreak = 1;
    else if (difference === 1) state.visitStreak += 1;
    else if (difference !== 0) state.visitStreak = 1;
    state.lastVisitDate = todayKey;

    if (storageAvailable) {
      try {
        saveStoredState(storage, state);
      } catch (error) {
        storageAvailable = false;
      }
    }

    return {
      state: state,
      storageAvailable: storageAvailable,
      isNewVisitDay: isNewVisitDay,
      isReturningVisit: isReturningVisit,
      daysSinceLastVisit: difference
    };
  }

  function getHomePhase(now) {
    var todayKey = getVietnamDateKey(now instanceof Date ? now : new Date());
    var daysUntilTet = daysBetweenKeys(todayKey, TET_DATE_KEY);
    if (daysUntilTet <= 0 && daysUntilTet >= -6) return 'tet';
    if (daysUntilTet >= 1 && daysUntilTet <= 45) return 'preparation';
    return 'discovery';
  }

  function stableIndex(dateKey, length) {
    var number = String(dateKey).replace(/-/g, '').split('').reduce(function (sum, digit) { return sum + Number(digit); }, 0);
    return number % length;
  }

  function getDailyContent(now, phase) {
    var date = now instanceof Date ? now : new Date();
    var dateKey = getVietnamDateKey(date);
    var currentPhase = phase || getHomePhase(date);
    if (currentPhase === 'tet') {
      var tetOffset = Math.abs(daysBetweenKeys(dateKey, TET_DATE_KEY));
      return Object.assign({ id: dateKey, phase: currentPhase, label: 'Phong tục hôm nay' }, tetCustoms[Math.min(tetOffset, tetCustoms.length - 1)]);
    }
    if (currentPhase === 'preparation') {
      return {
        id: dateKey,
        phase: currentPhase,
        label: 'Việc Tết hôm nay',
        title: preparationTasks[stableIndex(dateKey, preparationTasks.length)],
        description: 'Một việc nhỏ mỗi ngày sẽ giúp những tuần trước Tết nhẹ nhàng hơn.',
        action: 'Đánh dấu hoàn thành'
      };
    }
    return Object.assign({ id: dateKey, phase: currentPhase, label: 'Gợi ý hôm nay' }, discoverySuggestions[stableIndex(dateKey, discoverySuggestions.length)]);
  }

  function setText(id, value) {
    var element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function formatCountdownDays(days) {
    return String(days).padStart(2, '0');
  }

  function trackReturnVisit(params) {
    window.webAnalytics?.trackEvent('home_return_visit', params);
  }
  function trackDailyCardView(params) {
    window.webAnalytics?.trackEvent('home_daily_card_view', params);
  }
  function trackDailyActionComplete(params) {
    window.webAnalytics?.trackEvent('home_daily_action_complete', params);
  }
  function trackQuickLink(params) {
    window.webAnalytics?.trackEvent('home_quick_link_click', params);
  }
  function trackDiscoveryClick(params) {
    window.webAnalytics?.trackEvent('home_discovery_click', params);
  }

  function updateCountdown() {
    var clock = globalThis.HomeEve;
    var delta = clock ? clock.now() : Date.now() - TET_DATE_TIME.getTime();
    var now = new Date(TET_DATE_TIME.getTime() + delta);
    var difference = clock ? clock.secondsLeft(delta) * 1000 : Math.max(0, -delta);
    var days = Math.floor(difference / DAY_MS);
    var hours = Math.floor((difference % DAY_MS) / 3600000);
    var minutes = Math.floor((difference % 3600000) / 60000);
    var seconds = Math.floor((difference % 60000) / 1000);
    var calendarDays = Math.max(0, daysBetweenKeys(getVietnamDateKey(now), TET_DATE_KEY));

    setText('days', formatCountdownDays(days));
    setText('hours', String(hours).padStart(2, '0'));
    setText('minutes', String(minutes).padStart(2, '0'));
    setText('seconds', String(seconds).padStart(2, '0'));
    var seoDays = document.querySelector('[data-seo="days-until-tet"]');
    if (seoDays) seoDays.textContent = String(calendarDays);
  }

  function formatToday(parts) {
    var localDate = new Date(parts.year, parts.month - 1, parts.day, 12);
    return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(localDate);
  }

  function getEventsForDate(date, eventsData, calculateLunarDate) {
    var events = [];
    if (!eventsData) return events;
    var solar = eventsData.getSolarEventMap?.(date.getFullYear())[String(date.getMonth() + 1) + '-' + String(date.getDate())] || [];
    solar.forEach(function (item) {
      if (!events.some(function (event) { return event.name === item.name; })) events.push(item);
    });
    if (typeof calculateLunarDate === 'function') {
      try {
        var lunar = calculateLunarDate(date);
        var lunarEvent = eventsData.getLunarEventMap?.()[String(lunar.month) + '-' + String(lunar.day)];
        if (lunarEvent && !events.some(function (event) { return event.name === lunarEvent.name; })) events.push(lunarEvent);
      } catch (error) {}
    }
    return events;
  }

  // Nội dung thẻ "Hôm nay" của hero. Hàm thuần: scripts/inject-tet-seo-snippets.js dùng lại để pre-render
  // đúng chuỗi này vào index.html, nên JS điền lại không làm đổi kích thước (CLS).
  function getHeroToday(now, eventsData, calculateLunarDate) {
    var parts = getVietnamParts(now);
    var localDate = new Date(parts.year, parts.month - 1, parts.day, 12);
    var result = { solarText: formatToday(parts), lunarText: null, nearestEvent: null };

    if (typeof calculateLunarDate === 'function') {
      try {
        var lunar = calculateLunarDate(localDate);
        result.lunarText = 'Âm lịch: ' + lunar.day + '/' + lunar.month + '/' + lunar.year;
      } catch (error) {}
    }

    var cursor = new Date(localDate);
    for (var offset = 0; offset <= 370; offset += 1) {
      var events = getEventsForDate(cursor, eventsData, calculateLunarDate);
      if (events.length) {
        var countdownText = offset === 0 ? 'Diễn ra hôm nay' : 'Còn ' + offset + ' ngày';
        result.nearestEvent = {
          name: events[0].name,
          countdownText: countdownText,
          text: 'Sắp tới: ' + events[0].name + ' · ' + countdownText
        };
        break;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }

  function renderHeroToday(now) {
    var today = getHeroToday(now, window.EVENTS_DATA, window.calculateLunarDate);
    setText('today-solar-date', today.solarText);
    setText('today-date', today.solarText);
    if (typeof window.calculateLunarDate === 'function') {
      setText('today-lunar-date', today.lunarText || 'Xem lịch âm hôm nay');
      setText('today-lunar', today.lunarText ? '(' + today.lunarText + ')' : 'Xem lịch âm');
    }
    if (today.nearestEvent) {
      setText('nearest-event-name', today.nearestEvent.name);
      setText('nearest-event-countdown', today.nearestEvent.countdownText);
      setText('nearest-event-text', today.nearestEvent.text);
      var heroEventLink = document.getElementById('nearest-event-link');
      if (heroEventLink) heroEventLink.hidden = false;
    }
  }

  function renderDailyCard(content, result, storage) {
    setText('daily-phase-label', content.label);
    setText('daily-title', content.title);
    setText('daily-description', content.description);
    var action = document.getElementById('daily-action');
    var card = document.getElementById('home-daily-card');
    if (!action) return;
    if (card) {
      card.setAttribute('role', content.phase === 'preparation' ? 'button' : 'link');
      card.setAttribute('aria-label', content.label + ': ' + content.title + '. ' + content.action);
      card.removeAttribute('aria-disabled');
    }
    action.textContent = content.action + ' →';
    action.classList.remove('is-complete');
    action.removeAttribute('data-action');
    action.setAttribute('role', 'link');

    if (content.phase !== 'preparation') {
      action.href = content.href;
      return;
    }

    var completed = result.state.completedTaskIds.indexOf(content.id) !== -1;
    action.href = '#';
    action.setAttribute('role', 'button');
    action.setAttribute('data-action', 'complete');
    if (completed) {
      action.textContent = 'Đã hoàn thành hôm nay ✓';
      action.classList.add('is-complete');
      if (card) card.setAttribute('aria-disabled', 'true');
      return;
    }

    action.addEventListener('click', function completeDailyTask(event) {
      event.preventDefault();
      if (result.state.completedTaskIds.indexOf(content.id) === -1) result.state.completedTaskIds.push(content.id);
      if (result.storageAvailable) {
        try { saveStoredState(storage, result.state); } catch (error) { result.storageAvailable = false; }
      }
      action.textContent = 'Đã hoàn thành hôm nay ✓';
      action.classList.add('is-complete');
      if (card) card.setAttribute('aria-disabled', 'true');
      trackDailyActionComplete({ item_id: content.id, phase: content.phase, streak: result.state.visitStreak });
      showToast('Đã lưu việc Tết hôm nay');
    }, { once: true });
  }

  function showToast(message) {
    var toast = document.getElementById('home-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () { toast.hidden = true; }, 2600);
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png', 0.94); });
  }

  var countdownImageFile = null;
  var countdownImageUrl = null;
  var capturePending = false;
  async function shareCountdown() {
    var dialog = document.getElementById('countdown-share-dialog');
    if (!dialog || capturePending) return;
    var preview = document.getElementById('countdown-share-preview');
    var status = document.getElementById('countdown-share-status');
    var share = document.getElementById('countdown-share-image');
    var download = document.getElementById('countdown-download-image');
    dialog.showModal();
    preview.hidden = true;
    share.disabled = download.disabled = true;
    status.textContent = 'Đang tạo ảnh đếm ngược…';
    capturePending = true;
    window.webAnalytics?.trackShare('homepage', 'countdown');
    try {
      if (document.fonts) {
        await Promise.race([
          Promise.all([document.fonts.load('900 270px Nunito'), document.fonts.load('700 28px Nunito')]).catch(function () {}),
          new Promise(function (resolve) { window.setTimeout(resolve, 1800); })
        ]);
      }
      var imageData = window.HomeShareImage.getData(new Date());
      var canvas = window.HomeShareImage.draw(document.createElement('canvas'), imageData);
      var blob = await canvasToBlob(canvas);
      if (!blob) throw new Error('Empty capture');
      if (countdownImageUrl) URL.revokeObjectURL(countdownImageUrl);
      countdownImageFile = new File([blob], 'sap-tet-' + imageData.year + '.png', { type: 'image/png' });
      countdownImageUrl = URL.createObjectURL(blob);
      preview.src = countdownImageUrl;
      preview.hidden = false;
      download.disabled = false;
      share.disabled = !(navigator.share && navigator.canShare && navigator.canShare({ files: [countdownImageFile] }));
      status.textContent = share.disabled ? 'Trình duyệt này chưa hỗ trợ chia sẻ ảnh. Bạn có thể tải ảnh xuống.' : 'Ảnh đã sẵn sàng để chia sẻ hoặc tải xuống.';
    } catch (error) {
      status.textContent = 'Chưa tạo được ảnh. Hãy đóng cửa sổ và thử lại.';
    } finally { capturePending = false; }
  }

  function bindFullCardActions() {
    document.querySelectorAll('[data-home-card-action]').forEach(function (card) {
      function activateCard(event) {
        if (card.getAttribute('aria-disabled') === 'true') return;
        if (event.type === 'click' && event.target.closest('a, button')) return;
        if (event.type === 'keydown') {
          if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
          event.preventDefault();
        }
        var action = card.querySelector(card.getAttribute('data-home-card-action'));
        if (action) action.click();
      }
      card.addEventListener('click', activateCard);
      card.addEventListener('keydown', activateCard);
    });
  }

  function configureSmartAppButtons(navigatorLike) {
    var platform = detectAppPlatform(navigatorLike);
    var destination = platform === 'android' ? ANDROID_APP_URL : platform === 'ios' ? IOS_APP_URL : '#app-intro';
    document.querySelectorAll('[data-home-smart-app]').forEach(function (link) {
      link.setAttribute('href', destination);
      link.setAttribute('data-home-app-platform', platform);
      if (link.dataset.homeSmartAppReady === 'true') return;
      link.dataset.homeSmartAppReady = 'true';
      if (platform === 'web') {
        link.removeAttribute('target');
        link.removeAttribute('rel');
        link.addEventListener('click', function (event) {
          event.preventDefault();
          document.getElementById('app-intro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } else {
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
      }
      if (link.hasAttribute('data-home-floating-app')) {
        var storeName = platform === 'android' ? 'Google Play' : platform === 'ios' ? 'App Store' : 'phần tải ứng dụng';
        link.setAttribute('aria-label', 'Mở ' + storeName + ' của Sắp Tết');
        var tooltip = link.querySelector('.home-floating-app-tooltip');
        if (tooltip) tooltip.textContent = platform === 'web' ? 'Tải ứng dụng' : 'Mở ' + storeName;
      }
      if (link.classList.contains('home-header-app')) {
        var headerStoreName = platform === 'android' ? 'Google Play' : platform === 'ios' ? 'App Store' : 'phần tải ứng dụng';
        link.setAttribute('aria-label', 'Mở ' + headerStoreName + ' của Sắp Tết');
      }
    });
    return platform;
  }

  function bindAnalytics() {
    document.querySelectorAll('[data-home-game-entry]').forEach(function (link) {
      link.addEventListener('click', function () {
        window.webAnalytics?.trackEvent('home_game_open', {
          game_name: link.dataset.homeGame || 'unknown',
          destination: link.getAttribute('href') || ''
        });
      });
    });
    document.querySelectorAll('[data-home-quick-link]').forEach(function (link) {
      link.addEventListener('click', function () {
        trackQuickLink({ destination: link.getAttribute('href'), item_id: link.getAttribute('data-home-quick-link') });
      });
    });
    var discovery = document.getElementById('kham-pha');
    discovery?.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (!link) return;
      trackDiscoveryClick({ destination: link.getAttribute('href') || '', content_type: 'affiliate' });
    });
    document.querySelectorAll('[data-home-app-download]').forEach(function (link) {
      link.addEventListener('click', function () {
        window.webAnalytics?.trackDownloadClick(link.getAttribute('data-home-app-download'), 'home_app_showcase');
      });
    });
    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-home-smart-app]');
      if (!link) return;
      var source = link.getAttribute('data-home-smart-app-source') || 'homepage';
      window.webAnalytics?.trackImportantAction(source === 'floating' || source === 'header' ? 'home_floating_app_open' : 'home_footer_app_open', {
        destination: link.getAttribute('href') || '#app-intro',
        platform: link.getAttribute('data-home-app-platform') || 'web'
      });
    });
  }

  // Đăng ký sau khi trang tải xong và trình duyệt rảnh: precache của SW không tranh băng thông với LCP.
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    var register = function () {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(function () {});
    };
    var whenIdle = function () {
      if ('requestIdleCallback' in window) window.requestIdleCallback(register, { timeout: 5000 });
      else window.setTimeout(register, 2000);
    };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
  }

  function getBrowserStorage() {
    try {
      return window.localStorage;
    } catch (error) {
      return {
        getItem: function () { throw error; },
        setItem: function () { throw error; }
      };
    }
  }

  function init() {
    if (window.__homeRetentionInitialized) return;
    window.__homeRetentionInitialized = true;
    var now = new Date();
    var storage = getBrowserStorage();
    var result = updateVisitState(storage, now);
    var phase = getHomePhase(now);
    var content = getDailyContent(now, phase);

    function tick() {
      updateCountdown();
      var ms = globalThis.HomeEve?.now() ?? Date.now();
      window.setTimeout(tick, 1000 - ((ms % 1000 + 1000) % 1000));
    }
    tick();
    document.addEventListener('visibilitychange', updateCountdown);
    var clock = globalThis.HomeEve;
    renderHeroToday(clock ? new Date(clock.midnight + clock.now()) : now);
    renderDailyCard(content, result, storage);
    bindFullCardActions();
    configureSmartAppButtons(navigator);
    document.addEventListener('home-header-ready', function () { configureSmartAppButtons(navigator); });

    if (result.storageAvailable) {
      var streak = document.getElementById('home-streak');
      if (streak) streak.hidden = false;
      setText('visit-streak', String(result.state.visitStreak));
    }
    if (result.isReturningVisit) trackReturnVisit({ days_since_last_visit: result.daysSinceLastVisit, streak: result.state.visitStreak });
    trackDailyCardView({ item_id: content.id, phase: phase, streak: result.storageAvailable ? result.state.visitStreak : 0 });

    document.getElementById('share-countdown-btn')?.addEventListener('click', shareCountdown);
    document.addEventListener('click', function (event) {
      if (event.target.closest('.home-header-share')) shareCountdown();
    });
    document.getElementById('countdown-share-close')?.addEventListener('click', function () { document.getElementById('countdown-share-dialog').close(); });
    document.getElementById('countdown-share-image')?.addEventListener('click', async function () {
      if (!countdownImageFile) return;
      try { await navigator.share({ files: [countdownImageFile], title: 'Sắp Tết', text: 'Cùng mình đếm ngược đến Tết! https://saptet.vn/' }); }
      catch (error) { if (error.name !== 'AbortError') showToast('Không chia sẻ được ảnh. Hãy thử tải xuống.'); }
    });
    document.getElementById('countdown-download-image')?.addEventListener('click', function () {
      if (!countdownImageFile || !countdownImageUrl) return;
      var link = document.createElement('a');
      link.href = countdownImageUrl;
      link.download = countdownImageFile.name;
      link.click();
    });
    bindAnalytics();
    registerServiceWorker();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  return {
    STATE_KEY: STATE_KEY,
    TIME_ZONE: TIME_ZONE,
    getVietnamDateKey: getVietnamDateKey,
    updateVisitState: updateVisitState,
    getHomePhase: getHomePhase,
    getDailyContent: getDailyContent,
    getHeroToday: getHeroToday,
    daysBetweenKeys: daysBetweenKeys,
    detectAppPlatform: detectAppPlatform,
    formatCountdownDays: formatCountdownDays
  };
});
