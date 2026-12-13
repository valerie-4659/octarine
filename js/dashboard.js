/* Dashboard: the cloud PC's Start, the four counters and what each key counts, the budget meters with their
   warning marks. Demo numbers only. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ── the cloud PC pill ── */
  var podBtn = $('[data-pod]'), podW = $('.pod-w'), podLamp = $('[data-pill="pod"] .lamp');
  if (podBtn) podBtn.addEventListener('click', function () {
    if (podBtn.textContent === 'Start') {
      podW.textContent = 'Cloud PC starting…'; podLamp.className = 'lamp warm'; podBtn.disabled = true;
      setTimeout(function () { podW.textContent = 'Cloud PC running'; podLamp.className = 'lamp ok'; podBtn.textContent = 'Stop'; podBtn.disabled = false; }, reduce ? 300 : 2200);
    } else { podW.textContent = 'Cloud PC stopped'; podLamp.className = 'lamp off'; podBtn.textContent = 'Start'; }
  });

  /* ── the counters ── */
  function bump(name) {
    var el = $('[data-c="' + name + '"]'); if (!el) return;
    el.textContent = String(+el.textContent + 1);
    el.classList.remove('roll'); void el.offsetWidth; if (!reduce) el.classList.add('roll');
  }
  var read = $('.band-read');
  var KEYS = {
    draft: function () { bump('attempts'); return 'A draft finished: one more attempt. It is not a final, because nothing new landed in your output folder.'; },
    final: function () { bump('attempts'); bump('finals'); return 'A render saved into your output folder: one attempt and one final.'; },
    switch: function () { bump('attempts'); bump('changes'); return 'The same machine rendered with another checkpoint than its last render: one attempt and one model change.'; },
    video: function () { bump('videos'); return 'A finished video counts in its own row, never as a final picture.'; }
  };
  $$('.dk').forEach(function (k) { k.addEventListener('click', function () { read.textContent = KEYS[k.getAttribute('data-k')](); }); });

  /* ── budget meters ── */
  var meters = $$('.meter'), state = $('.bd-state');
  function point(f) { var a = Math.PI * (1 - f); return (60 + 50 * Math.cos(a)).toFixed(1) + ' ' + (62 - 50 * Math.sin(a)).toFixed(1); }
  function set(m, v) {
    var max = +m.getAttribute('data-max'), warn = +m.getAttribute('data-warn');
    var f = Math.max(0, Math.min(1, v / max));
    $('.needle', m).style.setProperty('--a', (-90 + 180 * f) + 'deg');
    $('.mv', m).textContent = v < warn ? 'under warning' : 'above warning'; // no amounts on the site (Valerie 2026-12-13)
    m.classList.toggle('low', v < warn);
  }
  function verdict() {
    var low = meters.filter(function (m) { return m.classList.contains('low'); }).length;
    state.textContent = low ? low + ' low' : 'All fine'; state.classList.toggle('low', low > 0);
  }
  meters.forEach(function (m) {
    var warn = +m.getAttribute('data-warn'), max = +m.getAttribute('data-max');
    $('.arc-low', m).setAttribute('d', 'M10 62 A50 50 0 0 1 ' + point(warn / max));
    set(m, +m.getAttribute('data-v'));
  });
  verdict();
  var refresh = $('[data-refresh]');
  if (refresh) refresh.addEventListener('click', function () {
    meters.forEach(function (m, i) {
      $('.ma', m).textContent = 'reading…';
      setTimeout(function () {
        var v = +m.getAttribute('data-v');
        if (i === 0) { v = Math.max(0.4, v - 0.85); m.setAttribute('data-v', v.toFixed(2)); } // a render was paid for since
        set(m, v); $('.ma', m).textContent = 'just now'; verdict();
      }, reduce ? 0 : 500 + i * 300);
    });
  });
})();
