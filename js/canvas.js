/* Canvas: the light box (cels fan apart and drop back; an eye per layer), the easel (Select subject as a
   quick mask, click-select that follows the object's outline in three sizes, crop ratios with corner
   brackets), the B&W mixer (an SVG filter on the picture: it never reads pixels, so it also works from
   file://), and the repair pad (pointer or keyboard). The paintings were made for the website with AI image
   models (assets/img/CREDITS.md); the Diffuser in picgen.js animates the repair. */
(function () {
  'use strict';
  var PG = window.PicGen; // only the repair pad needs it
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var NS = 'http://www.w3.org/2000/svg';
  var cache = {};
  function load(name) {
    if (!cache[name]) cache[name] = new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = 'assets/img/' + name + '.webp'; });
    return cache[name];
  }
  function fit(img, W, H) { var c = document.createElement('canvas'); c.width = W; c.height = H; if (img) c.getContext('2d').drawImage(img, 0, 0, W, H); return c; }
  // where Iris's face is in hill-painted-b, as fractions of the picture (the mask layer in the light box)
  var HER = { face: { x: .385, y: .28, r: .045 } };

  /* ── the light box ── */
  var cels = $('.cels'), list = $('.ly-list'), explodeK = $('.explode-k');
  var EYE = '<svg viewBox="0 0 24 16"><path d="M1 8c3-5 7-7 11-7s8 2 11 7c-3 5-7 7-11 7S4 13 1 8z"/><circle class="pupil" cx="12" cy="8" r="3"/><path class="slash" d="M3 15L21 1"/></svg>';
  if (cels) {
    function im(src, alt) { var i = document.createElement('img'); i.src = 'assets/img/' + src + '.webp'; i.alt = alt || ''; i.decoding = 'async'; return i; }
    var LAYERS = [ // bottom first
      { name: 'The hill', kind: 'picture', make: function () { return im('hill-painted-b', 'Iris on a hilltop at dusk beside a wind-bent tree'); } },
      { name: 'Iris', kind: 'cut-out', make: function () { return im('hill-painted-b-cutout'); } },
      { name: 'Warm grade', kind: 'adjustment', make: function () { var d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,170,90,.2),rgba(255,120,60,.12))'; return d; } },
      { name: 'Evening sky', kind: 'gradient', make: function () { var d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(30,24,70,.42),rgba(30,24,70,0) 46%)'; return d; } },
      { name: 'Title', kind: 'text', make: function () { var d = document.createElement('div'); d.className = 'txt'; d.innerHTML = '<b>The hill,<br>again.</b>'; return d; } },
      { name: 'Mask', kind: 'mask', mask: true, make: function () { var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 1000 667'); s.setAttribute('preserveAspectRatio', 'none'); s.innerHTML = '<ellipse cx="' + HER.face.x * 1000 + '" cy="' + HER.face.y * 667 + '" rx="' + HER.face.r * 1000 * 1.6 + '" ry="' + HER.face.r * 667 * 2.4 + '" fill="rgba(200,60,40,.55)"/>'; return s; } }
    ];
    var celEls = LAYERS.map(function (L, i) {
      var c = document.createElement('div'); c.className = 'cel'; c.style.setProperty('--z', i);
      c.appendChild(L.make());
      var t = document.createElement('span'); t.className = 'tab'; t.textContent = L.name; c.appendChild(t);
      cels.appendChild(c); return c;
    });
    celEls[celEls.length - 1].classList.add('off');
    LAYERS.slice().reverse().forEach(function (L) {
      var i = LAYERS.indexOf(L), li = document.createElement('li');
      var eye = document.createElement('button'); eye.type = 'button'; eye.className = 'eye'; eye.innerHTML = EYE;
      eye.setAttribute('aria-pressed', L.mask ? 'false' : 'true'); eye.setAttribute('aria-label', 'Show ' + L.name);
      li.appendChild(eye);
      var n = document.createElement('span'); n.textContent = L.name; li.appendChild(n);
      var k = document.createElement('span'); k.className = 'ly-kind'; k.textContent = L.kind; li.appendChild(k);
      eye.addEventListener('click', function () { var v = eye.getAttribute('aria-pressed') !== 'true'; eye.setAttribute('aria-pressed', v ? 'true' : 'false'); celEls[i].classList.toggle('off', !v); });
      li.addEventListener('pointerenter', function () { celEls[i].classList.add('hot'); li.classList.add('hot'); });
      li.addEventListener('pointerleave', function () { celEls[i].classList.remove('hot'); li.classList.remove('hot'); });
      list.appendChild(li);
    });
    function apart(on) { cels.classList.toggle('apart', on); if (explodeK) { explodeK.setAttribute('aria-pressed', on ? 'true' : 'false'); explodeK.textContent = on ? 'Put them back together' : 'Pull the layers apart'; } }
    if (explodeK) explodeK.addEventListener('click', function () { apart(!cels.classList.contains('apart')); });
    if (!reduce && window.IntersectionObserver) {
      var shown = false;
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && !shown) { shown = true; setTimeout(function () { apart(true); setTimeout(function () { if (explodeK.getAttribute('aria-pressed') === 'true') apart(false); }, 3600); }, 700); } }, { threshold: .5 }).observe(cels);
    }
  }

  /* ── the easel ── */
  var over = $('.ea-over'), eaRead = $('.ea-read'), crop = $('.crop');
  if (over) {
    var EW = 800, EH = 537; // the svg's own units; the picture is 1600 x 1074
    // hand-traced outlines of the tree and of Iris in hill-painted-b (800 x 537 units)
    var D_TREE = 'M392 368L420 342L446 318L462 296C468 280 468 262 462 246L452 222L434 192L418 166L413 146L432 141L450 122L470 106L500 96L520 88L545 72L580 60L615 47L640 40L665 54L695 66L706 92L726 114L736 150L728 172L736 192L726 216L702 236L690 258L664 268L640 262L620 270L590 262L560 270L540 262L520 285L498 300L488 322L480 346L470 366Z';
    var D_IRIS = 'M300 194C316 194 324 208 325 224L344 222L366 232L360 246L350 254L346 264L348 292L347 316L357 350L330 378L331 410L333 434L335 447L323 448L320 410L310 392L304 420L304 450L296 468L290 467L290 430L288 380L276 372L273 330L265 300L270 262L282 242C280 215 288 196 300 194Z';
    var D_BLOB = 'M-50 -6C-48 -30 -22 -48 4 -46C32 -44 52 -26 50 -2C48 24 28 44 0 44C-28 44 -52 22 -50 -6Z';
    var SHAPES = {
      tree: { d: D_TREE, ox: 600, oy: 210, name: 'the tree', pt: [585, 175] },
      iris: { d: D_IRIS, ox: 310, oy: 330, name: 'Iris', pt: [312, 305] }
    };
    over.innerHTML = '<rect class="qm" width="800" height="537" fill="rgba(147,58,38,.5)"/><image class="qm" href="assets/img/hill-painted-b-cutout.webp" width="800" height="537" preserveAspectRatio="none"/>' +
      '<path class="hit hit-tree" d="' + D_TREE + '" fill="none" stroke="none" stroke-width="14" pointer-events="none"/><path class="hit hit-iris" d="' + D_IRIS + '" fill="none" stroke="none" stroke-width="14" pointer-events="none"/>' +
      '<g class="sel"><path class="sel-fill"/><path class="ants2"/><path class="ants"/></g>' +
      '<g class="pt"><circle class="ring" r="14"/><circle class="dot" r="4.5"/></g>';
    var gSel = $('.sel', over), gPt = $('.pt', over), selPaths = $$('.sel path', over), ptEls = $$('.pt circle', over);
    var hitTree = $('.hit-tree', over), hitIris = $('.hit-iris', over);
    var size = 1, SCALE = [.9, 1, 1.1], cur = { shape: 'tree', px: 600, py: 210, ox: 600, oy: 210, d: D_TREE, name: 'the tree', cx: 585, cy: 175 };
    function inShape(el, x, y) { try { var pt = new DOMPoint(x, y); return el.isPointInFill(pt) || el.isPointInStroke(pt); } catch (err) { return false; } }
    function drawSel() {
      var k = SCALE[size];
      selPaths.forEach(function (e) { e.setAttribute('d', cur.d); });
      gSel.setAttribute('transform', 'translate(' + cur.px + ' ' + cur.py + ') scale(' + k + ') translate(' + (-cur.ox) + ' ' + (-cur.oy) + ')');
      ptEls.forEach(function (e) { e.setAttribute('cx', cur.cx); e.setAttribute('cy', cur.cy); });
    }
    function pick(x, y) {
      if (inShape(hitIris, x, y)) cur = { d: D_IRIS, px: 310, py: 330, ox: 310, oy: 330, name: 'Iris', cx: x, cy: y };
      else if (inShape(hitTree, x, y)) cur = { d: D_TREE, px: 600, py: 210, ox: 600, oy: 210, name: 'the tree', cx: x, cy: y };
      else cur = { d: D_BLOB, px: x, py: y, ox: 0, oy: 0, name: 'that part of the picture', cx: x, cy: y };
    }
    pick(SHAPES.tree.pt[0], SHAPES.tree.pt[1]);
    var tools = $$('.tool');
    function tool(t) {
      tools.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t ? 'true' : 'false'); });
      over.classList.toggle('subject', t === 'subject'); over.classList.toggle('object', t === 'object');
      if (t === 'subject') eaRead.textContent = 'Select subject: everything but Iris is masked. Paint, grade or repair now, and only she changes.';
      else if (t === 'object') { drawSel(); eaRead.textContent = 'Object: ' + cur.name + ' is selected. Click anywhere in the picture to select what is there.'; }
      else eaRead.textContent = 'Pick a tool.';
    }
    tools.forEach(function (b) { b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') === 'true'; if (!on && b.dataset.t === 'object') pick(SHAPES.tree.pt[0], SHAPES.tree.pt[1]); tool(on ? '' : b.dataset.t); }); });
    $$('.sizes button').forEach(function (b) {
      b.addEventListener('click', function () {
        size = +b.dataset.s; $$('.sizes button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (!over.classList.contains('object')) tool('object');
        drawSel(); eaRead.textContent = 'Selection size: ' + b.textContent + '. ' + cur.name.charAt(0).toUpperCase() + cur.name.slice(1) + ' is selected.';
      });
    });
    over.addEventListener('click', function (e) {
      var r = over.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * EW, y = (e.clientY - r.top) / r.height * EH;
      pick(x, y); tool('object');
      eaRead.textContent = 'Object: ' + cur.name + ' is selected.';
    });
    $$('.ratio').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.ratio').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var rt = +b.dataset.r;
        if (!rt) { crop.classList.remove('on'); crop.style.inset = ''; eaRead.textContent = 'No crop: the whole picture.'; return; }
        var w = 1, h = (EW / EH) / rt; if (h > 1) { w = 1 / h; h = 1; }
        crop.classList.add('on');
        var px = ((1 - w) / 2 * 100) + '%', py = ((1 - h) / 2 * 100) + '%';
        crop.style.inset = py + ' ' + px; // measured on the stage, which is exactly the picture
        eaRead.textContent = 'Crop ' + b.textContent + '. A ratio holds while you drag an edge.';
      });
    });
  }

  /* ── black and white: filter = channel weights to grey, toning = a table that maps grey to colour ── */
  var bwImg = $('.bw-img'), bwMix = $('#bw-mix'), bwTone = $('#bw-tone');
  if (bwImg && bwMix && bwTone) {
    var FIL = { neutral: [.3, .59, .11], red: [.9, .12, -.02], orange: [.68, .36, -.04], yellow: [.5, .52, -.02], green: [.12, .78, .1], blue: [.08, .22, .7] };
    var TON = { none: [[0, 0, 0], [255, 255, 255]], sepia: [[44, 26, 12], [255, 238, 210]], selenium: [[34, 22, 36], [246, 240, 240]], cyanotype: [[12, 36, 84], [222, 236, 246]], platinum: [[38, 34, 30], [242, 234, 220]] };
    var fil = 'neutral', ton = 'none', bwRead = $('.bw-read'), funcs = [bwTone.children[0], bwTone.children[1], bwTone.children[2]];
    function toned(g) { // grey 0..1 -> [r, g, b] 0..1
      if (ton === 'split') { var lo = [30, 42, 66], hi = [255, 232, 196], t = g * g * (3 - 2 * g), k = .35 + .65 * g; return lo.map(function (v, i) { return (v + (hi[i] - v) * t) * k / 255; }); }
      var T = TON[ton], q = ton === 'platinum' ? .08 + g * .86 : g;
      return T[0].map(function (v, i) { return (v + (T[1][i] - v) * q) / 255; });
    }
    function develop() {
      var f = FIL[fil], row = f[0] + ' ' + f[1] + ' ' + f[2] + ' 0 0 ';
      bwMix.setAttribute('values', row + row + row + '0 0 0 1 0');
      var tab = [[], [], []], N = 16;
      for (var i = 0; i <= N; i++) { var c = toned(i / N); for (var j = 0; j < 3; j++) tab[j].push(Math.max(0, Math.min(1, c[j])).toFixed(4)); }
      funcs.forEach(function (fn, j) { fn.setAttribute('tableValues', tab[j].join(' ')); });
      // some engines keep the old render until the filter is touched again
      bwImg.style.filter = 'none'; void bwImg.offsetWidth; bwImg.style.filter = '';
    }
    function say() {
      var cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
      bwRead.textContent = cap(fil) + ' filter, ' + (ton === 'none' ? 'no toning' : ton === 'split' ? 'split toning' : ton + ' toning') + '.';
    }
    $$('.gel').forEach(function (b) { b.addEventListener('click', function () { fil = b.dataset.f; $$('.gel').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); develop(); say(); }); });
    $$('.bath').forEach(function (b) { b.addEventListener('click', function () { ton = b.dataset.t; $$('.bath').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); develop(); say(); }); });
    develop();
  }

  /* ── the repair pad: paint a mask, let go, and only the painted part comes back changed ── */
  var padCv = $('.pad-cv'), mask = $('.pad-mask'), pad = $('.pad'), padRead = $('.pad-read'), padReset = $('.pad-reset'), padSpot = $('.pad-spot'), brush = $('.pad-brush');
  if (PG && padCv && mask) {
    var PWd = padCv.width, PHd = padCv.height, pd = new PG.Diffuser(padCv), mctx = mask.getContext('2d');
    var pics = ['hill-repair-before', 'hill-repair-after'], which = 0, round = 0, busy = false;
    load(pics[0]).then(function (img) { pd.still(fit(img, PWd, PHd)); });
    load(pics[1]);
    var shape = document.createElement('canvas'); shape.width = PWd; shape.height = PHd; var sctx = shape.getContext('2d');
    var drawing = false, lastP = null, painted = false, BR = 64;
    var bx = PWd * .285, by = PHd * .715; // the keyboard brush, parked over the hillside where the repair changes the most
    function moveBrush(x, y) { bx = Math.max(0, Math.min(PWd, x)); by = Math.max(0, Math.min(PHd, y)); brush.style.left = (bx / PWd * 100) + '%'; brush.style.top = (by / PHd * 100) + '%'; }
    moveBrush(bx, by);
    function pos(e) { var r = mask.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * PWd, y: (e.clientY - r.top) / r.height * PHd }; }
    function shapeStroke(a, b) { sctx.strokeStyle = '#000'; sctx.lineWidth = BR; sctx.lineCap = 'round'; sctx.beginPath(); sctx.moveTo(a.x, a.y); sctx.lineTo(b.x, b.y); sctx.stroke(); }
    function redrawMask() { mctx.clearRect(0, 0, PWd, PHd); mctx.globalAlpha = .5; mctx.drawImage(shape, 0, 0); mctx.globalCompositeOperation = 'source-in'; mctx.fillStyle = '#c8402a'; mctx.fillRect(0, 0, PWd, PHd); mctx.globalCompositeOperation = 'source-over'; mctx.globalAlpha = 1; }
    mask.addEventListener('pointerdown', function (e) {
      if (busy) return;
      e.preventDefault(); drawing = true; lastP = pos(e); pad.classList.add('used');
      try { mask.setPointerCapture(e.pointerId); } catch (err) {}
      shapeStroke(lastP, { x: lastP.x + .1, y: lastP.y }); redrawMask(); painted = true;
      padRead.textContent = 'Painting the mask.';
    });
    mask.addEventListener('pointermove', function (e) {
      var p = pos(e);
      if (e.pointerType === 'mouse') { moveBrush(p.x, p.y); pad.classList.add('show-brush'); }
      if (!drawing) return; shapeStroke(lastP, p); lastP = p; redrawMask();
    });
    mask.addEventListener('pointerleave', function () { if (document.activeElement !== mask) pad.classList.remove('show-brush'); });
    function startRepair() {
      if (!painted) return;
      busy = true; round++;
      var feather = document.createElement('canvas'); feather.width = PWd; feather.height = PHd;
      var fx = feather.getContext('2d'); fx.filter = 'blur(10px)'; fx.drawImage(shape, 0, 0); fx.filter = 'none';
      which = 1 - which;
      padRead.textContent = 'Rendering only what you painted.';
      var fade = 1;
      (function fadeMask() { fade -= .08; mask.style.opacity = Math.max(0, fade); if (fade > 0) requestAnimationFrame(fadeMask); })();
      load(pics[which]).then(function (img) {
        var target = fit(img, PWd, PHd);
        var finish = function () {
          sctx.clearRect(0, 0, PWd, PHd); mctx.clearRect(0, 0, PWd, PHd); mask.style.opacity = 1; painted = false; busy = false;
          padRead.textContent = round === 1 ? 'Repaired. Everything outside the mask stayed exactly where it was.' : 'Repaired again, round ' + round + '. Outside the mask: untouched.';
        };
        pd.run(target, { dur: reduce ? 1 : 1300, mask: feather, renoise: .95 }).then(finish);
      });
    }
    function release() { if (!drawing) return; drawing = false; startRepair(); }
    mask.addEventListener('pointerup', release);
    mask.addEventListener('pointercancel', release);
    // keyboard and button: stamp one spot at the brush, show the mask for a beat, then repair it
    function repairSpot() {
      if (busy) return;
      pad.classList.add('used');
      shapeStroke({ x: bx, y: by }, { x: bx + .1, y: by }); redrawMask(); painted = true;
      padRead.textContent = 'Spot marked. Rendering only that part.';
      setTimeout(startRepair, reduce ? 0 : 450);
    }
    mask.addEventListener('focus', function () { pad.classList.add('show-brush'); padRead.textContent = 'Repair pad. Arrow keys move the brush, Enter or Space repairs the spot under it.'; });
    mask.addEventListener('blur', function () { pad.classList.remove('show-brush'); });
    mask.addEventListener('keydown', function (e) {
      var st = (e.shiftKey ? .02 : .06), dx = 0, dy = 0;
      if (e.key === 'ArrowLeft') dx = -st; else if (e.key === 'ArrowRight') dx = st; else if (e.key === 'ArrowUp') dy = -st; else if (e.key === 'ArrowDown') dy = st;
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); repairSpot(); return; }
      else return;
      e.preventDefault(); moveBrush(bx + dx * PWd, by + dy * PHd);
      if (!busy) padRead.textContent = 'Brush at ' + Math.round(bx / PWd * 100) + ' percent across, ' + Math.round(by / PHd * 100) + ' percent down. Enter repairs here.';
    });
    if (padSpot) padSpot.addEventListener('click', repairSpot);
    if (padReset) padReset.addEventListener('click', function () {
      if (busy) return;
      which = 0; round = 0;
      load(pics[0]).then(function (img) { var t = fit(img, PWd, PHd); if (reduce) pd.still(t); else pd.run(t, { dur: 1200 }); });
      padRead.textContent = 'The picture as it was rendered. The brush is loaded.';
    });
  }
})();
