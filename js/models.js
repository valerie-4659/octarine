// Model Library: Extract fills a checkpoint entry from its page, Tune sets its sweet spots; the Civitai shelf
// downloads into the right folder; the Essential LoRAs follow who is in the picture.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var step = reduce ? 0 : 280;
  function later(fn, ms) { return setTimeout(fn, reduce ? 0 : ms); }

  // ── the spec console ──
  var con = document.querySelector('.spec-console');
  if (con) {
    var exK = con.querySelector('.sc-extract');
    var tuK = con.querySelector('.sc-tune-k');
    var say = document.querySelector('.md-say');
    var fields = con.querySelectorAll('.sc-fields .f');
    var rungs = con.querySelectorAll('.rung[data-r]');
    var timers = [];
    function tell(t) { say.textContent = t; }
    function lit(n, on) { rungs[n].classList.toggle('lit', on); }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function reset() {
      clear();
      con.classList.remove('has-prev', 'tuned');
      Array.prototype.forEach.call(fields, function (f) { f.classList.remove('in'); });
      Array.prototype.forEach.call(rungs, function (r) { r.classList.remove('lit'); });
      tuK.disabled = true; tuK.classList.remove('ready');
      exK.textContent = 'Extract'; exK.disabled = false;
    }
    exK.addEventListener('click', function () {
      if (exK.textContent === 'Again') { reset(); tell('Nothing read yet. The file is in the library by its name, and that is all.'); return; }
      exK.disabled = true;
      tell('Reading the page…');
      Array.prototype.forEach.call(fields, function (f, i) {
        timers.push(later(function () {
          f.classList.add('in');
          if (i === 2) lit(0, true);
        }, 300 + i * step));
      });
      timers.push(later(function () {
        con.classList.add('has-prev'); lit(1, true);
        tell('Title, base model, category and prompts came in from the page, each marked where it came from; the path was matched on disk.');
        tuK.disabled = false; tuK.classList.add('ready');
      }, 300 + fields.length * step + 200));
    });
    tuK.addEventListener('click', function () {
      tuK.disabled = true; tuK.classList.remove('ready');
      con.classList.add('tuned');
      timers.push(later(function () {
        lit(2, true);
        tell('Tuned. A job with this checkpoint starts at 28 steps and CFG 5.5, its base prompt in front, and the Builder keeps it inside the range.');
        exK.textContent = 'Again'; exK.disabled = false;
      }, 900));
    });
    reset();
    // The console opens already at work: Extract runs once after a short beat so the visitor sees it fill in.
    // Reduced motion: it comes up finished (extracted and tuned) and "Again" plays it back.
    var hint = document.querySelector('.md-hint');
    if (reduce) {
      if (hint) hint.textContent = 'The entry is filled in from the model\'s page. Press Again to watch it happen.';
      exK.click();
      timers.push(setTimeout(function () { tuK.click(); }, 60));
    } else {
      timers.push(setTimeout(function () { if (!exK.disabled && exK.textContent === 'Extract') exK.click(); }, 900));
    }
  }

  // ── the Civitai shelf ──
  var shop = document.querySelector('.shop');
  if (shop) {
    var kind = 'loras', bm = 'Illustrious';
    var catsFor = { loras: ['Style', 'Concept', 'Clothing', 'Style'], checkpoints: ['Painted', 'Photo', 'Anime', 'Painted'] };
    var namesFor = {
      loras: ['Ink Wash', 'Lantern Dusk', 'Cozy Knit Sweater', 'Gouache Brush'],
      checkpoints: ['Sumi Paper', 'Night Lane', 'Quiet Knit', 'Gouache Hills']
    };
    var tiles = shop.querySelectorAll('.tile');
    function folder(i) { return (kind === 'loras' ? 'loras' : 'checkpoints') + '\\' + bm + '\\' + catsFor[kind][i].toLowerCase() + '\\'; }
    function paint() {
      Array.prototype.forEach.call(tiles, function (t, i) {
        t.querySelector('.t-name').textContent = namesFor[kind][i];
        t.querySelector('.t-kind').textContent = catsFor[kind][i];
        var p = t.querySelector('.t-path');
        p.textContent = t.classList.contains('owned') ? folder(i) : '';
        var dl = t.querySelector('.t-dl');
        if (dl && !t.classList.contains('owned')) { dl.hidden = false; dl.disabled = false; }
        var have = t.querySelector('.t-have.got');
        if (have) have.remove();
        t.classList.remove('loading');
      });
    }
    function press(group, attr, set) {
      Array.prototype.forEach.call(shop.querySelectorAll('[' + attr + ']'), function (b) {
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(shop.querySelectorAll('[' + attr + ']'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          set(b.getAttribute(attr)); paint();
        });
      });
    }
    press('kind', 'data-kind', function (v) { kind = v; });
    press('bm', 'data-bm', function (v) { bm = v; });
    Array.prototype.forEach.call(tiles, function (t, i) {
      var dl = t.querySelector('.t-dl');
      if (!dl) return;
      dl.addEventListener('click', function () {
        dl.disabled = true;
        t.classList.add('loading');
        later(function () {
          t.classList.remove('loading');
          dl.hidden = true;
          var h = document.createElement('span');
          h.className = 't-have got'; h.textContent = 'In library';
          dl.parentNode.insertBefore(h, dl);
          t.querySelector('.t-path').textContent = folder(i);
        }, 1550);
      });
    });
    paint();
  }

  // ── Essential LoRAs by who is in the picture ──
  var ctx = document.querySelector('.ctx');
  if (ctx) {
    var casts = {
      none: { cast: false, clothes: false, two: false, iris: false },
      iris: { cast: true, clothes: true, two: false, iris: true },
      two: { cast: true, clothes: true, two: true, iris: true }
    };
    var why = { cast: 'nobody is cast', clothes: 'nobody wears clothes', two: 'only one is cast', iris: 'she is not in the picture' };
    var rows = ctx.querySelectorAll('.lrow');
    var count = ctx.querySelector('.ctx-count');
    function apply(c) {
      var facts = casts[c], sent = 0, ess = 0;
      Array.prototype.forEach.call(rows, function (r) {
        var need = r.getAttribute('data-needs');
        var why2 = need === 'two' && c === 'none' ? 'nobody is cast' : why[need];
        var ok = !need || facts[need];
        r.classList.toggle('off', !ok);
        r.querySelector('.st').textContent = ok ? 'Sent now' : (r.classList.contains('own') ? 'Not sent — ' + why2 : 'Not sent — doesn’t fit · ' + why2);
        if (!r.classList.contains('own')) { ess++; if (ok) sent++; }
      });
      count.textContent = sent + ' of ' + ess + ' sent';
      Array.prototype.forEach.call(ctx.querySelectorAll('.cp'), function (p) { p.classList.toggle('on', p.classList.contains('cp-' + c)); });
    }
    Array.prototype.forEach.call(ctx.querySelectorAll('[data-cast]'), function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(ctx.querySelectorAll('[data-cast]'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        apply(b.getAttribute('data-cast'));
      });
    });
    apply('iris');
  }
})();
