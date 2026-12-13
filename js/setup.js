/* Setup: the assistant console (ticks → the core workflows that come with them; Set it all up runs the five
   phases), the eight-step rail, the checks panel (Download all, Repair, Look again), and the wizard panels
   (pairing by code with Allow/Deny, the rent wizard's steps, Check the key). Everything is shown without
   JavaScript too; scripts only make it move. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function later(f, ms) { return setTimeout(f, reduce ? Math.min(ms, 150) : ms); }

  /* ── the assistant ── */
  var WF = {
    anima: ['Anima — Pipeline v1', 'Anima — Inpaint'],
    illustrious: ['Illustrious — Pipeline v2'],
    flux3: ['FLUX 3 Image — Pipeline v1', 'FLUX 3 Klein — Edit v1'],
    krea2: ['Krea 2 — Landscape / Abstract', 'Krea 2 — Characters', 'Krea 2 — Edit v1', 'Krea 2 — Two pictures v1'],
    qwen21: ['Qwen Image 2.1 — Pipeline v1', 'Qwen Image 2.1 — Edit v1'],
    minimaxh3: ['MiniMax H3 — Video v1', 'MiniMax H3 — Storyboard v1'],
    wan22: ['Wan 2.2 — Video v1'],
    enlarge: ['SeedVR2 — Enlarge v1'],
    joycaption: ['JoyCaption — Reading pictures'],
    acestep: ['Songs with ACE-Step 1.5']
  };
  var LINES = {
    folders: ['Making ComfyUI and ComfyUI Data'],
    comfy: ['Downloading ComfyUI', 'Unpacking ComfyUI'],
    files: ['Writing extra_model_paths.yaml', 'Installing the app’s nodes', 'Installing ComfyUI-KJNodes', 'Installing rgthree-comfy', 'Text encoder, VAE, upscaler: the files your base models need'],
    start: ['Starting server'],
    answer: ['To see the GUI go to: http://127.0.0.1:8188']
  };
  var con = $('.su-console');
  if (con) {
    var boxes = $$('.fams input', con), wfs = $('.wfs', con), go = $('.su-go', con), rd = $('.su-read', con);
    var line = $('.su-line-t', con), state = $('.su-state', con), phases = $$('.phases li', con), busy = false;
    function list() {
      var names = [];
      boxes.forEach(function (b) { if (b.checked) names = names.concat(WF[b.value] || []); });
      var old = $$('li', wfs).map(function (l) { return l.textContent; });
      wfs.textContent = '';
      names.forEach(function (n) { var li = document.createElement('li'); li.textContent = n; if (old.indexOf(n) >= 0) li.style.animation = 'none'; wfs.appendChild(li); });
      if (!names.length) { var e = document.createElement('li'); e.textContent = 'Tick at least one base model'; e.style.background = 'transparent'; e.style.color = 'var(--ink-3)'; e.style.boxShadow = 'none'; wfs.appendChild(e); }
      if (go) go.disabled = busy || !names.length;
    }
    boxes.forEach(function (b) { b.addEventListener('change', function () { if (!busy) reset(); list(); }); });
    var these = $('.su-tick-these', con);
    if (these) these.addEventListener('click', function () {
      boxes.forEach(function (b) { if (['anima', 'illustrious', 'flux3'].indexOf(b.value) >= 0) b.checked = true; });
      if (!busy) reset(); list(); rd.textContent = 'A hint, never a lock: tick whatever you like.';
    });
    function reset() {
      con.classList.remove('su-done'); phases.forEach(function (p) { p.className = ''; });
      state.textContent = 'Five phases, one click'; line.textContent = 'Large files take a while: you can close the window, it goes on.';
    }
    if (go) go.addEventListener('click', function () {
      if (busy) return; busy = true; reset(); list();
      boxes.forEach(function (b) { b.disabled = true; });
      state.textContent = 'Setting everything up';
      rd.textContent = 'Large files take a while. You can close this window; it goes on.';
      var i = 0;
      (function next() {
        if (i > 0) phases[i - 1].className = 'ok';
        if (i >= phases.length) {
          busy = false; con.classList.add('su-done'); state.textContent = 'Done — ComfyUI is running.';
          rd.textContent = 'Next: your first checkpoint. The assistant does not choose one for you.';
          boxes.forEach(function (b) { b.disabled = false; }); list(); return;
        }
        var ph = phases[i], ls = LINES[ph.dataset.ph] || [], k = 0;
        ph.className = 'run';
        (function sub() {
          if (k < ls.length) { line.textContent = ls[k++]; later(sub, 650); }
          else { i++; next(); }
        })();
      })();
    });
    list();
  }

  /* ── the eight steps ── */
  var rail = $('.st-rail');
  if (rail) {
    var tabs = $$('[role="tab"]', rail), pages = $$('.st-page');
    function pick(t, focus) {
      tabs.forEach(function (o) { var on = o === t; o.setAttribute('aria-selected', on ? 'true' : 'false'); o.tabIndex = on ? 0 : -1; });
      pages.forEach(function (p) { p.hidden = p.id !== t.getAttribute('aria-controls'); });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    pick(tabs[0]);
  }

  /* ── checks and repairs ── */
  var np = $('[data-panel="needs"]');
  if (np) {
    var npr = $('.p-read', np), nf = $('.n-files', np);
    function row(n) { return $$('.needs li', np).filter(function (l) { return $('.nd-n', l).textContent === n; })[0]; }
    function set(l, s, txt) { l.dataset.s = s; $('.lamp', l).className = 'lamp' + (s === 'ok' ? ' on' : s === 'part' || s === 'run' ? ' amber' : ''); $('.nd-s', l).textContent = txt; }
    function count() {
      var n = 0; $$('.needs li:not(.packs)', np).forEach(function (l) { if (l.dataset.s !== 'ok') n += +(l.dataset.f || 1); });
      nf.textContent = n ? n + (n > 1 ? ' files' : ' file') + ' to download' : 'Nothing to download';
    }
    var busyN = false;
    np.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || busyN) return;
      var act = b.dataset.act;
      if (act === 'all') {
        var todo = $$('.needs li:not(.packs)', np).filter(function (l) { return l.dataset.s !== 'ok'; });
        if (!todo.length) { npr.textContent = 'Everything you ticked is on the disk.'; return; }
        busyN = true; npr.textContent = 'Downloading the missing files, one after another.';
        todo.forEach(function (l) { set(l, 'run', 'Downloading'); });
        todo.forEach(function (l, i) { later(function () { set(l, 'ok', 'Complete'); count(); if (i === todo.length - 1) { busyN = false; npr.textContent = 'Complete. Present is what is on the disk, nothing else.'; } }, 1100 + i * 900); });
      } else if (act === 'repair') {
        var p = row('Node packs');
        if (p.dataset.s === 'ok') { npr.textContent = 'Every node pack loaded.'; return; }
        busyN = true; set(p, 'run', 'Installing its requirements again'); npr.textContent = 'Repair installs the pack’s requirements again.';
        later(function () { set(p, 'ok', '13 installed'); busyN = false; npr.textContent = 'Repaired. The pack loads again.'; }, 1600);
      } else if (act === 'look') {
        npr.textContent = 'Looked again: what you see is what is on the disk now.';
      }
    });
    count();
  }

  /* ── pairing ── */
  var pp = $('[data-panel="pair"]');
  if (pp) {
    var kp = pp.closest('.kind'), codes = $$('.code', pp), ppr = $('.p-read', pp), ask = $('.pair-ask', pp);
    function newCode() {
      var c = ''; for (var k = 0; k < 6; k++) c += Math.floor(Math.random() * 10);
      c = c.slice(0, 3) + ' ' + c.slice(3);
      codes.forEach(function (el) { el.textContent = c; });
      kp.classList.remove('paired', 'denied'); if (ask) ask.hidden = false;
    }
    pp.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'new') { newCode(); ppr.textContent = 'A new code on both screens. Compare it, then press Allow over there.'; }
      else if (b.dataset.act === 'allow') { kp.classList.add('paired'); ask.hidden = true; ppr.textContent = 'Paired. From now on every request is signed; Forget removes the pairing on both sides.'; }
      else if (b.dataset.act === 'deny') { kp.classList.add('denied'); ask.hidden = true; ppr.textContent = 'Denied on that PC. Show a new code to try again.'; }
    });
  }

  /* ── the rent wizard's steps ── */
  var wz = $('[data-panel="wizard"]');
  if (wz) {
    var wt = $$('.wz-big [role="tab"]', wz), wp = $$('.wz-text p', wz);
    wt.forEach(function (t) {
      t.addEventListener('click', function () {
        wt.forEach(function (o) { o.setAttribute('aria-selected', o === t ? 'true' : 'false'); });
        wp.forEach(function (p) { p.hidden = p.dataset.i !== t.dataset.i; });
      });
    });
  }

  /* ── Check the key ── */
  var ck = $('[data-panel="cckey"]');
  if (ck) {
    var kk = ck.closest('.kind'), cpr = $('.p-read', ck), lamp = $('.acc .lamp', ck);
    $('[data-act="check"]', ck).addEventListener('click', function () {
      lamp.className = 'lamp amber'; cpr.textContent = 'Checking the key, exactly as pasted.';
      later(function () { lamp.className = 'lamp on'; kk.classList.add('ok'); cpr.textContent = 'The key works. The account is a machine of its own now, ready on the Machines page.'; }, 1100);
    });
  }
})();
