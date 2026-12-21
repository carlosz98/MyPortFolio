/* Bio printer: the short bio ends at a little dot-matrix printer. Click it
 * (or pull it down) and the rest of the bio prints out line by line on
 * continuous-feed paper, with the print head riding along. "Tear off"
 * rips the sheet away and folds it back up. */
window.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.bio-printer');
  if (!box) return;
  var slot = box.querySelector('.bp-slot'), paper = box.querySelector('.bp-paper'), sheet = box.querySelector('.bp-sheet');
  var head = box.querySelector('.bp-head'), tear = box.querySelector('.bp-tear'), key = box.querySelector('.bp-key');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d = new Date(), dateEl = box.querySelector('.bp-date');
  if (dateEl) dateEl.textContent = (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();

  // remember every piece of text so it can be printed character by character
  var texts = [];
  (function walk(n) {
    n.childNodes.forEach(function (c) {
      if (c.nodeType === 3 && c.textContent.trim()) texts.push({ node: c, full: c.textContent });
      else if (c.nodeType === 1 && c !== head) walk(c);
    });
  })(sheet);
  var total = texts.reduce(function (n, t) { return n + t.full.length; }, 0);
  var state = 'idle', raf = 0;

  function setAll(chars) {
    var left = chars;
    texts.forEach(function (t) {
      var take = Math.max(0, Math.min(t.full.length, left));
      t.node.textContent = t.full.slice(0, take); left -= take;
    });
  }
  function caret(chars) {
    // where the last printed character sits, so the head can ride along
    var left = chars;
    for (var i = 0; i < texts.length; i++) {
      var t = texts[i];
      if (left <= t.full.length) {
        if (!t.node.textContent.length) return null;
        var r = document.createRange(), k = Math.max(1, left);
        r.setStart(t.node, k - 1); r.setEnd(t.node, k);
        var rects = r.getClientRects(); return rects[rects.length - 1] || null;
      }
      left -= t.full.length;
    }
    return null;
  }

  function print() {
    if (state !== 'idle') return;
    state = 'printing';
    slot.setAttribute('aria-expanded', 'true');
    paper.hidden = false;
    if (reduce) { setAll(total); done(); return; }
    box.classList.add('is-printing');
    setAll(0);
    var shown = 0, last = performance.now(), lineTop = null, headX = 0, tick = 0;
    (function step(t) {
      var dt = Math.min(60, t - last); last = t;
      var before = Math.floor(shown);
      shown = Math.min(total, shown + dt * 0.55);   // ~550 characters a second
      setAll(Math.floor(shown));
      var rc = caret(Math.floor(shown)), sr = sheet.getBoundingClientRect();
      if (rc) {
        var hx = rc.right - sr.left + 2, hy = rc.top - sr.top - 2;
        // carriage return: the head swings back to the left; otherwise it steps along
        head.style.transition = hx < headX - 30 ? 'transform .14s cubic-bezier(.3,.7,.3,1), opacity .2s' : 'opacity .2s';
        head.style.transform = 'translate(' + hx + 'px,' + hy + 'px)';
        if (lineTop !== null && rc.top > lineTop + 4) { lineFeed(); }
        lineTop = rc.top; headX = hx;
        // keep the print head in view while the page is long
        if (rc.bottom > innerHeight - 70) window.scrollBy(0, Math.min(12, rc.bottom - innerHeight + 70));
      }
      if ((tick += Math.floor(shown) - before) >= 3) { tick = 0; buzz(false); }
      if (shown < total) raf = requestAnimationFrame(step); else done();
    })(last);
  }
  function lineFeed() {
    box.classList.add('lf'); buzz(true);
    setTimeout(function () { box.classList.remove('lf'); }, 70);
  }
  // a quiet dot-matrix buzz, only ever after a click
  var ac = null;
  function buzz(feed) {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = ac || new A();
      var len = feed ? 0.05 : 0.018, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.frequency.value = feed ? 380 : 2600; f.Q.value = feed ? 2 : 6;
      g.gain.value = feed ? 0.05 : 0.025;
      src.buffer = buf; src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
    } catch (_) {}
  }
  function done() {
    state = 'done';
    box.classList.remove('is-printing'); box.classList.add('is-done');
    key.textContent = 'printed ✓';
  }
  function tearOff() {
    if (state !== 'done') return;
    state = 'tearing';
    if (reduce) { reset(); return; }
    box.classList.add('is-tearing');
    setTimeout(reset, 560);
  }
  function reset() {
    cancelAnimationFrame(raf);
    paper.hidden = true; setAll(total);
    box.classList.remove('is-printing', 'is-done', 'is-tearing');
    slot.setAttribute('aria-expanded', 'false');
    key.textContent = 'pull ↓';
    state = 'idle';
    slot.focus({ preventScroll: true });
  }

  slot.addEventListener('click', function () { state === 'idle' ? print() : state === 'done' ? tearOff() : null; });
  tear.addEventListener('click', tearOff);

  // pull the printer down to print, like tugging the paper out
  var startY = null;
  slot.addEventListener('pointerdown', function (e) { startY = e.clientY; slot.classList.add('is-pressed'); });
  window.addEventListener('pointermove', function (e) {
    if (startY === null || state !== 'idle') return;
    if (e.clientY - startY > 26) { startY = null; slot.classList.remove('is-pressed'); print(); }
  });
  window.addEventListener('pointerup', function () { startY = null; slot.classList.remove('is-pressed'); });
});
