/* Patch cables: verlet rope + distance constraints, all cables drawn on one canvas.
   A cable's ends are functions returning client coordinates (a jack, the pointer, a tween).
   The pointer brushes cables aside. The loop sleeps when the canvas is off screen. */
(function () {
  var G = 0.5;

  function Cable(o) {
    this.a = o.a;               // () => {x,y} client coords, always pinned
    this.b = o.b;               // () => {x,y} client coords, pinned while this.pinB
    this.color = o.color || '#c13a1f';
    this.stripe = o.stripe || null;
    this.n = o.n || 24;
    this.slack = o.slack != null ? o.slack : 1.14;
    this.minLen = o.minLen || 80;
    this.maxLen = o.maxLen || 0;  // 0 = no fixed length; else a real cable length
    this.w = o.w || 7;
    this.pinB = o.pinB !== false;
    this.plugA = o.plugA !== false;
    this.loose = false;         // end B hangs free (side-view plug)
    this.retract = false;
    this.dead = false;
    this.pts = null;
    this.seg = 0;
    this.repel = o.repel !== false;
    this.onDead = o.onDead || null;
  }

  function Scene(canvas, opts) {
    opts = opts || {};
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.cables = [];
    this.px = -1e5; this.py = -1e5;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.visible = true;
    this.running = false;
    this.frameHooks = [];
    var self = this;
    this.tick = function () { self._tick(); };
    this.resize();
    if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); }).observe(canvas);
    window.addEventListener('resize', function () { self.resize(); });
    window.addEventListener('pointermove', function (e) { self.px = e.clientX; self.py = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { self.px = self.py = -1e5; });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        self.visible = es[0].isIntersecting;
        if (self.visible) self.start();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self.start(); });
  }

  Scene.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect();
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.max(1, Math.round(r.width * this.dpr));
    this.cv.height = Math.max(1, Math.round(r.height * this.dpr));
  };
  Scene.prototype.add = function (o) { var c = new Cable(o); this.cables.push(c); this.start(); return c; };
  Scene.prototype.remove = function (c) { var i = this.cables.indexOf(c); if (i >= 0) this.cables.splice(i, 1); };
  Scene.prototype.start = function () {
    if (this.running || !this.visible || document.hidden) return;
    this.running = true;
    requestAnimationFrame(this.tick);
  };
  Scene.prototype._tick = function () {
    if (!this.visible || document.hidden) { this.running = false; return; }
    var r = this.cv.getBoundingClientRect();
    for (var h = 0; h < this.frameHooks.length; h++) this.frameHooks[h]();
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (var i = this.cables.length - 1; i >= 0; i--) {
      var c = this.cables[i];
      step(c, r, this.px - r.left, this.py - r.top);
      if (c.dead) { this.cables.splice(i, 1); if (c.onDead) c.onDead(); }
    }
    // draw shadows first so no cable's shadow falls on top of another cable
    for (i = 0; i < this.cables.length; i++) drawShadow(ctx, this.cables[i]);
    for (i = 0; i < this.cables.length; i++) drawCable(ctx, this.cables[i]);
    requestAnimationFrame(this.tick);
  };
  Scene.prototype.settle = function (iters) { // run without drawing, for a still picture
    var r = this.cv.getBoundingClientRect();
    for (var k = 0; k < (iters || 240); k++) for (var i = 0; i < this.cables.length; i++) step(this.cables[i], r, -1e5, -1e5);
  };
  Scene.prototype.drawOnce = function () {
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.cables.length; i++) drawShadow(ctx, this.cables[i]);
    for (i = 0; i < this.cables.length; i++) drawCable(ctx, this.cables[i]);
  };

  function step(c, r, px, py) {
    var A = c.a(); var ax = A.x - r.left, ay = A.y - r.top;
    var B = c.b ? c.b() : null;
    var n = c.n, p, i;
    if (!c.pts) {
      c.pts = [];
      var sp = B ? .5 : c.minLen / (n - 1); // a free end starts out hanging, so it cannot fold up on itself
      for (i = 0; i < n; i++) { var jx = ax + (Math.random() - .5) * .6, jy = ay + i * sp; c.pts.push({ x: jx, y: jy, px: jx, py: jy }); }
      c.seg = c.minLen / (n - 1);
    }
    var pts = c.pts;
    var bx = B ? B.x - r.left : pts[n - 1].x, by = B ? B.y - r.top : pts[n - 1].y;
    var d = Math.hypot(bx - ax, by - ay);
    var want;
    if (c.retract) want = c.seg * 0.86;
    else if (c.maxLen) want = Math.max(c.maxLen, d * 1.01) / (n - 1);
    else want = Math.max(d * c.slack, c.minLen) / (n - 1);
    c.seg += (want - c.seg) * (c.retract ? 1 : 0.14);
    if (c.retract && c.seg < 0.6) { c.dead = true; return; }

    var last = c.pinB && B ? n - 1 : n;
    for (i = 1; i < last; i++) {
      p = pts[i];
      var vx = (p.x - p.px) * 0.972, vy = (p.y - p.py) * 0.972;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + G;
      if (c.repel) {
        var dx = p.x - px, dy = p.y - py, dd = dx * dx + dy * dy;
        if (dd < 3600 && dd > 0.01) {
          var dl = Math.sqrt(dd), f = (60 - dl) / 60 * 2.6;
          p.x += dx / dl * f; p.y += dy / dl * f;
        }
      }
    }
    pts[0].x = pts[0].px = ax; pts[0].y = pts[0].py = ay;
    if (c.pinB && B) { pts[n - 1].x = pts[n - 1].px = bx; pts[n - 1].y = pts[n - 1].py = by; }

    var seg = c.seg;
    for (var k = 0; k < 14; k++) {
      for (i = 0; i < n - 1; i++) {
        var p1 = pts[i], p2 = pts[i + 1];
        var ex = p2.x - p1.x, ey = p2.y - p1.y;
        var dist = Math.sqrt(ex * ex + ey * ey) || 0.0001;
        var diff = (dist - seg) / dist;
        var fixed1 = i === 0, fixed2 = (i + 1 === n - 1) && c.pinB && B;
        if (fixed1 && fixed2) continue;
        if (fixed1) { p2.x -= ex * diff; p2.y -= ey * diff; }
        else if (fixed2) { p1.x += ex * diff; p1.y += ey * diff; }
        else { p1.x += ex * diff * .5; p1.y += ey * diff * .5; p2.x -= ex * diff * .5; p2.y -= ey * diff * .5; }
      }
    }
    if (!(c.pinB && B)) { // a free end: follow the leader, so the cable cannot stretch under its own weight
      for (i = 1; i < n; i++) {
        var q0 = pts[i - 1], q1 = pts[i], fx = q1.x - q0.x, fy = q1.y - q0.y, fd = Math.sqrt(fx * fx + fy * fy);
        if (fd > seg) { var k2 = seg / fd; q1.x = q0.x + fx * k2; q1.y = q0.y + fy * k2; }
      }
    }
  }

  function trace(ctx, pts, ox, oy) {
    var n = pts.length;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    for (var i = 1; i < n - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x + ox, pts[i].y + oy, mx + ox, my + oy);
    }
    ctx.lineTo(pts[n - 1].x + ox, pts[n - 1].y + oy);
  }

  function shade(hex, f) {
    var v = parseInt(hex.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255;
    if (f < 1) { r *= f; g *= f; b *= f; } else { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  function drawShadow(ctx, c) {
    if (!c.pts) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(60,38,16,.16)';
    ctx.lineWidth = c.w + 4;
    trace(ctx, c.pts, 5, 12);
    ctx.stroke();
  }

  function drawCable(ctx, c) {
    var pts = c.pts; if (!pts) return;
    var w = c.w;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = shade(c.color, .62); ctx.lineWidth = w + 1.4; trace(ctx, pts, 0, 0); ctx.stroke();
    ctx.strokeStyle = c.color; ctx.lineWidth = w; trace(ctx, pts, 0, 0); ctx.stroke();
    if (c.stripe) {
      ctx.setLineDash([w * 1.3, w * 1.9]);
      ctx.strokeStyle = c.stripe; ctx.lineWidth = w * .62; trace(ctx, pts, 0, 0); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = Math.max(1.2, w * .22);
    trace(ctx, pts, -w * .16, -w * .2); ctx.stroke();

    if (c.plugA) frontPlug(ctx, pts[0], c);
    var n = pts.length, e = pts[n - 1];
    if (c.pinB && c.b && !c.loose) frontPlug(ctx, e, c);
    else sidePlug(ctx, e, pts[n - 3], c);
  }

  // A plug seen from the front, sitting in its jack: the round boot with the cable leaving it.
  function frontPlug(ctx, p, c) {
    var r = c.w * 1.45 + 2;
    ctx.fillStyle = 'rgba(60,38,16,.25)';
    ctx.beginPath(); ctx.arc(p.x + 2, p.y + 4, r + 1, 0, 6.283); ctx.fill();
    var g = ctx.createRadialGradient(p.x - r * .35, p.y - r * .4, r * .1, p.x, p.y, r);
    g.addColorStop(0, shade(c.color, 1.45)); g.addColorStop(.55, c.color); g.addColorStop(1, shade(c.color, .55));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = shade(c.color, .45); ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * .55, 0, 6.283); ctx.stroke();
    if (c.stripe) { ctx.fillStyle = c.stripe; ctx.beginPath(); ctx.arc(p.x, p.y, r * .3, 0, 6.283); ctx.fill(); }
  }

  // A loose plug: boot and the nickel tip pointing the way the cable hangs.
  function sidePlug(ctx, p, q, c) {
    var a = Math.atan2(p.y - q.y, p.x - q.x);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
    var w = c.w;
    ctx.fillStyle = shade(c.color, .8);
    roundRect(ctx, -w * 2.6, -w * .95, w * 2.6, w * 1.9, w * .5); ctx.fill();
    var g = ctx.createLinearGradient(0, -w * .6, 0, w * .6);
    g.addColorStop(0, '#f4f2ec'); g.addColorStop(.5, '#a7a296'); g.addColorStop(1, '#6f6a5f');
    ctx.fillStyle = g;
    roundRect(ctx, 0, -w * .55, w * 1.9, w * 1.1, 1.5); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 2.1, 0, w * .36, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  window.PatchRope = { Scene: Scene };
})();
