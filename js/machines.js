/* Machines: the dispatcher as a console. Render puts a render in its world's queue; the first free bay that is
   in use takes it (own PCs before the paid cloud PC; Comfy Cloud jobs only on Comfy Cloud accounts); the
   picture flies there and develops from noise, then drops into Finished. A finished picture's Redo goes back
   to the bay that made it (same seed, same card) and waits for it if it is busy. Below: four small panels. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  var PICS = ['hill-painted-a', 'hill-painted-d', 'cast-wide', 'hill-painted-e', 'hill-anima-a', 'hill-painted-b', 'hill-painted-f', 'roses-as-it-came', 'hill-flux-a', 'hill-painted-c', 'cast-medium', 'hill-illu-b']
    .map(function (n) { return 'assets/img/s/' + n + '.webp'; }); // 560 px copies: the bays are small (sources are 900–1600 px)
  var nPic = 0;

  /* ── the dispatch console ── */
  var con = $('.console');
  if (con) {
    var read = $('.readout', con), done = $('.mc-done', con);
    var worlds = {};
    $$('.world', con).forEach(function (w) {
      var key = w.dataset.world;
      worlds[key] = {
        key: key, el: w, q: [], qEl: $('.queue', w), slots: $('.q-slots', w), key_: $('.rk', w),
        bays: $$('.bay', w).map(function (b) {
          var win = $('.win', b);
          return { el: b, id: b.dataset.id, world: key, name: $('.b-name b', b).textContent, paid: b.classList.contains('paid'),
            ms: +b.dataset.ms, win: win, img: $('img', win), grain: $('.grain', win), bar: $('.bar i', win), state: $('.w-state', win),
            tick: $('.tick input', b), pod: $('.pod-k', b), job: null, t: 0, stopAfter: false };
        })
      };
    });
    var all = worlds.own.bays.concat(worlds.cc.bays);
    function say(t) { if (read) read.textContent = t; }
    function inS(b) { return b.name.replace(/^(This|A) /, function (m) { return m.toLowerCase(); }); }
    function usable(b) { return !b.el.classList.contains('off') && !b.el.classList.contains('stopped') && !b.starting; }
    function why(b) { return b.el.classList.contains('stopped') ? 'is stopped' : b.starting ? 'is still starting' : 'is not in use'; }
    function setP(b, p) { b.img.style.setProperty('--p', p); b.grain.style.setProperty('--p', p); b.bar.style.setProperty('--p', p); }
    function mark(b) {
      b.el.classList.toggle('busy', !!b.job);
      b.el.classList.toggle('free', !b.job && usable(b));
    }

    // the queue's little tickets
    function drawQueue(w) {
      w.slots.textContent = '';
      w.q.forEach(function (j) {
        var t = document.createElement('span'); t.className = 'ticket';
        var i = document.createElement('img'); i.src = j.pic; i.alt = ''; t.appendChild(i);
        w.slots.appendChild(t); j.tk = t;
      });
      w.qEl.classList.toggle('has', w.q.length > 0);
    }

    function add(worldKey, pin) {
      var w = worlds[worldKey];
      var j = { pic: pin ? pin.pic : PICS[nPic++ % PICS.length], world: worldKey, pin: pin ? pin.bay : null };
      w.q.push(j); drawQueue(w); dispatch(w, true);
    }

    function dispatch(w, fresh) {
      var moved = false;
      for (var k = 0; k < w.q.length; k++) {
        var j = w.q[k], cands = j.pin ? [j.pin] : w.bays, pick = null, passed = [];
        for (var c = 0; c < cands.length; c++) {
          var b = cands[c];
          if (!usable(b)) { passed.push(b); continue; }
          if (b.job) continue;
          pick = b; break;
        }
        if (!pick) {
          if (fresh && k === w.q.length - 1) {
            if (j.pin) say('Redo waits for ' + inS(j.pin) + ': same seed, same card, same picture.');
            else if (w.key === 'own') say(worlds.cc.bays.some(function (b) { return usable(b) && !b.job; })
              ? 'Every one of your ComfyUIs is busy, so the render waits. Comfy Cloud is free, but a job for your own ComfyUI never falls back to it.'
              : 'Every machine is busy. The render waits for a free one, and says so.');
            else say(w.bays.some(usable) ? 'Both accounts are busy. The render waits for a free one.' : 'No Comfy Cloud account is in use, so the render waits.');
          }
          continue;
        }
        w.q.splice(k, 1); k--; moved = true;
        if (j.pin) say('Redo goes back to ' + inS(pick) + ': another card would give a slightly different picture for the same seed.');
        else if (passed.length) say(passed.map(function (b) { return b.name + ' ' + why(b); }).join('; ') + (passed.length > 1 ? ', so they are' : ', so it is') + ' passed by. This one goes to ' + inS(pick) + '.');
        else if (pick.paid && w.key === 'own') say('Your own PCs are busy, so this one goes to ' + inS(pick) + '. You started it; the app never does.');
        else say('This one goes to ' + inS(pick) + ': the first free machine.');
        passed.forEach(function (b) { b.el.classList.remove('passed'); void b.el.offsetWidth; b.el.classList.add('passed'); });
        start(pick, j);
      }
      if (moved || fresh) drawQueue(w);
    }

    function start(b, j) {
      b.job = j; b.t = 0; mark(b);
      var from = j.tk && j.tk.isConnected ? j.tk.getBoundingClientRect() : (worlds[j.world].key_ || b.win).getBoundingClientRect();
      var go = function () {
        b.img.src = j.pic; b.win.classList.remove('empty'); setP(b, reduce ? 1 : 0);
        b.state.textContent = 'Rendering'; b.t0 = null; b.live = true; loop();
      };
      if (reduce || !from.width) { go(); return; }
      var cr = con.getBoundingClientRect(), to = b.win.getBoundingClientRect();
      var f = document.createElement('span'); f.className = 'flyer';
      var fi = document.createElement('img'); fi.src = j.pic; fi.alt = ''; f.appendChild(fi); con.appendChild(f);
      var fw = f.offsetWidth || 43, sx = to.width / fw;
      var x0 = from.left - cr.left, y0 = from.top - cr.top, x1 = to.left - cr.left, y1 = to.top - cr.top;
      var anim = f.animate([
        { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1)', opacity: 1 },
        { transform: 'translate(' + (x0 + (x1 - x0) * .55) + 'px,' + (Math.min(y0, y1) - 26) + 'px) scale(' + (1 + (sx - 1) * .35) + ')', opacity: 1, offset: .55 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + sx + ')', opacity: .2 }
      ], { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)' });
      anim.onfinish = function () { f.remove(); go(); };
    }

    function finish(b) {
      var j = b.job; b.job = null; b.live = false; setP(b, 1);
      b.state.textContent = b.stopAfter ? 'Stopped · costs only storage' : 'Free';
      if (b.stopAfter) { b.stopAfter = false; stopPod(b, true); }
      var li = document.createElement('li'), btn = document.createElement('button');
      btn.type = 'button'; btn.setAttribute('aria-label', 'Redo this picture on ' + b.name);
      var im = document.createElement('img'); im.src = j.pic; im.alt = ''; btn.appendChild(im); li.appendChild(btn);
      btn.addEventListener('click', function () { add(b.world, { bay: b, pic: j.pic }); });
      done.insertBefore(li, done.firstChild);
      while (done.children.length > 8) done.removeChild(done.lastChild);
      mark(b);
      dispatch(worlds[b.world]);
    }

    var running = false, visible = true, last = 0;
    function loop() { if (!running) { running = true; last = 0; requestAnimationFrame(tick); } }
    function tick(now) {
      var dt = last ? Math.min(80, now - last) : 0; last = now;
      var any = false;
      if (visible && !document.hidden) all.forEach(function (b) {
        if (!b.live) return; any = true;
        b.t += dt; var p = Math.min(1, b.t / b.ms);
        setP(b, reduce ? 1 : Math.pow(p, .8));
        if (reduce) b.bar.style.setProperty('--p', p);
        if (p >= 1) finish(b);
      });
      else any = all.some(function (b) { return b.live; });
      if (any) requestAnimationFrame(tick); else running = false;
    }

    worlds.own.key_ && worlds.own.key_.addEventListener('click', function () { add('own'); });
    worlds.cc.key_ && worlds.cc.key_.addEventListener('click', function () { add('cc'); });

    all.forEach(function (b) {
      if (b.tick) b.tick.addEventListener('change', function () {
        b.el.classList.toggle('off', !b.tick.checked);
        if (!b.job && !b.tick.checked) b.state.textContent = 'Not in use';
        if (!b.job && b.tick.checked) b.state.textContent = 'Free';
        say(b.tick.checked ? b.name + ' is in use again.' : b.name + ' is not used for renders' + (b.job ? '; what it has, it finishes.' : '. The next render passes it by.'));
        mark(b); dispatch(worlds[b.world]);
      });
    });

    function stopPod(b, quiet) {
      b.el.classList.add('stopped'); b.win.classList.add('empty'); b.state.textContent = 'Stopped · costs only storage';
      b.pod.textContent = 'Start'; b.pod.setAttribute('aria-pressed', 'false'); mark(b);
      if (!quiet) say(b.name + ' is stopped. It costs only its storage now, and nothing starts it but you.');
    }
    all.forEach(function (b) {
      if (!b.pod) return;
      b.pod.addEventListener('click', function () {
        if (b.el.classList.contains('stopped')) {
          b.starting = true; b.el.classList.remove('stopped'); b.state.textContent = 'Starting · about 30 seconds';
          b.pod.textContent = 'Stop'; b.pod.setAttribute('aria-pressed', 'true');
          say('You started ' + b.name + '. It takes its turn after your own PCs.'); mark(b);
          setTimeout(function () { b.starting = false; if (!b.job) b.state.textContent = 'Running · ready to render'; mark(b); dispatch(worlds.own); }, reduce ? 300 : 2200);
        } else if (b.job) { b.stopAfter = true; say(b.name + ' finishes this render, then stops.'); }
        else stopPod(b);
      });
    });

    // the start state: windows empty, the history cleared (the static pictures are for a page without JavaScript)
    done.textContent = '';
    all.forEach(function (b) {
      b.win.classList.add('empty'); setP(b, 1);
      if (!b.el.classList.contains('stopped')) b.state.textContent = 'Free';
      mark(b);
    });

    if (window.IntersectionObserver) {
      var demo = false;
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { loop(); if (!demo) { demo = true; ['own', 'own', 'cc', 'own', 'own', 'cc'].forEach(function (k, i) { setTimeout(function () { add(k); }, 400 + i * 650); }); } }
      }, { threshold: .3 }).observe(con);
    }
  }

  /* ── panel 1: ComfyUI on this computer ── */
  var sp = $('[data-panel="server"]');
  if (sp) {
    var lamp = $('.lamp', sp), st = $('.srv-t', sp), cl = $('.cl-t', sp), pr = $('.p-read', sp), keys = $('.p-keys', sp);
    var state = 'ready', timers = [];
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function later(f, ms) { timers.push(setTimeout(f, reduce ? Math.min(ms, 200) : ms)); }
    function set(s) {
      state = s; lamp.className = 'lamp' + (s === 'ready' ? ' on' : s === 'starting' || s === 'rendering' ? ' amber' : '');
      st.textContent = { ready: 'ready', stopped: 'stopped', starting: 'starting', rendering: 'rendering' }[s];
      $('[data-act="stop"]', sp).textContent = s === 'stopped' ? 'Start' : 'Stop';
    }
    function boot(then) {
      set('starting'); cl.textContent = 'Starting server';
      later(function () { cl.textContent = 'Import times for custom nodes: 0.4 seconds'; }, 900);
      later(function () { cl.textContent = 'To see the GUI go to: http://127.0.0.1:8188'; set('ready'); if (then) then(); }, 1900);
    }
    function render() {
      set('rendering'); cl.textContent = 'got prompt'; pr.textContent = 'Rendering on this computer.';
      later(function () { cl.textContent = 'Prompt executed in 41.6 seconds'; set('ready'); pr.textContent = 'Done.'; }, 1700);
    }
    keys.addEventListener('click', function (e) {
      var a = e.target.closest('button'); if (!a) return;
      var act = a.dataset.act; clear();
      var sr = $('[data-act="startrender"]', sp); if (sr && act !== 'startrender') sr.remove();
      if (act === 'stop') {
        if (state === 'stopped') { pr.textContent = 'Started by the app: no console window, no browser tab.'; boot(); }
        else { set('stopped'); cl.textContent = 'Stopped.'; pr.textContent = 'Stopped. It stays off until you start it, or until a render asks.'; }
      } else if (act === 'restart') { pr.textContent = 'Restarting. The lamp turns green when ComfyUI answers.'; boot(function () { pr.textContent = 'Ready again.'; }); }
      else if (act === 'free') { if (state === 'stopped') { pr.textContent = 'Nothing to free: ComfyUI is stopped.'; return; } cl.textContent = 'Models unloaded.'; pr.textContent = 'The models leave the graphics card; ComfyUI keeps running.'; }
      else if (act === 'render') {
        if (state === 'stopped') {
          pr.textContent = 'ComfyUI is not running.';
          var b = document.createElement('button'); b.type = 'button'; b.className = 'pk strong'; b.dataset.act = 'startrender'; b.textContent = 'Start and render';
          keys.appendChild(b); b.focus();
        } else if (state === 'ready') render();
      } else if (act === 'startrender') { a.remove(); pr.textContent = 'Starting ComfyUI, then rendering.'; boot(render); }
    });
  }

  /* ── panel 2: models to the network PC ── */
  var np = $('[data-panel="send"]');
  if (np) {
    var kNet = np.closest('.kind'), xi = $('.x-bar i', np), xn = $('.x-num', np), npr = $('.p-read', np);
    var sendB = $('[data-act="send"]', np), haltB = $('[data-act="halt"]', np), TOTAL = 4.2, got = 0, raf = 0, lt = 0;
    function show() { xi.style.setProperty('--x', got / TOTAL); xn.textContent = got.toFixed(1) + ' of ' + TOTAL + ' GB'; }
    function step(t) {
      var dt = lt ? Math.min(80, t - lt) : 0; lt = t;
      got = Math.min(TOTAL, got + dt / 1000 * .62); show();
      if (got >= TOTAL) { raf = 0; sendB.disabled = false; haltB.disabled = true; sendB.textContent = 'Send it again'; npr.textContent = 'On the PC in the other room. It renders with it now.'; return; }
      raf = requestAnimationFrame(step);
    }
    sendB.addEventListener('click', function () {
      if (got >= TOTAL) got = 0;
      kNet.classList.remove('halted'); sendB.disabled = true; haltB.disabled = false;
      npr.textContent = got > 0 ? 'Going on from ' + got.toFixed(1) + ' GB, where it stopped.' : 'Sending, in pieces of 16 MiB.';
      lt = 0; raf = requestAnimationFrame(step);
    });
    haltB.addEventListener('click', function () {
      cancelAnimationFrame(raf); raf = 0; kNet.classList.add('halted'); sendB.disabled = false; haltB.disabled = true;
      sendB.textContent = 'Send it there'; npr.textContent = 'Stopped at ' + got.toFixed(1) + ' GB. Send it again and it goes on from there.';
    });
    show();
  }

  /* ── panel 3: the cloud PC's idle stop and daily limit ── */
  var pp = $('[data-panel="pod"]');
  if (pp) {
    var plamp = $('.srv .lamp', pp), pt = $('.pod-t', pp), idle = $('.idle', pp), ring = $('.ring', pp), im = $('.idle-m', pp);
    var lim = $('.limit', pp), li = $('.lim-bar i', pp), lv = $('.lim-v', pp), ppr = $('.p-read', pp);
    var rB = $('[data-act="podrender"]', pp), kB = $('[data-act="keep"]', pp);
    var mins = 0, used = .4, pstate = 'running', lifted = false, sure = false, iv = null, seen = false;
    function paint() {
      ring.style.setProperty('--i', mins / 20); im.textContent = mins;
      li.style.setProperty('--l', Math.min(1, used)); lv.textContent = Math.round(used * 100) + ' %';
      lim.classList.toggle('warn', used >= .8 && used < 1); lim.classList.toggle('hit', used >= 1 && !lifted);
      idle.classList.toggle('stopped', pstate !== 'running');
      plamp.className = 'lamp' + (pstate === 'running' ? ' on' : pstate === 'starting' ? ' amber' : '');
      pt.textContent = { running: 'Running · ready to render', stopped: 'Stopped · costs only storage', limit: 'Stopped by your daily limit', starting: 'Starting · about 30 seconds' }[pstate];
      rB.textContent = pstate === 'stopped' ? 'Start' : 'Render on it';
      rB.disabled = pstate === 'limit' || pstate === 'starting';
      kB.hidden = pstate !== 'limit';
    }
    function tickIdle() {
      if (pstate !== 'running' || document.hidden || !seen) return;
      mins++;
      if (mins >= 20) { pstate = 'stopped'; ppr.textContent = 'Twenty minutes without a render: it stopped itself. A stopped cloud PC costs only its storage.'; }
      paint();
    }
    rB.addEventListener('click', function () {
      if (pstate === 'stopped') {
        pstate = 'starting'; mins = 0; paint(); ppr.textContent = 'Starting. Later starts take about half a minute.';
        setTimeout(function () { pstate = 'running'; paint(); ppr.textContent = 'Running again. The idle count starts from zero.'; }, reduce ? 300 : 1600);
        return;
      }
      mins = 0; used = +(used + .13).toFixed(2);
      if (used >= 1 && !lifted) { pstate = 'limit'; ppr.textContent = 'The daily limit is reached: renders to it are refused until midnight, and it stops.'; }
      else if (used >= .8 && !lifted) ppr.textContent = 'Past 80 % of today\'s limit, the app tells you so.';
      else ppr.textContent = 'A render: the idle count starts again from zero.';
      paint();
    });
    kB.addEventListener('click', function () {
      if (!sure) { sure = true; kB.textContent = 'Yes, until midnight'; ppr.textContent = 'Keep going for today? It lifts the limit until midnight.'; return; }
      lifted = true; sure = false; kB.textContent = 'Keep going for today'; pstate = 'running'; mins = 0;
      ppr.textContent = 'Lifted until midnight. Tomorrow the limit holds again.'; paint();
    });
    paint();
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .4 }).observe(pp);
    iv = setInterval(tickIdle, reduce ? 1200 : 700);
  }

  /* ── panel 4: Comfy Cloud twins ── */
  var tp = $('[data-panel="twins"]');
  if (tp) {
    var kc = tp.closest('.kind'), tpr = $('.p-read', tp);
    $$('.seg button', tp).forEach(function (b) {
      b.addEventListener('click', function () {
        var cc = b.dataset.w === 'cc';
        $$('.seg button', tp).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        kc.classList.toggle('cc', cc);
        tpr.textContent = cc ? 'The same workflows, rebuilt from what Comfy Cloud has; where it lacks a node or a model, the twin does without or uses its own.'
          : 'Each twin is made from its local workflow, so a change to one reaches the other.';
      });
    });
  }
})();
