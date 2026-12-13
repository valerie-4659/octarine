/* The relay console on the Claude page: Next and Back step through a scripted session. Each step shows its
   lines on the roll (li[data-s]) and in the call log, lights the nameplates the calls read, and sets the three
   picture windows; a picture develops from noise when the step renders it. Back goes to a step at once,
   without motion. With "reduce motion" nothing animates. Without JavaScript the page shows the session as it
   ends (the HTML is that state). */
(() => {
  const relay = document.querySelector('.relay');
  if (!relay) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const roll = relay.querySelector('.roll');
  const lines = [...relay.querySelectorAll('.talk li[data-s], .log li[data-s]')];
  const plates = [...relay.querySelectorAll('.plates li')];
  const jobsPlate = relay.querySelector('.plates li[data-k="jobs"]');
  const frames = [...relay.querySelectorAll('.frame')];
  const readout = relay.querySelector('.readout');
  const stepNo = relay.querySelector('.sn');
  const back = relay.querySelector('.rk.k-back');
  const next = relay.querySelector('.rk.k-next');
  const again = relay.querySelector('.rk.k-again');

  const P = (n) => `assets/img/${n}.webp`;
  const blue = P('hill-painted-c-bluecoat'), path = P('hill-painted-c'), tree = P('hill-painted-d');
  const gate = P('hill-painted-f'), gateBare = P('hill-painted-f-notree');
  const ALT = {
    [blue]: 'Picture 1: Iris on a misty path towards the old tree at dawn, but her coat came out blue',
    [path]: 'Picture 1: Iris on a misty path towards the old tree at dawn, in her green coat',
    [tree]: 'Picture 2: Iris reading under the tree at midday',
    [gateBare]: 'Picture 3: Iris at a gate on an overcast afternoon, but the old tree is missing',
    [gate]: 'Picture 3: Iris at a gate beside the old tree on an overcast afternoon',
  };
  const f = (src, tag, cls, extra = {}) => ({ src, tag, cls, ...extra });
  const NONE = [null, null, null];
  const STEPS = [
    { lit: [], frames: NONE, read: 'Press Next: you ask Claude for three pictures.' },
    { lit: ['jobs', 'characters'], frames: NONE, read: 'Claude asks; Octarine answers from what it holds: your job, and Iris’s card with her avatar.' },
    { lit: ['machines'], frames: NONE, read: 'How long? The app answers from its own record of finished renders on this computer.' },
    {
      lit: ['characters', 'jobs', 'models', 'machines'],
      frames: [f(blue, 'Done', '', { dev: 1 }), f(tree, 'Done', '', { dev: 1 }), f(gateBare, 'Done', '', { dev: 1 })],
      read: 'Octarine writes each prompt (Iris’s look comes from her card, not from Claude) and renders on this computer.',
    },
    {
      lit: [],
      frames: [f(blue, 'Missed · coat colour', 'miss'), f(tree, 'Met', 'met'), f(gateBare, 'Missed · the old tree', 'miss')],
      read: 'Claude looks at every picture and checks the main thing first.',
    },
    {
      lit: ['characters', 'machines'],
      frames: [f(path, 'Round 1', '', { kept: blue, dev: 1 }), f(tree, 'Met', 'met'), f(gate, 'Round 1', '', { kept: gateBare, dev: 1 })],
      read: 'Round 1 on the next seed: a cleaner Description for picture 3, one person’s outfit for picture 1. The first attempts stay.',
    },
    {
      lit: [],
      frames: [f(path, 'Round 1 · met', 'met', { kept: blue }), f(tree, 'Met', 'met'), f(gate, 'Round 1 · met', 'met', { kept: gateBare })],
      read: 'Every attempt of a picture on one numbered sheet, with what each round fixed.',
    },
    {
      lit: ['jobs'], newJob: 1,
      frames: [f(path, 'Round 1 · met', 'met', { kept: blue }), f(tree, 'Met', 'met'), f(gate, 'Round 1 · met', 'met', { kept: gateBare })],
      read: 'The setup becomes a new job on your Job Deck. Painted hills is never changed.',
    },
  ];
  const LAST = STEPS.length - 1;
  let step = 0;
  let timers = [];
  const clearTimers = () => { timers.forEach((t) => cancelAnimationFrame(t)); timers = []; };

  function setFrame(el, spec, animate, delay) {
    const win = el.querySelector('.win');
    const img = win.querySelector(':scope > img');
    const grain = win.querySelector('.grain');
    const kept = win.querySelector('.kept');
    const tag = el.querySelector('.f-tag');
    if (!spec) {
      win.classList.add('empty');
      tag.textContent = ''; tag.className = 'f-tag';
      if (kept) kept.classList.add('off');
      return;
    }
    win.classList.remove('empty');
    if (img.getAttribute('src') !== spec.src) { img.src = spec.src; img.alt = ALT[spec.src] || ''; }
    if (kept) {
      if (spec.kept) { const k = kept.querySelector('img'); if (k.getAttribute('src') !== spec.kept) k.src = spec.kept; kept.classList.remove('off'); }
      else kept.classList.add('off');
    }
    const finish = () => { img.style.setProperty('--p', 1); grain.style.setProperty('--p', 1); tag.textContent = spec.tag; tag.className = 'f-tag ' + spec.cls; };
    if (!animate || !spec.dev || reduce) { finish(); return; }
    img.style.setProperty('--p', 0); grain.style.setProperty('--p', 0);
    tag.textContent = 'Rendering'; tag.className = 'f-tag busy';
    const dur = 1700;
    let t0 = null;
    const tick = (now) => {
      if (t0 === null) t0 = now + delay;
      const p = Math.max(0, Math.min(1, (now - t0) / dur));
      const e = 1 - Math.pow(1 - p, 3);
      img.style.setProperty('--p', e); grain.style.setProperty('--p', e);
      if (p < 1) timers.push(requestAnimationFrame(tick)); else finish();
    };
    timers.push(requestAnimationFrame(tick));
  }

  function show(n, animate) {
    clearTimers();
    const s = STEPS[n];
    lines.forEach((li) => {
      const on = +li.dataset.s <= n;
      const was = !li.hidden;
      li.hidden = !on;
      li.classList.toggle('fresh', animate && on && !was && !reduce);
    });
    plates.forEach((p) => p.classList.toggle('lit', s.lit.includes(p.dataset.k)));
    jobsPlate.classList.toggle('no-new', !s.newJob);
    let d = 0;
    frames.forEach((el, i) => { const spec = s.frames[i]; setFrame(el, spec, animate, spec && spec.dev ? d : 0); if (spec && spec.dev) d += 280; });
    readout.textContent = s.read;
    stepNo.textContent = n;
    back.disabled = n === 0;
    next.hidden = n === LAST;
    again.hidden = n !== LAST;
    if (animate && n > 0 && !reduce) {
      relay.classList.remove('calling'); void relay.offsetWidth; relay.classList.add('calling');
    }
    const shown = lines.filter((li) => !li.hidden && li.closest('.talk'));
    const lastLine = shown[shown.length - 1];
    if (lastLine && animate) roll.scrollTo({ top: lastLine.offsetTop + lastLine.offsetHeight - roll.clientHeight + 24, behavior: reduce ? 'auto' : 'smooth' });
    else if (!lastLine) roll.scrollTop = 0;
  }

  next.addEventListener('click', () => { if (step < LAST) { step += 1; show(step, true); } });
  back.addEventListener('click', () => { if (step > 0) { step -= 1; show(step, false); roll.scrollTop = roll.scrollHeight; } });
  again.addEventListener('click', () => { step = 0; show(0, false); next.focus(); });
  show(0, false);
})();
