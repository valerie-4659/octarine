/* On your phone: the dock's keys slide the phone's screen (a scroll-snap strip, so a swipe works too and the
   keys follow it), and the route of a render: Render on the phone plate sends a pulse to the desktop, on to
   the first machine, and a picture back. Without JavaScript the strip still scrolls and the plates stand still. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ── the dock ── */
  var READ = [
    'Builder: the job’s stages, the cast and the description, with Render in the dock at the bottom. The desktop’s own Builder, on a phone screen.',
    'Characters: your characters from the desktop’s library, with their portraits, their persona and their history.',
    'Results: a picture opened large, the job\u2019s other pictures under it, and what to do next: Keep as final, Render again, Enlarge, Repair, To Canvas and more.',
    'Write: Songs and Stories, saved straight into the desktop’s own copy.',
    'Jobs: Recent, All, Pinned and Temporary. The job you had open last comes back when you return.'
  ];
  var screen = $('.h-screen'), keys = $$('.ck'), read = $('.c-read'), shots = $$('.h-shot');
  if (screen && keys.length) {
    var at = 0;
    function mark(i) {
      if (i === at) return;
      at = i;
      keys.forEach(function (k, j) { k.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      if (read) read.textContent = READ[i];
    }
    keys.forEach(function (k, i) {
      k.addEventListener('click', function () {
        screen.scrollTo({ left: i * screen.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
        mark(i);
      });
    });
    var t = null;
    screen.addEventListener('scroll', function () {
      if (t) cancelAnimationFrame(t);
      t = requestAnimationFrame(function () { mark(Math.round(screen.scrollLeft / Math.max(1, screen.clientWidth))); });
    }, { passive: true });
    // the arrow keys on the focused screen step through it
    screen.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var i = Math.max(0, Math.min(shots.length - 1, at + (e.key === 'ArrowRight' ? 1 : -1)));
      keys[i].click();
    });
    // a resize keeps the shown screen in place
    window.addEventListener('resize', function () { screen.scrollLeft = at * screen.clientWidth; });
  }

  /* ── the route of a render ── */
  var btn = $('.rp-phone .rk'), phone = $('.rp-phone'), toast = $('.rp-toast'), rr = $('.rt-read');
  var lampD = $('.rp-desk .lamp'), lampDt = $('.rp-desk .rp-lamp span');
  var w1 = $('.w1 i'), w2 = $('.w2 i'), mach = $$('.rp-list li');
  var pics = ['hill-painted-a', 'hill-painted-d', 'hill-painted-e', 'hill-painted-c', 'cast-wide', 'hill-painted-f'];
  var img = $('.rp-win img'), grain = $('.rp-win .grain');
  if (!btn || !img) return;
  var n = 0, busy = false;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function pulse(el, cls) { if (reduce) return; el.classList.remove('run', 'back'); void el.offsetWidth; el.classList.add(cls); }
  function develop() {
    if (reduce) { img.style.setProperty('--p', 1); grain.style.setProperty('--p', 1); return Promise.resolve(); }
    return new Promise(function (r) {
      var t0 = performance.now();
      (function f() {
        var p = Math.min(1, (performance.now() - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
        img.style.setProperty('--p', e); grain.style.setProperty('--p', e);
        if (p < 1) requestAnimationFrame(f); else r();
      })();
    });
  }
  btn.addEventListener('click', function () {
    if (busy) return;
    busy = true; btn.disabled = true;
    toast.classList.remove('on');
    var m = mach[0]; // the first free machine; here, this computer is free
    phone.classList.add('waiting');
    rr.textContent = 'The phone sends the job to the desktop.';
    pulse(w1, 'run');
    wait(700).then(function () {
      lampD.className = 'lamp busy'; lampDt.textContent = 'Writing the prompt, sending it on';
      rr.textContent = 'The desktop writes the prompt with its own Builder and sends it to the first free machine.';
      pulse(w2, 'run');
      return wait(700);
    }).then(function () {
      m.querySelector('.lamp').className = 'lamp busy';
      rr.textContent = m.textContent.trim() + ' renders.';
      return wait(1500);
    }).then(function () {
      m.querySelector('.lamp').className = 'lamp on';
      lampDt.textContent = 'Filing the picture under the phone’s job';
      pulse(w2, 'back');
      return wait(700);
    }).then(function () {
      pulse(w1, 'back');
      return wait(700);
    }).then(function () {
      n++;
      img.src = 'assets/img/s/' + pics[n % pics.length] + '.webp';
      img.style.setProperty('--p', 0); grain.style.setProperty('--p', 0);
      phone.classList.remove('waiting');
      return develop();
    }).then(function () {
      toast.classList.add('on');
      lampD.className = 'lamp'; lampDt.textContent = 'Waiting for the phone';
      m.querySelector('.lamp').className = 'lamp';
      rr.textContent = 'Back on the phone, with Render done and a button to open the picture, without leaving the Builder.';
      busy = false; btn.disabled = false;
    });
  });
})();
