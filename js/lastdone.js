/* Last Done landing: the "Ghi ngay" demo card. Same wording as the app's Vietnamese
   strings (core/model/.../strings), same rules: monthly intervals clamp to the last day
   of the month, a log can be undone for 5 seconds, repeat taps within 3 seconds count once. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LastDoneLanding = api;
})(typeof self !== 'undefined' ? self : this, function () {
  var DAY_MS = 86400000;
  var UNDO_MS = 5000;
  var DEDUPE_MS = 3000;
  var DEMO_DAYS_AGO = 104;
  var DEMO_MONTHS = 3;
  var WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  function addMonths(date, months) {
    var target = new Date(date.getTime());
    var day = target.getDate();
    target.setDate(1);
    target.setMonth(target.getMonth() + months);
    var lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, lastDay));
    return target;
  }

  // Whole calendar days from a to b in local time (DST-safe: compares midnights via UTC).
  function daysBetween(a, b) {
    var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((ub - ua) / DAY_MS);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function formatDateTime(date) {
    return WEEKDAYS[date.getDay()] + ', ' + date.getDate() + ' thg ' + (date.getMonth() + 1) + ' ' +
      date.getFullYear() + ', ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function demoStart(now) {
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - DEMO_DAYS_AGO, 20, 30);
    return start;
  }

  function cardText(lastLog, now) {
    var due = addMonths(lastLog, DEMO_MONTHS);
    var elapsed = daysBetween(lastLog, now);
    var untilDue = daysBetween(now, due);
    var status;
    if (untilDue > 0) status = 'Đến hạn sau ' + untilDue + '\u00a0ngày';
    else if (untilDue === 0) status = 'Đến hạn hôm nay';
    else status = 'Quá hạn\u00a0· ' + (-untilDue) + '\u00a0ngày';
    var minutes = Math.floor((now.getTime() - lastLog.getTime()) / 60000);
    var big;
    var unit;
    if (minutes < 1) { big = 'Vừa xong'; unit = ''; }
    else if (minutes < 60) { big = String(minutes); unit = 'phút trước'; }
    else if (elapsed === 0) { big = String(Math.floor(minutes / 60)); unit = 'giờ trước'; }
    else { big = String(elapsed); unit = 'ngày trước'; }
    return {
      elapsed: big,
      unit: unit,
      meta: formatDateTime(lastLog) + ' · Mỗi ' + DEMO_MONTHS + ' tháng · ' + status
    };
  }

  function mount(card, snack) {
    var elapsedEl = card.querySelector('[data-ld-elapsed]');
    var unitEl = card.querySelector('[data-ld-unit]');
    var metaEl = card.querySelector('[data-ld-meta]');
    var logButton = card.querySelector('[data-ld-log]');
    var undoButton = snack.querySelector('[data-ld-undo]');
    var original = demoStart(new Date());
    var lastLog = original;
    var previous = null;
    var lastTap = 0;
    var undoTimer = null;

    function render() {
      var text = cardText(lastLog, new Date());
      elapsedEl.textContent = text.elapsed;
      elapsedEl.classList.toggle('is-text', !/^\d+$/.test(text.elapsed));
      unitEl.textContent = text.unit;
      unitEl.hidden = !text.unit;
      metaEl.textContent = text.meta;
    }

    function hideSnack() {
      clearTimeout(undoTimer);
      snack.hidden = true;
    }

    logButton.addEventListener('click', function () {
      var now = Date.now();
      if (now - lastTap < DEDUPE_MS) return;
      lastTap = now;
      previous = lastLog;
      lastLog = new Date(now);
      render();
      snack.hidden = false;
      clearTimeout(undoTimer);
      undoTimer = setTimeout(hideSnack, UNDO_MS);
    });

    undoButton.addEventListener('click', function () {
      if (previous) lastLog = previous;
      previous = null;
      lastTap = 0;
      hideSnack();
      render();
    });

    // "Vừa xong" turns into a day count after a minute, like the app.
    setInterval(render, 30000);
    render();
  }

  if (typeof document !== 'undefined') {
    var start = function () {
      var card = document.querySelector('[data-ld-demo]');
      var snack = document.querySelector('[data-ld-snack]');
      if (card && snack) mount(card, snack);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }

  return { addMonths: addMonths, daysBetween: daysBetween, formatDateTime: formatDateTime, cardText: cardText, demoStart: demoStart };
});
