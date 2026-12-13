/* Library: drawer tiles open a viewing panel of pictures; Check prints a ticket; the dial runs the Update steps only
   while it is turned (drag it round, or click it for one turn); Stop ends at the next picture. The search
   drawer ranks the site's own generated pictures by what they show; a chute drops references in. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* the library on this page: pictures made for the website with AI image models (assets/img/CREDITS.md),
     each with the tags a tagger would give it and what it is about */
  var PICS = {
    'hill-painted-a': { tags: 'scenery, hill, tree, autumn, sunset, 1girl, red hair, green coat', f: 'dusk tree hill person green birds autumn' },
    'hill-painted-b': { tags: 'scenery, hill, tree, dusk, stars, 1girl, red hair, green coat', f: 'dusk night tree hill person green' },
    'hill-painted-c': { tags: 'scenery, fog, path, tree, morning, 1girl, red hair', f: 'dawn tree hill person green walking' },
    'hill-painted-d': { tags: 'scenery, tree, summer, sky, 1girl, reading, book', f: 'day tree hill person green reading' },
    'hill-painted-e': { tags: 'scenery, tree, autumn, wind, 1girl, red hair', f: 'day tree hill person green autumn' },
    'hill-painted-f': { tags: 'scenery, overcast, gate, puddle, tree, 1girl', f: 'day tree hill person green rain' },
    'hill-anima-a': { tags: 'anime, scenery, tree, sunset, 1girl, red hair', f: 'dusk tree hill person green' },
    'hill-illu-b': { tags: 'anime, scenery, tree, dusk, stars, 1girl, red hair', f: 'dusk night tree hill person green' },
    'hill-flux-a': { tags: 'photo, scenery, tree, golden hour, 1girl, red hair', f: 'dusk tree hill person green' },
    'hill-flux-b': { tags: 'photo, scenery, dusk, fog, tree, 1girl', f: 'dusk night tree hill person green' },
    'cast-medium': { tags: '2girls, laughing, red hair, black hair, hill', f: 'dusk person green yellow two' },
    'cast-wide': { tags: '2girls, tree, hill, conversation, full body', f: 'dusk tree hill person green yellow two' },
    'cast-verywide': { tags: 'scenery, valley, sunset, 2girls, tiny', f: 'dusk tree hill person two' },
    'iris-outfit-rain': { tags: '1girl, red hair, yellow raincoat, beanie, rain boots', f: 'person yellow rain' },
    'iris-outfit-snow': { tags: '1girl, red hair, sweater, plaid skirt, boots', f: 'person snow winter' },
    'ref-cottage': { tags: 'photo, cottage, dusk, autumn, trees', f: 'dusk house tree autumn' },
    'ref-meadow': { tags: 'photo, flowers, poppies, meadow, hill', f: 'day flowers hill' },
    'ref-street': { tags: 'photo, street, night, rain, lantern', f: 'night rain city' },
    'ref-cliffs': { tags: 'photo, sea, cliffs, dawn, mist', f: 'dawn sea' },
    'ref-nook': { tags: 'photo, interior, armchair, window, books', f: 'day reading house' },
    'ref-mannequin': { tags: 'photo, mannequin, pose, studio', f: 'pose' }
  };
  function picture(name) { var p = PICS[name]; return { name: name, tags: p.tags.split(', '), f: p.f.split(' ') }; }
  function cardEl(p) {
    var d = document.createElement('div'); d.className = 'icard';
    var im = document.createElement('img'); im.src = 'assets/img/' + p.name + '.webp'; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    var t = document.createElement('p'); t.className = 'tg'; t.textContent = p.tags.join(', ');
    d.appendChild(im); d.appendChild(t); d._p = p; return d;
  }

  /* ── drawers ── */
  var SETS = { 'tray-self': ['hill-painted-a', 'hill-painted-b', 'hill-painted-c', 'hill-painted-d', 'hill-painted-e', 'hill-painted-f'], 'tray-ref': ['ref-cliffs', 'ref-nook', 'ref-mannequin', 'ref-cottage', 'ref-meadow', 'ref-street'] };
  $$('.drawer').forEach(function (dr) {
    var tray = document.getElementById(dr.getAttribute('aria-controls')), filled = false;
    dr.addEventListener('click', function () {
      var open = dr.getAttribute('aria-expanded') !== 'true';
      $$('.drawer').forEach(function (o) { if (o !== dr && o.getAttribute('aria-expanded') === 'true') { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).classList.remove('open'); } });
      if (open && !filled) {
        filled = true;
        var box = $('.cards', tray);
        SETS[tray.id].forEach(function (n, i) { var c = cardEl(picture(n)); c.style.transitionDelay = (reduce ? 0 : 120 + i * 70) + 'ms'; box.appendChild(c); });
      }
      dr.setAttribute('aria-expanded', open ? 'true' : 'false');
      requestAnimationFrame(function () { tray.classList.toggle('open', open); });
    });
  });

  /* ── Check and the crank ── */
  var ticket = $('.ticket'), steps = $$('.step'), stopK = $('.stop-k'), crankB = $('.crank-b'), wheel = $('.wheel');
  function print(html) { ticket.innerHTML = html; ticket.classList.remove('print'); void ticket.offsetWidth; if (!reduce) ticket.classList.add('print'); }
  var STEP_N = [12, 12, 34, 34, 20], STEP_W = ['indexed', 'thumbnails', 'tagged', 'in the meaning index', 'described'];
  steps.forEach(function (s, i) { var c = document.createElement('span'); c.className = 'cnt'; s.appendChild(c); });
  var prog = 0, rot = 0, turning = false, stopped = false, idle = 0;
  var TOTAL = STEP_N.reduce(function (a, b) { return a + b; }, 0);
  function show() {
    var left = prog, cur = -1;
    steps.forEach(function (s, i) {
      var done = Math.min(STEP_N[i], Math.max(0, Math.floor(left)));
      left -= STEP_N[i];
      s.classList.toggle('done', done >= STEP_N[i]);
      s.classList.toggle('run', done < STEP_N[i] && (done > 0 || (cur < 0 && prog > 0 && i === firstOpen())));
      if (done < STEP_N[i] && cur < 0) cur = i;
      $('.cnt', s).textContent = done ? done + '/' + STEP_N[i] : '';
    });
    return cur;
  }
  function firstOpen() { var l = prog; for (var i = 0; i < STEP_N.length; i++) { if (l < STEP_N[i]) return i; l -= STEP_N[i]; } return -1; }
  function advance(amount) {
    if (prog >= TOTAL) return;
    stopped = false;
    prog = Math.min(TOTAL, prog + amount);
    var cur = show();
    stopK.disabled = prog >= TOTAL;
    if (prog >= TOTAL) { print('<b>Update</b> done: 12 new pictures indexed, 34 tagged, 20 described. Your wrist will recover.'); return; }
    var i = firstOpen(), into = prog - STEP_N.slice(0, i).reduce(function (a, b) { return a + b; }, 0);
    print('<b>Update</b> · ' + STEP_W[i] + ': ' + Math.floor(into) + ' of ' + STEP_N[i] + '. It only moves while you turn it.');
  }
  $('.check-k').addEventListener('click', function () {
    if (prog >= TOTAL) print('<b>Check</b>: nothing new, nothing missing. Written: nothing.');
    else print('<b>Check</b>: 12 new pictures · 34 without tags · 20 without a description. Written: nothing.');
  });
  if (stopK) stopK.addEventListener('click', function () {
    stopped = true; stopK.disabled = true; idle = 0;
    print('<b>Stopped</b> at the next picture. What is done stays done; Update picks up from there.');
  });
  if (crankB && wheel) {
    var dragging = false, lastA = 0, moved = 0;
    function ang(e) { var r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
    crankB.addEventListener("pointerdown", function (e) { dragging = true; stopped = false; moved = 0; lastA = ang(e); try { crankB.setPointerCapture(e.pointerId); } catch (err) {} });
    crankB.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var a = ang(e), d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = a;
      moved += Math.abs(d);
      if (d > 0) { rot += d; wheel.style.setProperty('--rot', rot + 'deg'); if (!stopped) advance(d / 30); }
    });
    function up() { dragging = false; }
    crankB.addEventListener('pointerup', up); crankB.addEventListener('pointercancel', up);
    crankB.addEventListener('click', function () { // a click (or Enter / Space): one full turn
      if (moved > 12) { moved = 0; return; }
      if (prog >= TOTAL) { prog = 0; show(); }
      stopped = false;
      var start = rot, t0 = performance.now(), from = prog;
      (function spin() {
        var t = Math.min(1, (performance.now() - t0) / (reduce ? 1 : 900)), e = 1 - Math.pow(1 - t, 2);
        rot = start + 360 * e; wheel.style.setProperty('--rot', rot + 'deg');
        if (!stopped) { prog = from; advance(12 * e); }
        if (t < 1 && !stopped) requestAnimationFrame(spin);
      })();
    });
  }
  show();

  /* ── search by meaning ── */
  var LIB = ['hill-painted-a', 'hill-painted-b', 'ref-cottage', 'hill-painted-c', 'hill-painted-d', 'cast-wide', 'hill-anima-a', 'iris-outfit-rain', 'ref-meadow', 'hill-flux-b', 'hill-painted-e', 'ref-street', 'cast-medium', 'hill-illu-b', 'hill-painted-f', 'iris-outfit-snow', 'hill-flux-a', 'cast-verywide'].map(picture);
  var wideBox = $('#findcards'), q = $('#q'), qRead = $('.q-read');
  var SYN = {
    night: ['night', 'dark', 'moon', 'moonlit', 'stars', 'starry', 'midnight'], dusk: ['dusk', 'evening', 'sunset', 'twilight', 'golden'],
    dawn: ['dawn', 'morning', 'sunrise', 'early'], day: ['day', 'sunny', 'noon', 'bright', 'daylight', 'sun'],
    tree: ['tree', 'trees', 'oak'], house: ['house', 'cottage', 'cabin', 'home', 'hut'], flowers: ['flower', 'flowers', 'meadow', 'blossom', 'blossoms', 'bloom', 'spring'],
    green: ['green'], blue: ['blue'], yellow: ['yellow', 'gold', 'ochre', 'mustard'], purple: ['purple', 'violet', 'lilac'],
    person: ['someone', 'somebody', 'woman', 'girl', 'person', 'figure', 'her', 'lady', 'redhead', 'red'], birds: ['bird', 'birds', 'flock'],
    hill: ['hill', 'hills', 'landscape', 'valley', 'mountain', 'mountains', 'scenery'], reading: ['read', 'reading', 'book', 'books'],
    rain: ['rain', 'rainy', 'wet', 'raincoat', 'puddle', 'puddles'], snow: ['snow', 'winter', 'cold', 'sweater'], city: ['street', 'city', 'town', 'lantern'],
    two: ['two', 'friends', 'together', 'both', 'pair'], autumn: ['autumn', 'fall', 'leaves'], sea: ['sea', 'coast', 'cliffs', 'ocean'], pose: ['pose', 'mannequin']
  };
  function features(p) { var f = {}; p.f.forEach(function (k) { f[k] = 1; }); return f; }
  var cards = LIB.map(function (p) { var c = cardEl(p); c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-label', 'Find pictures like this: ' + p.tags.join(', ')); c._f = features(p); wideBox.appendChild(c); return c; });
  function query(text) {
    var words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean), want = {};
    words.forEach(function (w) { for (var k in SYN) if (SYN[k].indexOf(w) >= 0) want[k] = 1; });
    var keys = Object.keys(want);
    cards.forEach(function (c) { c.classList.remove('pick'); });
    if (!text.trim()) { wideBox.classList.remove('searching'); cards.forEach(function (c) { c.classList.remove('hit'); }); qRead.textContent = 'Click a card to find pictures like it.'; return; }
    if (!keys.length) { wideBox.classList.add('searching'); cards.forEach(function (c) { c.classList.remove('hit'); }); qRead.textContent = 'Nothing in this little drawer means that. The real index knows far more words than this one.'; return; }
    var best = 0, scores = cards.map(function (c) { var s = 0; keys.forEach(function (k) { if (c._f[k]) s++; }); best = Math.max(best, s); return s; });
    var hits = 0;
    cards.forEach(function (c, i) { var h = best > 0 && scores[i] === best; c.classList.toggle('hit', h); if (h) hits++; });
    wideBox.classList.add('searching');
    qRead.textContent = hits ? hits + (hits === 1 ? ' picture rises' : ' pictures rise') + ' to the top of the drawer.' : 'Nothing fits yet.';
  }
  if (q) {
    var tq = 0;
    q.addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(function () { query(q.value); }, 120); });
    $$('.q-s').forEach(function (b) { b.addEventListener('click', function () { q.value = b.textContent; query(q.value); }); });
  }
  function like(c0) {
    if (q) q.value = '';
    var f0 = c0._f, best = 0;
    var sc = cards.map(function (c) { if (c === c0) return -1; var s = 0; for (var k in f0) if (c._f[k]) s++; for (var k2 in c._f) if (!f0[k2]) s -= .5; best = Math.max(best, s); return s; });
    cards.forEach(function (c, i) { c.classList.toggle('hit', c === c0 || sc[i] >= best - .5); c.classList.toggle('pick', c === c0); });
    wideBox.classList.add('searching');
    qRead.textContent = 'Pictures that look like the one you picked: the same light, the same things in them.';
  }
  cards.forEach(function (c) {
    c.addEventListener('click', function () { like(c); });
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); like(c); } });
  });

  /* ── the chute ── */
  var slot = $('.slot'), binCards = $('.bin-cards'), drops = 0, chuteTimer = 0, landed = [];
  var CHUTE = ['ref-mannequin', 'ref-cliffs', 'ref-nook', 'ref-street', 'ref-meadow', 'ref-cottage'];
  function dropOne() {
    var dup = drops > 1 && drops % 3 === 2, p = dup ? landed[landed.length - 1] : picture(CHUTE[drops % CHUTE.length]);
    drops++;
    var f = document.createElement('div'); f.className = 'fly';
    var im = document.createElement('img'); im.src = 'assets/img/' + p.name + '.webp'; im.alt = ''; f.appendChild(im);
    if (dup) { var s = document.createElement('span'); s.className = 'dup'; s.textContent = 'Already here'; f.appendChild(s); }
    slot.appendChild(f);
    void f.offsetWidth; f.classList.add(dup ? 'bounce' : 'drop');
    setTimeout(function () {
      f.remove();
      if (dup) return;
      landed.push(p);
      var c = cardEl(p); c.style.setProperty('--r', ((Math.random() - .5) * 8).toFixed(1) + 'deg');
      binCards.appendChild(c);
      while (binCards.children.length > 4) binCards.removeChild(binCards.firstChild);
    }, dup ? 1800 : 1300);
  }
  if (slot && binCards) {
    // two are already in, before anyone looks
    [0, 1].forEach(function () { var p = picture(CHUTE[drops % CHUTE.length]); drops++; landed.push(p); var c = cardEl(p); c.style.setProperty('--r', ((Math.random() - .5) * 8).toFixed(1) + 'deg'); binCards.appendChild(c); });
    if (!reduce && window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        clearInterval(chuteTimer);
        if (es[0].isIntersecting) { dropOne(); chuteTimer = setInterval(dropOne, 2600); }
      }, { threshold: .35 }).observe($('.chute-box'));
    }
  }
})();
