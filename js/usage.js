/* Usage articles: the step index follows the reading position, and a screen opens large in a dialog.
   Without JavaScript the index is a plain list of links and a screen opens as its own file. */
(() => {
  const toc = [...document.querySelectorAll('.u-toc a[href^="#"]')];
  const steps = toc.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if (steps.length) {
    // The lit entry is the last step whose heading has passed a reading line at 30% of the window; above step 1, none.
    let queued = false;
    const update = () => {
      queued = false;
      const line = window.innerHeight * 0.3;
      let cur = null;
      steps.forEach((s) => { if (s.getBoundingClientRect().top <= line) cur = s.id; });
      toc.forEach((a) => a.setAttribute('aria-current', cur && a.getAttribute('href') === '#' + cur ? 'true' : 'false'));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();
  }

  const links = document.querySelectorAll('.shot a');
  if (!links.length || typeof HTMLDialogElement !== 'function') return;
  const dlg = document.createElement('dialog');
  dlg.className = 'u-zoom';
  dlg.setAttribute('aria-label', 'The screen, large');
  dlg.innerHTML = '<img alt="" /><form method="dialog"><span></span><button type="submit">Close</button></form>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img'), cap = dlg.querySelector('span');
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const small = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = small ? small.alt : '';
    const fc = a.closest('figure')?.querySelector('figcaption');
    cap.textContent = fc ? fc.textContent : '';
    dlg.showModal();
  }));
})();
