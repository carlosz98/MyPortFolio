/* Resume tags: they pop in one by one when the card comes into view.
 * Once a tag has popped in, its extra classes are removed, so its normal
 * look and hover are exactly as before. */
window.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.resume-teaser-pills[data-keys]');
  if (!box) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var tags = [].slice.call(box.querySelectorAll('span'));
  tags.forEach(function (t) { t.classList.add('tag-wait'); });
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    tags.forEach(function (t, i) {
      setTimeout(function () {
        t.classList.remove('tag-wait'); t.classList.add('tag-pop');
        t.addEventListener('animationend', function () { t.classList.remove('tag-pop'); }, { once: true });
      }, 200 + i * 70);
    });
  }, { threshold: 0.4 });
  io.observe(box);
});
