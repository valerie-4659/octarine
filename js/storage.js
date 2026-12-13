/* Storage: the ring (click to open, the centre goes up), the list in the same order and colours, the detail
   plate with what each kind of thing allows; the move-in desk. Demo drives and sizes. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function fmt(gb) { return gb >= 1000 ? (gb / 1024).toFixed(2) + ' TB' : (gb < 1 ? Math.round(gb * 1024) + ' MB' : gb.toFixed(1) + ' GB'); }

  // t: area | kind | group | other | free ; children inherit a shade of their parent's colour
  function n(name, size, t, kids, c) { return { name: name, size: size, t: t, kids: kids || [], c: c }; }
  var DRIVES = {
    C: n('C:', 931.5, 'drive', [
      n('Models', 450.4, 'area', [
        n('Checkpoints', 241.3, 'kind', [n('Illustrious', 96.2, 'group'), n('Krea 2', 71.6, 'group'), n('FLUX.1 dev', 47.6, 'group'), n('Anima', 15.4, 'group'), n('Ideogram 4.6', 9.6, 'group'), n('Not in your library', 0.9, 'group')]),
        n('Diffusion models', 98.6, 'kind', [n('MiniMax H3 Image', 42.0, 'group'), n('Qwen Image 2.1', 40.9, 'group'), n('FLUX 3 Image', 15.7, 'group')]),
        n('Text encoders', 61.2, 'kind', [n('Qwen Image 2.1 + Ideogram 4.6', 33.1, 'group'), n('Krea 2', 28.1, 'group')]),
        n('LoRAs', 34.9, 'kind', [n('Illustrious', 18.2, 'group'), n('Krea 2', 9.3, 'group'), n('FLUX.1 dev', 7.4, 'group')]),
        n('VAE and upscale models', 14.4, 'kind', [])
      ], '#8c7cf0'),
      n('Renders and output', 214.6, 'area', [n('Renders', 171.2, 'kind'), n('ComfyUI output', 31.0, 'kind'), n('Videos', 12.4, 'kind')], '#4fb06a'),
      n('ComfyUI installs', 38.7, 'area', [n('ComfyUI 0.44.1', 21.3, 'kind'), n('ComfyUI 0.42.1', 17.4, 'kind')], '#e0a526'),
      n('App data', 14.4, 'area', [n('Helper models and tools', 5.1, 'kind'), n('Projects', 3.4, 'kind'), n('App settings', 2.7, 'kind'), n('Working files', 2.0, 'kind'), n('Your data', 1.2, 'kind')], '#4c8fd6'),
      n('Other files', 129.2, 'other', [], '#7b766b'),
      n('Free', 84.2, 'free', [], 'free')
    ]),
    D: n('D:', 1863.7, 'drive', [
      n('Models', 238.3, 'area', [
        n('Checkpoints', 150.0, 'kind', [n('Illustrious', 88.4, 'group'), n('Krea 2', 61.6, 'group')]),
        n('LoRAs', 88.3, 'kind', [n('Illustrious', 51.0, 'group'), n('Krea 2', 37.3, 'group')])
      ], '#8c7cf0'),
      n('Other files', 478.6, 'other', [], '#7b766b'),
      n('Free', 1146.8, 'free', [], 'free')
    ])
  };
  // colours down the tree
  function shade(hex, k) { var v = parseInt(hex.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; function m(x) { return Math.round(x + (255 - x) * k); } return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')'; }
  var PAL = ['#8c7cf0', '#4fb06a', '#e0a526', '#4c8fd6', '#d06a8a', '#46b3a4'];
  function paint(node, parentC, depth) {
    node.kids.forEach(function (k, i) {
      if (!k.c) k.c = depth === 0 ? PAL[i % PAL.length] : shade(parentC, 0.15 + 0.12 * (i % 5));
      k.parent = node;
      paint(k, k.c === 'free' ? '#555' : k.c, depth + 1);
    });
  }
  Object.keys(DRIVES).forEach(function (d) { paint(DRIVES[d], '#888', 0); });

  var svg = $('.ring'), list = $('.slist'), crumb = $('[data-crumb]'), det = $('.detail');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var drive = 'C', root = DRIVES.C, sel = null;

  function arc(r0, r1, a0, a1) {
    if (a1 - a0 >= Math.PI * 2 - 1e-4) a1 = a0 + Math.PI * 2 - 1e-4;
    var la = a1 - a0 > Math.PI ? 1 : 0;
    function p(r, a) { return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2); }
    return 'M' + p(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + la + ' 0 ' + p(r0, a0) + 'Z';
  }
  function fill(node) { return node.c === 'free' ? 'url(#hatch)' : node.c; }
  function draw() {
    svg.innerHTML = '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#23252c"/><line x1="0" y1="0" x2="0" y2="6" stroke="#6c7080" stroke-width="2"/></pattern></defs>';
    var total = root.size, a = 0;
    root.kids.forEach(function (k) {
      var span = (k.size / total) * Math.PI * 2;
      add(k, 62, 108, a, a + span);
      var b = a;
      k.kids.forEach(function (g) { var s2 = (g.size / total) * Math.PI * 2; add(g, 111, 152, b, b + s2); b += s2; });
      a += span;
    });
  }
  function add(node, r0, r1, a0, a1) {
    if (a1 - a0 < 0.004) return;
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', arc(r0, r1, a0, a1)); p.setAttribute('fill', fill(node));
    if (sel === node) p.setAttribute('class', 'sel');
    var t = document.createElementNS(NS, 'title'); t.textContent = node.name + ' · ' + fmt(node.size); p.appendChild(t);
    p.addEventListener('click', function () { pick(node); });
    p.addEventListener('pointerenter', function () { hot(node, true); });
    p.addEventListener('pointerleave', function () { hot(node, false); });
    node.el = p; svg.appendChild(p);
  }
  function hot(node, on) { var top = node.parent === root ? node : node.parent; if (top && top.li) top.li.classList.toggle('hot', on); }
  function rows() {
    list.innerHTML = '';
    root.kids.forEach(function (k) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<i></i><b></b><span></span>';
      var dot = b.children[0]; if (k.c === 'free') dot.className = 'free'; else dot.style.setProperty('--c', k.c);
      b.children[1].textContent = k.name; b.children[2].textContent = fmt(k.size);
      if (sel === k) b.classList.add('sel');
      b.addEventListener('click', function () { pick(k); });
      k.li = b; li.appendChild(b); list.appendChild(li);
    });
  }
  function centre() {
    $('[data-rc="name"]').textContent = root.t === 'drive' ? root.name : root.name;
    if (root.t === 'drive') {
      var free = root.kids.filter(function (k) { return k.t === 'free'; })[0];
      $('[data-rc="used"]').textContent = fmt(root.size - free.size) + ' used';
      $('[data-rc="sub"]').textContent = 'of ' + fmt(root.size);
    } else { $('[data-rc="used"]').textContent = fmt(root.size); $('[data-rc="sub"]').textContent = 'Click here: up one level'; }
    var path = [], x = root; while (x) { path.unshift(x.name); x = x.parent; }
    crumb.textContent = root.t === 'drive' ? root.name + ' — what the app keeps' : path.join(' › ');
  }
  function keys(list2) {
    var box = $('.dt-keys', det); box.innerHTML = '';
    list2.forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = k[0]; if (k[1]) b.className = k[1]; b.addEventListener('click', function () { say(k[2]); }); box.appendChild(b); });
  }
  function say(s) { $('.dt-sub', det).textContent = s; }
  var other = drive === 'C' ? 'D:' : 'C:';
  function detail(node) {
    var nm = $('.dt-name', det); other = drive === 'C' ? 'D:' : 'C:';
    nm.textContent = node.name + ' · ' + fmt(node.size);
    if (node.t === 'group') {
      say('A model group: ' + (node.parent ? node.parent.name.toLowerCase() : 'files') + ' of one base model. Moving keeps the name ComfyUI and your library find it by.');
      keys([['Move all to ' + other, '', 'The Move dialog names the folder on ' + other + ' it goes to, and how much is free on both drives afterwards.'], ['Remove all · ' + fmt(node.size), 'danger', 'The Remove dialog lists what goes, what stays and why, and says "Deleted for good" before anything happens.'], ['Show in folder', '', 'Opens the folder in Explorer or Finder.']]);
    } else if (node.t === 'kind' && node.parent && node.parent.name === 'Models') {
      say('A whole kind is never removed in one click. Open it and pick a base model or a file.');
      keys([['Show in folder', '', 'Opens the folder in Explorer or Finder.']]);
    } else if (node.t === 'area' || node.t === 'kind') {
      say(node.kids.length && node !== root ? 'Click it again to open it.' : 'Renders, the app\'s data and ComfyUI installs are never removed from here.');
      keys([['Show in folder', '', 'Opens the folder in Explorer or Finder.']]);
    } else if (node.t === 'other') { say('Not the app\'s files, so not measured file by file: one block.'); keys([]); }
    else { say(Math.round(node.size / root.size * 100) + '% of the drive.'); keys([]); }
  }
  function pick(node) {
    if (node.parent !== root) { root = node.parent; sel = node; }          // a piece of the outer ring: open its parent
    else if (node.kids.length && sel === node) { root = node; sel = null; } // second click on a row or segment: open it
    else sel = node;
    render(); detail(node);
  }
  function up() { if (root.parent) { var was = root; root = root.parent; sel = was; render(); detail(was); } }
  function render() { draw(); rows(); centre(); }
  $('.ring-centre').addEventListener('click', up);
  $$('.dcard').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.dcard').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      drive = b.getAttribute('data-drive'); root = DRIVES[drive]; sel = null; render();
      $('.dt-name', det).textContent = 'Only the app\'s folders are measured.'; say('Other files is the rest of the drive\'s used space, as one block.'); keys([]);
    });
  });
  render();

  /* ── moving in ── */
  var mode = 'map', stage = 0, mvs = $$('.mvs'), go = $('[data-go]'), rm = $('[data-remove]'), read = $('.mv-read'), bar = $('.mv-bar i');
  var parts = $$('.part[data-part]'), steps = $$('.steps li');
  function setSteps(i, ok) { steps.forEach(function (s, j) { s.classList.toggle('on', j === i); s.classList.toggle('ok', ok ? j <= i : j < i); }); }
  function reset() {
    stage = 0; bar.style.width = '0'; setSteps(-1); rm.hidden = true; go.disabled = false;
    parts.forEach(function (p) { p.classList.remove('done', 'copying'); $('.to', p).hidden = mode !== 'sug'; });
    if (mode === 'map') { go.textContent = 'Keep everything where it is'; read.textContent = 'Map my folders: every part stays on Keep where it is. Use an existing folder is used as it is; nothing is copied into it.'; }
    else { go.textContent = 'Use the suggested folders'; read.textContent = 'Suggested folders: one Octarine folder, a subfolder per part. Your renders folder is kept. Nothing moves yet.'; }
  }
  mvs.forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); mvs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); reset(); }); });
  if (go) go.addEventListener('click', function () {
    if (mode === 'map') { read.textContent = 'Saved. Nothing needed to move.'; return; }
    if (stage === 0) { stage = 1; go.textContent = 'Move anyway'; read.textContent = 'The plan: 9 folders · 11.8 GB · 61,072 files. D: needs 12.6 GB and has 812.0 GB free. One warning: Projects is large and holds files the app keeps open, a sync tool in that folder can fight over them.'; return; }
    if (stage !== 1) return;
    stage = 2; go.disabled = true; read.textContent = 'The app restarts and moves them before it opens.';
    var i = 0, ms = reduce ? 60 : 700;
    setSteps(0);
    (function next() {
      if (i < parts.length) {
        parts.forEach(function (p, j) { p.classList.toggle('copying', j === i); });
        if (i > 0) parts[i - 1].classList.add('done');
        bar.style.width = ((i + 1) / parts.length * 100) + '%';
        read.textContent = 'Copying ' + $('b', parts[i]).textContent + ' · step ' + (i + 1) + ' of ' + parts.length;
        i++; return setTimeout(next, ms);
      }
      parts.forEach(function (p) { p.classList.remove('copying'); p.classList.add('done'); });
      setSteps(1); read.textContent = 'Checking every file: same size, same count.';
      setTimeout(function () {
        setSteps(2); read.textContent = 'Switched. The app opens on the new folders.';
        setTimeout(function () {
          setSteps(3, true); rm.hidden = false; go.hidden = true;
          read.textContent = 'Old copies kept: 5 folders, 11.8 GB, complete, where they were. Remove them when you have looked.';
        }, ms * 1.4);
      }, ms * 1.6);
    })();
  });
  if (rm) rm.addEventListener('click', function () {
    if (rm.textContent === 'Remove old copies') { rm.textContent = 'Delete them for good'; read.textContent = 'Delete 5 old copies · 11.8 GB for good? The Crosspost Helper still watches one of them; it would find no pictures there until you point it at the new folder.'; return; }
    rm.hidden = true; rm.textContent = 'Remove old copies'; go.hidden = false; read.textContent = 'Removed. The space is free. A folder still in use would have stayed.';
    setSteps(-1); stage = 0; mode = 'sug'; go.disabled = false; go.textContent = 'Use the suggested folders';
  });
  reset();
})();
