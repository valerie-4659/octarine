/* A real app screen opens large in a dialog (css/shot.css). Without JavaScript, or without <dialog>,
   the link simply opens the picture file. Escape, the Close key or a click beside the picture close it. */
(() => {
  const links = document.querySelectorAll('a.app-shot-a, a[data-zoom]');
  if (!links.length || typeof HTMLDialogElement !== 'function') return;
  const dlg = document.createElement('dialog');
  dlg.className = 'shot-zoom';
  dlg.setAttribute('aria-label', 'The screen, large');
  dlg.innerHTML = '<div class="sz-pan"><img alt="" /></div><form method="dialog"><span></span><button type="submit">Close</button></form>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img'), cap = dlg.querySelector('span');
  let back = null;
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (back) back.focus(); });
  links.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    back = a;
    const small = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = small ? small.alt : '';
    const fc = a.closest('figure')?.querySelector('figcaption');
    cap.textContent = fc ? fc.textContent.trim() : '';
    dlg.showModal();
    dlg.querySelector('button').focus();
  }));
})();
