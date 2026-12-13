// Features: the monitor shows the picture of the entry being read — by scrolling, by pointing, by keyboard focus.
(function () {
  var entries = Array.prototype.slice.call(document.querySelectorAll('.ft-e'));
  var mon = document.querySelector('.monitor');
  if (!entries.length || !mon) return;
  var stage = mon.querySelector('.mon-stage');
  var no = mon.querySelector('.mon-no');
  var name = mon.querySelector('.mon-name');
  var lamps = mon.querySelectorAll('.mon-parts i');
  var layers = [];
  var current = -1;

  // One layer per entry, built from the entry's own figure (pictures load when the monitor first needs them).
  entries.forEach(function (e, i) {
    var fig = e.querySelector('.ft-pic');
    var layer = document.createElement('div');
    layer.className = 'mon-layer';
    if (fig) layer.innerHTML = fig.innerHTML;
    Array.prototype.forEach.call(layer.querySelectorAll('img'), function (img) { img.loading = 'eager'; img.alt = ''; });
    stage.appendChild(layer);
    layers.push(layer);
  });

  function partOf(e) {
    var p = e.closest('.ft-part');
    return p ? (p.className.match(/p-(\w+)/) || [])[1] : '';
  }

  function show(i) {
    if (i === current || i < 0) return;
    if (current >= 0) { layers[current].classList.remove('on'); entries[current].classList.remove('on'); }
    current = i;
    layers[i].classList.add('on');
    fit();
    entries[i].classList.add('on');
    no.textContent = entries[i].getAttribute('data-n');
    name.textContent = entries[i].querySelector('h3 a').textContent;
    var part = partOf(entries[i]);
    Array.prototype.forEach.call(lamps, function (l) { l.classList.toggle('on', l.getAttribute('data-p') === part); });
  }

  // The light box takes the shape of the picture it shows (a landscape is not shrunk into a portrait box,
  // and nothing is cropped): the glass height follows the picture's proportions, up to its CSS height.
  var glass = mon.querySelector('.mon-glass');
  function fit() {
    if (current < 0 || !glass) return;
    var img = layers[current].children.length === 1 && layers[current].querySelector(':scope > img');
    // the box's full height (its CSS height), measured without the running transition
    var was = glass.style.height;
    glass.style.transition = 'none'; glass.style.height = '';
    var max = glass.clientHeight;
    glass.style.height = was; void glass.offsetHeight; glass.style.transition = '';
    var h = max;
    var pad = parseFloat(getComputedStyle(layers[current]).paddingTop) || 0;
    if (img && img.complete && img.naturalWidth) {
      h = Math.min(max, Math.max(240, Math.round((glass.clientWidth - 2 * pad) * img.naturalHeight / img.naturalWidth + 2 * pad)));
    } else if (!img && layers[current].children.length === 1) { // a mosaic or a screen: as tall as it is
      h = Math.min(max, Math.max(240, Math.round(layers[current].firstElementChild.offsetHeight + 2 * pad)));
    }
    glass.style.height = h < max ? h + 'px' : '';
  }
  // A picture that arrives later fits the box when it is the one on show.
  layers.forEach(function (l, i) {
    Array.prototype.forEach.call(l.querySelectorAll('img'), function (im) {
      im.addEventListener('load', function () { if (i === current) fit(); });
    });
  });
  window.addEventListener('load', fit);

  // Scrolling: the last entry whose top has passed a line at 40 % of the window is the one being read.
  var pointerAt = -1, ticking = false;
  function pick() {
    ticking = false;
    if (pointerAt >= 0) return;
    var line = window.innerHeight * 0.4, best = 0;
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].getBoundingClientRect().top <= line) best = i; else break;
    }
    show(best);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(pick); }
  }, { passive: true });
  window.addEventListener('resize', function () { pick(); fit(); });

  // Pointing or tabbing into an entry shows it at once.
  entries.forEach(function (e, i) {
    e.addEventListener('mouseenter', function () { pointerAt = i; show(i); });
    e.addEventListener('mouseleave', function () { pointerAt = -1; });
    e.addEventListener('focusout', function () { pointerAt = -1; });
    e.addEventListener('focusin', function () { show(i); });
  });

  // The monitor itself leads to the page of what it shows.
  mon.addEventListener('click', function () {
    if (current < 0) return;
    var a = entries[current].querySelector('h3 a');
    if (a) a.click();
  });

  show(0);
  pick();
})();
