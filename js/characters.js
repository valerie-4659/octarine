/* Characters: her sheet holds everything; the frame, the gaze and the model decide what of it a prompt gets.
   The zones per frame follow the app's frame presets (portrait = head and face; upper body adds chest, arms,
   hands, belly; lower body = legs and feet, "head out of frame"; full body = all). Closed eyes drop the eye
   colour; a hidden face drops eyes, face and expression and writes "face out of frame"; hair stays.
   The pictures of Iris were made for the website with AI image models (assets/img/CREDITS.md). */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  // her sheet, as the picture shows her: band, words, zone, tag form, kind
  var FACTS = [
    { band: 'Who', s: 'adult woman', t: '1girl, adult', zone: 'who', kind: 'who' },
    { band: 'Head', s: 'long wavy copper-red hair', t: 'long hair, wavy hair, red hair', zone: 'head', kind: 'hair' },
    { band: 'Head', s: 'freckles', t: 'freckles', zone: 'face', kind: 'face' },
    { band: 'Head', s: 'blue eyes', t: 'blue eyes', zone: 'face', kind: 'eyes' },
    { band: 'Head', s: 'a soft smile', t: 'smile', zone: 'face', kind: 'expr' },
    { band: 'Head', s: 'silver hoop earrings', t: 'hoop earrings', zone: 'head', kind: 'wear' },
    { band: 'Chest', s: 'a green wool coat', t: 'green coat', zone: 'chest', kind: 'wear' },
    { band: 'Chest', s: 'a cream turtleneck', t: 'turtleneck', zone: 'chest', kind: 'wear' },
    { band: 'Belly & waist', s: 'a tied belt', t: 'belt', zone: 'belly', kind: 'wear' },
    { band: 'Legs & feet', s: 'navy trousers', t: 'navy pants', zone: 'legs', kind: 'wear' },
    { band: 'Legs & feet', s: 'brown ankle boots', t: 'brown boots, ankle boots', zone: 'feet', kind: 'wear' }
  ];
  var ZONES = {
    head: ['who', 'head', 'face'],
    upper: ['who', 'head', 'face', 'chest', 'arms', 'hands', 'belly'],
    lower: ['who', 'legs', 'feet'],
    full: ['who', 'head', 'face', 'chest', 'arms', 'hands', 'belly', 'legs', 'feet']
  };
  var SHOT = { head: ['A portrait', 'portrait'], upper: ['An upper-body shot', 'upper body'], lower: ['A lower-body shot, head out of frame', 'lower body, head out of frame'], full: ['A full-body shot', 'full body'] };
  var FRAME_NAME = { head: 'Portrait', upper: 'Upper body', lower: 'Lower body', full: 'Full body' };
  // the part of the picture each frame shows, as fractions of its height
  var WIN = { head: [.03, .29], upper: [.03, .55], lower: [.47, .99], full: [0, 1] };
  var GAZE_IMG = { viewer: 'iris-at-viewer', closed: 'iris-eyes-closed', hidden: 'iris-face-hidden' };
  var GAZE_ALT = { viewer: 'looking at the viewer', closed: 'with her eyes closed', hidden: 'with her head turned away, her face not visible' };

  var st = { frame: 'full', gaze: 'viewer', model: 'krea' }, user = false;
  var factsBox = $('.facts'), vfDoll = $('.vf-doll'), vfImg = $('.vf-img'), vfLabel = $('.vf-label');
  var ptModel = $('.pt-model'), ptN = $('.pt-n'), ptAll = $('.pt-all'), ptText = $('.pt-text');

  function keep(f, s) {
    if (ZONES[s.frame].indexOf(f.zone) < 0) return 'not in frame';
    if (f.kind === 'eyes' && s.gaze !== 'viewer') return s.gaze === 'closed' ? 'eyes closed' : 'face hidden';
    if ((f.kind === 'face' || f.kind === 'expr') && s.gaze === 'hidden') return 'face hidden';
    return '';
  }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function prompt(s) {
    var kept = FACTS.filter(function (f) { return !keep(f, s); });
    if (s.model === 'illu') {
      var tags = ['1girl', 'solo', SHOT[s.frame][1]];
      if (s.gaze === 'closed') tags.push('closed eyes');
      if (s.gaze === 'hidden') tags.push('face out of frame');
      if (s.gaze === 'viewer' && s.frame !== 'lower') tags.push('looking at viewer');
      kept.forEach(function (f) { if (f.kind !== 'who') tags.push(f.t); });
      return tags.join(', ');
    }
    var look = kept.filter(function (f) { return f.kind === 'hair' || f.kind === 'face' || f.kind === 'eyes' || f.kind === 'expr'; }).map(function (f) { return f.s; });
    var wear = kept.filter(function (f) { return f.kind === 'wear'; }).map(function (f) { return f.s; });
    var out = SHOT[s.frame][0] + ' of Iris, an adult woman' + (look.length ? ' with ' + list(look) : '') + (wear.length ? ', wearing ' + list(wear) : '') + '.';
    if (s.gaze === 'closed') out += ' Her eyes are closed.';
    if (s.gaze === 'hidden') out += ' Her face is turned away, out of frame.';
    if (s.gaze === 'viewer' && s.frame !== 'lower') out += ' She looks at the viewer.';
    return out;
  }
  function words(t) { return t.split(/[\s,]+/).filter(Boolean).length; }
  var ALL = words(prompt({ frame: 'full', gaze: 'viewer', model: 'krea' })), ALL_T = words(prompt({ frame: 'full', gaze: 'viewer', model: 'illu' }));

  if (factsBox) {
    var bands = [];
    FACTS.forEach(function (f) {
      var b = bands.filter(function (x) { return x.name === f.band; })[0];
      if (!b) { b = { name: f.band, el: document.createElement('div') }; b.el.className = 'band-f'; b.el.innerHTML = '<b>' + f.band + '</b><span class="chips"></span>'; factsBox.appendChild(b.el); bands.push(b); }
      var c = document.createElement('span'); c.className = 'fact'; c.innerHTML = '<span class="w">' + f.s.replace(/^an? /, '') + '</span><span class="why"></span>'; f.el = c;
      b.el.querySelector('.chips').appendChild(c);
    });
  }
  // the three gazes are separate pictures: keep them loaded
  Object.keys(GAZE_IMG).forEach(function (g) { var i = new Image(); i.src = 'assets/img/' + GAZE_IMG[g] + '.webp'; });
  var shown = 0, tw = 0;
  function render() {
    FACTS.forEach(function (f) { var why = keep(f, st); f.el.classList.toggle('out', !!why); f.el.querySelector('.why').textContent = why ? '(' + why + ')' : ''; });
    if (vfDoll) {
      var src = 'assets/img/' + GAZE_IMG[st.gaze] + '.webp';
      if (vfImg.getAttribute('src') !== src) { vfImg.src = src; vfImg.alt = 'Iris, the demo character, ' + GAZE_ALT[st.gaze]; }
      var w = WIN[st.frame], s = 1 / (w[1] - w[0]);
      vfDoll.style.setProperty('--s', s.toFixed(3));
      vfDoll.style.setProperty('--ty', (-w[0] * 100).toFixed(2) + '%');
      vfLabel.textContent = FRAME_NAME[st.frame];
    }
    var p = prompt(st), n = words(p), all = st.model === 'illu' ? ALL_T : ALL;
    ptModel.textContent = st.model === 'illu' ? 'Illustrious' : 'Krea 2';
    ptAll.textContent = all;
    clearInterval(tw);
    if (reduce) { ptText.textContent = p; ptN.textContent = n; shown = n; return; }
    var from = shown || all, t0 = performance.now();
    tw = setInterval(function () {
      var t = Math.min(1, (performance.now() - t0) / 520);
      ptN.textContent = Math.round(from + (n - from) * t);
      ptText.textContent = p.slice(0, Math.ceil(p.length * Math.min(1, t * 1.3)));
      if (t >= 1) { clearInterval(tw); shown = n; ptText.textContent = p; }
    }, 30);
  }
  function press(sel, attr, val) { $$(sel).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset[attr] === val ? 'true' : 'false'); }); }
  function set(k, v, byUser) { if (byUser) user = true; st[k] = v; press(k === 'frame' ? '.fk' : k === 'gaze' ? '.gk' : '.mk', k[0], v); render(); }
  $$('.fk').forEach(function (b) { b.addEventListener('click', function () { set('frame', b.dataset.f, true); }); });
  $$('.gk').forEach(function (b) { b.addEventListener('click', function () { set('gaze', b.dataset.g, true); }); });
  $$('.mk').forEach(function (b) { b.addEventListener('click', function () { set('model', b.dataset.m, true); }); });
  if (ptText) {
    render();
    if (!reduce && window.IntersectionObserver) {
      new IntersectionObserver(function (es, io) {
        if (!es[0].isIntersecting) return; io.disconnect();
        var steps = [['frame', 'upper'], ['frame', 'head'], ['gaze', 'closed'], ['gaze', 'viewer'], ['frame', 'full']], i = 0;
        (function next() { if (user || i >= steps.length) return; set(steps[i][0], steps[i][1]); i++; setTimeout(next, 2300); })();
      }, { threshold: .45 }).observe($('.cs-cab'));
    }
  }

  /* ── variants: the flip book's bands turn over, one after the other ── */
  var BANDS = [{ label: 'Head', y: [0, .2] }, { label: 'Top', y: [.2, .47] }, { label: 'Bottom', y: [.47, .82] }, { label: 'Feet', y: [.82, 1] }];
  var VARS = [{ name: 'Everyday', img: 'iris-outfit-everyday' }, { name: 'Rain day', img: 'iris-outfit-rain' }, { name: 'Evening', img: 'iris-outfit-gala' }];
  var IMG_AR = 1341 / 900; // height over width of the outfit pictures
  var fb = $('.fb-bands'), vRead = $('.va-read'), cur = 0;
  function bandHTML(k, img) {
    var b = BANDS[k], h = b.y[1] - b.y[0];
    return '<span class="bimg" style="aspect-ratio:' + (1 / (IMG_AR * h)).toFixed(4) + ';background-image:url(assets/img/' + img + '.webp);background-position:0 ' + (b.y[0] / (1 - h) * 100).toFixed(2) + '%"></span><span class="bl">' + b.label + '</span>';
  }
  if (fb) {
    VARS.forEach(function (v) { var i = new Image(); i.src = 'assets/img/' + v.img + '.webp'; });
    var bandEls = BANDS.map(function (b, k) { var d = document.createElement('div'); d.className = 'fb-band'; d.innerHTML = bandHTML(k, VARS[0].img); fb.appendChild(d); return d; });
    $$('.vbtn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vi = +btn.dataset.v, v = VARS[vi];
        if (vi === cur) return;
        $$('.vbtn').forEach(function (x) { x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
        bandEls.forEach(function (el, k) {
          el.classList.toggle('changed', vi !== 0);
          if (reduce) { el.innerHTML = bandHTML(k, v.img); return; }
          setTimeout(function () {
            el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
            setTimeout(function () { el.innerHTML = bandHTML(k, v.img); }, 300);
          }, k * 120);
        });
        cur = vi;
        vRead.textContent = vi === 0 ? 'The default variant: where she starts.' : v.name + ' changes her clothes, head to feet. Her face, hair and freckles are still her base, word for word, in every model.';
      });
    });
  }

  /* ── the cast table: one picture per shot size ── */
  var theatre = $('.theatre');
  if (theatre) {
    var SHOTS = [
      { img: 'cast-medium', alt: 'Medium shot: Iris and Sora side by side on a hilltop, laughing, looking at the viewer', frame: 'Upper body', look: ['At viewer', 'At viewer'],
        words: [['long wavy copper-red hair', 'freckles', 'blue eyes', 'a smile', 'a green wool coat'], ['a black bob with a fringe', 'brown eyes', 'a smile', 'an ochre turtleneck']],
        read: 'Medium: the frame is upper body, so their legs and shoes are not written.' },
      { img: 'cast-wide', alt: 'Wide shot: Iris and Sora full length beside a lone tree, turned towards each other in conversation', frame: 'Full body', look: ['At Sora', 'At Iris'],
        words: [['long wavy copper-red hair', 'freckles', 'blue eyes', 'a green wool coat', 'navy trousers', 'brown ankle boots'], ['a black bob with a fringe', 'brown eyes', 'an ochre turtleneck', 'a red skirt', 'white trainers']],
        read: 'Wide: head to feet for both, and each looks at the other. Reorder them and the gazes still point the right way.' },
      { img: 'cast-verywide', alt: 'Very wide shot: Iris and Sora tiny on a far hilltop in a vast valley under an evening sky', frame: 'Full body', look: ['Ahead', 'Ahead'],
        words: [['red hair', 'a green coat', 'navy trousers', 'brown boots'], ['a black bob', 'an ochre jumper', 'a red skirt', 'white trainers']],
        read: 'Very wide: both are far away, so each keeps only her essentials. What they wear stays.' }
    ];
    var castImg = $('.cast-img', theatre), rows = $$('.ct tbody tr', theatre), shotI = 0, ctRead = $('.ct-read');
    SHOTS.forEach(function (s) { var i = new Image(); i.src = 'assets/img/' + s.img + '.webp'; });
    function castRender(swap) {
      var s = SHOTS[shotI];
      rows.forEach(function (r, i) {
        r.querySelector('.c-frame').textContent = s.frame;
        r.querySelector('.c-look').textContent = s.look[i];
        var txt = s.words[i].join(', ');
        r.querySelector('.c-words').innerHTML = '<b>' + words(txt) + '</b>' + txt;
      });
      ctRead.textContent = s.read;
      if (!swap) return;
      if (reduce) { castImg.src = 'assets/img/' + s.img + '.webp'; castImg.alt = s.alt; return; }
      castImg.classList.add('swap');
      setTimeout(function () { castImg.src = 'assets/img/' + s.img + '.webp'; castImg.alt = s.alt; castImg.classList.remove('swap'); }, 260);
    }
    $$('.sk', theatre).forEach(function (b) { b.addEventListener('click', function () { shotI = +b.dataset.s; $$('.sk', theatre).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); castRender(true); }); });
    castRender(false);
  }
})();

/* Character Settings: a working sketch of the card above the Description (Frame and Body · looks at only; the
   real card has more columns). Labels are the app's (services/castMatrix.ts, castCellOptions.ts, CastMatrix.tsx,
   PictureFramingBar.tsx). A value a figure follows from ALL is grey; her own is ink. The words are rough. */
(function () {
  'use strict';
  var root = document.querySelector('#settings .cset');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var FRAMES = [
    { id: 'full', label: 'Full', z: ['head', 'face', 'chest', 'belly', 'legs', 'feet'], shot: 'full body' },
    { id: 'full_no_feet', label: 'Full, no feet', z: ['head', 'face', 'chest', 'belly', 'legs'], shot: 'full body, feet out of frame' },
    { id: 'head', label: 'Head', z: ['head', 'face'], shot: 'portrait' },
    { id: 'face', label: 'Face', z: ['face', 'head'], shot: 'close-up of her face' },
    { id: 'head_chest', label: 'Head & chest', z: ['head', 'face', 'chest'], shot: 'head and shoulders' },
    { id: 'upper', label: 'Upper', z: ['head', 'face', 'chest', 'belly'], shot: 'upper body' },
    { id: 'lower', label: 'Lower', z: ['legs', 'feet'], shot: 'lower body, head out of frame' },
    { id: 'legs', label: 'Legs', z: ['legs', 'feet'], shot: 'her legs, head out of frame' },
    { id: 'feet', label: 'Feet', z: ['feet'], shot: 'her feet, head out of frame' }
  ];
  function frameOf(id) { return FRAMES.filter(function (f) { return f.id === id; })[0]; }
  var TURNS = [['front', 'Camera', 'Facing camera'], ['three_quarter', '3/4', 'Three-quarter'], ['profile', 'Profile', 'Profile'], ['three_quarter_back', 'Turned away', 'Turned away'], ['back', 'From behind', 'From behind']];
  var TURN_WORDS = { front: 'facing the camera', three_quarter: '', profile: 'in profile', three_quarter_back: 'turned away', back: 'seen from behind' };
  var LOOKS = [['away', 'Away'], ['down', 'Down'], ['up', 'Up'], ['side', 'To the side'], ['closed', 'Eyes closed'], ['hidden', 'Face hidden']];
  function turnLabel(v) { return TURNS.filter(function (t) { return t[0] === v; })[0][2]; }

  // her sheet (head words, then what she wears by variant) — the same demo Iris and Sora as the rest of the page
  var FIG = {
    iris: { name: 'Iris', hair: 'long wavy copper-red hair', face: 'freckles', eyes: 'blue eyes',
      wear: {
        base: [['a green wool coat', 'chest'], ['a cream turtleneck', 'chest'], ['a tied belt', 'belly'], ['navy trousers', 'legs'], ['brown ankle boots', 'feet']],
        rain: [['a striped beanie', 'head'], ['a yellow hooded raincoat', 'chest'], ['light jeans', 'legs'], ['red rubber boots', 'feet']],
        evening: [['pearl earrings', 'head'], ['an emerald silk blouse', 'chest'], ['a long black satin skirt', 'legs'], ['silver heels', 'feet']]
      } },
    sora: { name: 'Sora', hair: 'a black bob with a fringe', face: '', eyes: 'brown eyes',
      wear: { base: [['an ochre turtleneck', 'chest'], ['a red skirt', 'legs'], ['white trainers', 'feet']] } }
  };
  var VARIANTS = [['', 'Base — her regular self', 'base'], ['everyday', 'Everyday · default', 'base'], ['rain', 'Rain day', 'rain'], ['evening', 'Evening', 'evening']];

  var cast = { frame: 'full', stance: 'front', gaze: 'viewer' };
  var st = { order: ['iris', 'sora'], own: { iris: {}, sora: {} }, variant: 'everyday', read: false, applied: null, undo: null };
  var lastPhrases = null;

  function val(id, k) { var o = st.own[id]; return k in o ? o[k] : cast[k]; }
  function eff(id) {
    var g = val(id, 'gaze'), at = 'gazeAt' in st.own[id] ? st.own[id].gazeAt : null;
    return { frame: val(id, 'frame'), stance: val(id, 'stance'), gaze: g, gazeAt: g === 'other' ? at : null, tilt: (g === 'viewer' || g === 'other') ? st.own[id].tilt || '' : '' };
  }
  function other(id) { return id === 'iris' ? 'sora' : 'iris'; }
  function looksAt(e) {
    var way = e.tilt ? ' ' + e.tilt : '';
    switch (e.gaze) {
      case 'none': return 'gaze not set';
      case 'viewer': return 'looks' + way + ' at the camera';
      case 'other': return 'looks' + way + ' at ' + FIG[e.gazeAt].name + ' · not the camera';
      case 'closed': return 'eyes closed';
      case 'hidden': return 'face hidden';
      default: return 'looks ' + LOOKS.filter(function (l) { return l[0] === e.gaze; })[0][1].toLowerCase();
    }
  }
  function gazeShort(e) { var t = e.tilt ? ', ' + e.tilt : ''; return { none: '—', viewer: 'At viewer' + t, away: 'Away', down: 'Down', up: 'Up', side: 'To the side', closed: 'Eyes closed', hidden: 'Face hidden' }[e.gaze] || ('At ' + FIG[e.gazeAt].name + t); }
  function lookText(e) { return e.stance === 'profile' && e.gaze === 'other' ? 'Turned to ' + FIG[e.gazeAt].name : turnLabel(e.stance); }
  function pair() { var a = eff(st.order[0]), b = eff(st.order[1]); return a.gaze === 'other' && b.gaze === 'other' && a.gazeAt === st.order[1] && b.gazeAt === st.order[0]; }

  // the words a figure sends
  function phrases(id) {
    var f = FIG[id], e = eff(id), z = frameOf(e.frame).z, out = [];
    var faceIn = z.indexOf('face') >= 0, headIn = z.indexOf('head') >= 0;
    var faceGone = e.gaze === 'hidden' || (e.stance === 'back' && e.gaze !== 'viewer' && e.gaze !== 'other');
    var look = [];
    if (headIn) look.push(f.hair);
    if (faceIn && !faceGone && f.face) look.push(f.face);
    if (faceIn && !faceGone && e.gaze !== 'closed') look.push(f.eyes);
    var key = id === 'iris' ? VARIANTS.filter(function (v) { return v[0] === st.variant; })[0][2] : 'base';
    var wear = f.wear[key].filter(function (w) { return z.indexOf(w[1]) >= 0; }).map(function (w) { return w[0]; });
    out.push('an adult woman' + (look.length ? ' with ' + list(look) : ''));
    if (wear.length) out.push('wearing ' + list(wear));
    out.push(frameOf(e.frame).shot);
    if (e.stance === 'profile' && e.gaze === 'other') out.push('her body turned to ' + FIG[e.gazeAt].name);
    else if (TURN_WORDS[e.stance]) out.push(TURN_WORDS[e.stance]);
    if (faceIn || e.gaze === 'hidden') {
      var way = e.tilt ? ' ' + e.tilt : '';
      var g = { none: '', viewer: 'looking' + way + ' at the viewer', away: 'looking away', down: 'looking down', up: 'looking up', side: 'looking to the side', closed: 'eyes closed', hidden: 'face out of frame' }[e.gaze];
      if (e.gaze === 'other') g = 'looking' + way + ' at ' + FIG[e.gazeAt].name;
      if (g) out.push(g);
    }
    return out;
  }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  var tbody = $('.cst tbody', root), out = $('.cset-out', root), barT = $('.cset-bar-t', root), barK = $('.cset-bar-k', root);
  var pairEl = $('.cset-pair', root), pop = $('.cset-pop', root), card = $('.cset-card', root);
  var rows = { all: $('tr[data-row="all"]', root), iris: $('tr[data-row="iris"]', root), sora: $('tr[data-row="sora"]', root) };

  // cells become keys
  $$('td[data-ax]', root).forEach(function (td) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cst-cell'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = td.innerHTML; td.innerHTML = ''; td.appendChild(b);
    b.addEventListener('click', function (ev) { ev.stopPropagation(); openPop(td.parentNode.dataset.row, td.dataset.ax, b); });
  });
  // the name column: arrows, and Iris's variant
  ['iris', 'sora'].forEach(function (id) {
    var th = $('th', rows[id]), name = $('.cst-name', th);
    var line = document.createElement('span'); line.className = 'cst-nameline';
    th.insertBefore(line, name); line.appendChild(name);
    [['-1', '↑', 'earlier'], ['1', '↓', 'later']].forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cst-arrow'; b.textContent = a[1];
      b.setAttribute('aria-label', 'Move ' + FIG[id].name + ' ' + a[2]); b.title = a[2] === 'earlier' ? 'Earlier in the prompt — read before the one above it' : 'Later in the prompt — read after the one below it';
      b.addEventListener('click', function () { move(id, +a[0]); });
      line.appendChild(b);
    });
    if (id === 'iris') {
      var sel = document.createElement('select'); sel.className = 'cst-var-sel'; sel.setAttribute('aria-label', 'Variant Iris plays');
      sel.title = 'The variant she plays in this picture — her slot changes and model wordings come with it';
      VARIANTS.forEach(function (v) { var o = document.createElement('option'); o.value = v[0]; o.textContent = v[1]; if (v[0] === st.variant) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { st.variant = sel.value; render(); });
      var old = $('.cst-var', th); th.replaceChild(sel, old);
    }
  });

  var ORDER_TIP = { regular: 'Regular — when the characters change places, each one takes on what belongs to the place she now plays: its outfit, makeup, pose, everything.', locked: 'Locked — when the characters change places, each one takes her outfit, makeup, accessories, hair, eyes and tattoos along; pose, expression and position stay with the place.' };
  var ordBox = $('.cset-order', root), ordWord = $('.cset-ord', root), foot = $('.cset-foot', root);
  ['regular', 'locked'].forEach(function (m) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ck cset-ok'; b.textContent = m === 'regular' ? 'Regular' : 'Locked'; b.title = ORDER_TIP[m];
    b.setAttribute('aria-pressed', m === 'regular' ? 'true' : 'false');
    b.addEventListener('click', function () { $$('.cset-ok', ordBox).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); ordWord.textContent = b.textContent; foot.textContent = ORDER_TIP[m]; });
    ordBox.appendChild(b);
  });
  function move(id, d) {
    var i = st.order.indexOf(id), j = i + d;
    if (j < 0 || j >= st.order.length) return;
    st.order.splice(i, 1); st.order.splice(j, 0, id);
    render();
  }

  function cellHTML(main, sub) { return '<span class="cv">' + esc(main) + '</span>' + (sub ? '<span class="cs2">' + esc(sub) + '</span>' : ''); }
  function setCell(tr, ax, html, follow, lit) {
    var b = $('td[data-ax="' + ax + '"] .cst-cell', tr);
    if (b.innerHTML !== html && lit && !reduce) { b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); }
    b.innerHTML = html; b.classList.toggle('cst-follow', !!follow);
  }

  function render(lit) {
    // rows in order, Person numbers follow the order
    st.order.forEach(function (id, i) { tbody.appendChild(rows[id]); $('.cst-p', rows[id]).textContent = 'Person ' + (i + 1); });
    st.order.forEach(function (id, i) {
      var arrows = $$('.cst-arrow', rows[id]); arrows[0].disabled = i === 0; arrows[1].disabled = i === st.order.length - 1;
      var e = eff(id), own = st.own[id];
      setCell(rows[id], 'frame', cellHTML(frameOf(e.frame).label), !('frame' in own), lit);
      setCell(rows[id], 'look', cellHTML(lookText(e), looksAt(e)), !('stance' in own) && !('gaze' in own), lit);
    });
    // ALL: the value they share, else Mixed
    var a = eff('iris'), b = eff('sora');
    setCell(rows.all, 'frame', cellHTML(a.frame === b.frame ? frameOf(a.frame).label : 'Mixed'), false, lit);
    var body = a.stance === b.stance && lookText(a) === lookText(b) ? lookText(a) : (a.stance === b.stance ? turnLabel(a.stance) : 'Mixed');
    var gz = pair() ? 'Eye contact' : (looksAt(a) === looksAt(b) ? gazeShort(a) : 'Mixed');
    setCell(rows.all, 'look', cellHTML(body + ' · ' + gz), false, lit);
    // the pair chip
    if (pair()) {
      var p0 = FIG[st.order[0]].name, p1 = FIG[st.order[1]].name;
      pairEl.innerHTML = '<span><b>' + p0 + ' ⇄ ' + p1 + '</b> · look at each other</span><button class="ck" type="button" title="' + p1 + ' stops looking back — her gaze is cleared, ' + p0 + ' still looks at her">Make it one-sided</button>';
      $('button', pairEl).addEventListener('click', function () { var id = st.order[1]; st.own[id].gaze = 'none'; delete st.own[id].gazeAt; delete st.own[id].tilt; render(true); });
    } else pairEl.innerHTML = '';
    bar();
    tape();
  }

  // what the cast sends, the new words marked
  function tape() {
    var now = {}, html = st.order.map(function (id) {
      var ph = phrases(id); now[id] = ph;
      var prev = lastPhrases && lastPhrases[id];
      return '<span class="who">' + FIG[id].name + '</span>, ' + ph.map(function (p) { return prev && prev.indexOf(p) < 0 && !reduce ? '<mark>' + esc(p) + '</mark>' : esc(p); }).join(', ') + '.';
    }).join(' ');
    out.innerHTML = html; lastPhrases = now;
  }

  // the picture line: read, set, undo
  var READ = { iris: { frame: 'full', stance: 'profile', gaze: 'other', gazeAt: 'sora' }, sora: { frame: 'full', stance: 'profile', gaze: 'other', gazeAt: 'iris' } };
  // the bar's words, as PictureFramingBar writes them: frame · stance · gaze
  function summary(v) { return frameOf(v.frame).label + ' · ' + ({ front: 'Facing viewer', three_quarter: 'Three-quarter', profile: 'Profile', three_quarter_back: 'Turned away', back: 'From behind' })[v.stance] + ' · looks ' + (v.gaze === 'other' ? 'at another' : v.gaze === 'viewer' ? 'at viewer' : v.gaze); }
  function matches() { return ['iris', 'sora'].every(function (id) { var e = eff(id), r = READ[id]; return e.frame === r.frame && e.stance === r.stance && e.gaze === r.gaze && e.gazeAt === r.gazeAt; }); }
  var reading = false;
  function bar() {
    var names = st.order.map(function (id) { return '<b>' + FIG[id].name + '</b> ' + esc(summary(READ[id])); }).join('; ');
    var keys = '';
    if (reading) { barT.textContent = 'Reading frame and stance from the picture…'; }
    else if (!st.read) { barT.textContent = 'Frame and stance can be taken from the picture, per person.'; keys = '<button class="ck" type="button" data-act="read" title="One AI read of the picture — how much of each person it shows and which way they turn">Read from the picture</button>'; }
    else if (st.applied && matches()) { barT.innerHTML = 'Set from the picture: ' + names; }
    else if (matches()) { barT.textContent = 'The cast matches the picture.'; }
    else { barT.innerHTML = 'The picture shows ' + names; keys = '<button class="ck" type="button" data-act="set" title="Set each figure to what the picture shows">Set from the picture</button>'; }
    if (st.undo && !reading) keys += '<button class="ck" type="button" data-act="undo" title="Put back what the cast held before it was set from the picture">Undo</button>';
    if (barK.innerHTML !== keys) barK.innerHTML = keys;
  }
  barK.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var act = b.dataset.act;
    if (act === 'read') {
      reading = true; render();
      setTimeout(function () { reading = false; st.read = true; render(); var k = $('[data-act="set"]', barK); if (k) k.focus(); }, reduce ? 0 : 1100);
    } else if (act === 'set') {
      st.undo = JSON.parse(JSON.stringify(st.own));
      ['iris', 'sora'].forEach(function (id) { var r = READ[id], o = st.own[id]; o.frame = r.frame; o.stance = r.stance; o.gaze = r.gaze; o.gazeAt = r.gazeAt; delete o.tilt; });
      st.applied = true; render(true); var u = $('[data-act="undo"]', barK); if (u) u.focus();
    } else if (act === 'undo') {
      st.own = st.undo; st.undo = null; st.applied = null; render(true); var s = $('button', barK); if (s) s.focus();
    }
  });

  // the popover
  var openCell = null;
  function opt(label, pressed, act, title) { return '<button class="cpo" type="button" aria-pressed="' + (pressed ? 'true' : 'false') + '" data-a="' + esc(act) + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + esc(label) + '</button>'; }
  function sec(head, opts) { return '<div class="cpo-sec"><b>' + head + '</b><div class="cpo-opts">' + opts + '</div></div>'; }
  function buildPop(row, ax) {
    var all = row === 'all', name = all ? 'the whole cast' : FIG[row].name, e = all ? null : eff(row), own = all ? {} : st.own[row];
    var h = '<div class="cpo-head"><b>' + (ax === 'frame' ? 'Frame' : 'Body · looks at') + '</b><span>' + esc(name) + '</span><button class="ck" type="button" data-a="close">Close</button></div>';
    if (!all && ((ax === 'frame' && 'frame' in own) || (ax === 'look' && ('stance' in own || 'gaze' in own)))) {
      var cv = ax === 'frame' ? frameOf(cast.frame).label : turnLabel(cast.stance) + ', ' + looksAt({ gaze: cast.gaze, tilt: '' });
      h += '<button class="cpo-follow" type="button" data-a="follow">↰ Follow cast (' + esc(cv) + ')</button>';
    }
    if (ax === 'frame') {
      var cur = all ? (eff('iris').frame === eff('sora').frame ? eff('iris').frame : '') : e.frame;
      h += '<div class="cpo-opts cpo-solo">' + FRAMES.map(function (f) { return opt(f.label, f.id === cur, 'frame:' + f.id, 'Writes ' + f.shot); }).join('') + '</div>';
      h += '<p class="cpo-note">The words outside her frame are not written. The app offers a few more frames than shown here.</p>';
    } else {
      var o = all ? null : other(row), a = eff('iris'), b = eff('sora');
      var curT = all ? (a.stance === b.stance ? a.stance : '') : e.stance;
      var turns = TURNS.map(function (t) { return opt(t[1], t[0] === curT && !(e && e.gaze === 'other' && e.stance === 'profile'), 'turn:' + t[0], t[0] === 'three_quarter' ? 'The commonest pose — written as nothing, because the model paints it anyway' : null); }).join('');
      if (!all) turns += opt('To ' + FIG[o].name, e.stance === 'profile' && e.gaze === 'other', 'to:' + o, 'Her body turned to ' + FIG[o].name + ', her eyes on ' + FIG[o].name);
      h += sec('Body turned', turns);
      var curG = all ? (pair() ? 'each' : (a.gaze === b.gaze && a.gazeAt === b.gazeAt ? a.gaze : '')) : e.gaze;
      var looks = opt('—', curG === 'none', 'gaze:none', 'No gaze written') + opt(all ? 'Camera' : 'The camera', curG === 'viewer', 'gaze:viewer', 'She looks into the camera');
      if (!all) looks += opt(FIG[o].name, curG === 'other', 'gaze:other:' + o, 'She looks at ' + FIG[o].name + ' — the gaze follows the person, wherever she stands');
      looks += LOOKS.map(function (l) { return opt(l[1], curG === l[0], 'gaze:' + l[0]); }).join('');
      if (all) looks += opt('Each other', curG === 'each', 'each', "The two look into each other's eyes");
      h += sec('Looks at', looks);
      if (!all && (e.gaze === 'viewer' || e.gaze === 'other')) {
        var tgt = e.gaze === 'viewer' ? 'the camera' : FIG[e.gazeAt].name;
        h += sec('Eyes', opt('Level', !e.tilt, 'tilt:', 'Straight at ' + tgt) + opt('Down', e.tilt === 'down', 'tilt:down', 'Her eyes go down to ' + tgt) + opt('Up', e.tilt === 'up', 'tilt:up', 'Her eyes go up to ' + tgt));
      }
    }
    return h;
  }
  function apply(row, act) {
    var p = act.split(':'), ids = row === 'all' ? ['iris', 'sora'] : [row];
    if (p[0] === 'follow') { if (pop.dataset.ax === 'frame') delete st.own[row].frame; else { ['stance', 'gaze', 'gazeAt', 'tilt'].forEach(function (k) { delete st.own[row][k]; }); } return; }
    if (row === 'all') {
      // ALL writes everyone: the cast value changes and each figure follows it again
      if (p[0] === 'frame') { cast.frame = p[1]; ids.forEach(function (id) { delete st.own[id].frame; }); }
      if (p[0] === 'turn') { cast.stance = p[1]; ids.forEach(function (id) { delete st.own[id].stance; }); }
      if (p[0] === 'gaze') { cast.gaze = p[1]; ids.forEach(function (id) { delete st.own[id].gaze; delete st.own[id].gazeAt; delete st.own[id].tilt; }); }
      if (p[0] === 'each') { ids.forEach(function (id) { st.own[id].gaze = 'other'; st.own[id].gazeAt = other(id); delete st.own[id].tilt; }); }
      return;
    }
    var o = st.own[row];
    if (p[0] === 'frame') o.frame = p[1];
    if (p[0] === 'turn') { o.stance = p[1]; }
    if (p[0] === 'to') { o.stance = 'profile'; o.gaze = 'other'; o.gazeAt = p[1]; }
    if (p[0] === 'gaze') { o.gaze = p[1]; if (p[1] === 'other') o.gazeAt = p[2]; else delete o.gazeAt; if (p[1] !== 'viewer' && p[1] !== 'other') delete o.tilt; }
    if (p[0] === 'tilt') { if (p[1]) o.tilt = p[1]; else delete o.tilt; }
  }
  function openPop(row, ax, btn) {
    if (openCell === btn) { closePop(); return; }
    closePop(true);
    pop.dataset.row = row; pop.dataset.ax = ax; pop.innerHTML = buildPop(row, ax); pop.hidden = false;
    openCell = btn; btn.setAttribute('aria-expanded', 'true');
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', (ax === 'frame' ? 'Frame' : 'Body · looks at') + ' for ' + (row === 'all' ? 'the whole cast' : FIG[row].name));
    place();
    var first = $('.cpo[aria-pressed="true"]', pop) || $('.cpo', pop); if (first) first.focus();
  }
  function place() {
    if (!openCell) return;
    var cr = card.getBoundingClientRect(), br = openCell.getBoundingClientRect();
    var w = pop.offsetWidth, left = Math.max(8, Math.min(br.left - cr.left, cr.width - w - 8));
    pop.style.left = left + 'px'; pop.style.top = (br.bottom - cr.top + 6) + 'px';
  }
  function closePop(quiet) {
    if (!openCell) return;
    var b = openCell; openCell = null; pop.hidden = true; pop.innerHTML = ''; b.setAttribute('aria-expanded', 'false');
    if (!quiet) b.focus();
  }
  pop.addEventListener('click', function (ev) {
    ev.stopPropagation();
    var b = ev.target.closest('button'); if (!b) return;
    var a = b.dataset.a, row = pop.dataset.row, ax = pop.dataset.ax;
    if (a === 'close') { closePop(); return; }
    apply(row, a);
    render(true);
    if (ax === 'frame' || a === 'follow' || a === 'each') { closePop(); return; }
    // Body · looks at asks two questions: it stays open, redrawn, with focus on the same answer
    pop.innerHTML = buildPop(row, ax); place();
    var same = pop.querySelector('[data-a="' + a.replace(/"/g, '') + '"]') || $('.cpo', pop); if (same) same.focus();
  });
  document.addEventListener('click', function (ev) { if (openCell && !pop.contains(ev.target)) closePop(true); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && openCell) closePop(); });
  window.addEventListener('resize', place);

  render();
})();
