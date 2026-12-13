/* Images: the light table (slides put their own prompt on the slip; tabs switch the page per model, or lay two
   side by side), the read queue (two lamps at a time, then Check one by one), the edited original (suggestions turn
   words into placeholders, Undo), the pattern tally (bars fill when seen). Demo texts only. Works from file://,
   and without JavaScript every part is a readable still. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (t) { return t.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
  /* @char1 and !key placeholders get their pill */
  var mark = function (t) { return esc(t).replace(/(@char\d|![a-z0-9]+(?:[A-Z][a-zA-Z0-9]*)*)/g, '<span class="ph">$1</span>'); };

  /* ── the light table ── */
  var S = [
    { o: 'masterpiece, best quality, 1girl, solo, long wavy copper hair, freckles, soft smile, green wool coat, belt, cream knit top, navy trousers, brown ankle boots, standing, three-quarter view, plain cream background, gouache illustration',
      k: '@char1 stands in a three-quarter view with a soft smile, in a green wool coat with a belt, a cream knit top, navy trousers and brown ankle boots. Plain cream paper behind her. A painted gouache illustration, shot at eye level.',
      i: 'masterpiece, best quality, 1girl, @char1, solo, soft smile, !ch1Outfit, standing, three-quarter view, plain background, gouache' },
    { o: 'masterpiece, best quality, 1girl, solo, long wavy copper hair, freckles, striped beanie, yellow hooded raincoat, light jeans, red rubber boots, standing, plain cream background, gouache illustration',
      k: '@char1 stands facing us in a striped beanie and a yellow hooded raincoat over light jeans, red rubber boots on her feet. Plain cream paper behind her. A painted gouache illustration.',
      i: 'masterpiece, best quality, 1girl, @char1, solo, !ch1Outfit, standing, facing viewer, plain background, gouache' },
    { o: '1girl, solo, sitting, reading a book, under a lone tree, midday sun, dappled light, grass, painted illustration, gouache',
      k: '@char1 sits in the grass under a lone tree on a green hill, reading a book in the dappled midday light. A soft painted illustration, wide and calm.',
      i: '1girl, @char1, solo, sitting, reading, book, under tree, dappled sunlight, grass, hill, painted, gouache' },
    { o: '1girl, solo, from behind, small in the frame, grassy hill, lone old oak, wide valley, golden late-afternoon light, painted illustration, gouache',
      k: 'Seen from behind and small in the frame, @char1 stands on a grassy hill beside a lone old oak, a wide valley below in golden late-afternoon light. A painted gouache illustration.',
      i: '1girl, @char1, solo, from behind, wide shot, hill, oak tree, valley, golden hour, painted, gouache' },
    { o: 'masterpiece, best quality, 1girl, solo, long wavy copper hair, freckles, pearl earrings, emerald silk blouse, long black satin skirt, silver heels, standing, plain cream background, gouache illustration',
      k: '@char1 stands straight and calm in an emerald silk blouse and a long black satin skirt, pearl earrings, silver heels. Plain cream paper behind her. A painted gouache illustration.',
      i: 'masterpiece, best quality, 1girl, @char1, solo, !ch1Outfit, pearl earrings, standing, plain background, gouache' },
    { o: 'no humans, old town street, night, wet cobblestones, street lamps, photograph',
      k: 'An old town street at night, wet cobblestones shining under the street lamps, nobody about. A photograph.',
      i: 'no humans, scenery, street, night, cobblestones, wet, street lamp, photorealistic' }
  ];
  var table = $('.table');
  if (table) {
    var slides = $$('.slide', table), tabs = $$('.tab', table), slip = $('.slip', table), n = $('.t-n', table);
    var at = 0, page = 'o';
    var turn = function () { if (reduce) return; slip.classList.remove('turn'); void slip.offsetWidth; slip.classList.add('turn'); };
    var show = function (i) {
      at = (i + S.length) % S.length;
      slides.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === at)); });
      ['o', 'k', 'i'].forEach(function (f) { var p = $('[data-f="' + f + '"]', slip); if (p) p.innerHTML = mark(S[at][f]); });
      if (n) n.textContent = String(at + 1);
      turn();
    };
    var setPage = function (p) {
      page = p; slip.setAttribute('data-show', p);
      tabs.forEach(function (t) { t.setAttribute('aria-pressed', String(t.getAttribute('data-p') === p)); });
      turn();
    };
    slip.setAttribute('data-show', 'o');
    slides.forEach(function (b, j) { b.addEventListener('click', function () { show(j); }); });
    tabs.forEach(function (t) { t.addEventListener('click', function () { setPage(t.getAttribute('data-p')); }); });
    var pv = $('.t-prev', table), nx = $('.t-next', table);
    if (pv) pv.addEventListener('click', function () { show(at - 1); });
    if (nx) nx.addEventListener('click', function () { show(at + 1); });
    table.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') { show(at + 1); slides[at].focus(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(at - 1); slides[at].focus(); e.preventDefault(); }
    });
  }

  /* ── the read queue ── */
  var feeder = $('.feeder');
  if (feeder) {
    var mags = $$('.mag', feeder), line = $('.q-line', feeder);
    var readK = $('.q-read', feeder), checkK = $('.q-check', feeder), saveK = $('.q-save', feeder), skipK = $('.q-skip', feeder);
    var read = 0, saved = 0, cur = -1, timers = [];
    var say = function (t) { line.innerHTML = t; };
    var count = function () { var skipped = $$('.mag.skipped', feeder).length; return read + ' read · ' + (read - saved - skipped) + ' to check · ' + saved + ' saved'; };
    var reset = function () {
      timers.forEach(clearTimeout); timers = []; read = 0; saved = 0; cur = -1;
      mags.forEach(function (m) { m.className = 'mag'; });
      readK.disabled = false; checkK.disabled = true; saveK.disabled = true; skipK.disabled = true;
      checkK.textContent = 'Check';
    };
    var after = function (ms, f) { timers.push(setTimeout(f, reduce ? 0 : ms)); };
    readK.addEventListener('click', function () {
      reset(); readK.disabled = true;
      say('<span class="q-c">Reading</span> · two at a time · nothing saved');
      /* two lamps at a time: 0+1, then 2+3 */
      [[0, 1], [2, 3]].forEach(function (pair, k) {
        after(150 + k * 1500, function () { pair.forEach(function (j) { mags[j].classList.add('reading'); }); });
        after(1450 + k * 1500, function () {
          pair.forEach(function (j) { mags[j].classList.remove('reading'); mags[j].classList.add('read'); read++; });
          say('<span class="q-c">Read queue</span> ' + count());
          if (read === mags.length) { checkK.disabled = false; checkK.textContent = 'Check ' + read; readK.disabled = false; readK.textContent = 'Read 4 again'; }
        });
      });
    });
    var open = function (j) {
      mags.forEach(function (m) { m.classList.remove('on'); });
      cur = j;
      if (j < 0) { saveK.disabled = true; skipK.disabled = true; say('<span class="q-c">Read queue</span> ' + count() + ' · all checked'); checkK.disabled = true; checkK.textContent = 'Check'; return; }
      mags[j].classList.add('on'); saveK.disabled = false; skipK.disabled = false;
      say('<span class="q-c">Checking ' + (j + 1) + ' of ' + mags.length + '</span> · change what needs changing, then Save or Discard');
    };
    var nextOpen = function () { for (var j = cur + 1; j < mags.length; j++) { if (!/saved|skipped/.test(mags[j].className)) return j; } return -1; };
    checkK.addEventListener('click', function () { cur = -1; open(nextOpen()); });
    saveK.addEventListener('click', function () { if (cur < 0) return; mags[cur].classList.add('saved'); saved++; open(nextOpen()); });
    skipK.addEventListener('click', function () { if (cur < 0) return; mags[cur].classList.add('skipped'); open(nextOpen()); });
  }

  /* ── the edited original ── */
  var ed = $('.ed');
  if (ed) {
    var KEYS = ['!ch1Hair', '!ch1Eyes', '!ch1Accessories', '!ch1OutfitColour'];
    var words = $$('.sw', ed), rows = $$('.sugg li', ed), undo = $('.ed-undo', ed), all = $('.ed-all', ed), stack = [];
    var orig = words.map(function (w) { return w.textContent; });
    var apply = function (list) {
      stack.push(list);
      list.forEach(function (i) { words[i].textContent = KEYS[i]; words[i].classList.add('ph'); rows[i].classList.add('done'); $('.tk', rows[i]).disabled = true; });
      undo.disabled = false; all.disabled = rows.every(function (r) { return r.classList.contains('done'); });
    };
    $$('.ed-r', ed).forEach(function (b) { b.addEventListener('click', function () { apply([+b.getAttribute('data-w')]); }); });
    all.addEventListener('click', function () { apply(words.map(function (_, i) { return i; }).filter(function (i) { return !rows[i].classList.contains('done'); })); });
    undo.addEventListener('click', function () {
      var last = stack.pop(); if (!last) return;
      last.forEach(function (i) { words[i].textContent = orig[i]; words[i].classList.remove('ph'); rows[i].classList.remove('done'); $('.tk', rows[i]).disabled = false; });
      undo.disabled = !stack.length; all.disabled = false;
    });
  }

  /* ── the tally fills when it comes into view ── */
  var tally = $('.tally');
  if (tally) {
    if (reduce || !('IntersectionObserver' in window)) tally.classList.add('lit');
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { tally.classList.add('lit'); io.disconnect(); } }); }, { threshold: .4 });
      io.observe(tally);
    }
  }
})();
