/* Resume tags: they pop in one by one when the card comes into view,
 */
window.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.resume-teaser-pills[data-keys]');
  if (!box) return;
  var tags = [].slice.call(box.querySelectorAll('span'));
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  box.classList.add('keys-ready');
  var started = false, visible = false;

  function popIn() {
    tags.forEach(function (t, i) {
      setTimeout(function () {
        t.classList.add('typed');
        setTimeout(function () { t.classList.add('settled'); }, 520);
      }, i * 70);
    });
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; setTimeout(popIn, 200); }
  }, { threshold: 0.4 }).observe(box);
});
