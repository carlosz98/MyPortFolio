/* Resume tags: as soon as the card is on screen they appear one by one,
 * each label typing itself in with a little cursor. Afterwards every
 * extra class is removed, so their look and hover are exactly as before. */
window.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.resume-teaser-pills[data-keys]');
  if (!box) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var tags = [].slice.call(box.querySelectorAll('span')), labels = tags.map(function (t) { return t.textContent; });
  tags.forEach(function (t) { t.classList.add('tag-wait'); });

  function show(i) {
    if (i >= tags.length) return;
    var t = tags[i], full = labels[i], n = 0;
    t.style.minWidth = t.offsetWidth + 'px';            // keep the row from jumping while it types
    t.textContent = '';
    t.classList.remove('tag-wait'); t.classList.add('tag-pop', 'tag-typing');
    var timer = setInterval(function () {
      n += 2; t.textContent = full.slice(0, n);
      if (n >= full.length) {
        clearInterval(timer); t.textContent = full;
        t.classList.remove('tag-typing', 'tag-pop'); t.style.minWidth = '';
        show(i + 1);
      }
    }, 18);
  }
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    io.disconnect(); setTimeout(function () { show(0); }, 150);
  }, { threshold: 0.1 });
  io.observe(box);
});
