/* The Description editor: a scripted editor that plays the app's real behaviours one key at a time, and the
   two slips that show where each placeholder lands. Without JavaScript the pane shows the finished Description
   and the reel is a plain list; with "reduce motion" nothing types itself and nothing plays on its own. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ── the two slips: point at a placeholder, see where it lands; swap who plays person 1 ── */
  var slips = $('#slips');
  if (slips) {
    var lit = function (k) { slips.classList.remove('k-p1', 'k-p2', 'k-out'); if (k) slips.classList.add('k-' + k); };
    $$('.src-line .tk', slips).forEach(function (t) {
      ['mouseenter', 'focus'].forEach(function (ev) { t.addEventListener(ev, function () { lit(t.dataset.k); }); });
      ['mouseleave', 'blur'].forEach(function (ev) { t.addEventListener(ev, function () { lit(null); }); });
    });
    var LOOK = {
      Iris: { s: 'Iris is a young woman with long, wavy copper hair, blue eyes and freckles.', t: 'Iris: (1girl, adult, long hair, wavy hair, copper hair, blue eyes, freckles, fair skin, soft smile, …)' },
      Sora: { s: 'Sora is a young woman with a short black bob and brown eyes.', t: 'Sora: (1girl, adult, short hair, bob cut, black hair, brown eyes, light skin, bright laugh, …)' }
    };
    var swap = $('.swap', slips);
    if (swap) swap.addEventListener('click', function () {
      var on = swap.getAttribute('aria-pressed') !== 'true';
      swap.setAttribute('aria-pressed', on ? 'true' : 'false');
      var p1 = on ? 'Sora' : 'Iris', p2 = on ? 'Iris' : 'Sora';
      $$('.n1', slips).forEach(function (b) { b.textContent = p1; });
      $$('.n2', slips).forEach(function (b) { b.textContent = p2; });
      $$('.l1', slips).forEach(function (b) { b.textContent = LOOK[p1].s; });
      $$('.l2', slips).forEach(function (b) { b.textContent = LOOK[p2].s; });
      $$('.t1', slips).forEach(function (b) { b.textContent = LOOK[p1].t; });
      $$('.t2', slips).forEach(function (b) { b.textContent = LOOK[p2].t; });
      swap.textContent = on ? 'Iris plays person 1 again' : 'Swap who plays person 1';
    });
  }

  /* ── the editor ── */
  var con = $('#console');
  if (!con) return;
  var pane = $('.pane', con), ed = $('.ed', con), pop = $('.pop', con), sheet = $('.sheet-rw', con);
  var issuesBtn = $('.issues', con), hlModel = $('.hl-model', con), hlFind = $('.hl-find', con), hlSw = $('.hl-sw', con);
  var capT = $('.sc-t', con), capD = $('.sc-d', con), kPress = $('.k-press', con), kLabel = $('.kp-l', con);
  var reel = $$('.rl');

  var CAST = { 1: 'Iris', 2: 'Sora' };
  var VAL = { ch1Outfit: 'a sage-green belted coat over a cream turtleneck' };
  var MODEL = { krea: { label: 'Krea 2', form: 'sentences' }, illu: { label: 'Illustrious', form: 'tags' } };
  var S = { text: '', caret: 0, sel: null, ghost: '', marks: [], dash: null, model: 'krea', view: 'raw', issues: 0, guard: false };

  /* render the text: tokens tinted as the app tints them, the caret, the ghost, the marks */
  var RX = [[/@char\d+/g, 'tk c'], [/!ch\d+[A-Za-z]+/g, 'tk s'], [/\([^()\n]*:\d(?:\.\d)?\)/g, 'wt']];
  function render() {
    if (S.view === 'filled') return renderFilled();
    var t = S.text, n = t.length, cls = new Array(n + 1);
    for (var i = 0; i < n; i++) cls[i] = [];
    RX.forEach(function (r) { var m; r[0].lastIndex = 0; while ((m = r[0].exec(t))) { for (var j = m.index; j < m.index + m[0].length; j++) cls[j].push(r[1]); } });
    S.marks.forEach(function (m) { for (var j = m.s; j < m.e; j++) cls[j].push(m.tone === 'err' ? 'm-err' : 'm-hint'); });
    if (S.dash) for (var d = S.dash.s; d < S.dash.e; d++) cls[d].push('dash');
    if (S.sel) for (var q = S.sel.s; q < S.sel.e; q++) cls[q].push('sel');
    var out = '', open = null, buf = '';
    function flush() { if (!buf) return; out += open ? '<span class="' + open + '">' + esc(buf) + '</span>' : esc(buf); buf = ''; }
    for (var k = 0; k <= n; k++) {
      if (k === S.caret && !S.sel) { flush(); out += '<span class="caret"></span>' + (S.ghost ? '<span class="gh">' + esc(S.ghost) + '</span>' : ''); }
      if (k === n) break;
      var c = cls[k].join(' ');
      if (c !== open) { flush(); open = c; }
      buf += t[k];
    }
    flush();
    ed.innerHTML = out + (n === 0 && !S.ghost ? '' : '');
    issues();
    hint();
  }
  function renderFilled() {
    var out = esc(S.text)
      .replace(/@char(\d+)/g, function (m, d) { return '<span class="fv n" title="' + m + '">' + (CAST[d] || m) + '</span>'; })
      .replace(/!(ch\d+[A-Za-z]+)/g, function (m, k) { return VAL[k] ? '<span class="fv s" title="' + m + '">' + esc(VAL[k]) + '</span>' : m; });
    ed.innerHTML = S.text ? out : '<span class="fill-note">Nothing written yet.</span>';
    hidePop();
    issues();
    hint();
  }
  function issues() {
    if (!issuesBtn) return;
    issuesBtn.hidden = !S.issues || S.view !== 'raw';
    $('span', issuesBtn).textContent = S.issues + (S.issues === 1 ? ' issue' : ' issues');
  }
  /* the hint line: "<model> reads …", then at most one finding — wrong form first, then the guards */
  function hint() {
    var m = MODEL[S.model];
    hlModel.textContent = m.label + ' reads ' + m.form + '.';
    hlSw.classList.toggle('illu', S.model === 'illu');
    var words = S.text.replace(/[@!]\w+/g, 'x').split(/\s+/).filter(Boolean).length;
    var sentences = /[a-z]{3,} [a-z]{3,} [a-z]{3,}/i.test(S.text.replace(/@char\d+|!ch\w+/g, ''));
    var html = '';
    if (S.model === 'illu' && words >= 8 && sentences && !S.rewritten) {
      html = 'This text is sentences. <button type="button" class="hl-btn form" data-act="rewrite">Rewrite for Illustrious</button>';
    } else if (S.model === 'krea' && S.rewritten) {
      html = 'This text is a list of tags. <button type="button" class="hl-btn form" data-act="rewrite">Rewrite for Krea 2</button>';
    } else if (S.guard) {
      html = '@char3 is in the text, the cast has 2 people. <button type="button" class="hl-btn" data-act="plain">Make it a plain person</button>';
    }
    if (hlFind.innerHTML !== html) hlFind.innerHTML = html;
  }

  /* the popover at the caret */
  function hidePop() { pop.hidden = true; pop.className = 'pop'; pop.innerHTML = ''; }
  function showPop(html, kind) {
    pop.className = 'pop' + (kind ? ' ' + kind : '');
    pop.innerHTML = html;
    pop.hidden = false;
    place();
  }
  function place() {
    var c = $('.caret', ed) || $('.dash:last-of-type', ed) || $('.sel', ed) || $('.m-hint', ed);
    if (!c || pop.hidden) return;
    var pw = pane.clientWidth, ph = pane.clientHeight, w = pop.offsetWidth, h = pop.offsetHeight;
    var x = c.offsetLeft + (pop.classList.contains('pill') ? c.offsetWidth + 6 : -10), y = c.offsetTop + c.offsetHeight + 4;
    if (pop.classList.contains('pill')) y = c.offsetTop - 2;
    x = Math.max(8, Math.min(x, pw - w - 8));
    if (y + h > ph + 30 && c.offsetTop - h - 4 > 2) y = c.offsetTop - h - 4;
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  function rows(list, active) {
    return list.map(function (r, i) {
      if (r.g) return '<div class="pop-g">' + r.g + '</div>';
      return '<div class="pop-r' + (i === active ? ' on' : '') + '">' + (r.kind ? '<span class="kind">' + r.kind + '</span>' : '') +
        (r.k ? '<span class="k ' + r.c + '">' + r.k + '</span>' : '') + (r.v ? '<span class="v">' + esc(r.v) + '</span>' : '') +
        (r.t ? '<span class="t">' + hl(r.t) + '</span>' : '') + '</div>';
    }).join('');
  }
  function hl(s) { return esc(s).replace(/@char\d+/g, '<span class="tk c">$&</span>').replace(/!ch\d+[A-Za-z]+/g, '<span class="tk s">$&</span>'); }
  var LIST_FOOT = '<div class="pop-f"><kbd>↑</kbd><kbd>↓</kbd> choose <kbd>Enter</kbd> or <kbd>Tab</kbd> put it in <kbd>Esc</kbd> close</div>';

  /* ── timing: every scene runs under a generation number; a jump cancels the running one ── */
  var gen = 0, waiting = null, auto = !reduce, autoT = 0;
  function Cancel() {}
  function sleep(ms) { var g = gen; return new Promise(function (res, rej) { setTimeout(function () { g === gen ? res() : rej(new Cancel()); }, reduce ? 0 : ms); }); }
  async function type(str, ms) {
    if (reduce) { ins(str); render(); return; }
    for (var i = 0; i < str.length; i++) { ins(str[i]); render(); place(); await sleep(ms || (55 + Math.random() * 45)); }
  }
  function ins(s) { S.text = S.text.slice(0, S.caret) + s + S.text.slice(S.caret); S.caret += s.length; S.ghost = ''; }
  function set(text, caret) { S.text = text; S.caret = caret === undefined ? text.length : caret; S.sel = null; S.ghost = ''; S.dash = null; }
  /* wait for the visitor's key (or the press key); while nobody has touched the demo it presses itself */
  function want(label, keys, extra) {
    var g = gen;
    kLabel.textContent = label; kPress.disabled = false; kPress.classList.add('pulse'); kPress.classList.remove('done');
    if (extra) extra.classList.add('pulse');
    return new Promise(function (res, rej) {
      waiting = { keys: keys, go: function () { clearTimeout(autoT); waiting = null; kPress.classList.remove('pulse'); if (extra) extra.classList.remove('pulse'); g === gen ? res() : rej(new Cancel()); } };
      if (auto) autoT = setTimeout(function () { if (waiting && g === gen) waiting.go(); }, 2300);
    });
  }
  function idle(label) { kLabel.textContent = label || 'Done'; kPress.disabled = true; kPress.classList.remove('pulse'); kPress.classList.add('done'); }
  function caption(i) {
    var sc = SCENES[i];
    capT.textContent = sc.t; capD.textContent = sc.d;
    reel.forEach(function (r, j) { r.classList.toggle('on', j === i); var b = $('button', r); if (b) b.setAttribute('aria-current', j === i ? 'step' : 'false'); });
  }

  var L1 = '@char1 sits beside @char2 on the stone steps, !ch1Outfit, in the rain, the street lamp glowing.';
  var L2 = '\n@char2 holds an umbrella over @char1.';
  var L1W = L1.replace('street lamp', '(street lamp:1.2)');
  var REWRITE = '@char1, @char2, sitting, stone steps, !ch1Outfit, rain, (street lamp:1.2), glowing, @char2 holding umbrella over @char1';

  var SCENES = [
    { t: '@ for a person', d: 'Type @ and the cast is listed, in slot order. The first row is ready: Enter puts her in.',
      start: function () { set(''); },
      run: async function () {
        await sleep(500); await type('@');
        showPop(rows([{ k: '@char1', c: 'c', v: 'Iris' }, { k: '@char2', c: 'c', v: 'Sora' }], 0) + LIST_FOOT);
        await want('Enter', ['Enter', 'Tab']);
        hidePop(); set('@char1 '); render();
      } },
    { t: 'The greyed suggestion', d: 'Stop after a person, and one of your own poses for two shows greyed after the caret. Tab takes it; typing on makes it go.',
      start: function () { set('@char1 '); },
      run: async function () {
        render(); await sleep(900);
        S.ghost = 'sits beside @char2 on the stone steps'; render();
        await want('Tab', ['Tab']);
        set('@char1 sits beside @char2 on the stone steps'); render();
      } },
    { t: '! for her lines', d: '! and a letter list the placeholders this Description has, with what each sends now. Typing on narrows the list.',
      start: function () { set('@char1 sits beside @char2 on the stone steps'); },
      run: async function () {
        render(); await sleep(400); await type(', !ch1');
        var all = [{ k: '!ch1Look', c: 's', v: 'Iris' }, { k: '!ch1Core', c: 's', v: 'Iris' }, { k: '!ch1Outfit', c: 's', v: VAL.ch1Outfit }];
        showPop(rows(all, 0) + LIST_FOOT);
        await sleep(1500); await type('O');
        showPop(rows([all[2]], 0) + LIST_FOOT);
        await want('Enter', ['Enter', 'Tab']);
        hidePop(); set('@char1 sits beside @char2 on the stone steps, !ch1Outfit'); render();
      } },
    { t: '!!…!! in your language', d: 'Write a passage in your own language between !! and !!. The typed closing ! translates it where it stands; placeholders and weights come back as they went.',
      start: function () { set('@char1 sits beside @char2 on the stone steps, !ch1Outfit'); },
      run: async function () {
        render(); await sleep(400);
        var from = S.text.length + 2;
        await type(', !!im Regen, die Laterne leuchtet!', 70);
        await want('!', ['!']);
        ins('!'); S.dash = { s: from, e: S.text.length }; render();
        showPop('<div class="pop-st"><span class="spin" aria-hidden="true"></span><span>Translating…</span><span class="pop-btn">Cancel</span></div>', 'pill');
        await sleep(1500);
        hidePop(); set(L1.slice(0, -1)); render(); await sleep(350); await type('.');
      } },
    { t: '? for a fragment', d: 'A ? and a question on a line of its own. Nothing is sent before Enter; your own poses come first, then the ones written for this model.',
      start: function () { set(L1); },
      run: async function () {
        render(); await sleep(400); var q0 = S.text.length + 1; await type('\n? a pose for the rain', 65);
        S.dash = { s: q0, e: S.text.length }; render();
        showPop('<div class="pop-st"><kbd>Enter</kbd> to ask · <kbd>Esc</kbd> to leave it as text</div>');
        await want('Enter', ['Enter']);
        showPop('<div class="pop-st" role="status"><span class="spin" aria-hidden="true"></span><span>Asking the model for a pose that fits here…</span></div>');
        await sleep(1400);
        var r = [{ g: 'From your poses' }, { kind: 'pose', t: '@char2 holds an umbrella over @char1.' }, { g: 'Written for this model' },
          { kind: 'pose', t: '@char1 tilts her face up into the rain.' }, { kind: 'pose', t: '@char1 and @char2 share one coat.' }];
        showPop('<div class="pop-h">For “a pose for the rain”<span class="n">3</span></div>' + rows(r, 1) + '<div class="pop-f"><kbd>↑</kbd><kbd>↓</kbd> choose <kbd>Enter</kbd> put it in <span class="grow"></span><span class="pop-btn">Ask again</span></div>');
        await want('Enter', ['Enter', 'Tab']);
        hidePop(); set(L1 + L2); render();
      } },
    { t: 'Weight with a key', d: 'Ctrl+↑ and Ctrl+↓ weight the selection, the weighted group or the word at the caret, a tenth at a time. At 1.0 the brackets go.',
      start: function () { set(L1 + L2); },
      run: async function () {
        render(); await sleep(500);
        var a = L1.indexOf('street lamp'); S.sel = { s: a, e: a + 11 }; render();
        await want('Ctrl ↑', ['ArrowUp']);
        S.text = L1.replace('street lamp', '(street lamp:1.1)') + L2; S.sel = { s: a, e: a + 17 }; render();
        await want('Ctrl ↑', ['ArrowUp']);
        S.text = L1W + L2; S.sel = { s: a, e: a + 17 }; render();
        await sleep(700); S.sel = null; S.caret = S.text.length; render();
      } },
    { t: 'Hints, never in the way', d: 'Half a second after you stop: a thin wavy line. Amber is a hint, red reaches the model broken. Rest the pointer on it for the reason; the count on the edge lists them all.',
      start: function () { set(L1W + L2); },
      run: async function () {
        render(); await sleep(400);
        await type('\nsoft light, @char3 waves from the doorway, soft light', 50);
        await sleep(700);
        var t = S.text, a = t.indexOf('soft light'), b = t.lastIndexOf('soft light'), c = t.indexOf('@char3');
        S.marks = [{ s: a, e: a + 10, tone: 'hint' }, { s: b, e: b + 10, tone: 'hint' }, { s: c, e: c + 6, tone: 'err' }];
        S.issues = 2; S.guard = true; render();
        await sleep(1100);
        showPop('<span>“soft light” stands twice in the Description — every repeat adds weight.</span>', 'tip hint');
        var m = $('.m-hint', ed); if (m) { pop.style.left = Math.max(8, Math.min(m.offsetLeft - 10, pane.clientWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = Math.max(2, m.offsetTop - pop.offsetHeight - 6) + 'px'; }
        await want('2 issues', ['Enter'], issuesBtn);
        showList();
        await sleep(2600);
      } },
    { t: 'Another model', d: 'On a tag model the hint line says the text is sentences and offers a rewrite. Yours and the rewrite side by side, new words tinted; nothing changes until you take it.',
      start: function () { set(L1W + L2); S.model = 'krea'; },
      run: async function () {
        render(); await sleep(600);
        await want('Illustrious', ['Enter'], $('[data-model="illu"]', con));
        pickModel('illu');
        await sleep(900);
        var b = $('.hl-btn', hlFind);
        await want('Rewrite', ['Enter'], b);
        openSheet();
        idle('Done');
      } }
  ];

  function showList() {
    var list = '<div class="pop-r"><span class="k" style="color:var(--hint)">●</span><span class="t">Said twice — “soft light”<br><span class="v" style="white-space:normal">“soft light” stands twice in the Description — every repeat adds weight.</span></span></div>' +
      '<div class="pop-r"><span class="k" style="color:var(--err)">●</span><span class="t">Nobody plays person 3<br><span class="v" style="white-space:normal">Person 3 is named here, and the cast has two people — nobody plays @char3.</span></span></div>';
    pop.className = 'pop'; pop.innerHTML = list; pop.hidden = false;
    pop.style.left = Math.max(8, pane.clientWidth - pop.offsetWidth - 8) + 'px';
    pop.style.top = Math.max(2, pane.clientHeight - pop.offsetHeight - 10) + 'px';
  }

  function pickModel(m) {
    S.model = m;
    $$('[data-model]', con).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.model === m ? 'true' : 'false'); });
    hint();
  }
  function wordsOf(s) { return s.toLowerCase().match(/[\w@!]+/g) || []; }
  function openSheet() {
    hidePop();
    var mine = S.text, mineW = wordsOf(mine);
    var label = MODEL[S.model].label;
    var rw = S.model === 'illu' ? REWRITE : L1W + L2;
    var tinted = esc(rw).split(/(\s+|,)/).map(function (w) { var bare = (w.toLowerCase().match(/[\w@!]+/) || [''])[0]; return bare && mineW.indexOf(bare) < 0 ? '<span class="rw-new">' + w + '</span>' : w; }).join('');
    tinted = tinted.replace(/@char\d+/g, '<span class="tk c">$&</span>').replace(/!ch\d+[A-Za-z]+/g, '<span class="tk s">$&</span>');
    sheet.innerHTML = '<div class="rw-h">Rewrite for ' + label + '</div><div class="rw-cols"><div class="rw-col"><p class="rw-k">Yours</p><p>' + hl(mine).replace(/\n/g, '<br>') + '</p></div>' +
      '<div class="rw-col"><p class="rw-k">For ' + label + '</p><p>' + tinted.replace(/\n/g, '<br>') + '</p></div></div>' +
      '<div class="rw-f"><span class="grow">' + (S.model === 'illu' ? 'Every placeholder is kept. “beside” has no words of its own in the rewrite.' : 'Every placeholder is kept.') + '</span><button type="button" class="rw-b" data-act="keep">Keep mine</button><button type="button" class="rw-b go" data-act="use">Use the rewrite</button></div>';
    sheet.hidden = false;
    sheet._rw = rw;
  }
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    touched();
    if (b.dataset.act === 'use') { S.rewritten = S.model === 'illu'; set(sheet._rw); S.marks = []; S.issues = 0; S.guard = false; }
    sheet.hidden = true; render(); pane.focus();
  });

  /* ── playing ── */
  var cur = 0;
  function reset() { S.marks = []; S.issues = 0; S.guard = false; S.rewritten = false; sheet.hidden = true; hidePop(); }
  function play(i) {
    gen++; clearTimeout(autoT); waiting = null; cur = i;
    reset();
    if (i < 7) pickModel('krea');
    SCENES[i].start(); caption(i); render();
    var kb = reel[i] && $('kbd', reel[i]); kLabel.textContent = kb ? kb.textContent : 'Next'; kPress.disabled = true; kPress.classList.remove('done');
    kPress.classList.remove('pulse');
    $$('.pulse', con).forEach(function (el) { el.classList.remove('pulse'); });
    var g = gen;
    SCENES[i].run().then(function () {
      if (g !== gen) return;
      if (i + 1 < SCENES.length) { if (auto) return sleep(900).then(function () { play(i + 1); }); idle('Next'); kPress.disabled = true; }
    }).catch(function (e) { if (!(e instanceof Cancel)) throw e; });
  }
  function touched() { if (auto) { auto = false; clearTimeout(autoT); } }
  function press() { if (waiting) waiting.go(); }

  pane.addEventListener('keydown', function (e) {
    if (!waiting) return;
    var k = e.key;
    if (waiting.keys.indexOf(k) >= 0 || (k === '!' && waiting.keys.indexOf('!') >= 0)) {
      if (k === 'Tab' && e.shiftKey) return;
      e.preventDefault(); touched(); press();
    }
  });
  pane.addEventListener('pointerdown', touched);
  kPress.addEventListener('click', function () { touched(); press(); pane.focus({ preventScroll: true }); });
  $('.k-next', con).addEventListener('click', function () { touched(); play(Math.min(cur + 1, SCENES.length - 1)); });
  $('.k-back', con).addEventListener('click', function () { touched(); play(Math.max(cur - 1, 0)); });
  $('.k-replay', con).addEventListener('click', function () { touched(); play(0); });
  reel.forEach(function (r, i) { var b = $('button', r); if (b) b.addEventListener('click', function () { touched(); setView('raw'); play(i); }); });
  if (issuesBtn) issuesBtn.addEventListener('click', function () { touched(); if (waiting && cur === 6) press(); else showList(); });
  hlFind.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    touched();
    if (b.dataset.act === 'rewrite') { if (waiting && cur === 7) press(); else openSheet(); }
    if (b.dataset.act === 'plain') { S.text = S.text.replace('@char3', 'a girl'); S.marks = S.marks.filter(function (m) { return m.tone !== 'err'; }); S.issues = 1; S.guard = false; hidePop(); render(); }
  });
  $$('[data-model]', con).forEach(function (b) {
    b.addEventListener('click', function () {
      touched();
      if (waiting && cur === 7 && b.dataset.model === 'illu' && S.model !== 'illu') return press();
      pickModel(b.dataset.model); sheet.hidden = true;
    });
  });
  function setView(v) {
    S.view = v;
    $$('[data-view]', con).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v ? 'true' : 'false'); });
    if (v === 'filled') { sheet.hidden = true; }
    render();
    if (v === 'raw' && !pop.hidden) place();
  }
  $$('[data-view]', con).forEach(function (b) { b.addEventListener('click', function () { touched(); setView(b.dataset.view); }); });
  window.addEventListener('resize', function () { if (!pop.hidden) place(); });

  /* Start when the console is in view. With reduce motion the first scene is set and waits for the visitor. */
  if (reduce || !window.IntersectionObserver) { play(0); return; }
  set(L1W + L2); render(); idle('Enter');
  new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return; io.disconnect(); if (auto) play(0);
  }, { threshold: 0.4 }).observe(con);
})();
