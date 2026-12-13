/* Prompt Builder: the camera (model presets retype the prompt tape; Draft develops the picture from noise
   at draft size; Prod keeps the seed and refines the same picture at full size), four lanes on one seed,
   the AI check over a contact strip, the split-flap stage board. The pictures were made for the site with
   AI image models (assets/img/CREDITS.md); the Diffuser in picgen.js animates noise into them. */
(function () {
  'use strict';
  if (!window.PicGen) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PG = window.PicGen;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function rnd6() { return 100000 + Math.floor(Math.random() * 899999); }
  function pad6(n) { return ('000000' + n).slice(-6); }
  function whenSeen(el, fn, ratio) {
    if (!window.IntersectionObserver) { fn(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: ratio || .3 });
    io.observe(el);
  }


  /* ── the pictures: one per model and seed, loaded once ── */
  var FILE = { krea: 'hill-painted', anima: 'hill-anima', illu: 'hill-illu', flux: 'hill-flux' };
  var SEEDS = { a: 48213, b: 731905 };
  var cache = {};
  function load(name) {
    if (!cache[name]) cache[name] = new Promise(function (res) { var i = new Image(); i.decoding = 'async'; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = 'assets/img/' + name + '.webp'; });
    return cache[name];
  }
  function shot(img, W, H) { // the picture fitted to W x H (cover), as a canvas the Diffuser can use
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    if (!img) return c;
    var x = c.getContext('2d'), s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    x.imageSmoothingQuality = 'high'; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return c;
  }

  /* ── the camera ── */
  var PROMPTS = {
    krea: ['Krea 2 reads sentences', 'Painted illustration. A wide shot: on a grassy hill beside a lone tree stands Iris, a young woman with long red hair in a green coat, looking out over the valley under a wide sky.'],
    anima: ['Anima reads plain language first', 'A wide shot of Iris, a young woman with long red hair and a green coat, standing on a hill next to a lone tree and looking into the distance. Rolling hills, open sky.'],
    illu: ['Illustrious reads tags', '1girl, solo, long hair, red hair, green coat, standing, hill, grass, tree, sky, scenery, wide shot'],
    flux: ['FLUX.1 dev reads a description', 'A young woman with long red hair in a green coat stands on a grassy hill beside a single tree, seen from a distance, the hills fading into soft light behind her.']
  };
  var NAMES = { krea: 'Krea 2', anima: 'Anima', illu: 'Illustrious', flux: 'FLUX.1 dev' };
  var cv = $('.glass-cv'), presets = $$('.preset'), draftBtn = $('.fkey.draft'), prodBtn = $('.fkey.prod');
  var roMode = $('.ro-mode'), roRest = $('.ro-rest'), prog = $('.prog'), seedRead = $('.seed-read');
  var tapeModel = $('.tape-model'), tapeText = $('.tape-text');
  var style = 'krea', key = 'a', drafted = false, prodded = false, cam = cv ? new PG.Diffuser(cv) : null;
  var DW = 300, DH = 200, PW = 1200, PH = 800;

  var wheels = $$('.wheels i').map(function (i) {
    var b = document.createElement('b');
    for (var d = 0; d < 10; d++) { var s = document.createElement('span'); s.textContent = d; b.appendChild(s); }
    i.appendChild(b); return b;
  });
  function showSeed() {
    var str = pad6(SEEDS[key]);
    wheels.forEach(function (b, k) { b.style.transform = 'translateY(' + (-Number(str[k]) * 10) + '%)'; });
    if (seedRead) seedRead.textContent = str;
  }
  function read(mode, rest) { roMode.textContent = mode; roRest.textContent = rest; }
  function progress(p) { if (prog) prog.style.setProperty('--p', p.toFixed(3)); }
  var typing = 0;
  function typeTape(st) {
    var t = PROMPTS[st]; tapeModel.textContent = t[0];
    clearInterval(typing);
    if (reduce) { tapeText.textContent = t[1]; return; }
    var i = 0, txt = t[1];
    tapeText.innerHTML = '<span class="caret"></span>';
    typing = setInterval(function () {
      i = Math.min(txt.length, i + 2);
      tapeText.innerHTML = '';
      tapeText.appendChild(document.createTextNode(txt.slice(0, i)));
      var c = document.createElement('span'); c.className = 'caret'; tapeText.appendChild(c);
      if (i >= txt.length) { clearInterval(typing); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1400); }
    }, 16);
  }
  function setBusy(btn, on) { [draftBtn, prodBtn].forEach(function (b) { b.classList.remove('busy'); }); if (on && btn) btn.classList.add('busy'); }
  function seedLine() { return NAMES[style] + ' · seed ' + pad6(SEEDS[key]); }
  function draft(newSeed) {
    if (!cam) return;
    if (newSeed) key = key === 'a' ? 'b' : 'a';
    showSeed();
    drafted = false; prodded = false; prodBtn.disabled = true;
    read('Draft', seedLine() + ' · rendering');
    setBusy(draftBtn, true);
    var myStyle = style, myKey = key;
    load(FILE[style] + '-' + key).then(function (img) {
      if (myStyle !== style || myKey !== key) return;
      cam.size(DW, DH);
      var target = shot(img, DW, DH);
      if (reduce) { cam.still(target); done(); return; }
      cam.run(target, { dur: 1500, onStep: progress }).then(function (ok) { if (ok) done(); });
    });
    function done() {
      setBusy(null); progress(1);
      drafted = true; prodBtn.disabled = false;
      read('Draft', seedLine() + ' · like it? Prod');
    }
  }
  function prod() {
    if (!cam || !drafted || prodded) return;
    var snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0);
    read('Prod', 'same seed ' + pad6(SEEDS[key]) + ' · hi-res and the later steps');
    setBusy(prodBtn, true); prodBtn.disabled = true;
    load(FILE[style] + '-' + key).then(function (img) {
      cam.size(PW, PH);
      cam.ctx.drawImage(snap, 0, 0, PW, PH);
      var target = shot(img, PW, PH);
      if (reduce) { cam.still(target); fin(); return; }
      cam.run(target, { from: snap, dur: 1800, renoise: .22, onStep: progress }).then(function (ok) { if (ok) fin(); });
    });
    function fin() { setBusy(null); progress(1); prodded = true; read('Prod', seedLine() + ' · finished'); }
  }
  if (cam) {
    draftBtn.addEventListener('click', function () { draft(true); });
    prodBtn.addEventListener('click', prod);
    presets.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.style === style) return;
        style = b.dataset.style;
        presets.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        typeTape(style);
        draft(false); // same seed, another model
      });
    });
    showSeed();
    if (reduce) {
      load(FILE.krea + '-a').then(function (img) { cam.size(PW, PH); cam.still(shot(img, PW, PH)); drafted = true; prodded = true; read('Prod', seedLine() + ' · finished'); progress(1); });
    } else {
      cam.size(DW, DH); cam.ctx.fillStyle = '#24211c'; cam.ctx.fillRect(0, 0, DW, DH);
      whenSeen(cv, function () { setTimeout(function () { draft(false); }, 300); }, .4);
    }
  }

  /* ── four lanes, one seed ── */
  var laneCvs = $$('.lane canvas'), lanes = laneCvs.map(function (c) { return new PG.Diffuser(c); });
  var LSTYLE = ['krea', 'anima', 'illu', 'flux'];
  $$('.lane-prompt').forEach(function (el, i) { if (PROMPTS[LSTYLE[i]]) el.textContent = PROMPTS[LSTYLE[i]][1]; }); // one source: the camera's own lines
  var laneKey = 'b', laneN = $('.lane-seed-n');
  function runLanes() {
    if (laneN) laneN.textContent = pad6(SEEDS[laneKey]);
    lanes.forEach(function (d, i) {
      load(FILE[LSTYLE[i]] + '-' + laneKey).then(function (img) {
        var t = shot(img, d.cv.width, d.cv.height);
        if (reduce) { d.still(t); return; }
        setTimeout(function () { d.run(t, { dur: 1700 + i * 120 }); }, i * 220);
      });
    });
  }
  if (lanes.length) {
    lanes.forEach(function (d) { d.ctx.fillStyle = '#22201b'; d.ctx.fillRect(0, 0, d.cv.width, d.cv.height); });
    whenSeen($('.lanes'), runLanes, .35);
    var again = $('.lane-again');
    if (again) again.addEventListener('click', function () { laneKey = laneKey === 'a' ? 'b' : 'a'; runLanes(); });
  }

  /* ── AI check over a contact strip ── */
  var frames = $$('.frame'), loupe = $('.loupe'), checkRead = $('.check-read');
  var FIRST = ['hill-painted-a', 'hill-painted-c-bluecoat', 'hill-painted-b', 'hill-painted-f-notree', 'hill-painted-d'];
  var AGAIN = { 1: 'hill-painted-e', 3: 'hill-painted-c' };
  var WHY = { 1: 'the coat came out blue; the job asked for green', 3: 'the lone tree is missing; it is on the list' };
  var checking = false;
  function drawFrame(i, name, run) {
    var c = frames[i].querySelector('canvas'), d = c._d || (c._d = new PG.Diffuser(c));
    return load(name).then(function (img) { var t = shot(img, c.width, c.height); if (run && !reduce) return d.run(t, { dur: 1500 }); d.still(t); });
  }
  function playCheck() {
    if (checking || !frames.length) return;
    checking = true;
    frames.forEach(function (f, i) { f.classList.remove('ok', 'no', 'under'); drawFrame(i, FIRST[i]); });
    if (reduce) {
      frames.forEach(function (f, i) { drawFrame(i, AGAIN[i] || FIRST[i]); f.classList.add('ok'); });
      checkRead.textContent = 'Two misses were rendered again on new seeds: a coat that came out blue, and a tree that went missing. Both first tries were kept.';
      checking = false; return;
    }
    var visible = frames.filter(function (f) { return f.offsetParent; });
    var i = 0;
    loupe.classList.add('on');
    (function next() {
      if (i >= visible.length) { loupe.classList.remove('on'); visible.forEach(function (f) { f.classList.remove('under'); }); redo(); return; }
      var f = visible[i], fr = f.getBoundingClientRect(), cr = loupe.parentNode.getBoundingClientRect();
      loupe.style.setProperty('--lx', (fr.left - cr.left + fr.width / 2 - loupe.offsetWidth / 2) + 'px');
      visible.forEach(function (x) { x.classList.toggle('under', x === f); });
      var idx = frames.indexOf(f), miss = WHY[idx];
      setTimeout(function () {
        f.classList.add(miss ? 'no' : 'ok');
        checkRead.textContent = 'Picture ' + (idx + 1) + ': ' + (miss ? miss + '. A miss.' : 'everything on the list is there.');
        i++; setTimeout(next, miss ? 1300 : 700);
      }, 650);
    })();
    function redo() {
      var misses = visible.filter(function (f) { return f.classList.contains('no'); });
      if (!misses.length) { checking = false; return; }
      checkRead.textContent = 'Rendering the misses again, each on a new seed. The first tries stay, with the verdict on them.';
      misses.forEach(function (f, k) {
        var idx = frames.indexOf(f);
        setTimeout(function () {
          f.classList.remove('no');
          drawFrame(idx, AGAIN[idx], true).then(function () {
            f.classList.add('ok');
            if (k === misses.length - 1) { checkRead.textContent = 'Both pass now. It has opinions, but only about the pictures you asked about.'; checking = false; }
          });
        }, 400 + k * 500);
      });
    }
  }
  if (frames.length) {
    frames.forEach(function (f, i) { drawFrame(i, FIRST[i]); });
    if (window.IntersectionObserver) {
      var seen = false;
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !seen) { seen = true; playCheck(); }
        else if (!es[0].isIntersecting && !checking) { seen = false; }
      }, { threshold: .55 }).observe($('.contact'));
    } else playCheck();
  }

  /* ── the stage rail: a split-flap board that clatters into place ── */
  var flaps = $$('.flap');
  var CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  flaps.forEach(function (f) {
    var t = (f.dataset.t + '       ').slice(0, 7); f.textContent = '';
    t.split('').forEach(function (c) { var b = document.createElement('b'); b.textContent = c === ' ' ? '\u00a0' : c; b.dataset.c = c; f.appendChild(b); });
  });
  function clatter() {
    flaps.forEach(function (f, r) {
      $$('b', f).forEach(function (b, k) {
        var goal = b.dataset.c, n = 4 + k + r * 2, i = 0;
        if (reduce) return;
        (function roll() {
          if (i++ >= n) { b.textContent = goal === ' ' ? '\u00a0' : goal; b.classList.remove('tick'); return; }
          b.textContent = CH[Math.floor(Math.random() * CH.length)];
          b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
          setTimeout(roll, 60);
        })();
      });
    });
  }
  var board = $('.board');
  if (board && window.IntersectionObserver && !reduce) new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); clatter(); } }, { threshold: .4 }).observe(board);
})();
