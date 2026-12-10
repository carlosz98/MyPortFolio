/* GitHub Activity: current streak, longest streak, total contributions and a
 * one-year heatmap. The numbers come from github-stats.json, which a GitHub
 * Action (.github/workflows/github-stats.yml) refreshes every few hours on the
 * github-stats branch. If the data can't load, the section stays hidden. */
window.addEventListener('DOMContentLoaded', function () {
  var section = document.getElementById('github-activity');
  if (!section) return;
  var SRC = 'https://raw.githubusercontent.com/carlosz98/MyPortFolio/github-stats/github-stats.json';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function parse(d) { var p = d.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function short(d) { var x = parse(d); return MONTHS[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); }
  function range(r) { return r && r.start ? short(r.start) + ' – ' + (r.end ? short(r.end) : 'Present') : 'No streak yet'; }
  function fmt(n) { return n.toLocaleString('en-US'); }
  function countUp(el, to) {
    if (reduce || to === 0) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 1400;
    (function step(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function ago(iso) {
    var h = Math.round((Date.now() - new Date(iso)) / 36e5);
    return h < 1 ? 'just now' : h < 24 ? h + 'h ago' : Math.round(h / 24) + 'd ago';
  }

  fetch(SRC + '?t=' + Math.floor(Date.now() / 36e5), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () { section.hidden = true; });

  function render(data) {
    var $ = function (s) { return section.querySelector(s); };
    var cur = data.current || { len: 0 }, lon = data.longest || { len: 0 };
    $('[data-gh="total-range"]').textContent = 'Since ' + short(data.since);
    $('[data-gh="current-range"]').textContent = range(cur);
    $('[data-gh="longest-range"]').textContent = range(lon);
    // the ring fills toward the longest streak
    var frac = lon.len ? Math.max(0.04, Math.min(1, cur.len / lon.len)) : 0;
    section.style.setProperty('--gh-arc', String(427 * (1 - frac)));
    if (cur.len > 0) section.classList.add('is-live');

    // heatmap, one column per week, Sunday on top
    var heat = $('.gh-heat'), days = data.days || [], max = 0;
    days.forEach(function (d) { if (d[1] > max) max = d[1]; });
    var first = parse(days[0][0]).getUTCDay(), col = 1, lastMonth = -1, frag = document.createDocumentFragment();
    var todayStr = days.length ? days[days.length - 1][0] : '';
    for (var p = 0; p < first; p++) { var pad = document.createElement('span'); pad.style.gridRow = (p + 2); pad.style.gridColumn = 1; frag.appendChild(pad); }
    days.forEach(function (d, i) {
      var dt = parse(d[0]), dow = dt.getUTCDay();
      if (i > 0 && dow === 0) col++;
      if (dt.getUTCDate() <= 7 && dt.getUTCMonth() !== lastMonth && dow === 0 || (i === 0)) {
        lastMonth = dt.getUTCMonth();
        var m = document.createElement('span'); m.className = 'gh-month'; m.textContent = MONTHS[lastMonth];
        m.style.gridColumn = col; frag.appendChild(m);
      }
      var c = document.createElement('span'), n = d[1];
      var l = n === 0 ? 0 : max <= 4 ? Math.min(4, n) : Math.min(4, Math.ceil((n / max) * 4));
      c.className = 'gh-cell' + (d[0] === todayStr ? ' today' : ''); c.dataset.l = l;
      c.style.gridRow = dow + 2; c.style.gridColumn = col;
      c.style.transitionDelay = reduce ? '0s' : (col * 12) + 'ms';
      c.dataset.tip = (n === 0 ? 'No' : n) + ' contribution' + (n === 1 ? '' : 's') + ' on ' + DAYS[dow] + ', ' + short(d[0]);
      frag.appendChild(c);
    });
    heat.appendChild(frag);

    $('[data-gh="year"]').textContent = fmt(data.lastYear) + ' contributions in the last year';
    $('[data-gh="updated"]').textContent = 'Updated ' + ago(data.updated);
    section.hidden = false;
    var wrap = $('.gh-heat-wrap'); wrap.scrollLeft = wrap.scrollWidth; // newest weeks in view on phones

    // tooltip
    var tip = document.createElement('div'); tip.className = 'gh-tip'; document.body.appendChild(tip);
    heat.addEventListener('pointerover', function (e) {
      var t = e.target.closest('.gh-cell'); if (!t) return;
      var r = t.getBoundingClientRect(); tip.textContent = t.dataset.tip;
      tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = r.top + 'px'; tip.classList.add('on');
    });
    heat.addEventListener('pointerout', function () { tip.classList.remove('on'); });

    // numbers count up and the ring draws in when the card scrolls into view
    var started = false;
    function go() {
      if (started) return; started = true; section.classList.add('is-in');
      countUp($('[data-gh="total"]'), data.total); countUp($('[data-gh="current"]'), cur.len); countUp($('[data-gh="longest"]'), lon.len);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, ob) { if (es[0].isIntersecting) { go(); ob.disconnect(); } }, { threshold: 0.3 }).observe(section);
    } else go();
  }
});
