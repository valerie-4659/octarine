/* Workflows: the pipeline rack (a key per Core pipeline, a rail of stage modules, Draft / Final, Run: the lamps light one
   after another and the picture develops; lit stages show the picture after them), the presets that lay over each
   other, and the modes matrix. The stages are shown roughly: the picture is the website's, not a real render. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ── the rack ─────────────────────────────────────────────── */
  // k: what the stage does (base, hires, up, repaint, detail, face, eye, hand, clean, color); d: runs in a Draft too;
  // off: switched off in the pipeline, with the reason
  // The rack is read from the table "Which Core pipeline is which" (table.wf-spec): every row with data-stages is a slot.
  // data-stages: stages split by "|", each "label:kind:flag:text" (flag d = runs in a Draft too, off = switched off, text = the
  // note or, when off, the reason). The row's th gives "Model — name" (data-model overrides the model label); a New mark is dropped.
  var PIPES = [];
  $$('table.wf-spec tr[data-stages]').forEach(function (tr) {
    var th = tr.querySelector('th[scope="row"]'); if (!th) return;
    var c = th.cloneNode(true);
    $$('.new-mark', c).forEach(function (n) { n.remove(); });
    var full = c.textContent.replace(/\s+/g, ' ').trim(), cut = full.indexOf(' — ');
    var stages = tr.getAttribute('data-stages').split('|').map(function (part) {
      var f = part.split(':'), note = f.slice(3).join(':').trim();
      return { n: f[0].trim(), k: (f[1] || '').trim(), d: f[2] === 'd', note: f[2] === 'off' ? '' : note, off: f[2] === 'off' ? note : '' };
    });
    PIPES.push({ model: tr.getAttribute('data-model') || (cut > 0 ? full.slice(0, cut) : full), name: cut > 0 ? full.slice(cut + 3) : '', full: full, stages: stages });
  });

  var stage = $('#stage'), img = $('#stage-img'), cv = $('#stage-cv'), ring = $('#ring'), lb = $('#plate-lb');
  var rail = $('#rail'), pls = $('#pls'), read = $('#rk-read'), runK = $('#run-k');
  var rDraft = $('#r-draft'), rFinal = $('#r-final');
  if (!stage || !img || !cv || !rail || !pls || !PIPES.length) return;

  var FACE = { x: 0.525, y: 0.21, r: 0.075 };   // the face in wf-studio.webp, as shares of the picture
  var W = 1400, H = Math.round(W * 1342 / 2000);
  cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d');
  var cache = {};

  var cur = Math.max(0, PIPES.map(function (p) { return p.full; }).indexOf('Krea 2 — Characters v2')), rung = 'final', lit = [], shown = -1, token = 0, ready = false;

  // the picture at a "soft" level (1 = sharp, 10 = a tenth of the detail), with the face already redrawn crisp or not
  function level(div, face) {
    var key = div.toFixed(2) + (face ? 'f' : '');
    if (cache[key]) return cache[key];
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (div <= 1.01) x.drawImage(img, 0, 0, W, H);
    else {
      var s = document.createElement('canvas');
      s.width = Math.max(8, Math.round(W / div)); s.height = Math.max(6, Math.round(H / div));
      var sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(img, 0, 0, s.width, s.height);
      x.drawImage(s, 0, 0, W, H);
    }
    if (face && div > 1.01) {
      var f = document.createElement('canvas'); f.width = W; f.height = H;
      var fx = f.getContext('2d'); fx.drawImage(img, 0, 0, W, H);
      var g = fx.createRadialGradient(FACE.x * W, FACE.y * H, FACE.r * W * 0.55, FACE.x * W, FACE.y * H, FACE.r * W);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      fx.globalCompositeOperation = 'destination-in'; fx.fillStyle = g; fx.fillRect(0, 0, W, H);
      x.drawImage(f, 0, 0);
    }
    cache[key] = c; return c;
  }
  function paint(div, face) {
    ctx.clearRect(0, 0, W, H); ctx.drawImage(level(div, face), 0, 0);
    stage.classList.add('drawn');
  }

  // which stages run at this rung, and the picture state after each
  function plan() {
    var p = PIPES[cur];
    lit = [];
    p.stages.forEach(function (s, i) { if (!s.off && (rung === 'final' || s.d)) lit.push(i); });
    var n = lit.filter(function (si) { return p.stages[si].k !== 'prompt'; }).length, end = rung === 'final' ? 1 : 4, start = 8, face = false, pic = 0;
    return lit.map(function (si, k) {
      var s = p.stages[si];
      if (s.k === 'prompt') return { si: si, div: 16, face: false };   // text only: the picture is still the latent
      k = pic++;
      if (s.k === 'face' || s.k === 'eye') face = true;
      var div = n === 1 ? (rung === 'final' ? 1 : 5) : Math.exp(Math.log(start) + (Math.log(end) - Math.log(start)) * k / (n - 1));
      if (k === n - 1 && rung === 'final') div = 1;
      return { si: si, div: div, face: face };
    });
  }
  var states = [];

  function labelFor(k) {
    var p = PIPES[cur], s = p.stages[states[k].si];
    return k === states.length - 1 ? (rung === 'final' ? 'Final picture' : 'Draft picture') : 'After · ' + s.n;
  }
  function show(k, opts) {
    var st = states[k]; shown = k;
    paint(st.div, st.face);
    var s = PIPES[cur].stages[st.si];
    ring.classList.toggle('on', (s.k === 'face' || s.k === 'eye') && !(opts && opts.noRing));
    lb.textContent = labelFor(k);
    $$('button.mb', rail).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-k') === k)); });
  }

  function modHtml(s, cls, k) {
    var inner = '<i class="lamp"></i><b>' + esc(s.n) + '</b>' +
      (s.off ? '<small>' + esc(s.off) + '</small>' : (cls === 'dark' ? '<small>waits for Final</small>' : (s.note ? '<small>' + esc(s.note) + '</small>' : '')));
    if (cls === 'ran' || cls === 'run' || cls === 'pend') {
      if (cls === 'ran') return '<li class="mod ran"><button type="button" class="mb" data-k="' + k + '" aria-pressed="false" aria-label="' + esc(s.n) + ': show the picture after this stage">' + inner + '</button></li>';
      return '<li class="mod ' + cls + '"><span class="mb">' + inner + '</span></li>';
    }
    return '<li class="mod ' + cls + '"><span class="mb">' + inner + '</span></li>';
  }
  // a rail state: every stage as ran / run / pend, off, or dark (not part of this rung)
  function drawRail(upto, running) {
    var p = PIPES[cur];
    rail.innerHTML = p.stages.map(function (s, i) {
      if (s.off) return modHtml(s, 'off');
      var k = lit.indexOf(i);
      if (k < 0) return modHtml(s, 'dark');
      if (k < upto) return modHtml(s, 'ran', k);
      if (k === upto && running) return modHtml(s, 'run');
      return modHtml(s, 'pend');
    }).join('');
  }

  function say(t) { read.textContent = t; }
  function summary() {
    var p = PIPES[cur];
    var runs = lit.map(function (i) { return p.stages[i].n; });
    var offs = p.stages.filter(function (s) { return s.off; }).map(function (s) { return s.n; });
    var t = p.full + ' at ' + (rung === 'final' ? 'Final' : 'Draft') + ': ' + runs.join(', ') + ' run.';
    if (rung === 'draft') t += ' Upscales and detailers wait for the final picture.';
    else if (offs.length) t += ' ' + (offs.length > 2 ? offs.slice(0, -1).join(', ') + ' and ' + offs[offs.length - 1] : offs.join(' and ')) + (offs.length > 1 ? ' stay' : ' stays') + ' off.';
    return t;
  }

  // the finished state of a rung: every lit stage lit, the last one's picture on show
  function settle() {
    token++;
    states = plan();
    drawRail(states.length, false);
    show(states.length - 1);
    ring.classList.remove('on');
    say(summary());
    runK.disabled = false;
    rDraft.disabled = rFinal.disabled = false;
  }

  async function run() {
    if (!ready) return;
    if (reduce) { settle(); return; }
    var my = ++token;
    states = plan();
    runK.disabled = true;
    ring.classList.remove('on');
    lb.textContent = 'Latent';
    paint(16, false);
    for (var k = 0; k < states.length; k++) {
      drawRail(k, true);
      say('Running: ' + PIPES[cur].stages[states[k].si].n + '…');
      await sleep(350);
      if (my !== token) return;
      paint(states[k].div, states[k].face);
      lb.textContent = labelFor(k);
      var s = PIPES[cur].stages[states[k].si];
      ring.classList.toggle('on', s.k === 'face' || s.k === 'eye');
    }
    if (my !== token) return;
    settle();
    say('Done. ' + summary() + ' Click a lit stage to see the picture after it.');
  }

  function buildPipes() {
    pls.innerHTML = PIPES.map(function (p, i) {
      return '<button type="button" class="pl" data-i="' + i + '" aria-pressed="' + (i === cur) + '"><b>' + esc(p.model) + '</b><span>' + esc(p.name) + '</span></button>';
    }).join('');
  }
  pls.addEventListener('click', function (e) {
    var b = e.target.closest('.pl'); if (!b) return;
    cur = +b.getAttribute('data-i');
    $$('.pl', pls).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    if (ready) settle();
  });
  function setRung(r) {
    rung = r;
    rDraft.setAttribute('aria-pressed', String(r === 'draft'));
    rFinal.setAttribute('aria-pressed', String(r === 'final'));
    if (ready) settle();
  }
  rDraft.addEventListener('click', function () { setRung('draft'); });
  rFinal.addEventListener('click', function () { setRung('final'); });
  runK.addEventListener('click', run);
  rail.addEventListener('click', function (e) {
    var b = e.target.closest('button.mb'); if (!b || runK.disabled) return;
    var k = +b.getAttribute('data-k');
    show(k);
    say('Showing the picture after ' + PIPES[cur].stages[states[k].si].n + '.');
  });

  buildPipes();
  function start() { ready = true; settle(); }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);

  /* ── presets that lay over each other ─────────────────────── */
  var vt = $('#vt'), ppPic = $('#pp-pic'), ppShot = $('#pp-shot'), preRead = $('#pre-read');
  if (vt && ppPic && ppShot) {
    // The numbers are invented for the demo (the section says so). A picture preset sets the models, the upscale and the
    // passes (the guide: "models, upscales, everything"); a Shot preset sets only what it names and lays over it. Steps and
    // CFG come from the checkpoint and the size from the job: no preset sets them.
    var PICS = [
      { n: 'Portrait / skin', d: '', v: { size: '1.5×', umodel: 'Fine-detail', uden: '0.25', face: '0.25', eye: '0.25', hand: '0.2', svr: '0.5' } },
      { n: 'Anime / flat colour', d: '', v: { size: '1.5×', umodel: 'Anime', uden: '0.15', face: '0.2', eye: '0.3', hand: '0.2', svr: '0' } },
      { n: 'Figure in a scene', d: '', v: { size: '1.5×', umodel: 'Fine-detail', uden: '0.3', face: '0.25', eye: '0.3', hand: '0.2', svr: '0.25' } },
      { n: 'Semi-realistic', d: '', v: { size: '1.5×', umodel: 'Fine-detail', uden: '0.2', face: '0.2', eye: '0.25', hand: '0.2', svr: '0.25' } }];
    var STATIC = { steps: ['28', 'Checkpoint'], cfg: ['5', 'Checkpoint'], jsize: ['832 × 1216', 'Job'] };
    var SHOTS = [
      { n: 'None', d: 'no Shot laid over', v: {} },
      { n: 'Shot — group (3+ figures)', d: 'upscales 2×, stronger face and eye passes', v: { size: '2×', face: '0.3', eye: '0.35' } },
      { n: 'Shot — gentle passes', d: 'when a stronger pass brings blemishes on skin', v: { face: '0.15', eye: '0.2', hand: '0.15' } }];
    var pi = 0, si = 0;
    function btn(o, on, i, grp) { return '<button type="button" class="pp" data-i="' + i + '" aria-pressed="' + on + '">' + esc(o.n) + (o.d ? '<small>' + esc(o.d) + '</small>' : '') + '</button>'; }
    ppPic.innerHTML = PICS.map(function (o, i) { return btn(o, i === pi, i); }).join('');
    ppShot.innerHTML = SHOTS.map(function (o, i) { return btn(o, i === si, i); }).join('');
    function refresh() {
      var shot = SHOTS[si];
      $$('tr', vt).forEach(function (tr) {
        var row = tr.getAttribute('data-row'); if (!row) return;
        var td = tr.children;
        tr.className = '';
        if (STATIC[row]) { td[1].textContent = STATIC[row][0]; td[2].textContent = STATIC[row][1]; tr.className = ''; }
        else if (shot.v[row]) { td[1].textContent = shot.v[row]; td[2].textContent = shot.n; tr.className = 'from-shot'; }
        else if (PICS[pi].v[row]) { td[1].textContent = PICS[pi].v[row]; td[2].textContent = 'Preset · ' + PICS[pi].n; tr.className = 'from-pic'; }
      });
      preRead.textContent = PICS[pi].n + (si ? ', with ' + shot.n + ' laid over it: only the highlighted rows come from the Shot.' : ' on its own: it sets the models, the upscale and the passes for this kind of picture.');
    }
    ppPic.addEventListener('click', function (e) { var b = e.target.closest('.pp'); if (!b) return; pi = +b.getAttribute('data-i'); $$('.pp', ppPic).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); refresh(); });
    ppShot.addEventListener('click', function (e) { var b = e.target.closest('.pp'); if (!b) return; si = +b.getAttribute('data-i'); $$('.pp', ppShot).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); refresh(); });
    refresh();
  }

  /* ── the modes matrix ─────────────────────────────────────── */
  var mx = $('#mx'), mxRead = $('#mx-read'), mxReset = $('#mx-reset');
  if (mx) {
    var cols = ['Draft · Explore · Lineup', 'Quality'];
    function cell(td) {
      var off = td.getAttribute('data-off') === '1', stage = td.parentNode.getAttribute('data-s');
      td.innerHTML = '<button type="button" class="mx-c" aria-pressed="' + off + '" aria-label="' + esc(stage) + ' in ' + cols[+td.getAttribute('data-c')] + ': ' + (off ? 'OFF' : 'runs') + '"></button>';
      td.firstChild.textContent = off ? 'OFF' : '';
    }
    $$('td[data-c]', mx).forEach(cell);
    mx.addEventListener('click', function (e) {
      var b = e.target.closest('.mx-c'); if (!b) return;
      var td = b.parentNode, off = td.getAttribute('data-off') !== '1';
      td.setAttribute('data-off', off ? '1' : '0'); cell(td); td.firstChild.focus();
      mxRead.textContent = td.parentNode.getAttribute('data-s') + ' is now ' + (off ? 'OFF' : 'on') + ' in ' + cols[+td.getAttribute('data-c')] + '. The final picture still runs every stage the pipeline has.';
    });
    mxReset.addEventListener('click', function () {
      $$('tbody tr', mx).forEach(function (tr) {
        var keep = /^(Base|Hires)/.test(tr.getAttribute('data-s'));
        $$('td[data-c]', tr).forEach(function (td) { td.setAttribute('data-off', keep ? '0' : '1'); cell(td); });
      });
      mxRead.textContent = 'Back to the Core marks: Draft and Quality run the base and the hires or refine pass. Upscales and detailers run at the final picture only.';
    });
  }
})();
