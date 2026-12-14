/* Home, first screen: the monitor plays a silent 9-second loop of the night film (Iris, then the same rooftop
   written for four models) while it is in view. The whole film, 2:30 with sound, is on YouTube: js/films.js shows
   "Play the film" once the film has an id, and its click swaps the monitor's picture for YouTube's player. Without
   JavaScript, or with reduced motion, the monitor simply holds the film's poster; nothing moves by itself. */
(function () {
  var fac = document.querySelector('.open .yt');
  var img = fac && fac.querySelector('img');
  if (!img) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var LOOP = 'assets/film/home-loop.mp4';
  var v = document.createElement('video');
  v.className = 'film-v';
  v.width = 1920; v.height = 1080;
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.poster = 'assets/film/home-loop-poster.webp';
  v.src = LOOP;
  v.setAttribute('aria-label', 'A silent loop from the film: Iris at night, then the same rooftop written for four models');
  fac.setAttribute('data-title', img.alt); // the player's title, for js/films.js
  img.replaceWith(v);
  // Once Play has put YouTube's player in its place the loop is detached: stop it for good.
  function tryPlay() {
    if (!v.isConnected) { v.pause(); return; }
    var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay refused: the poster stays */ });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) tryPlay(); else v.pause();
    }, { threshold: .25 }).observe(v);
  } else tryPlay();
  document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); });
})();
