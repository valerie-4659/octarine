/* Download: the octarine power cable comes through the grommet and sits in your system's socket.
   Tap another socket (or pull the plug over to it) to move it. */
(function () {
  // The newest version, from assets/release.js (a script, so it also works from disk). Without it the
  // static sentence in the page stays.
  var rel = window.OCT_RELEASE, line = document.getElementById('rel-line');
  if (rel && rel.version && line) {
    var d = rel.date ? new Date(rel.date + 'T12:00:00Z') : null;
    var dateText = d && !isNaN(d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
    line.textContent = 'Version ' + rel.version + (dateText ? ' \u00b7 ' + dateText : '');
  }
  // Most versions are Windows only: the macOS and Linux keys lead to the newest one that has their files.
  if (rel && rel.allSystems && rel.allSystems !== rel.version) {
    [].forEach.call(document.querySelectorAll('.sock[data-os="mac"] a.key, .sock[data-os="linux"] a.key'), function (a) {
      a.href = a.href.replace(/\/releases\/latest$/, '/releases/tag/v' + rel.allSystems);
    });
    if (line) line.textContent += ' for Windows \u00b7 ' + rel.allSystems + ' for macOS and Linux';
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.querySelector('canvas.power');
  var grommet = document.querySelector('.grommet');
  var socks = [].slice.call(document.querySelectorAll('.sock'));
  var hint = document.querySelector('.hint-t');
  if (!canvas || !window.PatchRope) return;
  var ua = navigator.userAgent || '';
  var guess = /Mac/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'mac' : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? 'linux' : 'win';
  var cur = socks.findIndex(function (s) { return s.dataset.os === guess; });
  if (cur < 0) cur = 0;
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function from() { var c = center(grommet); return { x: c.x, y: c.y + 6 }; }
  var scene = new window.PatchRope.Scene(canvas);
  var jackOf = function (i) { return socks[i].querySelector('.sock-jack'); };
  var flight = null;
  var cable = scene.add({
    a: from,
    b: function () {
      var to = center(jackOf(cur));
      if (!flight) return to;
      var t = Math.min(1, (performance.now() - flight.t0) / 620), e = 1 - Math.pow(1 - t, 3);
      if (t >= 1) flight = null;
      return { x: flight.x + (to.x - flight.x) * e, y: flight.y + (to.y - flight.y) * e - Math.sin(Math.PI * t) * 110 };
    },
    color: '#d2fc4a', stripe: '#ab4afb', w: 10, slack: 1.32, minLen: 220, n: 30, repel: !reduce
  });
  function mark() {
    socks.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
  }
  function moveTo(i, label) {
    if (i === cur) return;
    var p = center(jackOf(cur));
    cur = i; mark();
    if (!reduce) flight = { t0: performance.now(), x: p.x, y: p.y };
    if (hint) hint.textContent = 'Plugged into ' + label + '.';
  }
  socks.forEach(function (s, i) {
    s.querySelector('.sock-jack').addEventListener('click', function () { moveTo(i, s.querySelector('h2').textContent); });
  });

  // pull the plug: press on the current socket and drag to another
  var dragging = false;
  socks.forEach(function (s, i) {
    var j = s.querySelector('.sock-jack');
    j.addEventListener('pointerdown', function (e) {
      if (i !== cur || reduce) return;
      e.preventDefault(); dragging = true;
      try { j.setPointerCapture(e.pointerId); } catch (err) {}
      var ptr = { x: e.clientX, y: e.clientY };
      cable.b = function () { return ptr; }; cable.loose = true;
      function mv(ev) { ptr.x = ev.clientX; ptr.y = ev.clientY; }
      function up() {
        j.removeEventListener('pointermove', mv); j.removeEventListener('pointerup', up); j.removeEventListener('pointercancel', up);
        var best = cur, bd = 1e9;
        socks.forEach(function (ss, k) { var c = center(jackOf(k)); var d = Math.hypot(c.x - ptr.x, c.y - ptr.y); if (d < bd) { bd = d; best = k; } });
        var p = { x: ptr.x, y: ptr.y };
        cable.loose = false;
        cable.b = function () {
          var to = center(jackOf(cur));
          if (!flight) return to;
          var t = Math.min(1, (performance.now() - flight.t0) / 380), e2 = 1 - Math.pow(1 - t, 3);
          if (t >= 1) flight = null;
          return { x: flight.x + (to.x - flight.x) * e2, y: flight.y + (to.y - flight.y) * e2 };
        };
        flight = { t0: performance.now(), x: p.x, y: p.y };
        if (best !== cur) { cur = best; mark(); if (hint) hint.textContent = 'Plugged into ' + socks[cur].querySelector('h2').textContent + '.'; }
        dragging = false;
      }
      j.addEventListener('pointermove', mv); j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
    });
  });

  mark();
  if (reduce) { scene.settle(320); scene.drawOnce(); }
})();
