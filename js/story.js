/* Story: scroll fixes the plates on one over the other, then swings the panel open. */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sec = document.getElementById('story');
  var door = document.querySelector('.door');
  var a = document.querySelector('.plate-a'), b = document.querySelector('.plate-b'), c = document.querySelector('.plate-c');
  var steps = [].slice.call(document.querySelectorAll('.st-step'));
  var pin = false, cur = -1;
  function pickPin() { return !reduce && (window.innerWidth >= 900 ? window.innerHeight >= 600 : window.innerHeight >= 680); }
  function clamp(v, x, y) { return Math.max(x, Math.min(y, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function seg(p, s, e) { return clamp((p - s) / (e - s), 0, 1); }

  function render() {
    if (!pin) return;
    var r = sec.getBoundingClientRect(), range = sec.offsetHeight - window.innerHeight;
    var p = clamp(-r.top / Math.max(1, range), 0, 1) * 4;          // 0..4
    var s = Math.min(3, Math.floor(p));
    if (s !== cur) { cur = s; steps.forEach(function (el, i) { el.classList.toggle('on', i === s); }); }
    // A: the tape is pressed on, left to right, as the story starts
    // B: the aluminium plate drops in, then its screws turn in
    var bi = ease(seg(p, .95, 1.45)), bs = seg(p, 1.4, 1.9);
    b.style.setProperty('--by', (-70 * (1 - bi)).toFixed(2));
    b.style.setProperty('--br', (-9 * (1 - bi)).toFixed(2) + 'deg');
    b.style.setProperty('--bo', bi > 0 ? 1 : 0);
    b.style.setProperty('--sb', (bs * 900).toFixed(0) + 'deg');
    // C: the badge, same way
    var ci = ease(seg(p, 1.95, 2.45)), cs = seg(p, 2.4, 2.9);
    c.style.setProperty('--cy', (-80 * (1 - ci)).toFixed(2));
    c.style.setProperty('--cr', (7 * (1 - ci)).toFixed(2) + 'deg');
    c.style.setProperty('--co', ci > 0 ? 1 : 0);
    c.style.setProperty('--sc', (cs * 900).toFixed(0) + 'deg');
    // D: open the case
    door.style.setProperty('--open', (-74 * ease(seg(p, 3.05, 3.7))).toFixed(2) + 'deg');
  }
  function apply() {
    pin = pickPin();
    html.classList.toggle('st-pin', pin);
    if (!pin) {
      [a, b, c, door].forEach(function (el) { el.removeAttribute('style'); });
      steps.forEach(function (el) { el.classList.remove('on'); });
      cur = -1;
    } else render();
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking || !pin) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; render(); });
  }, { passive: true });
  window.addEventListener('resize', apply);
  apply();
})();

/* The service log: entries come from assets/history/history.json ({date, version, commit, title, caption, file}),
   or from window.OCT_HISTORY when assets/history/history.js sets it (that is how it works from file://, where a
   browser will not fetch a JSON file). Until either exists, two honest entries and an empty frame stand there.
   On a wide screen the paper feeds sideways as the page scrolls; the pen marks every entry. */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var log = document.getElementById('log');
  if (!log) return;
  var list = log.querySelector('.entries'), paper = log.querySelector('.paper'), track = log.querySelector('.rec-track');
  var win = log.querySelector('.rec-win'), svg = log.querySelector('.trace'), dateOut = log.querySelector('.rec-date');
  var BASE = 'assets/history/';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmt(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : (d || ''); }
  var PLACEHOLDER = [
    { date: '2026-02-27', title: 'The first commit', caption: 'The log opens, under the name SD Prompt Manager.', file: null },
    { date: '', title: 'The pages in between', caption: 'Pictures of the old versions are still in the darkroom. They will be taped in here.', file: null, dark: true },
    { date: '2026-12-12', title: 'Octarine', caption: 'Pictures first; video, words and songs in the box. Still free.', file: null }
  ];
  /* Crops: the part of each picture the caption is about, keyed by file name: [left, top, width, height] as fractions
     of the picture (a fifth number is the picture's own width/height when it is not 1.6). The frame takes the crop's
     shape. A file without an entry shows the whole picture; a click always opens the whole screen. */
  var CROPS = {
    '2026-02-27-first-character-form.jpg': [.31, .04, .68, .70],
    '2026-02-27-first-prompt-builder.jpg': [.10, 0, .90, .62],
    '2026-03-26-character-generator.jpg': [.27, .10, .45, .50],
    '2026-04-06-builder-v2.jpg': [0, 0, .70, .70],
    '2026-05-13-builder-sidebar.jpg': [0, 0, .65, .75],
    '2026-06-28-comfyui-panel.jpg': [.50, 0, .50, .55],
    '2026-07-24-dashboard.jpg': [0, 0, .72, .60],
    '2026-07-24-job-board.jpg': [.15, .02, .84, .58],
    '2026-08-19-storyboard.jpg': [.10, 0, .88, .60],
    '2026-08-19-timeplan.jpg': [.22, .10, .77, .88],
    '2026-09-05-rack-builder.jpg': [.13, .10, .87, .62],
    '2026-09-05-rack-dashboard.jpg': [.12, 0, .88, .62],
    '2026-10-31-canvas.jpg': [.10, .02, .90, .92],
    '2026-10-31-comfyui-setup-assistant.jpg': [.25, .20, .50, .58],
    '2026-11-25-character-studio.jpg': [.20, .06, .80, .82, 985 / 597],
    '2026-11-25-first-start.jpg': [.20, .26, .60, .50],
    '2026-12-12-octarine-builder.jpg': [0, 0, 1, .75],
    '2026-12-12-octarine-dashboard.jpg': [0, 0, 1, .70]
  };
  var GAIN = 1.5; // the paper moves this many pixels per pixel of scrolling: the log is that much shorter
  var entries = [], pin = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /* the larger view: a dialog with the picture at full size; arrow keys or the buttons step through the log */
  var shown = [], box = null, boxAt = 0;
  function openBox(i) {
    if (!box) {
      box = el('dialog', 'e-box'); box.setAttribute('aria-label', 'Picture from the service log');
      box.innerHTML = '<figure class="eb-fig"><img alt="" /><figcaption><span class="eb-date"></span><b class="eb-title"></b><span class="eb-cap"></span></figcaption></figure>' +
        '<button type="button" class="eb-btn eb-prev" aria-label="Earlier">\u2190</button><button type="button" class="eb-btn eb-next" aria-label="Later">\u2192</button>' +
        '<button type="button" class="eb-btn eb-close">Close</button>';
      document.body.appendChild(box);
      box.querySelector('.eb-close').addEventListener('click', function () { box.close(); });
      box.querySelector('.eb-prev').addEventListener('click', function () { step(-1); });
      box.querySelector('.eb-next').addEventListener('click', function () { step(1); });
      box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
      box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } });
    }
    fill(i);
    if (typeof box.showModal === 'function') { if (!box.open) box.showModal(); } else box.setAttribute('open', '');
  }
  function step(d) { var n = boxAt; do { n += d; } while (n >= 0 && n < shown.length && !shown[n].file); if (n >= 0 && n < shown.length) fill(n); }
  function fill(i) {
    boxAt = i; var h = shown[i], im = box.querySelector('img');
    im.src = /^[a-z]+:|\//i.test(h.file) ? h.file : BASE + h.file; im.alt = (h.title || 'The app') + (h.date ? ', ' + fmt(h.date) : '');
    box.querySelector('.eb-date').textContent = fmt(h.date) + (h.version ? ' \u00b7 v' + String(h.version).replace(/^v/, '') : '');
    box.querySelector('.eb-title').textContent = h.title || '';
    box.querySelector('.eb-cap').textContent = h.caption || '';
    box.querySelector('.eb-prev').disabled = !shown.slice(0, i).some(function (x) { return x.file; });
    box.querySelector('.eb-next').disabled = !shown.slice(i + 1).some(function (x) { return x.file; });
  }
  function build(data) {
    shown = data;
    list.innerHTML = '';
    entries = data.map(function (h, i) {
      var li = el('li', 'entry');
      if (h.date) li.appendChild(el('span', 'e-date', fmt(h.date)));
      var fig = el('figure', 'e-shot');
      if (h.file) {
        var crop = CROPS[h.file], whole = !crop; crop = crop || [0, 0, 1, 1];
        var img = el('img'); img.loading = 'lazy'; img.decoding = 'async';
        img.src = /^[a-z]+:|\//i.test(h.file) ? h.file : BASE + h.file;
        img.alt = (h.title || 'The app') + (h.date ? ', ' + fmt(h.date) : '');
        var frame = el('span', 'e-crop' + (whole ? ' whole' : ''));
        frame.style.display = 'block';
        var ar = whole ? 1.6 : (crop[4] || 1.6) * crop[2] / crop[3];
        fig.style.setProperty('--ar', ar.toFixed(3));
        if (!whole) {
          // the picture is scaled up inside the frame so that only the part the words talk about shows
          img.style.width = (100 / crop[2]).toFixed(2) + '%'; img.style.height = (100 / crop[3]).toFixed(2) + '%';
          img.style.left = (-crop[0] / crop[2] * 100).toFixed(2) + '%'; img.style.top = (-crop[1] / crop[3] * 100).toFixed(2) + '%';
        }
        frame.appendChild(img);
        var bz = el('span', 'e-bezel'); bz.appendChild(frame);
        var zb = el('button', 'e-zoom'); zb.type = 'button'; zb.setAttribute('aria-label', 'Show the whole screen larger: ' + img.alt);
        zb.appendChild(bz); zb.appendChild(el('span', 'e-zhint', 'Open large'));
        zb.addEventListener('click', function () { openBox(i); });
        fig.appendChild(zb);
      } else fig.appendChild(el('div', 'dark', h.dark ? 'In the darkroom.' : 'No picture of this page yet.'));
      if (h.version) fig.appendChild(el('figcaption', null, 'Version ' + String(h.version).replace(/^v/, '')));
      li.appendChild(fig);
      var txt = el('div', 'e-txt');
      if (h.title) txt.appendChild(el('p', 'e-title', h.title));
      if (h.caption) txt.appendChild(el('p', 'e-cap', h.caption));
      li.appendChild(txt);
      li._date = h.date ? fmt(h.date) : '';
      list.appendChild(li);
      return li;
    });
    layout();
  }
  function pickPin() { return !reduce && window.innerWidth >= 900 && window.innerHeight >= 600; }
  function layout() {
    pin = pickPin();
    html.classList.toggle('log-pin', pin);
    if (!pin) { paper.style.removeProperty('--paper-w'); paper.style.setProperty('--px', '0px'); track.style.removeProperty('--track-h'); drawTrace(); return; }
    var ww = win.getBoundingClientRect().width, lead = ww * .62;
    list.style.setProperty('--lead', lead + 'px');
    var ew = entries.reduce(function (t, li) { return t + li.offsetWidth; }, 0), w = lead + ew + ww * .4;
    paper.style.setProperty('--paper-w', w + 'px');
    track.style.setProperty('--track-h', 'calc(100vh + ' + Math.round((w - ww) / GAIN) + 'px)');
    drawTrace(); render();
  }
  function drawTrace() { // a quiet pen line with a mark at every entry
    var pr = paper.getBoundingClientRect(), h = pr.height || 400, y = h - 34, d = 'M0 ' + y;
    entries.forEach(function (li) {
      var r = li.getBoundingClientRect(), x = r.left - pr.left + r.width / 2;
      d += ' L' + (x - 14).toFixed(0) + ' ' + y + ' L' + (x - 6).toFixed(0) + ' ' + (y - 22) + ' L' + (x + 2).toFixed(0) + ' ' + (y + 8) + ' L' + (x + 10).toFixed(0) + ' ' + y;
    });
    d += ' L' + (pr.width || 3000).toFixed(0) + ' ' + y;
    svg.setAttribute('viewBox', '0 0 ' + Math.round(pr.width || 3000) + ' ' + Math.round(h));
    svg.innerHTML = '<path d="' + d + '"/>';
  }
  function render() {
    if (!pin) return;
    var r = track.getBoundingClientRect(), range = track.offsetHeight - window.innerHeight;
    var p = Math.max(0, Math.min(1, -r.top / Math.max(1, range)));
    var ww = win.getBoundingClientRect().width, w = parseFloat(paper.style.getPropertyValue('--paper-w')) || ww;
    var x = -p * (w - ww);
    paper.style.setProperty('--px', x.toFixed(1) + 'px');
    // the date under the pen
    var penX = ww * .62, best = '', bd = 1e9;
    entries.forEach(function (li) { var c = li.offsetLeft + li.offsetWidth / 2 + x; var dd = Math.abs(c - penX); if (dd < bd && li._date) { bd = dd; best = li._date; } });
    if (dateOut) dateOut.textContent = best;
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!pin || ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; render(); }); }, { passive: true });
  var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });

  function byDate(a) { return a.slice().sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); }); }
  function load() {
    if (Array.isArray(window.OCT_HISTORY) && window.OCT_HISTORY.length) { build(byDate(window.OCT_HISTORY)); return; }
    var done = false;
    function fallbackScript() {
      var s = document.createElement('script'); s.src = BASE + 'history.js';
      s.onload = function () { build(Array.isArray(window.OCT_HISTORY) && window.OCT_HISTORY.length ? byDate(window.OCT_HISTORY) : PLACEHOLDER); };
      s.onerror = function () { build(PLACEHOLDER); };
      document.head.appendChild(s);
    }
    if (location.protocol === 'file:' || !window.fetch) { fallbackScript(); return; }
    fetch(BASE + 'history.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { var a = Array.isArray(j) ? j : (j && j.entries) || []; done = true; build(a.length ? byDate(a) : PLACEHOLDER); })
      .catch(function () { if (!done) fallbackScript(); });
  }
  build(PLACEHOLDER); // something stands there at once, without JS errors or waiting
  load();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  window.addEventListener('load', layout);
})();
