/* The narrated films live on YouTube as unlisted videos, not on this site. Each one shows here as its poster in a
   facade (.yt[data-film]); its id comes from assets/films.js. With an id the Play key appears, and only its click
   swaps the poster for YouTube's player (youtube-nocookie.com) — nothing is asked of YouTube before that. Without an
   id, or without JavaScript, the poster stays with its "coming soon" line. */
(function () {
  var ids = window.OCT_FILMS || {};
  document.querySelectorAll('.yt[data-film]').forEach(function (fac) {
    var id = ids[fac.getAttribute('data-film')];
    var btn = fac.querySelector('.yt-play');
    if (!btn || !id || !/^[\w-]{6,32}$/.test(id)) return;
    var soon = fac.querySelector('.yt-soon');
    if (soon) soon.hidden = true;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var img = fac.querySelector('img');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&cc_load_policy=1&rel=0';
      f.title = fac.getAttribute('data-title') || (img && img.alt) || 'The film';
      f.width = 1920; f.height = 1080;
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      f.setAttribute('allowfullscreen', '');
      // YouTube refuses embeds that send no referrer at all.
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      var desc = fac.getAttribute('aria-describedby');
      if (desc) f.setAttribute('aria-describedby', desc);
      fac.querySelectorAll('video').forEach(function (v) { v.pause(); }); // the home page's silent loop
      fac.classList.add('yt-on');
      fac.replaceChildren(f);
      f.focus();
    });
  });
})();
