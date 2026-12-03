/**
 * Văn khấn page: filter by occasion, search, text size, copy/share a prayer, and a suggestion
 * from today's lunar date (Vietnam time). The prayers themselves are pre-rendered into
 * van-khan.html by scripts/generate-van-khan.js.
 *
 * The suggestion follows the apps' rule (docs/almanac.md "Văn khấn" in both app repos):
 * non-leap 1/1 → mùng 1 Tết, non-leap 23/12 → ông Công ông Táo, day 15 → Rằm, day 1 → mùng 1.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) {
    root.VanKhanPage = api;
    if (root.document) root.document.addEventListener('DOMContentLoaded', function () { api.init(root); });
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var SIZE_KEY = 'vanKhanTextSize';
  var SIZES = [16, 18, 20, 22, 24, 26];
  var DEFAULT_SIZE = 18;

  /** Lunar date → { id, label } of the prayer for that day, or null. */
  function suggestionFor(lunar) {
    if (!lunar) return null;
    if (!lunar.isLeapMonth && lunar.month === 1 && lunar.day === 1) return { id: 'mung1-tet-gia-tien', label: 'Văn khấn mùng 1 Tết' };
    if (!lunar.isLeapMonth && lunar.month === 12 && lunar.day === 23) return { id: 'ong-cong-ong-tao', label: 'Văn khấn ông Công ông Táo' };
    if (lunar.day === 15) return { id: 'ram-gia-tien', label: 'Văn khấn Rằm' };
    if (lunar.day === 1) return { id: 'mung1-gia-tien', label: 'Văn khấn mùng 1' };
    return null;
  }

  /** Lower case, no diacritics, đ → d: "Rằm" and "ram" both find the Rằm prayer. */
  function fold(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Plain text of a prayer card, for copy and share. */
  function prayerText(card) {
    var title = card.querySelector('h2').textContent.trim();
    var lines = Array.prototype.map.call(card.querySelectorAll('.vk-text p'), function (p) {
      return p.textContent.trim();
    });
    var source = card.querySelector('.vk-source');
    var text = title + '\n\n' + lines.join('\n');
    if (source) text += '\n\n' + source.textContent.trim();
    return text + '\n\n— Sắp Tết · https://saptet.vn/van-khan#' + card.id;
  }

  function init(win) {
    var doc = win.document;
    var list = doc.getElementById('vk-list');
    if (!list) return;
    var cards = Array.prototype.slice.call(list.querySelectorAll('.vk-card'));
    var tocItems = Array.prototype.slice.call(doc.querySelectorAll('.vk-toc li[data-id]'));
    var tocGroups = Array.prototype.slice.call(doc.querySelectorAll('.vk-toc-group'));
    var chips = Array.prototype.slice.call(doc.querySelectorAll('[data-vk-group]'));
    var search = doc.getElementById('vk-search');
    var empty = doc.getElementById('vk-empty');
    var toast = doc.getElementById('vk-toast');
    var group = '';
    var toastTimer = null;

    var haystack = {};
    cards.forEach(function (card) {
      haystack[card.id] = fold(card.querySelector('h2').textContent + ' ' + card.querySelector('.vk-summary').textContent + ' ' + card.dataset.group);
    });

    function track(action, id) {
      if (typeof win.trackImportantAction === 'function') win.trackImportantAction('van_khan_' + action, { prayer_id: id || '' });
    }

    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.hidden = false;
      if (toastTimer) win.clearTimeout(toastTimer);
      toastTimer = win.setTimeout(function () { toast.hidden = true; }, 2200);
    }

    function applyFilter() {
      var query = fold(search ? search.value : '');
      var shown = 0;
      var visible = {};
      cards.forEach(function (card) {
        var match = (!group || card.dataset.group === group) && (!query || haystack[card.id].indexOf(query) !== -1);
        card.hidden = !match;
        visible[card.id] = match;
        if (match) shown += 1;
      });
      tocItems.forEach(function (item) { item.hidden = !visible[item.dataset.id]; });
      tocGroups.forEach(function (section) {
        section.hidden = !section.querySelector('li[data-id]:not([hidden])');
      });
      if (empty) empty.hidden = shown > 0;
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        group = chip.dataset.vkGroup;
        chips.forEach(function (other) {
          var active = other === chip;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        applyFilter();
      });
    });
    if (search) search.addEventListener('input', applyFilter);

    // Text size: A− / A+, remembered on this device.
    var size = DEFAULT_SIZE;
    try {
      var saved = Number(win.localStorage.getItem(SIZE_KEY));
      if (SIZES.indexOf(saved) !== -1) size = saved;
    } catch (_error) { /* private mode */ }
    function applySize() {
      list.style.setProperty('--vk-text-size', size + 'px');
      doc.querySelectorAll('[data-vk-size]').forEach(function (button) {
        var step = Number(button.dataset.vkSize);
        button.disabled = step < 0 ? size === SIZES[0] : size === SIZES[SIZES.length - 1];
      });
    }
    doc.querySelectorAll('[data-vk-size]').forEach(function (button) {
      button.addEventListener('click', function () {
        var index = SIZES.indexOf(size) + Number(button.dataset.vkSize);
        size = SIZES[Math.max(0, Math.min(SIZES.length - 1, index))];
        try { win.localStorage.setItem(SIZE_KEY, String(size)); } catch (_error) { /* private mode */ }
        applySize();
      });
    });
    applySize();

    list.addEventListener('click', function (event) {
      var button = event.target.closest('[data-vk-copy], [data-vk-share]');
      if (!button) return;
      var card = button.closest('.vk-card');
      var text = prayerText(card);
      if (button.hasAttribute('data-vk-copy')) {
        copy(text).then(function () { showToast('Đã sao chép bài khấn'); }, function () { showToast('Không sao chép được, hãy bôi đen để chép'); });
        track('copy', card.id);
        return;
      }
      var title = card.querySelector('h2').textContent.trim();
      var url = 'https://saptet.vn/van-khan#' + card.id;
      if (win.navigator.share) {
        win.navigator.share({ title: title, text: title + ' — Sắp Tết', url: url }).catch(function () {});
      } else {
        copy(url).then(function () { showToast('Đã sao chép đường dẫn bài khấn'); }, function () {});
      }
      track('share', card.id);
    });

    function copy(text) {
      if (win.navigator.clipboard && win.navigator.clipboard.writeText) return win.navigator.clipboard.writeText(text);
      return new Promise(function (resolve, reject) {
        var area = doc.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        doc.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = doc.execCommand('copy'); } catch (_error) { ok = false; }
        area.remove();
        if (ok) resolve(); else reject(new Error('copy failed'));
      });
    }

    // A link to one prayer (#ram-gia-tien): the header is injected after the first scroll and
    // pushes the page down, so scroll again once everything has loaded.
    var target = win.location.hash && doc.getElementById(decodeURIComponent(win.location.hash.slice(1)));
    if (target && target.classList.contains('vk-card')) {
      win.addEventListener('load', function () {
        win.setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 150);
      });
    }

    // Today's lunar date (Vietnam time) and the prayer for it.
    var todayText = doc.getElementById('vk-today-text');
    if (todayText && win.VietnamDate && typeof win.calculateLunarDate === 'function') {
      var lunar = win.calculateLunarDate(win.VietnamDate.getVietnamToday());
      var suggestion = suggestionFor(lunar);
      var dateText = 'Hôm nay là ngày ' + lunar.day + ' tháng ' + lunar.month + (lunar.isLeapMonth ? ' (nhuận)' : '') + ' âm lịch.';
      todayText.textContent = dateText + ' ';
      var link = doc.createElement('a');
      if (suggestion) {
        link.href = '#' + suggestion.id;
        link.textContent = 'Xem ' + suggestion.label;
        doc.getElementById('vk-today').classList.add('is-highlight');
      } else {
        link.href = '/lich-am-hom-nay';
        link.textContent = 'Xem lịch âm hôm nay';
      }
      todayText.appendChild(link);
    }
  }

  return { fold: fold, init: init, prayerText: prayerText, suggestionFor: suggestionFor };
});
