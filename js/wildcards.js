/* Wildcards: deal a card from the shoe; the frame keys crop the picture and strike the regions the frame
   cannot see; "Sent as" shows the outfit as a sentence or as tags. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var DECK = [
    { key: 'rain', name: 'Rainy commute', parts: ['a striped beanie', 'a yellow raincoat', 'light jeans', 'red rubber boots'], tags: ['beanie', 'yellow raincoat', 'jeans', 'red rain boots'], alt: 'Iris in a striped beanie, a yellow raincoat, light jeans and red rubber boots' },
    { key: 'gala', name: 'Gala night', parts: ['pearl earrings', 'an emerald silk blouse', 'a long black satin skirt', 'silver heels'], tags: ['pearl earrings', 'green blouse', 'long skirt, black skirt', 'silver high heels'], alt: 'Iris in pearl earrings, an emerald silk blouse, a long black skirt and silver heels' },
    { key: 'hike', name: 'Hill walk', parts: ['a straw sun hat', 'a red fleece', 'khaki cargo trousers', 'brown hiking boots'], tags: ['sun hat', 'red jacket, fleece', 'cargo pants', 'hiking boots'], alt: 'Iris in a straw sun hat, a red fleece, khaki cargo trousers and hiking boots' },
    { key: 'painter', name: 'Painter at work', parts: ['a pencil behind the ear', 'a paint-stained apron over a white shirt', 'faded jeans', 'canvas sneakers'], tags: ['pencil behind ear', 'apron, white shirt, paint stains', 'jeans', 'white sneakers'], alt: 'Iris with a pencil behind her ear, in a paint-stained apron, faded jeans and canvas sneakers' },
    { key: 'snow', name: 'First snow', parts: ['a knitted headband', 'a cream cable-knit sweater', 'a plaid wool skirt', 'knee-high boots'], tags: ['headband', 'white sweater, cable knit', 'plaid skirt', 'knee boots'], alt: 'Iris in a knitted headband, a cream cable-knit sweater, a plaid skirt and knee-high boots' }
  ];
  var ZONES = { head: ['head'], upper: ['head', 'upper'], full: ['head', 'upper', 'lower', 'feet'] };
  // the part of the picture each frame shows (fractions of its height)
  var WIN = { head: [.02, .34], upper: [.02, .58], full: [0, 1] };
  var card = $('.card'); if (!card) return;
  var img = $('.card-img', card), di = 0, frame = 'upper', form = 'sentence';
  function render(anim) {
    var d = DECK[di], lis = $$('.regions li', card), sent = [];
    $('.card-name', card).textContent = d.name;
    lis.forEach(function (li, k) {
      $('span', li).textContent = d.parts[k];
      var on = ZONES[frame].indexOf(li.dataset.z) >= 0;
      li.classList.toggle('out', !on);
      if (on) sent.push(form === 'tags' ? d.tags[k] : d.parts[k]);
    });
    $('.sent-t', card).textContent = form === 'tags' ? sent.join(', ') : 'Iris is wearing ' + (sent.length > 1 ? sent.slice(0, -1).join(', ') + ' and ' + sent[sent.length - 1] : sent[0]) + '.';
    var w = WIN[frame], s = 1 / (w[1] - w[0]);
    img.style.setProperty('--s', s.toFixed(3)); img.style.setProperty('--ty', (-w[0] * 100).toFixed(2) + '%');
    if (anim) {
      img.src = 'assets/img/iris-outfit-' + d.key + '.webp'; img.alt = d.alt;
      if (!reduce) { card.classList.remove('dealt'); void card.offsetWidth; card.classList.add('dealt'); }
    }
  }
  $$('.fk').forEach(function (b) { b.addEventListener('click', function () { frame = b.dataset.f; $$('.fk').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(false); }); });
  $$('.sa').forEach(function (b) { b.addEventListener('click', function () { form = b.dataset.s; $$('.sa').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(false); }); });
  var deal = $('.deal'); if (deal) deal.addEventListener('click', function () { di = (di + 1) % DECK.length; render(true); });
  // the next card is already in the shoe: load it quietly
  DECK.forEach(function (d) { var i = new Image(); i.src = 'assets/img/iris-outfit-' + d.key + '.webp'; });
  render(false);
})();
