/* Styles: the style press. A slide picks the Style Block (its picture fades in), Model picks the job's model,
   Sent as picks the form. The receipt prints what is sent, by the app's own rules (engine/styleBlockDelivery.ts,
   engine/styleBlockForModel.ts) and in the app's own words (services/styleDeliveryNote.ts, services/styleSentAs.ts).
   Also: the 4:3 crop frame, and the Style Atlas card index. */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The styles' own words, as shipped (data/styleBlocksKreaAdded.ts, data/styleBlocksTagPack.ts, data/krea2Styles/photography.ts)
  var STYLES = {
    gouache: { name: 'Gouache Illustration', img: 0, tags: ['gouache (medium)', 'traditional media', 'painterly'],
      text: 'An opaque gouache painting style built on flat, velvety matte areas of colour laid side by side, crisp edges where one shape meets the next, soft dry-brush passages and slight streaks where the paint thins, a chalky, slightly pastel palette with bold accents, simplified forms that keep the brush visible, and the warm, handmade charm of mid-century book and poster illustration. Influenced by: Mary Blair, mid-century Disney concept art, Gyo Fujikawa, contemporary gouache illustration.' },
    anime: { name: 'Anime Screenshot (tags)', img: 1, tags: ['anime screenshot', 'anime coloring'],
      text: 'A frame from a TV anime: clean cel shading, flat colour and crisp lines.' },
    line: { name: 'Thick Lineart (tags)', img: 2, tags: ['thick lineart', 'flat color'],
      text: 'Bold, thick outlines around flat colour — graphic and punchy.' },
    film: { name: '35mm Photography', img: 3, tags: ['photo (medium)', 'realistic', 'film grain'],
      text: 'A classic film-photography style built on natural grain structure inherent to the smaller film format, a slightly compressed yet intimate depth-of-field character distinct from larger formats, honest, unmanipulated tonal rendering shaped by the chemistry of the film stock itself, unhurried, documentary-adjacent framing suited to spontaneous, handheld capture, and a timeless, tactile authenticity rooted in decades of photographic tradition. Influenced by: 35mm film photography tradition, photojournalism practice, Henri Cartier-Bresson candid-capture method, analog darkroom-development technique.' }
  };
  // words = modelWords(); mode = the Output mode label the panel prints ("Sent in Krea2 mode …")
  var MODELS = {
    krea: { words: 'Krea 2', mode: 'Krea2', delivery: 'paragraph' },
    anima: { words: 'Anima', mode: 'Anima', delivery: 'tags+paragraph' },
    illu: { words: 'Illustrious', mode: 'Illustrious', delivery: 'tags' },
    gpt: { words: 'GPT Image', mode: 'GPT Image', delivery: 'document' }
  };
  var state = { s: 'gouache', m: 'krea', f: 'auto' };

  function clip(t, max) { max = max || 90; t = t.trim().replace(/\s+/g, ' '); return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, '') + '…' : t; }
  function headerEntry(p) { return p.replace(/\s*\n+\s*/g, ' ').trim().replace(/[.\s]+$/, ''); }
  function defaultWords(d) { return d === 'tags+paragraph' ? 'tags and the paragraph' : d === 'tags' ? 'the tags' : 'the paragraph'; }

  // styleBlockForModel → { header: [tags] | null, text: string }
  function sent(st, d, f) {
    var line = st.tags.join(', ');
    if (d === 'paragraph' || d === 'document') {
      if (f === 'tags') return { header: null, text: line };
      if (f === 'both') return { header: null, text: line + '. ' + st.text };
      return { header: null, text: st.text };
    }
    if (d === 'tags+paragraph') {
      if (f === 'paragraph') return { header: [], text: st.text };
      if (f === 'tags') return { header: st.tags, text: '' };
      return { header: st.tags, text: st.text };
    }
    // tags
    if (f === 'paragraph') return { header: [headerEntry(st.text)], text: '' };
    if (f === 'both') return { header: st.tags.concat(headerEntry(st.text)), text: '' };
    return { header: st.tags, text: '' };
  }
  function note(st, m, f, out) {
    var d = m.delivery, list = st.tags.join(', ');
    if (f === 'auto') {
      if (d === 'paragraph') return 'Sent in ' + m.mode + ' mode as a paragraph after the scene, word for word.';
      if (d === 'tags+paragraph') return m.mode + ' mode: its tags (' + list + ') go into the header and the paragraph follows the scene. A tag-trained model reads prose only partly — judge it by the render.';
      if (d === 'tags') return m.mode + ' mode: only its tags are sent (' + list + ') — the paragraph means nothing to a tag model. Judge it by the render.';
      return 'GPT Image reads a document: the paragraph goes in under its own STYLE heading.';
    }
    var what;
    if (d === 'document') what = 'as its STYLE block: “' + clip(out.text) + '”';
    else if (d === 'paragraph') what = 'after the scene: “' + clip(out.text) + '”';
    else if (d === 'tags+paragraph') what = [out.header.length ? 'its tags in the header (' + out.header.join(', ') + ')' : 'no tags in the header', out.text ? 'the paragraph after the scene' : 'no paragraph'].join(' and ');
    else what = 'in the header: ' + out.header.map(function (t) { return clip(t, 60); }).join(', ');
    return 'Sent in ' + m.mode + ' mode ' + what + '. Your choice for this job — by itself ' + m.words + ' gets ' + defaultWords(d) + '.';
  }

  var press = $('.press'); if (!press) return;
  var imgs = $$('.w-img', press);
  function render(flash) {
    var st = STYLES[state.s], m = MODELS[state.m], out = sent(st, m.delivery, state.f);
    $('.rc-model', press).textContent = m.words;
    $('.rc-style', press).textContent = st.name;
    var head = $('.ln-head', press), styleLane = $('.ln-style', press);
    var tagModel = m.delivery === 'tags+paragraph' || m.delivery === 'tags';
    head.hidden = !tagModel;
    if (tagModel) $('.rc-tags', press).textContent = out.header.length ? ', ' + out.header.join(', ') : '';
    $('.ln-scene-l', press).textContent = m.delivery === 'document' ? 'Document' : 'Scene';
    $('.ln-scene .ph', press).textContent = m.delivery === 'document' ? 'the picture, section by section' : tagModel ? 'Iris on the hill, as tags' : 'Iris on the hill, as this model reads a scene';
    $('.ln-style-l', press).textContent = m.delivery === 'document' ? 'STYLE' : 'Style';
    var para = $('.rc-para', press);
    styleLane.hidden = m.delivery === 'tags';
    para.textContent = out.text || 'nothing';
    para.classList.toggle('none', !out.text);
    $('.rc-note', press).textContent = note(st, m, state.f, out);
    $('.fm[data-f="auto"]').textContent = 'Follows the job (' + m.words + ' — ' + defaultWords(m.delivery) + ')';
    imgs.forEach(function (im, k) { im.classList.toggle('on', k === st.img); });
    if (flash && !reduce) $$('.lane', press).forEach(function (l) { l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash'); });
  }
  function press1(sel, key, attr) {
    $$(sel).forEach(function (b) {
      b.addEventListener('click', function () {
        state[key] = b.dataset[attr];
        $$(sel).forEach(function (x) { x.setAttribute(x.getAttribute('role') === 'radio' ? 'aria-checked' : 'aria-pressed', x === b ? 'true' : 'false'); });
        render(true);
      });
    });
  }
  press1('.mk', 'm', 'm');
  press1('.fm', 'f', 'f');
  press1('.slides button', 's', 's');
  // arrow keys inside the slide rail, as a radio group does
  var slides = $$('.slides button');
  slides.forEach(function (b, k) {
    b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return; e.preventDefault();
      var n = slides[(k + d + slides.length) % slides.length]; n.click(); n.focus();
    });
    b.addEventListener('click', function () { slides.forEach(function (x) { x.tabIndex = x === b ? 0 : -1; }); });
  });
  render(false);

  // the 4:3 crop frame
  var crop = $('.crop'), range = $('.crop-range');
  if (crop && range) {
    var set = function () { crop.style.setProperty('--x', range.value + '%'); };
    range.addEventListener('input', set); set();
  }

  // the Style Atlas card index (data/styleAtlasPlaces.ts, data/styleAtlasLights.ts — names and prompts as shipped)
  var ATLAS = {
    city: { g: 'City', names: ['Cuban City', 'Havana Seafront', 'Mexican Colonial Town', 'Mexico City Historic Center', 'Cartagena Walled City'], on: 1, p: 'Havana Malecón seafront, long low sea wall, pastel colonial facades facing the ocean, salt-worn arcades, with waves breaking against the sea wall, salt-stained columns and a wide open horizon over the water' },
    library: { g: 'Library', names: ['Home Library', 'Study with Bookshelves', 'Cozy Book Nook', 'Public Library', 'Archive'], on: 1, p: "private study, dark wood bookshelves, leather armchair, writing desk, with a green banker's lamp, a globe and a rolling ladder" },
    forest: { g: 'Forest', names: ['Temperate Forest', 'Pine Forest', 'Birch Forest', 'Autumn Forest', 'Redwood Forest'], on: 1, p: 'pine forest, straight tall trunks, needle-covered ground, with resinous light' },
    coast: { g: 'Coast', names: ['Sandy Beach', 'Tropical Beach', 'Rocky Shore', 'Sea Cliffs', 'Black Sand Beach'], on: 1, p: 'tropical beach, white sand, turquoise lagoon, palm trees, with leaning palm trees' },
    magic: { g: 'Magic Places', names: ['Wizard Tower', 'Arcane Library', 'Alchemist Laboratory', 'Witch Cottage', 'Magic Academy Hall'], on: 1, p: 'arcane library, floating shelves, glowing runes, with drifting pages' },
    light: { g: 'Lights · Lighting Setup and Lighting Mood', names: ['Cinematic Lighting', 'Chiaroscuro', 'Window Light Shafts', 'Dappled Sunlight', 'Street Lamps', 'Lanterns', 'Bioluminescence'], on: 0, p: 'cinematic lighting, motivated key light, controlled contrast and gentle atmospheric depth' }
  };
  var card = $('.at-card'), tabs = $$('.at-tabs button');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var a = ATLAS[t.dataset.t];
      tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); x.tabIndex = x === t ? 0 : -1; });
      $('.at-group', card).textContent = a.g;
      var ul = $('.at-names', card); ul.textContent = '';
      a.names.forEach(function (n, k) { var li = document.createElement('li'); li.textContent = n; if (k === a.on) li.className = 'on'; ul.appendChild(li); });
      var pr = $('.at-prompt', card); pr.textContent = '';
      var b = document.createElement('b'); b.textContent = a.names[a.on]; pr.appendChild(b); pr.appendChild(document.createTextNode(' ' + a.p));
      if (!reduce) { card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn'); }
    });
    t.addEventListener('keydown', function (e) {
      var k = tabs.indexOf(t), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; e.preventDefault(); var n = tabs[(k + d + tabs.length) % tabs.length]; n.click(); n.focus();
    });
    t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1;
  });
})();
