// Flows: the board opens on the finished flow. "Play from the start" empties it, and then the board moves one step per
// press of the one button on the Next line, the way the app moves a flow along. Without JavaScript the board shows the finished flow.
(function () {
  var board = document.querySelector('.board');
  if (!board) return;
  var graph = board.querySelector('.graph');
  var svg = board.querySelector('.wires');
  var key = board.querySelector('.nx-k');
  var line = board.querySelector('.nx-t');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // [button label, the sentence on the Next line once the step before is done]
  var STEPS = [
    ['Take it on', 'Two prompt ideas came out of the idea talk.'],
    ['Probe all variants', 'Branch P1 has two setups: one on Krea 2, one on Anima.'],
    ['Good — keep it open', 'Fast drafts, small and dashed. The Krea 2 one has it.'],
    ['Not this', 'The Anima one does not, this time.'],
    ['Explore 4 seeds', 'Full steps now: four seeds on the setup that works.'],
    ['See them large — mark OK', 'Look at them large. Two are right.'],
    ['Put the 2 OK ones in the Final bar', 'The Final bar runs along the foot, across every branch.'],
    ['Render 2 Final', 'Each Final renders from its stored seed, its words and the Final settings.'],
    ['Finished', 'Triage. This one is done as it is.'],
    ['Rework', 'This one wants a touch in the Canvas.'],
    ['Finished', 'Reworked in the Canvas and saved.'],
    ['+ Video', 'Final copied them into your output folder. Where do they go?'],
    ['Play from the start', 'Done. The flow keeps its own folder until you close and archive it.']
  ];
  // wires: [from, to, from step, colour]
  var WIRES = [
    ['idea', 'p1', 0, '#8a7f6c'], ['idea', 'p2', 0, '#8a7f6c'], ['p1', 'br', 1, '#c3713c'],
    ['seeds', 'fbar', 7, '#c3713c'], ['fbar', 'tri', 8, '#c3713c'], ['tri', 'fin', 9, '#c3713c'],
    ['tri', 'rw', 10, '#c3713c'], ['rw', 'fin', 11, '#c3713c'], ['fin', 'goes', 12, '#c3713c']
  ];
  var step = STEPS.length - 1, drawn = {};
  function all(sel) { return Array.prototype.slice.call(board.querySelectorAll(sel)); }

  function apply(animate) {
    all('[data-s]').forEach(function (el) {
      var was = el.classList.contains('hide');
      var hide = step < +el.getAttribute('data-s');
      el.classList.toggle('hide', hide);
      if (was && !hide && animate && !reduce) { el.classList.remove('arrive'); void el.offsetWidth; el.classList.add('arrive'); }
    });
    all('[data-on]').forEach(function (el) { el.classList.toggle('on', step >= +el.getAttribute('data-on')); });
    all('[data-gone]').forEach(function (el) { el.classList.toggle('gone', step >= +el.getAttribute('data-gone')); });
    key.textContent = STEPS[step][0];
    key.classList.toggle('again', step === STEPS.length - 1);
    line.textContent = STEPS[step][1];
    wires(animate);
  }

  function node(w) { var el = board.querySelector('[data-w="' + w + '"]'); return el && el.offsetParent ? el : null; }
  function wires(animate) {
    if (getComputedStyle(svg).display === 'none') return;
    var g = graph.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + g.width + ' ' + g.height);
    var out = '';
    WIRES.forEach(function (w) {
      if (step < w[2]) { delete drawn[w[0] + w[1]]; return; }
      var a = node(w[0]), b = node(w[1]);
      if (!a || !b) return;
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      var x1 = ra.right - g.left, y1 = ra.top + Math.min(ra.height / 2, 40) - g.top;
      var x2 = rb.left - g.left, y2 = rb.top + Math.min(rb.height / 2, 40) - g.top;
      if (w[0] === 'fbar') { y1 = ra.top + ra.height / 2 - g.top; }
      var d;
      if (w[0] === 'seeds') { // straight down from the seeds to the Final bar at the foot
        x1 = ra.left + ra.width / 2 - g.left; y1 = ra.bottom - g.top + 8; x2 = x1; y2 = rb.top - g.top;
        d = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
      } else {
        var dx = Math.max(24, (x2 - x1) / 2);
        d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2;
      }
      var fresh = animate && !reduce && !drawn[w[0] + w[1]];
      drawn[w[0] + w[1]] = true;
      var len = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.3);
      out += '<path d="' + d + '" stroke="' + w[3] + '"' + (fresh ? ' class="draw" style="--len:' + len + '"' : '') + ' />';
    });
    svg.innerHTML = out;
  }

  key.addEventListener('click', function () {
    step = step === STEPS.length - 1 ? 0 : step + 1;
    if (step === 0) drawn = {};
    apply(true);
  });
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { wires(false); }, 120); });
  apply(false);
  // pictures change the box heights as they load: redraw once they are in
  window.addEventListener('load', function () { wires(false); });
})();
