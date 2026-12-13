/* Jobs: fire a card, watch the footer, open Activity; New setup's tiles and base models; the Recent trail's
   hover card; the render queue's Cancel and Stop. Everything here is a demo with invented jobs. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function secs(ms) { var s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min'; }

  /* ── the rack and the footer ── */
  var rack = $('.rack'), act = $('.act'), seg = $('.act-seg'), segText = $('.act-text');
  var running = [], unseen = null, open = false;
  var tilesUl = $('.ap-tiles'), runUl = $('.ap-running'), tabWords = $('[data-tab-words]');

  function footer() {
    if (!act) return;
    act.classList.toggle('running', running.length > 0);
    act.classList.toggle('done', !running.length && !!unseen);
    if (running.length) {
      var newest = running[running.length - 1];
      segText.textContent = running.length + ' running · ' + newest.title + ' · ' + secs(Date.now() - newest.t0);
    } else if (unseen) segText.textContent = 'Done · 1 picture · ' + unseen.title + ' · ' + secs(Date.now() - unseen.t1) + ' ago';
    else segText.textContent = 'Nothing running';
    rack.classList.toggle('busy', running.length > 0);
    if (tabWords) tabWords.textContent = running.length ? running.length + ' running' : (unseen ? '1 new' : 'Nothing running');
    if (runUl) {
      runUl.innerHTML = '';
      if (!running.length) runUl.innerHTML = '<li class="ap-empty">Nothing rendering.</li>';
      running.forEach(function (r) {
        var li = document.createElement('li');
        li.innerHTML = '<b></b><span></span><span class="m"></span>';
        li.children[0].textContent = r.name; li.children[1].textContent = r.title;
        li.children[2].textContent = 'This computer · ' + secs(Date.now() - r.t0);
        runUl.appendChild(li);
      });
    }
  }
  setInterval(function () { if (running.length || unseen) footer(); }, 1000);

  $$('.jcard').forEach(function (card) {
    var btn = $('.rk', card), bar = $('.bar i', card), state = $('.jc-state', card), win = $('.jc-win', card);
    var name = $('.jc-t', card).textContent, title = card.getAttribute('data-title'), ms = +card.getAttribute('data-ms') || 5000;
    var img = $('img', card);
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (card.classList.contains('running')) return;
      var job = { name: name, title: title, t0: Date.now() };
      running.push(job); card.classList.add('running'); state.textContent = 'Rendering'; footer();
      var t0 = performance.now();
      (function tick() {
        var t = Math.min(1, (performance.now() - t0) / ms);
        bar.style.width = (t * 100) + '%';
        if (!reduce) { win.style.setProperty('--blur', (10 * (1 - t)).toFixed(2) + 'px'); win.style.setProperty('--noise', (0.85 * (1 - t)).toFixed(2)); }
        if (t < 1) return requestAnimationFrame(tick);
        card.classList.remove('running'); state.textContent = ''; bar.style.width = '0';
        running.splice(running.indexOf(job), 1);
        unseen = { title: title, t1: Date.now() };
        if (tilesUl) {
          var li = document.createElement('li'); li.className = 'ap-tile';
          li.innerHTML = '<span class="ap-pic"><img alt="" /></span><b><span class="nw">New</span></b><span>just now</span>';
          $('img', li).src = img.getAttribute('src');
          li.children[1].appendChild(document.createTextNode('1 picture · ' + title));
          li.children[2].textContent = title.split(' — ')[0] + ' · 0 minutes ago';
          tilesUl.insertBefore(li, tilesUl.firstChild);
        }
        if (open) unseen = null; // the panel is open: she is looking
        footer();
      })();
    });
  });

  if (seg) seg.addEventListener('click', function () {
    open = !open; act.classList.toggle('open', open); seg.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) unseen = null; // opening is looking
    footer();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) seg.click(); });
  $$('.ap-tab').forEach(function (t, i, all) {
    t.addEventListener('click', function () { all.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); x.tabIndex = x === t ? 0 : -1; }); });
  });

  /* ── New setup ── */
  var tiles = $$('.setup .tile'), bm = $('.bm'), plate = $('.stamp-plate'), fxr = $('.fx-read');
  var KIND = {
    comfy: 'On your own ComfyUI, a cloud PC or Comfy Cloud the job also asks for a base model. Every one is offered.',
    image: 'An image service job: the provider and its model are chosen inside the job, and can change there.',
    free: 'No service: a reusable prompt and setup. Copy it anywhere.'
  };
  tiles.forEach(function (t) {
    t.addEventListener('click', function () {
      tiles.forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
      var k = t.getAttribute('data-kind');
      if (bm) bm.hidden = k !== 'comfy';
      if (plate) plate.classList.remove('on');
      if (fxr) fxr.textContent = KIND[k];
    });
  });
  var bms = $$('.bm-list button');
  bms.forEach(function (b) {
    b.addEventListener('click', function () {
      bms.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var name = b.getAttribute('data-bm'), wf = b.getAttribute('data-wf');
      $('.sp-bm', plate).textContent = name;
      $('.sp-wf', plate).textContent = wf ? 'Offers: ' + wf.split('|').join(' · ') : 'Offers: no workflow yet for ' + name;
      plate.classList.remove('on'); void plate.offsetWidth; plate.classList.add('on');
      if (fxr) fxr.textContent = 'Fixed to ' + name + '. Only ' + name + ' workflows and checkpoints are offered from now on; one of another family is refused when the job is saved.';
    });
  });

  /* ── the Recent trail ── */
  var JOBS = [
    { name: 'Iris in the rain', meta: 'ComfyUI API (local) · Krea 2 · Working', wf: 'Krea 2 — Characters v3', pic: 'assets/img/iris-outfit-rain.webp' },
    { name: 'The painter', meta: 'ComfyUI API (local) · Illustrious · Working', wf: 'Illustrious — Pipeline v2', pic: 'assets/img/iris-outfit-painter.webp' },
    { name: 'First snow', meta: 'Comfy Cloud · Anima · Working', wf: 'Anima — Pipeline v1', pic: 'assets/img/iris-outfit-snow.webp' },
    { name: 'Gala night', meta: 'ComfyUI API (local) · Krea 2 · Working', wf: 'Krea 2 — Characters v3', pic: 'assets/img/iris-outfit-gala.webp' }
  ];
  var chips = $$('.trail .tchip[data-i]'), tread = $('.tc-read'), undo = $('.undo'), cur = 1;
  function show(i) {
    cur = i; var j = JOBS[i];
    chips.forEach(function (c) { c.setAttribute('aria-pressed', +c.getAttribute('data-i') === i ? 'true' : 'false'); });
    $('[data-tc="name"]').textContent = j.name; $('[data-tc="meta"]').textContent = j.meta; $('[data-tc="wf"]').textContent = j.wf;
    $('[data-tc="pic"]').src = j.pic;
    $$('.tk').forEach(function (k) { k.classList.remove('on'); });
    tread.textContent = i === 0 ? 'This is the job you are in. The card offers nothing for it.' : 'Pick one of the four.';
    $$('.tk').forEach(function (k) { k.disabled = i === 0; });
  }
  chips.forEach(function (c) {
    var i = +c.getAttribute('data-i');
    c.addEventListener('click', function () { show(i); });
    var timer; // hover opens it after a short delay, like the app's hover cards
    c.addEventListener('pointerenter', function () { timer = setTimeout(function () { show(i); }, 450); });
    c.addEventListener('pointerleave', function () { clearTimeout(timer); });
  });
  var SAY = {
    prompt: function (j) { return 'The prompt "' + j.name + '" last sent is now in your Builder, frozen, with its reference selection. Your job\'s machine settings did not move.'; },
    settings: function (j) { return 'After a warning: the Builder half of "' + j.name + '" (cast, Description, style, resolution) replaced yours. Its machine stage did not come along. Undo waits in the Recent row.'; },
    branch: function (j) { return 'A new job with the Builder half of "' + j.name + '" and a fresh machine stage, fixed to the base model you pick on the card, opened at once.'; },
    try: function (j) { return 'Try on other models opens with "' + j.name + '" laid beside yours as a lane. Nothing renders until you say so.'; }
  };
  $$('.tk').forEach(function (k) {
    k.addEventListener('click', function () {
      var a = k.getAttribute('data-act'), j = JOBS[cur];
      $$('.tk').forEach(function (x) { x.classList.toggle('on', x === k); });
      tread.textContent = SAY[a](j);
      if (undo) undo.hidden = a !== 'settings';
    });
  });
  if (undo) undo.addEventListener('click', function () { undo.hidden = true; tread.textContent = 'Undone: your own Builder half is back.'; $$('.tk').forEach(function (x) { x.classList.remove('on'); }); });

  /* ── the render queue ── */
  var cell = $('[data-q="cell"]'), all = $('.q-all'), empty = $('.q-empty');
  function recount() {
    var lines = $$('.q-lines li:not(.gone)');
    var run = lines.filter(function (l) { return l.getAttribute('data-st') === 'run'; }).length, wait = lines.length - run;
    cell.textContent = lines.length ? (run ? run + ' rendering' : '') + (run && wait ? ' · ' : '') + (wait ? wait + ' waiting' : '') : 'Idle';
    if (all) all.hidden = wait < 2;
    $$('.q-lines').forEach(function (ul) { var svc = ul.previousElementSibling; var has = $$('li:not(.gone)', ul).length; ul.hidden = !has; if (svc) svc.hidden = !has; });
    if (empty) empty.hidden = lines.length > 0;
  }
  function drop(li) { li.classList.add('gone'); setTimeout(function () { li.remove(); recount(); }, reduce ? 0 : 300); recount(); }
  $$('.q-x').forEach(function (b) { b.addEventListener('click', function () { drop(b.closest('li')); }); });
  if (all) all.addEventListener('click', function () { $$('.q-lines li[data-st="wait"]').forEach(drop); });
})();
