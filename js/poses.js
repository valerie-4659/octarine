/* Poses & Backgrounds: the set console (pose, cast, place, moment, model → the receipt of what goes into the
   prompt), the check view's Swap person 1 and person 2, and the preview queue on the wall of places.
   Demo data; the rules follow the app: @charN is the pose's Nth part, named by whoever plays it, "another person"
   when nobody does; a place is sent as tags on the tag models and as sentences on the others, its moment behind it. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var IMG = 'assets/img/';
  var POSES = [
    { name: 'Three-quarter stand', img: 'iris-at-viewer.webp', w: 1500, h: 2236, people: 1, posture: 'Standing',
      alt: 'Iris standing in a relaxed three-quarter turn',
      text: '@char1 stands in a relaxed three-quarter turn, weight on one leg, hands loose at her sides, smiling at the viewer',
      tags: 'standing, three-quarter view, looking at viewer' },
    { name: 'Mid-stride, waving', img: 'ref-mannequin.webp', w: 800, h: 534, people: 1, posture: 'Walking',
      alt: 'A wooden drawing mannequin mid-stride, one arm raised: the photo the pose was read from',
      text: '@char1 strides forward, one arm raised high in a wave, the other swinging back',
      tags: 'walking, waving, arm up' },
    { name: 'Talking by the tree', img: 'cast-wide.webp', w: 1200, h: 896, people: 2, posture: 'Standing',
      alt: 'Two women talking by a lone tree on a hill',
      text: '@char1 stands by a lone tree, one hand in a pocket, smiling at @char2, who talks with one hand raised',
      tags: 'standing, facing each other, conversation, hand in pocket' },
    { name: 'Looking back over the shoulder', img: null, people: 1, posture: 'Standing',
      text: '@char1 stands with her back half turned and looks back over her shoulder at the viewer',
      tags: 'standing, from behind, looking back' }
  ];
  var PLACES = [
    { name: 'Old-town street', img: 'ref-street.webp', alt: 'a narrow cobbled street of stone houses',
      text: 'a narrow old-town street of tall stone houses, cobblestones, shop windows and iron wall lanterns',
      tags: 'old town, narrow street, cobblestones, stone houses, shop windows, wall lanterns',
      moments: [{ n: 'Night', text: 'at night, the lanterns lit, a dark blue sky above the roofs', tags: 'night, lit lanterns, dark sky' },
                { n: 'Rain', text: 'in the rain, the cobblestones shining with lantern light', tags: 'rain, wet cobblestones, reflections' }] },
    { name: 'Stone cottage', img: 'ref-cottage.webp', alt: 'a whitewashed stone cottage at the edge of a wood',
      text: 'a whitewashed stone cottage with a tiled roof at the edge of a wood, wooded hills behind it',
      tags: 'stone cottage, tiled roof, forest edge, hills',
      moments: [{ n: 'Golden hour', text: 'in the low warm light of golden hour, long shadows on the grass', tags: 'golden hour, long shadows' },
                { n: 'Snow', text: 'under fresh snow, smoke rising from the chimney', tags: 'snow, snow-covered roof, chimney smoke' }] },
    { name: 'Wildflower meadow', img: 'ref-meadow.webp', alt: 'a meadow of tall grass with poppies and cornflowers',
      text: 'a meadow of tall grass full of poppies, cornflowers and daisies below a green hill',
      tags: 'meadow, tall grass, poppies, cornflowers, daisies, hill',
      moments: [{ n: 'Dawn', text: 'at dawn, dew on the grass, a pale pink sky', tags: 'dawn, dew, pink sky' },
                { n: 'Fog', text: 'in a soft morning fog, the hill fading behind it', tags: 'fog, misty' }] },
    { name: 'Reading nook', img: 'ref-nook.webp', alt: 'a reading nook with an armchair by a tall window',
      text: 'a reading nook with a wingback armchair by a tall window, a brass lamp, a side table with books, wooden floorboards and long curtains',
      tags: 'indoors, reading nook, armchair, window, brass lamp, books, wooden floor, curtains',
      moments: [{ n: 'Night', text: 'at night, only the brass lamp lit, dark glass in the window', tags: 'night, lamp light, dark window' },
                { n: 'Rain', text: 'with rain running down the window', tags: 'rain, rain on window' }] }
  ];
  var MODELS = {
    krea: { name: 'Krea 2', tags: false, foot: 'Krea 2 reads sentences, so the place goes as its sentences, in the scene line: “The setting is …”.' },
    anima: { name: 'Anima', tags: false, foot: 'Anima reads sentences, so the place goes as its sentences. The same place, the same moment.' },
    illustrious: { name: 'Illustrious', tags: true, foot: 'Illustrious reads tags, so the place goes as its tags, and the moment’s tags are added after them.' }
  };
  var NAMES = ['Iris', 'Sora'];
  var st = { pose: 0, cast: 1, place: 0, moment: -1, model: 'krea' };

  var cab = $('.pb-cab');
  if (cab) {
    var pf = $('#pf'), pfImg = $('#pf-img'), pfCap = $('#pf-cap'), lfImg = $('#lf-img'), lfCap = $('#lf-cap');
    var rcPose = $('#rc-pose'), rcPtags = $('#rc-ptags'), rcPlace = $('#rc-place'), rcMoment = $('#rc-moment'), rcModel = $('#rc-model'), rcFoot = $('#rc-foot');
    var momentsRow = $('#moments');

    var name = function (n) { // @charN → whoever plays part N, or "another person"
      if (n <= st.cast) return '<span class="who' + (n === 2 ? ' b' : '') + '">' + NAMES[n - 1] + '</span>';
      return '<span class="anon">another person</span>';
    };
    var paintMoments = function () {
      var p = PLACES[st.place], h = '<span class="pb-l">Moment</span>';
      h += '<button type="button" class="pk" data-moment="-1" aria-pressed="' + (st.moment === -1) + '">The place</button>';
      p.moments.forEach(function (m, i) { h += '<button type="button" class="pk" data-moment="' + i + '" aria-pressed="' + (st.moment === i) + '">' + m.n + '</button>'; });
      momentsRow.innerHTML = h;
    };
    var render = function () {
      var po = POSES[st.pose], pl = PLACES[st.place], md = MODELS[st.model], mo = pl.moments[st.moment];
      // the pose frame
      if (po.img) {
        pf.classList.remove('no-pic');
        pfImg.src = IMG + po.img; pfImg.width = po.w; pfImg.height = po.h; pfImg.alt = 'The pose picture of ' + po.name + ': ' + po.alt;
      } else pf.classList.add('no-pic');
      pfCap.textContent = po.name + ' · ' + po.people + (po.people === 1 ? ' person' : ' people') + ' · ' + po.posture;
      lfImg.src = IMG + pl.img; lfImg.alt = 'The place picture of ' + pl.name + ': ' + pl.alt;
      lfCap.textContent = pl.name + ' · ' + (mo ? mo.n : 'The place');
      // the receipt
      rcPose.innerHTML = esc(po.text).replace(/@char([12])/g, function (_, n) { return name(+n); });
      rcPtags.textContent = ', ' + po.tags;
      rcPlace.textContent = md.tags ? pl.tags : pl.text;
      rcMoment.textContent = mo ? (md.tags ? mo.tags : mo.text) : '';
      rcMoment.classList.toggle('tagsep', !!md.tags);
      rcModel.textContent = md.name;
      var foot = md.foot;
      if (po.people > st.cast) foot += ' Nobody plays part 2 of this pose, so the text says “another person” instead.';
      rcFoot.textContent = foot;
      $$('[data-pose]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.pose === st.pose)); });
      $$('[data-cast]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.cast === st.cast)); });
      $$('[data-place]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.place === st.place)); });
      $$('[data-model]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.model === st.model)); });
      $$('[data-moment]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.moment === st.moment)); });
    };
    cab.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pose) st.pose = +b.dataset.pose;
      else if (b.dataset.cast) st.cast = +b.dataset.cast;
      else if (b.dataset.place) { st.place = +b.dataset.place; st.moment = -1; paintMoments(); } // another place clears the moment
      else if (b.dataset.moment) st.moment = +b.dataset.moment;
      else if (b.dataset.model) st.model = b.dataset.model;
      else return;
      render();
    });
    paintMoments(); render();
  }

  /* ── the check view: Swap person 1 and person 2 ── */
  var swap = $('#swap'), ringL = $('#ring-l'), ringR = $('#ring-r'), ckText = $('#ck-text'), ckRead = $('#ck-read');
  if (swap && ckText) {
    var TEXT = '@char1 talks with one hand raised to @char2, who stands by a lone tree, one hand in a pocket, smiling';
    var swapped = false;
    var paint = function () {
      var one = swapped ? ringL : ringR, two = swapped ? ringR : ringL;
      one.className = 'ring p1'; one.firstChild.textContent = '1';
      two.className = 'ring p2'; two.firstChild.textContent = '2';
      var t = swapped ? TEXT.replace(/@char([12])/g, function (_, n) { return '@char' + (n === '1' ? 2 : 1); }) : TEXT;
      ckText.innerHTML = esc(t).replace(/@char([12])/g, function (_, n) { return '<span class="ch c' + n + '">@char' + n + '</span>'; });
      ckRead.textContent = swapped
        ? 'Swapped. Person 1 is now the woman on the left: in the text, in the order of the parts, and on the rings.'
        : 'The reading made the woman on the right person 1, the one talking. Want her to be person 2? Swap.';
    };
    swap.addEventListener('click', function () { swapped = !swapped; paint(); });
    paint();
  }

  /* ── the preview queue: render what has no picture, one at a time ── */
  var go = $('#q-go'), qr = $('#q-read');
  if (go) {
    var running = false;
    go.addEventListener('click', function () {
      if (running) return;
      var tiles = $$('.tile.missing:not(.done)');
      if (!tiles.length) return;
      running = true; go.disabled = true;
      var i = 0, step = reduce ? 0 : 1600;
      (function next() {
        if (i > 0) { tiles[i - 1].classList.remove('busy'); tiles[i - 1].classList.add('fresh', 'done'); }
        if (i >= tiles.length) {
          qr.textContent = 'Done: two new pictures, each now the place’s picture. A failed one would have been skipped and the run would have gone on.';
          go.textContent = 'Nothing left without a picture';
          running = false; return;
        }
        var t = tiles[i], dev = $('.dev', t), nm = $('.sw-words b', t).textContent;
        t.classList.add('busy');
        qr.textContent = 'Rendering ' + (i + 1) + ' of ' + tiles.length + ': ' + nm + ', an empty scene with no people in it.';
        dev.onload = function () { requestAnimationFrame(function () { dev.classList.add('on'); }); };
        dev.src = t.dataset.src;
        i++; setTimeout(next, step);
      })();
    });
  }
})();
