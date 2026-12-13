/* From a picture: the copy stand (framing, zoom, soften, strength, free the background), the light box
   (Hold the picture, Depth range, the schedule), the drafting board (layout boxes in each model's form)
   and the Blender monitor. The arithmetic is the app's: services/img2imgReframe.ts (one point in the
   middle, grey beyond the edge), img2imgSoften.ts / depthHold.ts (cells, enlarged in doublings, linear
   range), depthSchedule.ts (the line under the chart), engine/layoutPrompt.ts (the three box forms).
   Only drawImage is used on the pictures, never getImageData, so it also runs from file://. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function radio(group, onPick) {
    var bs = $$('button[role="radio"]', group);
    bs.forEach(function (b) {
      b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); onPick(b); });
      b.addEventListener('keydown', function (e) {
        var i = bs.indexOf(b), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return; e.preventDefault(); var n = bs[(i + d + bs.length) % bs.length]; n.focus(); n.click();
      });
    });
  }
  function load(src, cb) { var i = new Image(); i.onload = function () { cb(i); }; i.src = src; }
  // depthHold.ts cellSize + enlargeSteps: shrink so the SHORT side is `cells`, then double up to full size.
  function cellsInto(src, sw, sh, cells, out) {
    var octx = out.getContext('2d'), W = out.width, H = out.height;
    var short = Math.min(W, H);
    if (!cells || short <= cells) { octx.drawImage(src, 0, 0, sw, sh, 0, 0, W, H); return; }
    var k = short / cells, w = Math.max(1, Math.round(W / k)), h = Math.max(1, Math.round(H / k));
    var a = document.createElement('canvas'); a.width = w; a.height = h;
    var c = a.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
    while (w * 2 < W && h * 2 < H) {
      var b = document.createElement('canvas'); b.width = w * 2; b.height = h * 2;
      var bc = b.getContext('2d'); bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'low';
      bc.drawImage(a, 0, 0, w, h, 0, 0, w * 2, h * 2); a = b; w *= 2; h *= 2;
    }
    octx.imageSmoothingEnabled = true; octx.drawImage(a, 0, 0, w, h, 0, 0, W, H);
  }

  /* ── the copy stand ── */
  var frame = $('.st-frame'), cv = $('.st-canvas');
  if (frame && cv && cv.getContext) {
    var SHAPES = { landscape: [1216, 832], portrait: [832, 1216], square: [1024, 1024] };
    var EMPTY = '#808080';
    // the two figures in the picture (1200 × 896), traced by hand for this page — the app finds them with BiRefNet
    var FIG = [
      [650,280,690,290,705,330,700,370,722,395,722,560,715,600,700,640,702,760,690,790,690,830,640,830,615,800,585,805,576,790,600,760,605,700,600,640,578,620,570,560,575,420,590,380,582,330,600,300],
      [885,298,920,310,930,345,925,378,950,395,962,500,965,600,950,610,945,665,910,670,905,790,922,805,922,832,880,832,870,790,860,700,850,700,842,790,838,815,806,812,812,790,830,760,835,670,805,665,812,520,800,470,790,450,760,450,752,430,770,420,795,420,820,385,848,375,845,340,852,310]
    ];
    var st = { shape: 'landscape', fx: 0.5, fy: 0.5, zoom: 1, soft: 0, str: 0.5, freed: false, kept: 0.5 };
    var pic = null, work = document.createElement('canvas');
    var zoomIn = $('#st-zoom'), zoomOut = zoomIn && zoomIn.nextElementSibling, strIn = $('#st-str'), strOut = strIn && strIn.closest('.st-row').querySelector('output');
    var read = $('.st-read'), freeBtn = $('.st-free-btn');
    function win() { // the window of the picture the frame shows, in picture pixels
      var s = SHAPES[st.shape], W = pic.naturalWidth, H = pic.naturalHeight, ar = s[0] / s[1];
      var fw = W / H > ar ? H * ar : W, fh = fw / ar; // the window that fits
      var ww = fw / st.zoom, wh = fh / st.zoom;
      return { x: st.fx * W - ww / 2, y: st.fy * H - wh / 2, w: ww, h: wh };
    }
    function draw() {
      if (!pic) return;
      var s = SHAPES[st.shape]; cv.width = s[0]; cv.height = s[1]; work.width = s[0]; work.height = s[1];
      var g = work.getContext('2d'), w = win(), sx = s[0] / w.w;
      g.fillStyle = EMPTY; g.fillRect(0, 0, s[0], s[1]);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      // only the part of the window that lies on the picture; the rest stays grey
      var x0 = Math.max(0, w.x), y0 = Math.max(0, w.y), x1 = Math.min(pic.naturalWidth, w.x + w.w), y1 = Math.min(pic.naturalHeight, w.y + w.h);
      if (x1 > x0 && y1 > y0) g.drawImage(pic, x0, y0, x1 - x0, y1 - y0, (x0 - w.x) * sx, (y0 - w.y) * sx, (x1 - x0) * sx, (y1 - y0) * sx);
      var c = cv.getContext('2d');
      if (st.soft) cellsInto(work, s[0], s[1], st.soft, cv); else c.drawImage(work, 0, 0);
      if (st.freed) { // the freed area: everything but the two of them
        c.save(); c.beginPath(); c.rect(0, 0, s[0], s[1]);
        FIG.forEach(function (p) { for (var i = 0; i < p.length; i += 2) { var X = (p[i] - w.x) * sx, Y = (p[i + 1] - w.y) * sx; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); });
        c.fillStyle = 'rgba(210, 252, 74, .30)'; c.fill('evenodd');
        c.setLineDash([10, 7]); c.lineWidth = 3; c.strokeStyle = 'rgba(20, 26, 5, .8)';
        c.beginPath(); FIG.forEach(function (p) { for (var i = 0; i < p.length; i += 2) { var X = (p[i] - w.x) * sx, Y = (p[i + 1] - w.y) * sx; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); }); c.stroke();
        c.restore();
      }
      say();
    }
    function pct(v) { return Math.round(v * 100) + '%'; }
    function say() {
      var w = win(), W = pic.naturalWidth, H = pic.naturalHeight;
      var past = w.x < -0.5 || w.y < -0.5 || w.x + w.w > W + 0.5 || w.y + w.h > H + 0.5;
      var where = st.zoom === 1 && Math.abs(st.fx - 0.5) < 0.005 && Math.abs(st.fy - 0.5) < 0.005 ? 'The whole picture fits the frame, centred.' :
        'The middle of the frame: ' + pct(st.fx) + ' across, ' + pct(st.fy) + ' down' + (st.zoom > 1 ? ', zoomed ' + st.zoom.toFixed(2) + '×' : '') + '.' + (past ? ' Past the edge the frame is grey.' : '');
      var how = st.freed ? ' Redraws ' + st.str.toFixed(2) + ' in the freed area only; the two of them keep ' + st.kept.toFixed(2) + '.' : ' Redraws ' + st.str.toFixed(2) + ' everywhere.';
      var soft = st.soft && st.str < 0.6 ? ' Softened: below about 0.6 the render stays blurred.' : '';
      if (read) read.textContent = where + how + soft;
    }
    load(frame.querySelector('.st-still').currentSrc || frame.querySelector('.st-still').src, function (img) { pic = img; frame.classList.add('live'); draw(); });
    radio($('[aria-labelledby="lab-shape"]'), function (b) { st.shape = b.getAttribute('data-shape'); frame.setAttribute('data-shape', st.shape); draw(); });
    radio($('[aria-labelledby="lab-soft"]'), function (b) { st.soft = +b.getAttribute('data-soft'); draw(); });
    function setZoom(z) { st.zoom = Math.max(1, Math.min(2.6, z)); if (zoomIn) zoomIn.value = st.zoom; if (zoomOut) zoomOut.textContent = st.zoom.toFixed(2) + '×'; draw(); }
    if (zoomIn) zoomIn.addEventListener('input', function () { setZoom(+zoomIn.value); });
    if (strIn) strIn.addEventListener('input', function () { st.str = +strIn.value; if (strOut) strOut.textContent = st.str.toFixed(2); draw(); });
    if (freeBtn) freeBtn.addEventListener('click', function () {
      st.freed = !st.freed; freeBtn.setAttribute('aria-pressed', st.freed ? 'true' : 'false');
      freeBtn.textContent = st.freed ? 'Background freed' : 'Free the background';
      if (st.freed) { st.kept = st.str; st.str = Math.max(st.str, 0.85); if (strIn) strIn.value = st.str; if (strOut) strOut.textContent = st.str.toFixed(2); }
      draw(); // taken off, the slider stays where it is — as in the app
    });
    // drag the picture: the point in the middle follows; it may reach the very edge
    var drag = null;
    cv.addEventListener('pointerdown', function (e) { if (!pic) return; drag = { x: e.clientX, y: e.clientY, fx: st.fx, fy: st.fy }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return; var r = cv.getBoundingClientRect(), w = win();
      st.fx = Math.max(0, Math.min(1, drag.fx - (e.clientX - drag.x) / r.width * w.w / pic.naturalWidth));
      st.fy = Math.max(0, Math.min(1, drag.fy - (e.clientY - drag.y) / r.height * w.h / pic.naturalHeight));
      draw();
    });
    cv.addEventListener('pointerup', function () { drag = null; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); setZoom(st.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06)); }, { passive: false });
    cv.setAttribute('tabindex', '0'); cv.removeAttribute('aria-hidden');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The picture in the render\'s frame. Arrow keys move it, plus and minus zoom.');
    cv.addEventListener('keydown', function (e) {
      var d = 0.02, k = e.key;
      if (k === 'ArrowLeft') st.fx = Math.min(1, st.fx + d); else if (k === 'ArrowRight') st.fx = Math.max(0, st.fx - d);
      else if (k === 'ArrowUp') st.fy = Math.min(1, st.fy + d); else if (k === 'ArrowDown') st.fy = Math.max(0, st.fy - d);
      else if (k === '+' || k === '=') { setZoom(st.zoom + 0.1); e.preventDefault(); return; } else if (k === '-') { setZoom(st.zoom - 0.1); e.preventDefault(); return; }
      else return;
      e.preventDefault(); draw();
    });
  }

  /* ── the light box: Hold the picture, Depth range, the schedule ── */
  var lb = $('.lightbox');
  if (lb) {
    var HOLD_H = {
      0: 'The map as it was read — every limb and fold. The pose comes out the way the picture has it.',
      40: 'Softened until arms and hands melt into the body: where each person stands, how they lean and turn stays — the arms, the hands and the face are left to the prompt.',
      12: 'Only soft patches are left: who stands where and how near. The pose itself is the prompt’s — use it for a different pose, or a new shared pose of two people.'
    };
    var RANGE_H = { 0: 'The map from pure black (far) to pure white (near), as it is.', 16: 'Shortened by 16 of 255 at each chosen end — the depth a little flatter, every shape kept.', 40: 'Shortened by 40 of 255 at each chosen end — the depth clearly flatter, every shape kept.' };
    var ENDS_H = { both: 'No pure black and no pure white.', far: 'No pure black: the background is no longer infinitely far — the model may put something there.', near: 'No pure white: what is nearest no longer presses against the camera.' };
    var d = { hold: 0, range: 0, ends: 'both', free: 0.31, end: 25 }, STEPS = 12;
    var map = null, out = $('.lb-canvas'), full = document.createElement('canvas'); full.width = 1216; full.height = 832;
    var funcs = $$('#rf-range feFuncR, #rf-range feFuncG, #rf-range feFuncB');
    function drawMap() {
      if (!map || !out) return;
      full.getContext('2d').clearRect(0, 0, 1216, 832);
      cellsInto(map, map.naturalWidth, map.naturalHeight, d.hold, full);
      var o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(full, 0, 0, out.width, out.height);
      var lo = d.ends === 'near' ? 0 : d.range, hi = d.ends === 'far' ? 255 : 255 - d.range; // depthHold.ts rangeBounds
      funcs.forEach(function (f) { f.setAttribute('slope', ((hi - lo) / 255).toFixed(4)); f.setAttribute('intercept', (lo / 255).toFixed(4)); });
      out.style.filter = d.range ? 'url(#rf-range)' : 'none';
      out.parentNode.classList.add('live');
    }
    var sentStill = $('.lb-sent-still');
    load(sentStill.currentSrc || sentStill.src, function (img) { map = img; sentStill.style.visibility = 'hidden'; drawMap(); });
    radio($('[aria-labelledby="lab-hold"]'), function (b) { d.hold = +b.getAttribute('data-hold'); $('.hold-h').textContent = HOLD_H[d.hold]; drawMap(); });
    function rangeText() { $('.range-h').textContent = RANGE_H[d.range] + (d.range ? ' ' + ENDS_H[d.ends] : ''); }
    radio($('[aria-labelledby="lab-range"]'), function (b) { d.range = +b.getAttribute('data-range'); rangeText(); drawMap(); });
    radio($('.ends-seg'), function (b) { d.ends = b.getAttribute('data-ends'); rangeText(); drawMap(); });
    // depthSchedule.ts: the line under the chart, and the follow slider's value
    function schedule() {
      var w = Math.max(0, Math.min(1, 1 - d.free)), e = d.end / 100, first = null, last = null;
      for (var i = 0; i < STEPS; i++) if (i / STEPS < e - 1e-9) { if (first === null) first = i + 1; last = i + 1; }
      var line;
      if (w <= 0 || first === null) line = 'The map is not read in any step — the prompt alone decides.';
      else {
        var share = e >= 1 ? 'the whole schedule' : 'the first ' + d.end + '%';
        var steps = ' (' + (first === last ? 'step ' + first : 'steps ' + first + '–' + last) + ' of ' + STEPS + ')';
        line = 'The map steers ' + share + steps + ' at weight ' + w.toFixed(2) + (e >= 1 ? '' : ', the prompt alone the rest') + '.';
      }
      $('.lb-line').textContent = line;
      var follow = d.end >= 100 ? '100% · all ' + STEPS + ' steps' : last === null ? d.end + '% · no step' : d.end + '% · until step ' + last + ' of ' + STEPS;
      $('#dp-long').parentNode.querySelector('output').textContent = follow;
      $('#dp-free').closest('.fr').querySelector('output').textContent = d.free.toFixed(2);
      var blue = $('.ch-blue'); blue.style.setProperty('--len', d.end + '%'); blue.style.setProperty('--h', (w * 100).toFixed(1) + '%');
    }
    $('#dp-free').addEventListener('input', function () { d.free = +this.value; schedule(); });
    $('#dp-long').addEventListener('input', function () { d.end = +this.value; schedule(); });
    schedule();
  }

  /* ── the drafting board: layout boxes, in each model's own form (engine/layoutPrompt.ts) ── */
  var board = $('.board');
  if (board) {
    var PROMPT = 'Two women talk beside a lone tree on a hilltop at dusk.';
    var W = 1216, H = 832, fmt = 'moss';
    var people = [
      { name: 'Iris', desc: 'Iris, long wavy red hair, green eyes, freckles', bbox: [60, 60, 980, 540] },
      { name: 'Sora', desc: 'Sora, black bob haircut, blunt bangs, brown eyes', bbox: [60, 460, 980, 940] }
    ];
    var boxes = $$('.bd-box', board), print = $('.bd-print', board), pic = $('.bd-pic', board);
    function r9(x) { return Math.round(x * 1e9) / 1e9; }
    function f3(x) { // Python's f"{x:.3f}", a tie to the even digit
      var s = x * 1000; if (Number.isInteger(x * 2000) && !Number.isInteger(s)) { var dn = Math.floor(s), n = dn % 2 === 0 ? dn : dn + 1; return (n / 1000).toFixed(3); }
      return x.toFixed(3);
    }
    function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
    function els() { return people.slice().sort(function (a, b) { return a.bbox[1] - b.bbox[1]; }); }
    function moss() {
      var items = els().map(function (p) {
        var b = p.bbox;
        return { label: 'character', caption: p.desc, bbox: [Math.floor(r9(b[0] * H / 1000)) - Math.floor(H / 2), Math.floor(r9(b[1] * W / 1000)) - Math.floor(W / 2), Math.ceil(r9(b[2] * H / 1000)) - Math.floor(H / 2), Math.ceil(r9(b[3] * W / 1000)) - Math.floor(W / 2)] };
      });
      return JSON.stringify({ summary: { caption: PROMPT }, items: items, bbox_coord_space: 'abs_centralized', bbox_format: 'yxyx' });
    }
    function flux3() {
      return PROMPT + ' [' + els().map(function (p, i) { return '{"id": "obj_' + (i + 1) + '", "bbox": [' + p.bbox.join(', ') + '], "desc": ' + JSON.stringify(p.desc) + '}'; }).join(', ') + ']';
    }
    function ming() {
      var g = gcd(W, H);
      var layers = [{ description: PROMPT, coordinates: 'cx: 0.500, cy: 0.500, w: 1.000, h: 1.000', hierarchy_and_relation: '', color_specs: [] }].concat(els().map(function (p) {
        var b = p.bbox, left = Math.max(0, b[1] / 1000), top = Math.max(0, b[0] / 1000), w = Math.min(1, b[3] / 1000) - left, h = Math.min(1, b[2] / 1000) - top;
        return { description: p.desc, coordinates: 'cx: ' + f3(left + w / 2) + ', cy: ' + f3(top + h / 2) + ', w: ' + f3(w) + ', h: ' + f3(h), hierarchy_and_relation: '', color_specs: [] };
      }));
      return JSON.stringify({ canvas_settings: { aspect_ratio: W / g + ':' + H / g, ambient_lighting: '', image_style: '' }, layers: layers });
    }
    function show() {
      boxes.forEach(function (el, i) { var b = people[i].bbox; el.style.setProperty('--y0', b[0] / 10 + '%'); el.style.setProperty('--x0', b[1] / 10 + '%'); el.style.setProperty('--y1', b[2] / 10 + '%'); el.style.setProperty('--x1', b[3] / 10 + '%'); });
      print.textContent = fmt === 'moss' ? moss() : fmt === 'flux3' ? flux3() : ming();
    }
    radio($('.bd-model', board), function (b) { fmt = b.getAttribute('data-fmt'); show(); });
    function move(i, dy, dx) {
      var b = people[i].bbox, h = b[2] - b[0], w = b[3] - b[1];
      var y0 = Math.round(Math.max(0, Math.min(1000 - h, b[0] + dy))), x0 = Math.round(Math.max(0, Math.min(1000 - w, b[1] + dx)));
      people[i].bbox = [y0, x0, y0 + h, x0 + w];
      if (!boxes[i].classList.contains('hand')) { boxes[i].classList.add('hand'); boxes[i].querySelector('span').textContent = 'drawn by hand'; }
      show();
    }
    boxes.forEach(function (el, i) {
      var g = null;
      el.addEventListener('pointerdown', function (e) { g = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', function (e) {
        if (!g) return; var r = pic.getBoundingClientRect();
        var dx = (e.clientX - g.x) / r.width * 1000, dy = (e.clientY - g.y) / r.height * 1000;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        g = { x: e.clientX, y: e.clientY }; move(i, dy, dx);
      });
      el.addEventListener('pointerup', function () { g = null; });
      el.addEventListener('keydown', function (e) {
        var s = e.shiftKey ? 50 : 10, m = { ArrowLeft: [0, -s], ArrowRight: [0, s], ArrowUp: [-s, 0], ArrowDown: [s, 0] }[e.key];
        if (!m) return; e.preventDefault(); move(i, m[0], m[1]);
      });
    });
    show();
  }

  /* ── the monitor: Take the depth map ── */
  var mon = $('.monitor'), take = $('.mo-take');
  if (mon && take) {
    var status = $('.mo-status'), busy = false;
    take.addEventListener('click', function () {
      if (busy) return;
      if (mon.classList.contains('taken')) { mon.classList.remove('taken'); status.textContent = 'Blender connected'; take.textContent = 'Take the depth map'; return; }
      busy = true; take.textContent = 'Taking the depth map…';
      setTimeout(function () {
        mon.classList.add('taken'); busy = false; take.textContent = 'Back to the camera view';
        status.textContent = 'Taken: the grey picture is the reference, the map goes to the depth road';
      }, reduce ? 0 : 500);
    });
  }
})();
