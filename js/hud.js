/* The Floating HUD: drag the real HUD over the other app; Strip / Panel resizes it from the corner nearest the
   screen's (as src/main/hudBounds.ts does, so a HUD parked bottom-right never grows off the screen); Render shows
   it rendering for a moment. Positions are kept in % of the screen. Without JavaScript the panel stands still. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var screen = document.querySelector('.m-screen'), win = document.querySelector('.hud-win');
  if (!screen || !win) return;
  var segs = [].slice.call(document.querySelectorAll('.sg')), renderBtn = document.querySelector('.hd-render');
  var read = document.querySelector('.m-read');
  // sizes in % of the screen (a 1280 × 800 display): panel 420 × 560, strip 310 × 64
  var SIZE = { panel: { w: 32.8, h: 70 }, strip: { w: 24.2, h: 8 } };
  var size = 'panel', x = 65.7, y = 27.5; // top-left in %, the panel parked at the bottom right

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function place() {
    var s = SIZE[size];
    x = clamp(x, 1, 99 - s.w); y = clamp(y, 1.5, 98.5 - s.h);
    win.style.setProperty('--x', x + '%'); win.style.setProperty('--y', y + '%');
  }
  function cornerName() {
    var s = SIZE[size], cx = x + s.w / 2, cy = y + s.h / 2;
    return (cy < 50 ? 'top' : 'bottom') + ' ' + (cx < 50 ? 'left' : 'right');
  }
  function say(t) { if (read) read.textContent = t; }

  function setSize(next) {
    if (next === size) return;
    var a = SIZE[size], b = SIZE[next], cx = x + a.w / 2, cy = y + a.h / 2;
    // keep the HUD's corner that faces the nearest screen corner where it is
    if (cx >= 50) x = x + a.w - b.w;
    if (cy >= 50) y = y + a.h - b.h;
    size = next;
    win.classList.toggle('is-panel', next === 'panel');
    win.classList.toggle('is-strip', next === 'strip');
    segs.forEach(function (g) { g.setAttribute('aria-pressed', g.getAttribute('data-size') === next ? 'true' : 'false'); });
    place();
    say((next === 'panel' ? 'The panel' : 'The strip') + ', grown from the ' + cornerName() + ' corner. ' + (next === 'panel' ? 'The last render, the seed, the render mode, Render, the gallery and the background tasks.' : 'The last render, its seed, Re-render and Stop, in one line.'));
  }
  segs.forEach(function (g) { g.addEventListener('click', function () { setSize(g.getAttribute('data-size')); }); });

  // dragging, by pointer
  var drag = null;
  win.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var r = screen.getBoundingClientRect();
    drag = { px: e.clientX, py: e.clientY, x: x, y: y, w: r.width, h: r.height };
    win.classList.add('dragging');
    win.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  win.addEventListener('pointermove', function (e) {
    if (!drag) return;
    x = drag.x + (e.clientX - drag.px) / drag.w * 100;
    y = drag.y + (e.clientY - drag.py) / drag.h * 100;
    place();
  });
  function drop() {
    if (!drag) return;
    drag = null; win.classList.remove('dragging');
    say('Parked near the ' + cornerName() + ' corner. Strip and panel now grow and shrink from there.');
  }
  win.addEventListener('pointerup', drop);
  win.addEventListener('pointercancel', drop);

  // and by keyboard
  win.addEventListener('keydown', function (e) {
    var d = e.shiftKey ? 8 : 2;
    if (e.key === 'ArrowLeft') x -= d; else if (e.key === 'ArrowRight') x += d;
    else if (e.key === 'ArrowUp') y -= d; else if (e.key === 'ArrowDown') y += d;
    else return;
    e.preventDefault();
    place();
    say('Parked near the ' + cornerName() + ' corner.');
  });

  // Render: the HUD while it renders, then the finished picture again
  if (renderBtn) renderBtn.addEventListener('click', function () {
    renderBtn.disabled = true;
    win.classList.add('rendering');
    say('Rendering: Step 7 / 20 · KSampler (Hires) · picture 2 of 4.' + (size === 'panel' ? ' Stop lights up beside Render.' : ''));
    setTimeout(function () {
      win.classList.remove('rendering');
      renderBtn.disabled = false;
      say('Done. A finished render takes the stage.');
    }, reduce ? 1800 : 3200);
  });

  place();
})();
