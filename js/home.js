/* Home: the instrument.
   stage — landscape instrument pinned while the page scrolls; scroll or drag patches cables (canvas physics)
   stack — phone: fields stacked, tap a lit OUT (or scroll) and an SVG cable drops into the next IN
   still — reduced motion: everything patched and lit, drawn once */
(function () {
  var html = document.documentElement;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mods = [].slice.call(document.querySelectorAll('.mod'));
  var outs = mods.map(function (m) { return m.querySelector('.jack.out'); });
  var ins = mods.map(function (m) { return m.querySelector('.jack.in'); });
  var names = mods.map(function (m) { return m.querySelector('.legend').textContent.trim(); });
  var COLORS = ['#c13a1f', '#e0a019', '#2d5fa3', '#2f7b4b', '#efe8d8', '#22201d', '#d2fc4a'];
  var STRIPE = [null, null, null, null, null, null, '#ab4afb'];
  var L = 7;

  var patch = document.getElementById('patch');
  var panel = document.querySelector('.panel');
  var fields = document.querySelector('.fields');
  var monitor = document.querySelector('.monitor');
  var canvas = document.querySelector('canvas.cables');
  var svg = document.querySelector('.stack-cables');
  var meter = [].slice.call(document.querySelectorAll('.meter li'));
  var count = document.querySelector('.masking .count');
  var autoBtn = document.querySelector('.auto');
  var autoL = autoBtn && autoBtn.querySelector('.auto-l');

  var connected = 0, launched = 0, focus = 0, desired = 0, target = 0, dragging = false, gen = 0;
  var mode = null, scene = null, cables = new Array(L);
  var lastStep = -1, suppress = false, pilot = null;

  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function pickMode() {
    if (reduceMQ.matches) return 'still';
    if (window.innerWidth >= 1000 && window.innerHeight >= 600) return 'stage';
    return 'stack';
  }

  /* ── state → panel ── */
  function setLit() {
    mods.forEach(function (m, i) { m.classList.toggle('lit', i <= connected); });
    meter.forEach(function (li, i) { li.classList.toggle('on', i < connected); });
    outs.forEach(function (o, i) { if (o) o.classList.toggle('ready', i === connected && mode !== 'still'); });
    if (count) {
      count.textContent = connected === 0 ? 'Nothing patched yet. Your characters have power.'
        : connected < L ? connected + ' of 7 cables in. ' + names[connected] + ' is lit.'
        : 'All patched. The eighth jack is lit, and it leads to your download.';
    }
    if (autoL) autoL.textContent = pilot ? 'Stop' : connected >= L ? 'Pull the cables' : 'Patch it for me';
  }
  function focusOn(i) {
    focus = Math.max(0, Math.min(i, connected));
    mods.forEach(function (m, j) { m.classList.toggle('is-focus', j === focus); });
  }

  /* ── stage geometry: where the monitor is, how the printed path runs ── */
  function layoutStage() {
    if (mode !== 'stage') return;
    var pr = panel.getBoundingClientRect(), mr = monitor.getBoundingClientRect();
    panel.style.setProperty('--mon-top', (mr.top - pr.top) + 'px');
    panel.style.setProperty('--mon-right', (pr.right - mr.right) + 'px');
    panel.style.setProperty('--mon-w', mr.width + 'px');
    panel.style.setProperty('--mon-h', mr.height + 'px');
    for (var k = 0; k < L; k++) {
      var fo = outs[k].parentNode, o = center(outs[k]), nx = center(ins[k + 1]);
      var fr = fo.getBoundingClientRect();
      fo.style.setProperty('--path-h', Math.max(0, o.y - nx.y) + 'px');
      var fi = ins[k + 1].parentNode, fir = fi.getBoundingClientRect();
      fi.style.setProperty('--in-y', (nx.y - fir.top - 1) + 'px');
      fo.style.setProperty('--path-b', (fr.bottom - o.y - 1) + 'px');
    }
  }

  /* ── stage cables ── */
  function ensureScene() {
    if (scene || !canvas || !window.PatchRope) return scene;
    scene = new window.PatchRope.Scene(canvas);
    return scene;
  }
  function addCable(k, b, extra) {
    var o = { a: function () { return center(outs[k]); }, b: b, color: COLORS[k], stripe: STRIPE[k], w: 7, slack: 1.1, minLen: 60, n: 26 };
    for (var key in extra) o[key] = extra[key];
    return scene.add(o);
  }
  function plugged(k) { return function () { return center(ins[k + 1]); }; }

  function fly(k, dur, delay) {
    var my = gen;
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (my !== gen) return;
        var t0 = performance.now();
        var c = addCable(k, function () {
          var a = center(outs[k]), b = center(ins[k + 1]);
          var t = Math.min(1, (performance.now() - t0) / dur);
          var e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * t) * (dur < 500 ? 60 : 90) };
        });
        c.loose = true;
        setTimeout(function () { if (my !== gen) { c.pinB = false; setTimeout(function () { c.retract = true; }, 300); return; } c.b = plugged(k); c.loose = false; cables[k] = c; resolve(); }, dur);
      }, delay || 0);
    });
  }
  function landed(k) {
    connected = Math.max(connected, k + 1);
    setLit();
    if (desired >= connected) focusOn(connected);
  }
  /* Every missing cable is launched at once, a beat apart — the patch keeps up with a fast scroll
     instead of queueing flights one after another. One cable behind: the full, unhurried flight. */
  function pump() {
    if (dragging) return;
    var behind = Math.min(target, L) - launched;
    if (behind <= 0) { if (launched === connected && desired <= connected) focusOn(desired); return; }
    var dur = behind > 1 ? 380 : 620, i = 0, my = gen;
    while (launched < Math.min(target, L)) {
      (function (k, n) {
        var run = mode === 'stage' ? fly(k, dur, n * 75) : stackDraw(k, true, n * 90);
        run.then(function () { if (my === gen) landed(k); });
      })(launched, i);
      launched++; i++;
    }
  }
  function request(step) { desired = step; target = Math.max(target, step); if (step <= connected) focusOn(step); pump(); }

  /* ── scroll ↔ step (stage) ── */
  function range() { return patch.offsetHeight - window.innerHeight; }
  function stepFromScroll() {
    var r = patch.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -r.top / Math.max(1, range())));
    return Math.min(L, Math.floor(p * (L + 1)));
  }
  function onScroll() {
    if (mode !== 'stage' || suppress) return;
    var s = stepFromScroll();
    if (s === lastStep) return;
    lastStep = s;
    request(s);
  }
  function syncScroll(s, ms) {
    if (mode !== 'stage') return Promise.resolve();
    var top = patch.getBoundingClientRect().top + window.scrollY;
    var y = top + range() * (s + .5) / (L + 1);
    var y0 = window.scrollY, t0 = performance.now(); ms = ms || 700;
    suppress = true;
    return new Promise(function (resolve) {
      (function tick() {
        var t = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - t, 3);
        window.scrollTo(0, y0 + (y - y0) * e);
        if (t < 1 && suppress) requestAnimationFrame(tick);
        else { lastStep = stepFromScroll(); suppress = false; resolve(); }
      })();
    });
  }

  /* ── dragging a cable (stage) ── */
  function startDrag(k, e) {
    if (mode !== 'stage' || dragging || launched !== connected || k !== connected || k >= L) return;
    e.preventDefault();
    var jack = outs[k], ptr = { x: e.clientX, y: e.clientY }, sx = e.clientX, sy = e.clientY, moved = false;
    dragging = true; stopPilot();
    try { jack.setPointerCapture(e.pointerId); } catch (err) {}
    var c = addCable(k, function () { return ptr; }, { maxLen: 0, slack: 1.04, minLen: 120 });
    c.loose = true;
    var tgt = ins[k + 1]; tgt.classList.add('target'); html.classList.add('dragging');
    function move(ev) { ptr.x = ev.clientX; ptr.y = ev.clientY; if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 6) moved = true; }
    function up() {
      jack.removeEventListener('pointermove', move); jack.removeEventListener('pointerup', up); jack.removeEventListener('pointercancel', up);
      tgt.classList.remove('target'); html.classList.remove('dragging');
      var b = center(tgt), d = Math.hypot(ptr.x - b.x, ptr.y - b.y);
      if (!moved || d < 48) {
        if (!moved) { // a tap: the cable flies in by itself
          var t0 = performance.now(), from = { x: ptr.x, y: ptr.y };
          c.b = function () {
            var to = center(tgt), t = Math.min(1, (performance.now() - t0) / 520), e2 = 1 - Math.pow(1 - t, 3);
            return { x: from.x + (to.x - from.x) * e2, y: from.y + (to.y - from.y) * e2 - Math.sin(Math.PI * t) * 70 };
          };
        } else c.b = plugged(k);
        setTimeout(function () {
          c.b = plugged(k); c.loose = false; c.minLen = 60; c.slack = 1.1; cables[k] = c;
          dragging = false; launched = Math.max(launched, k + 1); landed(k); desired = k + 1; target = Math.max(target, k + 1); focusOn(k + 1);
          syncScroll(k + 1, 600);
        }, moved ? 0 : 520);
      } else { // dropped: the plug falls and the cable reels back in
        c.pinB = false;
        setTimeout(function () { c.retract = true; }, 650);
        dragging = false;
      }
    }
    jack.addEventListener('pointermove', move); jack.addEventListener('pointerup', up); jack.addEventListener('pointercancel', up);
  }

  /* ── stack mode: SVG cables between stacked fields ── */
  var NS = 'http://www.w3.org/2000/svg', paths = [];
  function stackGeometry() {
    if (!svg) return;
    var fr = fields.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + fr.width + ' ' + fr.height);
    for (var k = 0; k < L; k++) {
      var a = center(outs[k]), b = center(ins[k + 1]);
      var ax = a.x - fr.left, ay = a.y - fr.top, bx = b.x - fr.left, by = b.y - fr.top, dy = by - ay;
      var d = 'M' + ax + ' ' + ay + 'C' + (ax - 6) + ' ' + (ay + dy * .95) + ' ' + (bx + 4) + ' ' + (by - dy * .9) + ' ' + bx + ' ' + by;
      var g = paths[k];
      if (!g) {
        g = { g: document.createElementNS(NS, 'g') };
        ['shadow', 'edge', 'body', 'stripe', 'hi'].forEach(function (n) { var p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'sc-' + n); g[n] = p; g.g.appendChild(p); });
        g.pa = document.createElementNS(NS, 'circle'); g.pb = document.createElementNS(NS, 'circle');
        [g.pa, g.pb].forEach(function (c) { c.setAttribute('r', '11'); c.setAttribute('class', 'sc-plug'); g.g.appendChild(c); });
        g.g.style.setProperty('--c', COLORS[k]);
        if (STRIPE[k]) g.g.style.setProperty('--s', STRIPE[k]); else g.stripe.style.display = 'none';
        g.g.style.display = 'none';
        svg.appendChild(g.g); paths[k] = g;
      }
      ['shadow', 'edge', 'body', 'stripe', 'hi'].forEach(function (n) { g[n].setAttribute('d', d); });
      g.shadow.setAttribute('transform', 'translate(4 9)'); g.hi.setAttribute('transform', 'translate(-1.2 -1.5)');
      g.pa.setAttribute('cx', ax); g.pa.setAttribute('cy', ay); g.pb.setAttribute('cx', bx); g.pb.setAttribute('cy', by);
      g.len = g.body.getTotalLength();
    }
  }
  function stackDraw(k, animate, delay) {
    if (delay) return new Promise(function (r) { setTimeout(r, delay); }).then(function () { return stackDraw(k, animate, 0); });
    return new Promise(function (resolve) {
      var g = paths[k]; if (!g) { resolve(); return; }
      g.g.style.display = '';
      if (!animate) { g.g.classList.add('in'); resolve(); return; }
      ['shadow', 'edge', 'body', 'stripe', 'hi'].forEach(function (n) {
        var p = g[n]; p.style.transition = 'none'; p.style.strokeDasharray = g.len; p.style.strokeDashoffset = g.len;
      });
      g.g.classList.remove('in');
      g.g.getBoundingClientRect();
      requestAnimationFrame(function () {
        ['shadow', 'edge', 'body', 'stripe', 'hi'].forEach(function (n) {
          var p = g[n]; p.style.transition = 'stroke-dashoffset .7s cubic-bezier(.7,0,.2,1)'; p.style.strokeDashoffset = 0;
        });
        setTimeout(function () {
          ['shadow', 'edge', 'body', 'stripe', 'hi'].forEach(function (n) { var p = g[n]; p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.style.transition = ''; });
          g.g.classList.add('in'); resolve();
        }, 720);
      });
    });
  }
  function stackHideAll() { paths.forEach(function (g) { if (g) { g.g.style.display = 'none'; g.g.classList.remove('in'); } }); }

  /* ── mode switching ── */
  function clearScene() { if (scene) { scene.cables.slice().forEach(function (c) { scene.remove(c); }); scene.drawOnce(); } cables = new Array(L); }
  function applyMode(m) {
    if (m === mode) return;
    mode = m;
    html.classList.toggle('stage-mode', m === 'stage');
    html.classList.toggle('still', m === 'still');
    dragging = false; stopPilot(); gen++;
    clearScene(); stackHideAll();
    if (m === 'still') { connected = L; target = L; }
    launched = connected; target = Math.max(target, connected);
    setLit();
    if (m === 'stage') {
      ensureScene();
      layoutStage();
      for (var k = 0; k < connected; k++) cables[k] = addCable(k, plugged(k));
      lastStep = -1;
      focusOn(Math.min(focus, connected));
      onScroll();
    } else {
      mods.forEach(function (mm) { mm.classList.remove('is-focus'); });
      stackGeometry();
      for (var j = 0; j < connected; j++) stackDraw(j, false);
    }
  }

  /* ── auto-patch button ── */
  function stopPilot() { if (pilot) { pilot.stop = true; pilot = null; setLit(); } }
  function unpatchAll() {
    stopPilot();
    if (mode === 'stage') {
      cables.forEach(function (c, i) { if (!c) return; c.pinB = false; c.loose = true; setTimeout(function () { c.retract = true; }, 500 + i * 90); });
    } else stackHideAll();
    gen++; cables = new Array(L); connected = 0; launched = 0; target = 0; desired = 0; setLit(); focusOn(0);
    if (mode === 'stage') syncScroll(0, 900);
    else patch.scrollIntoView({ behavior: 'smooth' });
  }
  function runPilot() {
    var me = { stop: false }; pilot = me; setLit();
    var s = connected;
    (function next() {
      if (me.stop) return;
      if (s >= L) { pilot = null; setLit(); return; }
      s++;
      var go = mode === 'stage' ? syncScroll(s, 650) : Promise.resolve();
      go.then(function () {
        if (me.stop) return;
        request(s);
        if (mode !== 'stage') { var m = mods[s]; if (m) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        setTimeout(next, 1900);
      });
    })();
  }
  if (autoBtn) autoBtn.addEventListener('click', function () {
    if (pilot) stopPilot();
    else if (connected >= L) unpatchAll();
    else runPilot();
  });
  ['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (pilot && !(e.target && e.target.closest && e.target.closest('.auto'))) { stopPilot(); suppress = false; } }, { passive: true });
  });

  /* ── wiring ── */
  outs.forEach(function (o, k) {
    if (!o) return;
    o.addEventListener('pointerdown', function (e) { if (mode === 'stage') startDrag(k, e); });
    o.addEventListener('click', function (e) {
      if (mode === 'stage' && e.detail !== 0) return; // pointer taps are handled by the drag code
      if (mode === 'still' || k !== connected) return;
      request(k + 1);
      if (mode === 'stage') syncScroll(k + 1, 600);
    });
  });
  mods.forEach(function (m, i) {
    m.querySelector('.legend').addEventListener('click', function () {
      if (i > connected) { var o = outs[connected]; if (o) { o.classList.remove('ready'); o.offsetWidth; o.classList.add('ready'); } return; }
      if (mode === 'stage') { desired = i; focusOn(i); syncScroll(i, 600); }
      else m.querySelector('.card').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  // phones: scrolling a field into view patches the chain up to it
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting || mode !== 'stack') return;
        var i = mods.indexOf(en.target.closest('.mod'));
        if (i > connected) { desired = i; target = Math.max(target, i); pump(); }
      });
    }, { rootMargin: '0px 0px -42% 0px' });
    mods.forEach(function (m) { io.observe(m.querySelector('.f-in')); });
  }

  // the pointer: a sheen on the enamel, knobs that follow it
  var raf = 0, lx = 0, ly = 0;
  window.addEventListener('pointermove', function (e) {
    lx = e.clientX; ly = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var r = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', (lx - r.left) + 'px');
      panel.style.setProperty('--my', (ly - r.top) + 'px');
      if (mode === 'stage') panel.style.setProperty('--turn', ((lx / window.innerWidth) - .5) * 70 + 'deg');
    });
  }, { passive: true });

  window.addEventListener('scroll', onScroll, { passive: true });
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { var m = pickMode(); if (m !== mode) applyMode(m); else if (mode === 'stage') layoutStage(); else stackGeometry(); }, 120);
  });
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', function () { applyMode(pickMode()); });

  // power-on self test: every lamp blinks once in a run, then only Character keeps power
  function boot() {
    if (mode === 'still') return;
    mods.forEach(function (m, i) {
      setTimeout(function () { m.classList.add('lit'); }, 120 + i * 70);
      setTimeout(function () { if (i > connected) m.classList.remove('lit'); }, 520 + i * 70);
    });
  }

  applyMode(pickMode());
  focusOn(0);
  boot();
  if (window.ResizeObserver) new ResizeObserver(function () { if (mode === 'stack' || mode === 'still') stackGeometry(); }).observe(fields);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mode === 'stage') layoutStage(); else stackGeometry(); });
  window.addEventListener('load', function () { if (mode === 'stage') layoutStage(); else stackGeometry(); });
})();

/* The eight bands: all eight are listed; the ring is the index. The line being read (in the middle of the
   view), or the one under the pointer or focus, turns its band under the pointer; a click on a band
   scrolls to its line. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var g = document.querySelector('.ring-g'); if (!g) return;
  var paths = [].slice.call(g.querySelectorAll('path')), usps = [].slice.call(document.querySelectorAll('.usp'));
  // bands in the mark, clockwise from the right; the pointer is at the top (270 degrees)
  var ANG = [0, 45, 90, 135, 180, 225, 270, 315];
  var cur = -1, rot = 0, hover = -1, read = 0;
  function show(k) {
    if (k === cur || k < 0) return;
    var want = 270 - ANG[k], d = ((want - rot) % 360 + 540) % 360 - 180; rot += d;
    g.style.setProperty('--rot', rot + 'deg');
    paths.forEach(function (p, i) {
      p.classList.toggle('on', i === k);
      var a = ANG[i] * Math.PI / 180;
      p.style.transform = i === k ? 'translate(' + (Math.cos(a) * 2.2).toFixed(2) + 'px,' + (Math.sin(a) * 2.2).toFixed(2) + 'px)' : '';
    });
    usps.forEach(function (u, i) { u.classList.toggle('on', i === k); });
    cur = k;
  }
  function settle() { show(hover >= 0 ? hover : read); }
  paths.forEach(function (p, i) {
    p.addEventListener('click', function () {
      var u = usps[i]; if (!u) return;
      u.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      read = i; settle();
      var a = u.querySelector('a'); if (a) a.focus({ preventScroll: true });
    });
  });
  usps.forEach(function (u, i) {
    u.addEventListener('pointerenter', function () { hover = i; settle(); });
    u.addEventListener('pointerleave', function () { hover = -1; settle(); });
    u.addEventListener('focusin', function () { read = i; settle(); });
  });
  show(0);
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) read = usps.indexOf(e.target); });
      settle();
    }, { rootMargin: '-45% 0px -45% 0px' });
    usps.forEach(function (u) { io.observe(u); });
  }
})();
