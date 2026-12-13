/* Shared: phone menu, page curtain between pages. */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.add('js');

  // Arriving from another page of this site: the curtain is down, lift it.
  var came = false;
  try { came = sessionStorage.getItem('oct-curtain') === '1'; sessionStorage.removeItem('oct-curtain'); } catch (e) {}
  if (came && !reduce) {
    html.classList.add('entering');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        html.classList.add('entered');
        html.classList.remove('entering');
        setTimeout(function () { html.classList.remove('entered'); }, 250);
      });
    });
  }
  // Back/forward cache: never come back to a closed curtain.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) html.classList.remove('leaving', 'entering', 'entered');
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || a.target === '_blank' || /^[a-z]+:/i.test(href)) return;
    if (reduce) return;
    // The curtain falls only on the first move to another page in a session, and briefly (150 ms):
    // after that, links behave like links.
    try {
      if (sessionStorage.getItem('oct-curtain-seen') === '1') return;
      sessionStorage.setItem('oct-curtain-seen', '1');
      sessionStorage.setItem('oct-curtain', '1');
    } catch (err) { return; }
    e.preventDefault();
    html.classList.add('leaving');
    setTimeout(function () { window.location.href = a.href; }, 150);
  });


  var top = document.querySelector('.top');
  var btn = document.querySelector('.menu-btn');
  var feat = document.querySelector('.feat');
  var phone = window.matchMedia('(max-width: 680px)');
  function setMenu(open) {
    if (!top || !btn) return;
    top.classList.toggle('nav-open', open);
    html.classList.toggle('menu-open', open && phone.matches); // no scrolling the page behind the sheet
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    // On the phone the menu opens with the features already showing: they are most of it.
    if (feat && phone.matches) feat.open = open;
  }
  if (top && btn) {
    btn.addEventListener('click', function () { setMenu(!top.classList.contains('nav-open')); });
    // Turned to landscape or widened past the phone size: the sheet is gone, so is its scroll lock.
    var onPhone = function () { if (!phone.matches && top.classList.contains('nav-open')) setMenu(false); };
    if (phone.addEventListener) phone.addEventListener('change', onPhone); else if (phone.addListener) phone.addListener(onPhone);
  }
  if (feat) {
    var sum = feat.querySelector('summary');
    // A click outside, or Escape, closes the Features panel; Escape gives the focus back to it.
    document.addEventListener('click', function (e) {
      if (feat.open && !phone.matches && !feat.contains(e.target)) feat.open = false;
    });
    feat.addEventListener('focusout', function (e) {
      if (!phone.matches && feat.open && e.relatedTarget && !feat.contains(e.relatedTarget)) feat.open = false;
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (feat && feat.open && !phone.matches) { feat.open = false; feat.querySelector('summary').focus(); return; }
    if (top && top.classList.contains('nav-open')) { setMenu(false); btn.focus(); }
  });
})();
