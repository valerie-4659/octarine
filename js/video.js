/* Video & Storyboard: the four station keys switch the monitor (the picture starts to move on Make; Edit plays the
   two clips one after the other under a playhead); Made by switches its card; the AI cut adds a version beside the
   Original, a kept piece stays in the next one; the storyboard's rail switches its four steps, the strip picks a shot, "Approve" approves its
   picture, the clip cards render a video or show their picture. Without JavaScript every panel is shown. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ── the console ── */
  var mon = $('.mon'), read = $('.read'), keys = $$('.st'), nextK = $('.next-k');
  if (mon && keys.length) {
    var ca = $('.c-a', mon), cb = $('.c-b', mon), ph = $('.ph', mon), tl = $('.tl', mon);
    var LINES = [
      '<b>Start.</b> Pick the picture to begin from: from Images, the video folder or the Gallery, or drop one in.',
      '<b>Make.</b> The picture starts to move. Made by your own ComfyUI or by a service you connect, on your own key.',
      '<b>Clips.</b> Every video, with the settings it was made with: previews, finished clips, upscales, and where each came from.',
      '<b>Edit.</b> Put the clips on tracks, add text and the song, cross-fade them, and render the cut.'
    ];
    var cur = 0, touched = false, raf = 0, inView = false;
    function stop(v) { if (v) { try { v.pause(); } catch (e) {} } }
    function play(v) { if (!v || reduce || !inView) return; v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function edLoop() {
      cancelAnimationFrame(raf);
      if (cur !== 3) return;
      var a = ca.classList.contains('play') ? ca : cb, t = (a === ca ? 0 : 5) + (a.currentTime || 0);
      if (ph && tl) { var w = tl.querySelector('.tr').getBoundingClientRect().width; ph.style.setProperty('--phx', (Math.min(1, t / 10) * w).toFixed(1) + 'px'); }
      raf = requestAnimationFrame(edLoop);
    }
    function onEnd(e) {
      if (cur !== 3) return;
      var other = e.target === ca ? cb : ca;
      e.target.classList.remove('play'); other.classList.add('play');
      other.currentTime = 0; play(other);
    }
    ca.addEventListener('ended', onEnd); cb.addEventListener('ended', onEnd);
    function show(i) {
      cur = i;
      mon.setAttribute('data-st', i); mon.setAttribute('aria-labelledby', 'st-' + i);
      keys.forEach(function (k, j) { k.setAttribute('aria-selected', j === i ? 'true' : 'false'); k.tabIndex = j === i ? 0 : -1; });
      if (read) read.innerHTML = LINES[i];
      if (nextK) nextK.textContent = i === 3 ? 'From the start' : 'Next station';
      stop(ca); stop(cb); ca.classList.remove('play'); cb.classList.remove('play');
      if (i === 1) { ca.loop = true; ca.currentTime = 0; play(ca); }
      if (i === 3) {
        ca.loop = false; cb.loop = false; ca.classList.add('play'); ca.currentTime = 0;
        if (reduce) { if (ph) ph.style.setProperty('--phx', '0px'); }
        else { play(ca); edLoop(); }
      }
    }
    keys.forEach(function (k, j) {
      k.addEventListener('click', function () { touched = true; show(j); });
      k.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return; e.preventDefault(); touched = true; var n = (j + d + 4) % 4; show(n); keys[n].focus();
      });
    });
    if (nextK) nextK.addEventListener('click', function () { touched = true; show((cur + 1) % 4); });
    show(0);
    if (window.IntersectionObserver) {
      var once = false;
      new IntersectionObserver(function (es) {
        inView = es[0].isIntersecting;
        if (!inView) { stop(ca); stop(cb); return; }
        if (cur === 1) play(ca);
        if (cur === 3) { play(ca.classList.contains('play') ? ca : cb); edLoop(); }
        if (!once && !reduce) { once = true; setTimeout(function () { if (!touched) show(1); }, 2600); }
      }, { threshold: .3 }).observe(mon);
    } else inView = true;
  }

  /* ── Made by ── */
  var mk = $$('.mk-list button'), panes = $$('.mk-pane'), svcName = $('.mk-svc');
  mk.forEach(function (b) {
    b.addEventListener('click', function () {
      mk.forEach(function (o) { o.setAttribute('aria-checked', o === b ? 'true' : 'false'); });
      panes.forEach(function (p) { p.hidden = p.getAttribute('data-k') !== b.getAttribute('data-k'); });
      if (b.dataset.n && svcName) svcName.textContent = b.dataset.n;
    });
  });

  /* ── the AI cut ── */
  var ac = $('.aicut');
  if (ac) {
    var ask = $('.ac-ask', ac), keep = $('.ac-keep', ac), drop = $('.ac-drop', ac), acr = $('.ac-read', ac);
    var set = function (a, k, d, label, line) { ask.disabled = !a; keep.disabled = !k; drop.disabled = !d; ask.textContent = label; acr.textContent = line; };
    set(true, false, false, 'Ask the AI for a cut', 'Your own cut, and the song getting louder under it.');
    ask.addEventListener('click', function () {
      if (!ac.classList.contains('asked')) {
        ac.classList.add('asked');
        set(true, true, true, 'Ask again', 'AI 1: long pieces while it is quiet, short ones after the drop. Your Original is untouched.');
        return;
      }
      ac.classList.add('again');
      set(false, false, true, 'Ask again', ac.classList.contains('kept') ? 'AI 2: a new cut around the piece you kept.' : 'AI 2: another version. AI 1 is still there.');
    });
    keep.addEventListener('click', function () {
      ac.classList.add('kept');
      set(true, false, true, 'Ask again', 'Kept. Ask again, and it stays where it is.');
    });
    drop.addEventListener('click', function () {
      ac.classList.remove('asked', 'again', 'kept');
      set(true, false, false, 'Ask the AI for a cut', 'Your own cut, and the song getting louder under it.');
      ask.focus();
    });
  }

  /* ── the storyboard ── */
  var sb = $('.sb');
  if (sb) {
    var tabs = $$('.sb-rail button', sb), panels = $$('.sb-panel', sb), scenes = $$('.sb-strip button', sb);
    var big = $('.sc-big', sb), img = $('.sc-img', sb), sid = $('.sc-id', sb), stx = $('.sc-txt', sb), choose = $('.sc-choose', sb), msg = $('.sc-msg', sb), cnt = $('.sb-appr', sb);
    var BEATS = [
      'Iris sets out at dawn; mist on the path.',
      'Under the oak she reads until noon.',
      'Sora finds her there, and they laugh.',
      'The wind turns; leaves everywhere.',
      'Dusk on the hill, the first stars.',
      'Two small figures in a wide valley.'
    ];
    var ALTS = ['Picture 1: Iris on a misty path at morning', 'Picture 2: Iris reading under the oak', 'Picture 3: Iris and Sora laughing on the hill', 'Picture 4: a windy autumn day on the hill', 'Picture 5: dusk on the hill', 'Picture 6: Iris and Sora, tiny in a wide valley'];
    var ok = [false, false, false, false, false, false], sc = 0;
    function stage(i) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; if (j === i) t.parentNode.classList.add('seen'); });
      panels.forEach(function (p, j) { p.hidden = j !== i; });
    }
    function scene(i) {
      sc = i;
      scenes.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      var src = scenes[i].querySelector('img');
      img.src = src.getAttribute('src'); img.width = src.width; img.alt = ALTS[i];
      sid.textContent = i + 1; stx.textContent = BEATS[i];
      big.classList.toggle('ok', ok[i]);
      choose.disabled = ok[i];
      msg.textContent = ok[i] ? 'Approved.' : '';
    }
    tabs.forEach(function (t, j) {
      t.addEventListener('click', function () { stage(j); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return; e.preventDefault(); var n = (j + d + tabs.length) % tabs.length; stage(n); tabs[n].focus();
      });
    });
    scenes.forEach(function (b, j) {
      b.addEventListener('click', function () { scene(j); if (+sb.dataset.stage !== 1 && panels[1].hidden) stage(1); });
    });
    if (choose) choose.addEventListener('click', function () {
      ok[sc] = true; scenes[sc].parentNode.classList.add('ok'); big.classList.add('ok'); choose.disabled = true;
      var n = ok.filter(Boolean).length; cnt.textContent = n;
      var nx = ok.indexOf(false);
      msg.textContent = nx >= 0 ? 'Approved. Next: picture ' + (nx + 1) + '.' : 'Every clip has its picture.';
      if (nx >= 0) setTimeout(function () { scene(nx); msg.textContent = 'Next: picture ' + (nx + 1) + '.'; }, reduce ? 0 : 1400);
    });
    stage(0); scene(0);

    // Clips: each one is rendered, or shows its picture
    var hsum = $('.hsum', sb);
    function sum() {
      var hc = $$('.hc', sb), ws = hc.filter(function (c) { return !c.classList.contains('man'); }).length, man = hc.length - ws;
      hsum.textContent = (ws ? 'Render ' + ws + ' clip' + (ws > 1 ? 's' : '') : 'Nothing to render') + (man ? ' · ' + man + ' picture' + (man > 1 ? 's' : '') : '');
    }
    $$('.hc', sb).forEach(function (c) {
      $$('.hc-way button', c).forEach(function (b) {
        b.addEventListener('click', function () {
          var man = b.dataset.w === 'man';
          c.classList.toggle('man', man);
          $$('.hc-way button', c).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          sum();
        });
      });
    });
    sum();
  }
  /* ── Edit, in detail: the output frame and the join tag ── */
  var fmt = $('.fmt');
  if (fmt) {
    var fkeys = $$('.fmt-keys button', fmt), fframe = $('.fmt-frame', fmt), fcap = $('.fmt-cap b', fmt), fread = $('.fmt-read', fmt);
    var NOTES = [
      'A 16:9 clip fills the frame.',
      'A 16:9 clip sits in the middle with black bars; the hatched part is outside the frame and is not rendered.',
      'A square frame: a 16:9 clip gets bars above and below.',
      'A 4:3 frame: Fit keeps the whole picture, Fill lets the edges fall away.',
      'Typed in Custom: the width and the height, both even.',
      'Like a clip: the clip is 1280 × 720 at 23.976, so the cut takes 1280 × 720 at 24 fps.'
    ];
    var pickFmt = function (i) {
      var k = fkeys[i], w = +k.dataset.w, h = +k.dataset.h, landscape = w >= h;
      fkeys.forEach(function (b, j) { b.setAttribute('aria-checked', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      fframe.style.setProperty('--fa', w + ' / ' + h);
      fframe.style.setProperty('--fw', landscape ? '85%' : 'auto');
      fframe.style.height = landscape ? 'auto' : '92%';
      fcap.textContent = w + ' × ' + h;
      fread.textContent = 'Output ' + w + ' × ' + h + ' · 24 fps. ' + NOTES[i];
    };
    fkeys.forEach(function (b, i) {
      b.addEventListener('click', function () { pickFmt(i); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (i + d + fkeys.length) % fkeys.length;
        pickFmt(n); fkeys[n].focus();
      });
    });
    pickFmt(0);
  }
  var jtl = $('.join-tl');
  if (jtl) {
    var jtag = $('.join-tag.js-only', jtl), jread = $('.join-read');
    var JK = [
      ['cut', 'Cut', 'A plain cut. Click the tag.'],
      ['crossfade', 'Crossfade', 'Crossfade: the two clips overlap and blend. A new transition starts at 12 frames.'],
      ['dip', 'Dip', 'Dip: through black.'],
      ['dipw', 'Dip to white', 'Dip to white: a white flash between the clips.']
    ];
    var ji = 0;
    if (jtag) jtag.addEventListener('click', function () {
      ji = (ji + 1) % JK.length;
      jtl.setAttribute('data-k', JK[ji][0]); jtag.textContent = JK[ji][1]; jread.textContent = JK[ji][2];
    });
  }
})();
