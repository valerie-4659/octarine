/* PicGen — the site's own little "renderer". It draws a seeded landscape (a hill, a lone tree, a person in a
   green coat) so the pages can show what a seed, a Draft, a Prod, another model or a repair DO, without
   pretending to be anybody's real picture. Same seed = same composition; the style says which model drew it.
   Diffuser animates a canvas from noise to the picture: coarse structure first, detail last. */
(function () {
  'use strict';

  function rng(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ── colour helpers ── */
  function hex2rgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
  function rgb2hex(c) { return '#' + c.map(function (x) { x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function sat(h, k) {
    var c = hex2rgb(h), g = (c[0] * .3 + c[1] * .59 + c[2] * .11);
    return rgb2hex([g + (c[0] - g) * k, g + (c[1] - g) * k, g + (c[2] - g) * k]);
  }
  function alpha(h, a) { var c = hex2rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  var SKIES = {
    day: ['#79a9e6', '#b9d3ec', '#f1e6c8'],
    dusk: ['#7d6bb8', '#d88d7c', '#f0bf7a'],
    night: ['#151d33', '#2c3458', '#5d5778'],
    dawn: ['#9fb6df', '#e9b8a8', '#f6e3b4']
  };
  var LAND = [ // far → near, per mood
    ['#9db8a6', '#6f9a7a', '#3f7354', '#1f3d2c'],
    ['#b0a0b8', '#8a7a8f', '#5b4d5e', '#2b2230'],
    ['#a7b4c9', '#7486a3', '#45526d', '#1d2436'],
    ['#c4b38a', '#9c8a5c', '#6b5c35', '#33291a'],
    ['#9cc0bd', '#5f9592', '#336966', '#163533']
  ];

  /* The composition: everything a seed decides. */
  function compose(seed) {
    var r = rng(seed * 7919 + 13);
    var moods = ['day', 'dusk', 'night', 'dawn'];
    var mood = moods[Math.floor(r() * moods.length)];
    var land = LAND[Math.floor(r() * LAND.length)];
    var hills = [];
    for (var i = 0; i < 4; i++) {
      hills.push({
        y: .46 + i * .115 + (r() - .5) * .05,
        a1: .02 + r() * .05 + i * .008, f1: 1.2 + r() * 2.2, p1: r() * 6.28,
        a2: .01 + r() * .02, f2: 4 + r() * 6, p2: r() * 6.28,
        c: land[i]
      });
    }
    var treeX = .18 + r() * .64;
    return {
      seed: seed, mood: mood, sky: SKIES[mood],
      sun: { x: .14 + r() * .72, y: .14 + r() * .2, r: .045 + r() * .05 },
      hills: hills,
      tree: { x: treeX, h: .2 + r() * .1, w: .07 + r() * .05, lobes: 3 + Math.floor(r() * 3), lean: (r() - .5) * .3 },
      who: { x: treeX + (r() < .5 ? -1 : 1) * (.08 + r() * .05), h: .15 + r() * .04, face: r() < .5 ? -1 : 1 },
      birds: Math.floor(r() * 4),
      bseed: Math.floor(r() * 1e6)
    };
  }

  function ridge(h, x) { return h.y + Math.sin(x * h.f1 * 6.28 + h.p1) * h.a1 + Math.sin(x * h.f2 * 6.28 + h.p2) * h.a2; }

  /* How each model draws the same composition. Not a claim about the models — a way to see "same seed,
     another model": same place, same tree, same person, another hand. */
  var STYLES = {
    krea:   { name: 'Krea 2',      flat: false, line: 0,   haze: .55, grain: .55, sat: 1,    bands: 0, soft: 0 },
    anima:  { name: 'Anima',       flat: true,  line: 1.6, haze: .3,  grain: 0,   sat: 1.18, bands: 6, soft: 0 },
    illu:   { name: 'Illustrious', flat: true,  line: 2.8, haze: .08, grain: 0,   sat: 1.45, bands: 3, soft: 0, dots: true },
    flux:   { name: 'FLUX.1 dev',  flat: false, line: 0,   haze: .85, grain: .3,  sat: .82,  bands: 0, soft: 1 }
  };

  function paint(ctx, W, H, c, style, detail) {
    var st = STYLES[style] || STYLES.krea, d = detail || 0, r = rng(c.bseed);
    var S = function (h) { return sat(h, st.sat); };
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // sky
    var horizon = c.hills[0].y * H;
    if (st.bands) {
      for (var b = 0; b < st.bands; b++) {
        var t = b / (st.bands - 1 || 1);
        ctx.fillStyle = S(t < .5 ? mix(c.sky[0], c.sky[1], t * 2) : mix(c.sky[1], c.sky[2], (t - .5) * 2));
        ctx.fillRect(0, horizon * b / st.bands - 1, W, horizon / st.bands + 2 + (b === st.bands - 1 ? H : 0));
      }
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, horizon + H * .1);
      g.addColorStop(0, S(c.sky[0])); g.addColorStop(.6, S(c.sky[1])); g.addColorStop(1, S(c.sky[2]));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // stars
    if (c.mood === 'night') {
      ctx.fillStyle = '#f6f0dc';
      for (var s = 0; s < 40 + d * 60; s++) { var sx = r() * W, sy = r() * horizon * .9, sr = (r() * .9 + .3) * (W / 640) * (s < 40 ? 1 : .6); ctx.globalAlpha = .4 + r() * .6; ctx.fillRect(sx, sy, sr * 1.6, sr * 1.6); }
      ctx.globalAlpha = 1;
    }
    // sun or moon
    var sunC = c.mood === 'night' ? '#efe8cf' : c.mood === 'day' ? '#fff3c4' : '#ffd38a';
    var sx0 = c.sun.x * W, sy0 = c.sun.y * H, sr0 = c.sun.r * W;
    if (!st.flat) {
      var gl = ctx.createRadialGradient(sx0, sy0, sr0 * .6, sx0, sy0, sr0 * (3 + st.haze * 2));
      gl.addColorStop(0, alpha(sunC, .55)); gl.addColorStop(1, alpha(sunC, 0));
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = S(sunC); ctx.beginPath(); ctx.arc(sx0, sy0, sr0, 0, 6.283); ctx.fill();
    if (st.line) { ctx.strokeStyle = '#231c18'; ctx.lineWidth = st.line * W / 640; ctx.stroke(); }
    if (d > 0 && c.mood !== 'night') {
      ctx.strokeStyle = alpha(sunC, .35 * d); ctx.lineWidth = W / 640;
      for (var k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(sx0, sy0, sr0 * (1 + k * .32), 0, 6.283); ctx.stroke(); }
    }
    // birds
    ctx.strokeStyle = c.mood === 'night' ? '#d8d2c0' : '#2a2420'; ctx.lineWidth = 1.3 * W / 640;
    for (var bi = 0; bi < c.birds; bi++) {
      var bx = (.2 + r() * .6) * W, by = (.12 + r() * .2) * H, bw = (6 + r() * 5) * W / 640;
      ctx.beginPath(); ctx.moveTo(bx - bw, by - bw * .4); ctx.quadraticCurveTo(bx - bw * .4, by - bw * .55, bx, by); ctx.quadraticCurveTo(bx + bw * .4, by - bw * .55, bx + bw, by - bw * .4); ctx.stroke();
    }
    (c.extras || []).forEach(function (x) { if (x.type === 'cloud') drawCloud(ctx, W, H, x, st, S, c); });
    // hills, back to front
    for (var i = 0; i < c.hills.length; i++) {
      var h = c.hills[i], far = 1 - i / (c.hills.length - 1);
      var col = S(mix(h.c, c.sky[2], st.haze * far * .75));
      ctx.beginPath(); ctx.moveTo(0, H);
      for (var x = 0; x <= 64; x++) ctx.lineTo(x / 64 * W, ridge(h, x / 64) * H);
      ctx.lineTo(W, H); ctx.closePath();
      if (st.flat) ctx.fillStyle = col;
      else { var hg = ctx.createLinearGradient(0, (h.y - .08) * H, 0, H); hg.addColorStop(0, mix(col, c.sky[2], .18)); hg.addColorStop(1, mix(col, '#000000', .25)); ctx.fillStyle = hg; }
      ctx.fill();
      if (st.line) { ctx.strokeStyle = '#231c18'; ctx.lineWidth = st.line * W / 640 * (i === 3 ? 1 : .8); ctx.stroke(); }
      if (d > 0) { // rim light along the ridge
        ctx.strokeStyle = alpha(c.sky[2], .45 * d * (1 - i * .18)); ctx.lineWidth = 1.4 * W / 640;
        ctx.beginPath(); for (x = 0; x <= 64; x++) { var yy = ridge(h, x / 64) * H + 1.5; if (x) ctx.lineTo(x / 64 * W, yy); else ctx.moveTo(0, yy); } ctx.stroke();
      }
      if (st.dots && i >= 2) { // halftone shading on the near hills
        ctx.fillStyle = 'rgba(20,14,10,.18)';
        var step = 7 * W / 640;
        for (var hy = h.y * H; hy < H; hy += step) for (var hx = ((hy / step) % 2) * step / 2; hx < W; hx += step) { if (hy > ridge(h, hx / W) * H + 4) { ctx.beginPath(); ctx.arc(hx, hy, step * .22, 0, 6.283); ctx.fill(); } }
      }
      if (i === 2) drawTree(ctx, W, H, c, st, S, d);
    }
    // grass on the front hill (detail)
    if (d > 0) {
      var fh = c.hills[3];
      ctx.strokeStyle = alpha(mix(fh.c, c.sky[2], .3), .55 * d); ctx.lineWidth = 1 * W / 640;
      for (var gk = 0; gk < 260; gk++) {
        var gx = r() * W, gy = ridge(fh, gx / W) * H + r() * (H * .25);
        if (gy > H) continue;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (r() - .5) * 4 * W / 640, gy - (3 + r() * 6) * W / 640); ctx.stroke();
      }
    }
    (c.extras || []).forEach(function (x) { if (x.type !== 'cloud') drawThing(ctx, W, H, x, st, S, c, r); });
    // grain
    if (st.grain && d > 0) {
      for (var n = 0; n < 1400 * st.grain; n++) { ctx.fillStyle = r() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; ctx.fillRect(r() * W, r() * H, 1.2 * W / 640, 1.2 * W / 640); }
    }
    if (st.soft) { // a lens: warm wash and a vignette
      ctx.fillStyle = alpha(c.sky[2], .1); ctx.fillRect(0, 0, W, H);
      var vg = ctx.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, W * .7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,6,2,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawTree(ctx, W, H, c, st, S, d) {
    var t = c.tree, hl = c.hills[2], bx = t.x * W, by = ridge(hl, t.x) * H + 2;
    var th = t.h * H, tw = t.w * W;
    var dark = S(mix(hl.c, '#000000', .45)), u = W / 640;
    ctx.fillStyle = dark; ctx.strokeStyle = '#231c18'; ctx.lineWidth = (st.line || 0) * u;
    if (!c.noTree) {
    // trunk
    ctx.beginPath(); ctx.moveTo(bx - tw * .07, by); ctx.lineTo(bx - tw * .04 + t.lean * th * .5, by - th * .62); ctx.lineTo(bx + tw * .04 + t.lean * th * .5, by - th * .62); ctx.lineTo(bx + tw * .07, by); ctx.closePath(); ctx.fill(); if (st.line) ctx.stroke();
    // canopy
    var cx = bx + t.lean * th * .55, cy = by - th * .72;
    ctx.beginPath();
    for (var i = 0; i < t.lobes; i++) { var a = -Math.PI * .95 + i / (t.lobes - 1) * Math.PI * .9; var rx = cx + Math.cos(a) * tw * .42, ry = cy + Math.sin(a) * th * .22 + th * .05; ctx.moveTo(rx + tw * .33, ry); ctx.arc(rx, ry, tw * .33, 0, 6.283); }
    ctx.moveTo(cx + tw * .42, cy); ctx.arc(cx, cy, tw * .42, 0, 6.283);
    ctx.fillStyle = S(mix(hl.c, '#000000', .3)); ctx.fill(); if (st.line) ctx.stroke();
    if (d > 0) { ctx.fillStyle = alpha(c.sky[2], .22 * d); ctx.beginPath(); ctx.arc(cx - tw * .12, cy - th * .06, tw * .22, 0, 6.283); ctx.fill(); }
    }
    if (c.noWho) return;
    // the person in the green coat
    var w = c.who, px = w.x * W, py = ridge(hl, w.x) * H + 2, ph = w.h * H, pw = ph * .34;
    ctx.lineWidth = (st.line || 0) * u * .8;
    ctx.fillStyle = S(c.coat || '#2f6b45'); // coat
    ctx.beginPath(); ctx.moveTo(px - pw * .5, py - ph * .02); ctx.lineTo(px - pw * .28, py - ph * .66); ctx.lineTo(px + pw * .28, py - ph * .66); ctx.lineTo(px + pw * .5, py - ph * .02); ctx.closePath(); ctx.fill(); if (st.line) ctx.stroke();
    ctx.fillStyle = S('#e2b796'); // face
    ctx.beginPath(); ctx.arc(px, py - ph * .78, pw * .26, 0, 6.283); ctx.fill(); if (st.line) ctx.stroke();
    ctx.fillStyle = S('#b8361d'); // long red hair
    ctx.beginPath(); ctx.arc(px, py - ph * .8, pw * .29, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(px + pw * .3 * w.face * -1 + pw * .02, py - ph * .5); ctx.lineTo(px - pw * .3 * w.face + pw * .02, py - ph * .52); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - w.face * pw * .26, py - ph * .84); ctx.quadraticCurveTo(px - w.face * pw * .45, py - ph * .62, px - w.face * pw * .32, py - ph * .45); ctx.lineTo(px - w.face * pw * .14, py - ph * .55); ctx.closePath(); ctx.fill();
    if (d > 0) { ctx.strokeStyle = alpha('#ffe0b0', .5 * d); ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(px + w.face * pw * .26, py - ph * .6); ctx.lineTo(px + w.face * pw * .45, py - ph * .05); ctx.stroke(); }
  }

  function drawCloud(ctx, W, H, x, st, S, c) {
    var cx = x.x * W, cy = x.y * H, s = x.s * W, col = c.mood === 'night' ? '#4b4f72' : mix(c.sky[2], '#ffffff', .55);
    ctx.fillStyle = S(col); ctx.strokeStyle = '#231c18'; ctx.lineWidth = (st.line || 0) * W / 640;
    ctx.beginPath();
    [[-.55, .1, .32], [-.2, -.12, .42], [.22, -.06, .38], [.55, .12, .3], [0, .15, .4]].forEach(function (b) { ctx.moveTo(cx + b[0] * s + b[2] * s, cy + b[1] * s); ctx.arc(cx + b[0] * s, cy + b[1] * s, b[2] * s, 0, 6.283); });
    ctx.fill(); if (st.line) ctx.stroke();
  }
  function drawThing(ctx, W, H, x, st, S, c, r) {
    var cx = x.x * W, cy = x.y * H, s = x.s * W, u = W / 640;
    ctx.strokeStyle = '#231c18'; ctx.lineWidth = (st.line || 0) * u;
    if (x.type === 'house') { // a small cottage with a lit window
      ctx.fillStyle = S('#e8dcc0'); ctx.beginPath(); ctx.rect(cx - s * .5, cy - s * .5, s, s * .5); ctx.fill(); if (st.line) ctx.stroke();
      ctx.fillStyle = S('#9c3b22'); ctx.beginPath(); ctx.moveTo(cx - s * .62, cy - s * .48); ctx.lineTo(cx, cy - s * .95); ctx.lineTo(cx + s * .62, cy - s * .48); ctx.closePath(); ctx.fill(); if (st.line) ctx.stroke();
      ctx.fillStyle = S(c.mood === 'night' ? '#ffd56a' : '#3b4a5c'); ctx.fillRect(cx - s * .16, cy - s * .38, s * .2, s * .16);
    } else { // wildflowers
      var cols = ['#e6857e', '#f2d36b', '#f7f1e3', '#b093e5'];
      for (var i = 0; i < 26; i++) {
        var fx = cx + (r() - .5) * s * 1.4, fy = cy + (r() - .5) * s * .7;
        ctx.strokeStyle = alpha('#2b4a2e', .8); ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(fx, fy + 5 * u); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.fillStyle = S(cols[i % cols.length]); ctx.beginPath(); ctx.arc(fx, fy, (1.6 + r() * 1.6) * u, 0, 6.283); ctx.fill();
      }
    }
  }

  /* ── noise, shared per size ── */
  var noiseCache = {};
  function noiseFrames(W, H) {
    var key = W + 'x' + H; if (noiseCache[key]) return noiseCache[key];
    var out = [], r = rng(4242);
    for (var f = 0; f < 3; f++) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var x = cv.getContext('2d'), im = x.createImageData(W, H), p = im.data;
      for (var i = 0; i < p.length; i += 4) {
        var g = (r() + r() + r()) / 3; // soft, a little coloured — latent-looking, not TV snow
        p[i] = 255 * Math.min(1, g * (.7 + r() * .6)); p[i + 1] = 255 * Math.min(1, g * (.7 + r() * .6)); p[i + 2] = 255 * Math.min(1, g * (.7 + r() * .6)); p[i + 3] = 255;
      }
      x.putImageData(im, 0, 0); out.push(cv);
    }
    return (noiseCache[key] = out);
  }
  function canvasOf(W, H) { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
  function pyramid(src) { // coarse copies of the picture, smallest last
    var out = [src], W = src.width, H = src.height;
    [2, 5, 12, 28].forEach(function (k) {
      var c = canvasOf(Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k)));
      var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); out.push(c);
    });
    return out;
  }

  /* Diffuser on one visible canvas. */
  function Diffuser(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.token = 0;
  }
  Diffuser.prototype.size = function (W, H) { if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } };
  Diffuser.prototype.target = function (seed, style, detail) {
    var W = this.cv.width, H = this.cv.height, t = canvasOf(W, H);
    paint(t.getContext('2d'), W, H, compose(seed), style, detail);
    return t;
  };
  Diffuser.prototype.still = function (img) { this.token++; this.ctx.globalAlpha = 1; this.ctx.globalCompositeOperation = 'source-over'; this.ctx.drawImage(img, 0, 0, this.cv.width, this.cv.height); };
  /* from noise to img. o: { dur, onStep(p), mask (canvas, same size, alpha = where), from (canvas to start from instead of noise), renoise (0..1) } */
  Diffuser.prototype.run = function (img, o) {
    o = o || {};
    var self = this, my = ++this.token, W = this.cv.width, H = this.cv.height, ctx = this.ctx;
    var pyr = pyramid(img), nz = noiseFrames(W, H), dur = o.dur || 1600, t0 = performance.now();
    var base = canvasOf(W, H); base.getContext('2d').drawImage(this.cv, 0, 0); // what is there now
    var work = o.mask ? canvasOf(W, H) : null, wctx = work && work.getContext('2d');
    var from = o.from ? (function () { var c = canvasOf(W, H); c.getContext('2d').drawImage(o.from, 0, 0, W, H); return c; })() : null;
    var frame = 0;
    return new Promise(function (resolve) {
      function draw(p) {
        var x = wctx || ctx;
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        if (from) { // refine: start from a picture, add a little noise back, then sharpen towards img
          var lv = Math.min(pyr.length - 1, (1 - p) * 2.2), l0 = Math.floor(lv), fr = lv - l0;
          x.drawImage(pyr[Math.min(pyr.length - 1, l0 + 1)], 0, 0, W, H); x.globalAlpha = 1 - fr; x.drawImage(pyr[l0], 0, 0, W, H);
          x.globalAlpha = Math.max(0, 1 - p * 1.6); x.drawImage(from, 0, 0, W, H);
          x.globalAlpha = (o.renoise != null ? o.renoise : .3) * Math.sin(Math.PI * Math.min(1, p * 1.15));
          x.drawImage(nz[frame % 3], 0, 0);
        } else {
          var lv2 = (1 - p) * (pyr.length - 1), m0 = Math.floor(lv2), f2 = lv2 - m0;
          x.drawImage(pyr[Math.min(pyr.length - 1, m0 + 1)], 0, 0, W, H);
          x.globalAlpha = 1 - f2; x.drawImage(pyr[m0], 0, 0, W, H);
          x.globalAlpha = Math.pow(1 - p, 1.25) * (o.renoise != null ? o.renoise : 1);
          x.drawImage(nz[frame % 3], 0, 0);
        }
        x.globalAlpha = 1;
        if (wctx) {
          wctx.globalCompositeOperation = 'destination-in'; wctx.drawImage(o.mask, 0, 0, W, H); wctx.globalCompositeOperation = 'source-over';
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          ctx.drawImage(base, 0, 0); ctx.drawImage(work, 0, 0);
        }
      }
      (function tick() {
        if (my !== self.token) { resolve(false); return; }
        var p = Math.min(1, (performance.now() - t0) / dur);
        var e = 1 - Math.pow(1 - p, 2.2);
        frame++;
        draw(e);
        if (o.onStep) o.onStep(p);
        if (p < 1) requestAnimationFrame(tick); else resolve(true);
      })();
    });
  };

  /* The same picture with its objects drawn again differently: what a repair under a mask gives back. */
  function variant(c, k, area) {
    var r = rng(c.seed * 31 + k * 977), v = JSON.parse(JSON.stringify(c));
    if (area) { // something new grows where the mask was painted
      v.extras = (v.extras || []).slice();
      var sky = area.y < c.hills[0].y - .04;
      var kind = sky ? 'cloud' : (r() < .5 ? 'house' : 'flowers');
      v.extras.push({ type: kind, x: area.x, y: area.y, s: Math.max(.05, Math.min(.16, Math.min(area.w, area.h * 1.6) * .8)) });
    }
    v.tree.lobes = 3 + Math.floor(r() * 3); v.tree.lean = (r() - .5) * .34; v.tree.h = c.tree.h * (.85 + r() * .3); v.tree.w = c.tree.w * (.85 + r() * .35);
    v.who.face = -c.who.face; v.sun.r = c.sun.r * (.8 + r() * .4); v.birds = Math.floor(r() * 4); v.bseed = c.bseed + k * 101;
    return v;
  }
  function thumb(seed, style, W, H, detail) { var c = canvasOf(W, H); paint(c.getContext('2d'), W, H, compose(seed), style, detail == null ? 1 : detail); return c; }

  function treeBox(c, W, H) { // where the canopy is, for a selection
    var t = c.tree, hl = c.hills[2], bx = t.x * W, by = ridge(hl, t.x) * H + 2, th = t.h * H, tw = t.w * W;
    return { cx: bx + t.lean * th * .55, cy: by - th * .66, rx: tw * .8, ry: th * .62 };
  }
  window.PicGen = { rng: rng, compose: compose, variant: variant, paint: paint, ridge: ridge, treeBox: treeBox, thumb: thumb, Diffuser: Diffuser, STYLES: STYLES };
})();
