/* What's new: the keys under a monitor switch its picture, its caption and what "Open large" opens. Without
   JavaScript a key is a plain link to its picture. The arrow keys walk along the row. */
(() => {
  document.querySelectorAll('[data-mon]').forEach((mon) => {
    const link = mon.querySelector('.app-shot-a'), img = link.querySelector('img'), cap = mon.querySelector('figcaption');
    const keys = [...mon.querySelectorAll('.wn-k')];
    const loaded = new Map();
    const load = (k) => {
      const src = k.getAttribute('href');
      if (!loaded.has(src)) loaded.set(src, new Promise((done) => { const i = new Image(); i.onload = i.onerror = () => done(); i.src = src; }));
      return loaded.get(src);
    };
    let last = 0;
    const show = async (k) => {
      const turn = ++last;
      keys.forEach((o) => (o === k ? o.setAttribute('aria-current', 'true') : o.removeAttribute('aria-current')));
      cap.textContent = k.dataset.cap;
      mon.classList.add('sw');
      await Promise.all([load(k), new Promise((r) => setTimeout(r, 120))]);
      if (turn !== last) return; // a later key was faster
      img.src = k.getAttribute('href');
      img.alt = k.dataset.alt;
      link.href = k.getAttribute('href');
      mon.classList.remove('sw');
    };
    keys.forEach((k, i) => {
      k.setAttribute('role', 'button');
      k.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        show(k);
      });
      k.addEventListener('keydown', (e) => {
        if (e.key === ' ') { e.preventDefault(); show(k); }
        const to = e.key === 'ArrowRight' ? keys[(i + 1) % keys.length] : e.key === 'ArrowLeft' ? keys[(i + keys.length - 1) % keys.length] : null;
        if (to) { e.preventDefault(); to.focus(); show(to); }
      });
      k.addEventListener('pointerenter', () => load(k), { once: true });
    });
  });
  const all = document.querySelector('[data-all]');
  if (all && window.OCT_RELEASE && window.OCT_RELEASE.allSystems) all.textContent = window.OCT_RELEASE.allSystems;
})();
