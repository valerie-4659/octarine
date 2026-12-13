/* Enlarge: the wipe and the grain focuser on the easel, the engine scale, and the painted regions rendered
   one colour after the other. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ── wipe and focuser ── */
  var wipe = $('.wipe'), range = $('.w-range'), foc = $('.focuser'), fimg = $('.f-img');
  if (wipe) {
    function setW(v) { wipe.style.setProperty('--w', v + '%'); }
    if (range) range.addEventListener('input', function () { setW(range.value); });
    function focus(x, y) { // the grain focuser over (x, y), both 0..1
      if (!foc) return;
      foc.classList.add('on');
      foc.style.setProperty('--fx', (x * 100) + '%'); foc.style.setProperty('--fy', (y * 100) + '%');
      var W = 2400, H = 1600; // the enlarged picture at its own size under the glass
      fimg.style.backgroundSize = W + 'px ' + H + 'px';
      fimg.style.backgroundPosition = (-(x * W) + 84) + 'px ' + (-(y * H) + 84) + 'px';
    }
    wipe.addEventListener('pointermove', function (e) {
      var r = wipe.getBoundingClientRect();
      focus((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    // By keyboard: the arrow keys move the wipe (it is a range input) and the focuser rides on the wipe line.
    if (range) {
      var kb = false;
      range.addEventListener('keydown', function () { kb = true; });
      range.addEventListener('input', function () { if (kb) focus(range.value / 100, .38); });
      range.addEventListener('blur', function () { kb = false; if (foc) foc.classList.remove('on'); });
    }
    wipe.addEventListener('pointerleave', function () { if (foc) foc.classList.remove('on'); });
    if (!reduce && window.IntersectionObserver) new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var t0 = performance.now();
      (function sweep() { var t = Math.min(1, (performance.now() - t0) / 2600), v = 50 + Math.sin(t * Math.PI * 2) * 30 * (1 - t); setW(v.toFixed(1)); if (range) range.value = v; if (t < 1) requestAnimationFrame(sweep); })();
    }, { threshold: .5 }).observe(wipe);
  }

  /* ── the engine scale ── */
  var NOTES = [
    'Plain resize: the picture gets bigger and nothing else happens. Honest to a fault.',
    'Real-ESRGAN: sharper edges, no new ideas. Runs on this computer.',
    'SeedVR2 Enlarge: a free model on your ComfyUI that cleans and sharpens while it keeps the picture as it is.',
    'Kandinsky ImageSR: free on your ComfyUI, with a creativity knob for how much detail it may add.',
    'Topaz: a service on your own key, with its models, faces and colours kept, and variations if you want them.',
    'Magnific: a service on your own key, for when the picture may grow detail it never had.'
  ];
  var engs = $$('.eng'), needle = $('.needle'), er = $('.eng-read');
  engs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      engs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (needle) needle.style.setProperty('--nx', (8 + i * 16.8) + '%');
      if (er) er.textContent = NOTES[i];
    });
  });

  /* ── painted regions ── */
  var paint = $('.rg-paint'), btn = $('.render-all'), rr = $('.rg-read');
  if (paint) {
    // the painted shapes become clip paths for the enlarged layers
    var NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.style.position = 'absolute';
    var inner = '';
    $$('path', paint).forEach(function (p, i) {
      inner += '<clipPath id="clip' + (i + 1) + '" clipPathUnits="objectBoundingBox"><path transform="scale(' + (1 / 1500) + ' ' + (1 / 1000) + ')" d="' + p.getAttribute('d') + '"/></clipPath>';
    });
    defs.innerHTML = '<defs>' + inner + '</defs>';
    document.body.appendChild(defs);
    var NAMES = ['Hair: SeedVR2 Enlarge', 'Face: Topaz, gentle', 'Roses: Kandinsky ImageSR'];
    var running = false;
    if (btn) btn.addEventListener('click', function () {
      if (running) return; running = true;
      $$('.rg-top').forEach(function (t) { t.classList.remove('on'); });
      $$('path', paint).forEach(function (p) { p.classList.remove('done'); });
      rr.textContent = 'Rendering the base first.';
      var step = reduce ? 0 : 1100, i = 0;
      (function next() {
        if (i >= 3) { rr.textContent = 'All three regions rendered, each with its own engine, as placed layers over the base.'; running = false; return; }
        setTimeout(function () {
          $('.rg-' + (i + 1)).classList.add('on'); $$('path', paint)[i].classList.add('done');
          rr.textContent = NAMES[i] + ' is done.'; i++; next();
        }, step);
      })();
    });
  }
})();
