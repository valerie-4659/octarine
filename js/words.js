/* Words & Songs: the typewriter types a demo (the carriage slides, returns, the bell rings; you can type too),
   the tab rack follows the scroll, the fruit machine draws song axes with Hold, the turntable cuts the
   lyrics into the record as the arm moves in. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function through(el, a, b) { var r = el.getBoundingClientRect(), vh = window.innerHeight, p = (vh - r.top) / (vh + r.height); return clamp((p - a) / (b - a), 0, 1); }

  /* ── the typewriter ── */
  var COLS = 38;
  var TEXTS = {
    story: ['CHAPTER ONE', '', 'Iris had painted the same hill eleven', 'times. The tree kept moving. She had', 'begun to suspect the tree.'],
    article: ['WHY I NAME MY CHARACTERS FIRST', '', 'A character without a name is a', 'costume. Give her one and she starts', 'to argue with you, which is the', 'whole point.'],
    poem: ['HAIKU, VERSION 3 OF 3', '', 'red hair in the wind,', 'the hill keeps its one tree still,', 'and I keep the seed']
  };
  var tw = $('.typewriter'), typed = $('.typed'), carriage = $('.carriage'), sheet = $('.sheet-p'), bell = $('.bell');
  var kinds = $$('.kkey');
  if (tw && typed) {
    // the keys
    [['r1', 'QWERTYUIOP'], ['r2', 'ASDFGHJKL'], ['r3', 'ZXCVBNM,.']].forEach(function (r) {
      var row = $('.' + r[0], tw);
      r[1].split('').forEach(function (ch) { var k = document.createElement('span'); k.className = 'tkey'; k.dataset.k = ch; k.innerHTML = '<span>' + ch + '</span>'; row.appendChild(k); });
    });
    var keyEls = {}; $$('.tkey', tw).forEach(function (k) { keyEls[k.dataset.k] = k; });
    var line = null, col = 0, nLines = 0, timer = 0, run = 0, cw = 0;

    function measure() { var t = document.createElement('i'); t.textContent = 'MMMMMMMMMM'; typed.appendChild(t); cw = t.getBoundingClientRect().width / 10; t.remove(); }
    function place(ret) {
      carriage.classList.toggle('ret', !!ret);
      // the type guide is in the middle; column `col` must sit under it
      var sheetW = sheet.getBoundingClientRect().width, left = parseFloat(getComputedStyle(typed).left) || 0;
      var x = sheetW / 2 - left - col * cw - cw / 2;
      carriage.style.setProperty('--cx', (reduce ? 0 : x) + 'px');
    }
    function press(ch) {
      var k = keyEls[ch === ' ' ? ' ' : ch.toUpperCase()]; if (!k) return;
      k.classList.add('down'); setTimeout(function () { k.classList.remove('down'); }, 85);
    }
    function newLine(ret) {
      line = document.createElement('p'); line.className = 'tl'; typed.appendChild(line); nLines++;
      col = 0; place(ret);
      // keep the last lines in the window; older ones roll up behind the paper bail
      while (typed.children.length > 9) typed.removeChild(typed.firstChild);
    }
    function ding() { if (!bell) return; bell.classList.remove('ding'); void bell.offsetWidth; bell.classList.add('ding'); }
    function strike(ch) {
      if (!line) newLine();
      if (col >= COLS) { ding(); newLine(true); }
      var i = document.createElement('i');
      i.textContent = ch === ' ' ? ' ' : ch;
      if (!reduce && ch !== ' ') { i.style.opacity = (.74 + Math.random() * .26).toFixed(2); i.style.transform = 'translateY(' + ((Math.random() - .5) * 1.2).toFixed(1) + 'px)'; }
      line.appendChild(i); col++; press(ch); place(false);
      if (col === COLS - 6) ding();
    }
    function clearSheet(then) {
      clearTimeout(timer); run++;
      if (reduce) { typed.innerHTML = ''; line = null; nLines = 0; col = 0; then(); return; }
      sheet.classList.add('out');
      setTimeout(function () {
        typed.innerHTML = ''; line = null; nLines = 0; col = 0; place(true);
        sheet.classList.remove('out'); sheet.classList.add('in'); void sheet.offsetWidth; sheet.classList.remove('in');
        setTimeout(then, 450);
      }, 480);
    }
    function typeText(lines) {
      var my = run, li = 0, ci = 0;
      if (reduce) { lines.forEach(function (l, n) { if (n) newLine(); else if (!line) newLine(); l.split('').forEach(strike); }); return; }
      newLine(true);
      (function next() {
        if (my !== run) return;
        if (li >= lines.length) return;
        var l = lines[li];
        if (ci < l.length) {
          var ch = l[ci++]; strike(ch);
          var d = 26 + Math.random() * 42 + (/[.,;:]/.test(ch) ? 220 : 0) + (ch === ' ' ? 20 : 0);
          timer = setTimeout(next, d);
        } else {
          li++; ci = 0;
          if (li < lines.length) { ding(); timer = setTimeout(function () { newLine(true); timer = setTimeout(next, 460); }, 260); }
        }
      })();
    }
    function play(kind) { clearSheet(function () { typeText(TEXTS[kind]); }); }

    measure();
    // without JS the demo text stands there; with JS it is typed fresh once the machine is seen
    typed.innerHTML = ''; line = null; place(true);
    var started = false;
    function start() { if (started) return; started = true; typeText(TEXTS.story); }
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { if (es[0].isIntersecting) start(); }, { threshold: .3 }).observe(tw);
    else start();

    kinds.forEach(function (b) {
      b.addEventListener('click', function () {
        kinds.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        started = true; play(b.dataset.kind);
      });
    });
    // your own typing
    tw.addEventListener('pointerdown', function () { tw.focus(); });
    tw.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Tab') return;
      if (run && timer) { clearTimeout(timer); timer = 0; run++; }
      started = true;
      if (e.key === 'Enter') { e.preventDefault(); ding(); newLine(true); return; }
      if (e.key === 'Backspace') { e.preventDefault(); if (col > 0) { col--; place(false); } return; } // a typewriter backs up; it does not erase
      if (e.key.length === 1) { e.preventDefault(); strike(e.key); }
    });
    window.addEventListener('resize', function () { measure(); place(true); });
  }

  /* ── tab rack ── */
  var rack = $('#rack'), stops = $$('.stop'), pointer = $('.pointer'), manual = -1;
  function setStop(i) {
    stops.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    if (pointer) pointer.style.setProperty('--px', ((i + .5) / stops.length * 100) + '%');
  }
  if (rack && stops.length) {
    stops.forEach(function (s, i) { $('.tab', s).addEventListener('click', function () { manual = i; setStop(i); if (i === 3) ding2(); }); });
    var lastStop = -1;
    function ding2() { var b = $('.bell'); if (b) { b.classList.remove('ding'); void b.offsetWidth; b.classList.add('ding'); } }
    var onScroll = function () {
      if (manual >= 0) return;
      var i = Math.min(stops.length - 1, Math.floor(through(rack, .3, .78) * stops.length));
      if (i !== lastStop) { lastStop = i; setStop(i); }
    };
    if (reduce) setStop(0); else { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
  }

  /* ── the fruit machine ── */
  var AXES = [
    ['Verse–chorus, no bridge', 'Verse–chorus with bridge', 'AABA', 'Through-composed', 'Call and response', 'Post-chorus hook', 'Spoken verses', 'Build and drop', 'Strophic ballad', 'Hook first', 'Minimal loop'],
    ['First person, confessing', 'Singing to "you"', 'Third person observer', '"We"', 'A thing that witnessed it', 'To a younger or older self', 'Unreliable narrator', 'Shifting point of view'],
    ['A letter', 'Confession', 'Dialogue', 'Story ballad', 'List song', 'Extended metaphor', 'One moment, slowed down', 'Told backwards', 'Instructions', 'Three vignettes', 'Argument or plea'],
    ['Tight couplets', 'Alternating rhyme', 'Slant rhyme', 'Dense internal rhyme', 'Sparse rhyme', 'Unrhymed, assonance', 'Multisyllabic'],
    ['Slow and spacious', 'Half-time groove', 'Mid-tempo walk', 'Driving', 'Fast and urgent', 'Swung shuffle', 'In three', 'Free start, then a beat'],
    ['Back to the start', 'Ends mid-line', 'Only the voice is left', 'Ends on a question', 'The band plays on', 'One last new thought', 'Biggest at the end']
  ];
  var AXN = ['Form', 'Perspective', 'Narrative', 'Rhyme', 'Tempo feel', 'Ending'];
  var reels = $$('.reel'), lever = $('.lever-btn'), kept = $('.kept'), drawing = false;
  function keptLine() {
    var h = reels.filter(function (r) { return $('.hold', r).getAttribute('aria-pressed') === 'true'; });
    kept.textContent = 'Kept on the next draw: ' + (h.length ? h.map(function (r) { var i = +r.dataset.axis; return AXN[i] + ', ' + $('.val', r).textContent; }).join(' · ') : 'nothing yet.');
  }
  function draw() {
    if (drawing) return; drawing = true;
    if (lever) { lever.classList.add('pull'); setTimeout(function () { lever.classList.remove('pull'); }, 380); }
    var left = 0;
    reels.forEach(function (r, i) {
      if ($('.hold', r).getAttribute('aria-pressed') === 'true') return;
      var win = $('.win', r), val = $('.val', r), pool = AXES[+r.dataset.axis], cur = val.textContent, nv = cur;
      while (nv === cur) nv = pool[Math.floor(Math.random() * pool.length)];
      left++;
      if (reduce) { val.textContent = nv; left--; return; }
      win.classList.remove('stop'); win.classList.add('spin');
      var flick = setInterval(function () { val.textContent = pool[Math.floor(Math.random() * pool.length)]; }, 70);
      setTimeout(function () {
        clearInterval(flick); val.textContent = nv; win.classList.remove('spin'); win.classList.add('stop');
        if (--left === 0) { drawing = false; keptLine(); }
      }, 700 + i * 260);
    });
    if (left === 0) { drawing = false; keptLine(); }
  }
  reels.forEach(function (r) {
    var h = $('.hold', r);
    h.addEventListener('click', function () { h.setAttribute('aria-pressed', h.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); keptLine(); });
  });
  if (lever) lever.addEventListener('click', draw);
  var bandit = $('.bandit');
  if (bandit && window.IntersectionObserver && !reduce) {
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(draw, 300); } }, { threshold: .35 }).observe(bandit);
  }

  /* ── the turntable ── */
  var disc = $('.disc'), spiral = $('#spiral'), grooves = $('.grooves'), labR = $('.lab-r'), tube = $('.arm .tube');
  if (disc && spiral) {
    var NS = 'http://www.w3.org/2000/svg';
    // an Archimedean spiral from the rim inwards, the lyrics run along it
    var d = '', turns = 5.2, r0 = 186, r1 = 74, steps = 520;
    for (var s = 0; s <= steps; s++) {
      var t = s / steps, a = t * turns * Math.PI * 2 - Math.PI / 2, rr = r0 + (r1 - r0) * t;
      d += (s ? 'L' : 'M') + (rr * Math.cos(a)).toFixed(1) + ' ' + (rr * Math.sin(a)).toFixed(1);
    }
    spiral.setAttribute('d', d);
    for (var g = 70; g < 194; g += 4) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', g); grooves.appendChild(c); }
    // the cut: a mask whose hole shrinks as the arm moves in
    var defs = $('defs', disc), mask = document.createElementNS(NS, 'mask'); mask.setAttribute('id', 'cut');
    var mw = document.createElementNS(NS, 'circle'); mw.setAttribute('r', '200'); mw.setAttribute('fill', '#fff');
    var mb = document.createElementNS(NS, 'circle'); mb.setAttribute('r', '200'); mb.setAttribute('fill', '#000');
    mask.appendChild(mw); mask.appendChild(mb); defs.appendChild(mask);
    $('.lyric', disc).setAttribute('mask', 'url(#cut)');
    var cutR = 200, cutT0 = 0, cutting = false;
    function cut() {
      if (reduce) { mb.setAttribute('r', '60'); if (tube) tube.style.setProperty('--arm', '30deg'); return; }
      cutT0 = performance.now(); cutting = true; mb.setAttribute('r', '200');
      if (tube) { tube.style.transition = 'transform .6s var(--ease)'; tube.style.setProperty('--arm', '12deg'); }
      (function tick() {
        if (!cutting) return;
        var p = clamp((performance.now() - cutT0 - 600) / 11000, 0, 1);
        cutR = 196 - p * 136; mb.setAttribute('r', cutR.toFixed(1));
        if (tube) { tube.style.transition = 'none'; tube.style.setProperty('--arm', (14 + p * 17).toFixed(2) + 'deg'); }
        if (p < 1) requestAnimationFrame(tick); else cutting = false;
      })();
    }
    $$('.strip-b').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.strip-b').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        labR.textContent = b.dataset.road; cutting = false; setTimeout(cut, 30);
      });
    });
    if (reduce) cut();
    else if (window.IntersectionObserver) new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); cut(); } }, { threshold: .4 }).observe(disc);
    else cut();
  }
})();
