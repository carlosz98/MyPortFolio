/* ═══════════════════════════════════════════════════════
   SKILLS GRAPH — a slowly turning 3D ball of skills and projects
   (replaces the flat constellation; script.js hands over its data)

   - big orbs are skills (colored by group, sized by level), small dots are
     the project cards on this page, linked to the skills they use
   - drag to spin, hover to light up a node and its neighbors,
     click for an info card, click a legend chip to highlight a group
   ═══════════════════════════════════════════════════════ */
window.SKILLS_GRAPH = function (section, skills, connections, groupColors) {
  var GROUP_NAMES = { lang: 'Languages', web: 'Web', data: 'Data & Cloud', engine: 'Game Engines', mobile: 'Mobile', cs: 'CS & Tools' };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  section.classList.add('sg-section');
  section.querySelector('.constellation-hint').textContent =
    'Drag to spin · hover a node to see what it connects to · click it for details';
  var wrap = section.querySelector('.constellation-wrap');
  wrap.classList.add('sg-wrap');
  wrap.innerHTML =
    '<canvas class="sg-canvas" aria-label="3D graph of my skills and the projects that use them"></canvas>' +
    '<div class="sg-legend" role="group" aria-label="Highlight a skill group"></div>' +
    '<div class="sg-card" hidden></div>' +
    '<div class="sg-label-tip" aria-hidden="true"></div>';
  var canvas = wrap.querySelector('.sg-canvas'), ctx = canvas.getContext('2d');
  var card = wrap.querySelector('.sg-card'), legend = wrap.querySelector('.sg-legend');

  // ── build nodes once the filter bar (which knows how to match skills to cards) is ready
  var nodes = [], edges = [], adj = [], built = false;
  setTimeout(build, 0);

  function cardInfo(art) {
    var h3 = art.querySelector('h3');
    var title = (h3 && (h3.dataset.original || h3.textContent) || art.id).trim();
    var short = title.split(/\s[—–-]\s/)[0].trim();
    var when = art.querySelector('.article-meta > strong');
    var p = art.querySelector('.article-meta p');
    var text = p ? p.textContent.replace(/\s+/g, ' ').trim() : '';
    if (text.length > 190) text = text.slice(0, 187).replace(/\s+\S*$/, '') + '…';
    return { title: title, short: short, when: when ? when.textContent.trim() : '', text: text };
  }

  function build() {
    if (built) return; built = true;
    skills.forEach(function (s, i) { nodes.push({ kind: 'skill', i: i, s: s, label: s.name, color: groupColors[s.group], group: s.group }); });
    var arts = [].slice.call(document.querySelectorAll('.recent-work article[id]'));
    var matcher = window.articleUsesSkill;
    arts.forEach(function (art) {
      var info = cardInfo(art), idx = nodes.length, linked = 0;
      nodes.push({ kind: 'project', id: art.id, label: info.short, info: info, group: 'project' });
      if (!matcher) return;
      skills.forEach(function (s, si) {
        // OOP and Git touch nearly everything; keep them to their listed projects so the ball stays readable
        if (s.name === 'OOP' || s.name === 'Git/GitHub') return;
        if (matcher(art, s.name)) { edges.push([si, idx, 'p']); linked++; }
      });
      if (!linked) nodes.pop();
    });
    connections.forEach(function (c) { edges.push([c[0], c[1], 's']); });
    nodes.forEach(function () { adj.push([]); });
    edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    layout3d();
    buildLegend();
    resize();
    loop();
  }

  // ── 3D force layout, run up front so the ball is calm when it appears
  function layout3d() {
    var n = nodes.length, golden = Math.PI * (3 - Math.sqrt(5));
    nodes.forEach(function (nd, k) {
      var y = 1 - (k / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = golden * k;
      nd.x = Math.cos(t) * r * 100; nd.y = y * 100; nd.z = Math.sin(t) * r * 100;
      nd.vx = nd.vy = nd.vz = 0; nd.ph = Math.random() * 6.28;
    });
    for (var it = 0; it < 420; it++) {
      var cool = 1 - it / 420;
      for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
        var A = nodes[a], B = nodes[b], dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z;
        var d2 = dx * dx + dy * dy + dz * dz + 0.01, f = 7000 / d2, d = Math.sqrt(d2);
        dx /= d; dy /= d; dz /= d;
        A.vx += dx * f; A.vy += dy * f; A.vz += dz * f; B.vx -= dx * f; B.vy -= dy * f; B.vz -= dz * f;
      }
      edges.forEach(function (e) {
        var A = nodes[e[0]], B = nodes[e[1]], L = e[2] === 's' ? 95 : 62;
        var dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01, f = (d - L) * 0.035;
        dx /= d; dy /= d; dz /= d;
        A.vx += dx * f; A.vy += dy * f; A.vz += dz * f; B.vx -= dx * f; B.vy -= dy * f; B.vz -= dz * f;
      });
      nodes.forEach(function (nd) {
        nd.vx -= nd.x * 0.012; nd.vy -= nd.y * 0.012; nd.vz -= nd.z * 0.012;
        nd.x += nd.vx * 0.5 * cool; nd.y += nd.vy * 0.5 * cool; nd.z += nd.vz * 0.5 * cool;
        nd.vx *= 0.6; nd.vy *= 0.6; nd.vz *= 0.6;
      });
    }
    // center and normalise to a unit ball
    var cx = 0, cy = 0, cz = 0, R = 0;
    nodes.forEach(function (nd) { cx += nd.x; cy += nd.y; cz += nd.z; });
    cx /= n; cy /= n; cz /= n;
    nodes.forEach(function (nd) { nd.x -= cx; nd.y -= cy; nd.z -= cz; R = Math.max(R, Math.hypot(nd.x, nd.y, nd.z)); });
    nodes.forEach(function (nd) {
      var d = Math.hypot(nd.x, nd.y, nd.z) / R || 0.01, k = (0.62 + 0.38 * Math.sqrt(d)) / d / R;
      nd.x *= k; nd.y *= k; nd.z *= k;
    });
  }

  function buildLegend() {
    var groups = [];
    skills.forEach(function (s) { if (groups.indexOf(s.group) < 0) groups.push(s.group); });
    legend.innerHTML = groups.map(function (g) {
      return '<button type="button" class="sg-chip" data-g="' + g + '"><span style="background:' + groupColors[g] + '"></span>' + (GROUP_NAMES[g] || g) + '</button>';
    }).join('') + '<button type="button" class="sg-chip" data-g="project"><span class="sg-proj-dot"></span>Projects</button>';
    legend.addEventListener('click', function (e) {
      var b = e.target.closest('.sg-chip'); if (!b) return;
      groupFocus = groupFocus === b.dataset.g ? null : b.dataset.g;
      legend.querySelectorAll('.sg-chip').forEach(function (c) { c.classList.toggle('on', c.dataset.g === groupFocus); });
      kick();
    });
  }

  // ── view state
  var W = 0, H = 0, dpr = 1, R = 1;
  var rotY = 0.6, rotX = -0.25, velY = reduce ? 0 : 0.0015, auto = reduce ? 0 : 0.0015;
  var hover = -1, selected = -1, groupFocus = null, drag = null, visible = true, theme = readTheme();
  var screen = [], cxNow = 0, cyNow = 0, aim = null, fK = -1, fT0 = 0;
  wrap.__sg = { nodes: nodes, screen: function () { return screen; } }; // handy for testing

  function readTheme() {
    var cs = getComputedStyle(document.body);
    return { ink: cs.getPropertyValue('--ink').trim() || '#1a1a18', ink3: cs.getPropertyValue('--ink-3').trim() || '#888',
      accent: cs.getPropertyValue('--accent').trim() || '#C84B2F', bg: cs.getPropertyValue('--bg').trim() || '#efebe4',
      dark: document.body.classList.contains('dark') };
  }
  new MutationObserver(function () { theme = readTheme(); kick(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function resize() {
    W = canvas.clientWidth; H = W < 640 ? 440 : 540; dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.height = H + 'px'; canvas.width = W * dpr; canvas.height = H * dpr;
    R = Math.min(W * (W < 640 ? 0.33 : 0.32), H * 0.42);
    kick();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);

  function project(nd, t) {
    var wob = reduce ? 0 : 0.012;
    var x = nd.x + Math.sin(t * 0.0007 + nd.ph) * wob, y = nd.y + Math.cos(t * 0.0006 + nd.ph) * wob, z = nd.z;
    var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    var y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
    var f = 2.6, s = f / (f - z2);
    return { x: cxNow + x1 * R * s, y: cyNow + y1 * R * s, z: z2, s: s };
  }

  function nodeR(nd, p) { return (nd.kind === 'skill' ? 3.2 + nd.s.level / 100 * 4.3 : 2.3) * p.s; }

  function rgba(hex, a) {
    if (hex.indexOf('rgb') === 0) return hex.replace(/rgba?\(([^)]+)\)/, function (m, v) { return 'rgba(' + v.split(',').slice(0, 3).join(',') + ',' + a + ')'; });
    var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // which nodes are "lit": hovered/selected node + neighbors, or a whole legend group
  function litSet() {
    var focus = hover >= 0 ? hover : selected;
    if (focus >= 0) { var s = {}; s[focus] = 2; adj[focus].forEach(function (k) { s[k] = 1; }); return s; }
    if (groupFocus) { var g = {}; nodes.forEach(function (nd, k) { if (nd.group === groupFocus) g[k] = 1; }); return g; }
    return null;
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    screen = nodes.map(function (nd) { return project(nd, t); });
    var lit = litSet(), th = theme;

    // when a node is hovered or clicked, light travels out along its lines;
    // each neighbor lights up the moment the light reaches it
    var focus = hover >= 0 ? hover : selected;
    if (focus !== fK) { fK = focus; fT0 = t; }
    var arrive = {};
    if (focus >= 0) adj[focus].forEach(function (k) {
      var a = screen[focus], b = screen[k];
      arrive[k] = fT0 + (reduce ? 0 : 160 + Math.hypot(b.x - a.x, b.y - a.y) * 2.2);
    });

    // eased highlight so lighting up / fading back is smooth, not instant
    nodes.forEach(function (nd, k) {
      var on = lit && lit[k] !== undefined ? 1 : 0;
      if (on && focus >= 0 && k !== focus && arrive[k] !== undefined && t < arrive[k]) on = 0;
      var pres = lit && lit[k] === undefined ? 0.2 : 1;
      nd.h = nd.h === undefined ? on : nd.h + (on - nd.h) * (on ? 0.3 : 0.14);
      nd.e = nd.e === undefined ? pres : nd.e + (pres - nd.e) * 0.14;
    });

    // edges
    ctx.lineCap = 'round';
    edges.forEach(function (e) {
      var a = screen[e[0]], b = screen[e[1]], A = nodes[e[0]], B = nodes[e[1]];
      var depth = (a.z + b.z) / 2, base = (0.05 + (depth + 1) * 0.055) * Math.min(A.e, B.e) * (th.dark ? 1.6 : 1);
      if (base > 0.004) { ctx.strokeStyle = rgba(th.ink, base); ctx.lineWidth = e[2] === 's' ? 0.9 : 0.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }

      if (focus >= 0 && (e[0] === focus || e[1] === focus)) {
        // the traveling light: from the focused node out to its neighbor
        var from = e[0] === focus ? a : b, to = e[0] === focus ? b : a, other = e[0] === focus ? e[1] : e[0];
        var span = arrive[other] - fT0, q = span <= 0 ? 1 : Math.min(1, (t - fT0) / span);
        q = 1 - Math.pow(1 - q, 2);
        var hx = from.x + (to.x - from.x) * q, hy = from.y + (to.y - from.y) * q;
        ctx.strokeStyle = rgba(th.accent, 0.7); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(hx, hy); ctx.stroke();
        if (q < 1) {
          var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 9);
          hg.addColorStop(0, rgba(th.accent, 0.95)); hg.addColorStop(0.35, rgba(th.accent, 0.45)); hg.addColorStop(1, rgba(th.accent, 0));
          ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 6.283); ctx.fill();
        }
        e[3] = 0;
        return;
      }
      // legend-group highlight keeps the soft fade
      var want = focus < 0 && lit && lit[e[0]] !== undefined && lit[e[1]] !== undefined ? 1 : 0;
      e[3] = e[3] === undefined ? want : e[3] + (want - e[3]) * 0.14;
      if (e[3] > 0.02) { ctx.strokeStyle = rgba(th.accent, 0.6 * e[3]); ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    });

    // a soft ring pops on each neighbor as the light arrives
    if (focus >= 0 && !reduce) Object.keys(arrive).forEach(function (k) {
      var dt = t - arrive[k]; if (dt < 0 || dt > 520) return;
      var p = screen[k], f = dt / 520, rr = nodeR(nodes[k], p) + 3 + f * 16;
      ctx.globalAlpha = (1 - f) * 0.7; ctx.strokeStyle = th.accent; ctx.lineWidth = 1.5 * (1 - f) + 0.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 6.283); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // nodes, back to front: small soft orbs
    var order = screen.map(function (p, k) { return k; }).sort(function (a, b) { return screen[a].z - screen[b].z; });
    order.forEach(function (k) {
      var nd = nodes[k], p = screen[k], skill = nd.kind === 'skill', r = nodeR(nd, p);
      var depthA = 0.5 + (p.z + 1) * 0.25;
      ctx.globalAlpha = depthA * nd.e;
      if (skill) {
        // soft halo, a little stronger when lit
        var gr = r * (2.4 + nd.h * 1.6), g = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, gr);
        g.addColorStop(0, rgba(nd.color, 0.16 + nd.h * 0.3)); g.addColorStop(1, rgba(nd.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, gr, 0, 6.283); ctx.fill();
        var orb = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.35, r * 0.05, p.x, p.y, r);
        orb.addColorStop(0, rgba('#ffffff', 0.55)); orb.addColorStop(0.45, rgba(nd.color, 0.92)); orb.addColorStop(1, rgba(nd.color, 0.75));
        ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      } else {
        ctx.fillStyle = nd.h > 0.5 ? th.accent : th.ink3;
        ctx.globalAlpha = depthA * nd.e * (0.65 + nd.h * 0.35);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      }
      if (k === selected) { ctx.globalAlpha = 0.8; ctx.strokeStyle = th.accent; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, r + 4, 0, 6.283); ctx.stroke(); }
    });

    // labels, most important first, skipping any that would overlap one already drawn
    var rank = function (k) { var nd = nodes[k], l = lit ? lit[k] : undefined;
      return (l === 2 ? 0 : l === 1 ? 1 : 2) * 10 + (nd.kind === 'skill' ? 0 : 5) - screen[k].z; };
    var boxes = [];
    order.slice().sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (k) {
      var nd = nodes[k], p = screen[k], skill = nd.kind === 'skill', dim = lit && lit[k] === undefined;
      var show = skill ? (!dim || p.z > 0.3) : (lit ? lit[k] !== undefined : p.z > 0.85);
      if (!show) return;
      var r = nodeR(nd, p), depthA = 0.5 + (p.z + 1) * 0.25;
      var size = skill ? Math.round(10.5 * Math.min(p.s, 1.2)) : Math.round(9.5 * Math.min(p.s, 1.15));
      ctx.font = (skill ? '500 ' + size + 'px "DM Sans", system-ui, sans-serif' : size + 'px "DM Mono", ui-monospace, monospace');
      var lab = nd.label.length > 24 ? nd.label.slice(0, 23) + '…' : nd.label, tw = ctx.measureText(lab).width;
      var bx = { x: p.x - tw / 2 - 3, y: p.y + r + 3, w: tw + 6, h: size + 4 };
      if (boxes.some(function (o) { return bx.x < o.x + o.w && o.x < bx.x + bx.w && bx.y < o.y + o.h && o.y < bx.y + bx.h; })) return;
      boxes.push(bx);
      ctx.globalAlpha = Math.min(1, depthA + 0.1) * (0.3 + 0.7 * nd.e);
      ctx.textAlign = 'center'; ctx.fillStyle = lit && lit[k] === 2 ? th.accent : (skill ? th.ink : th.ink3);
      ctx.fillText(lab, p.x, bx.y + size - 1);
    });
    ctx.globalAlpha = 1;
  }

  // ── animation: runs while visible; slows to a stop on hover
  var raf = 0, last = 0, idleUntil = 0;
  function kick() { idleUntil = performance.now() + 1200; if (!raf && visible && built) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0; var dt = Math.min(50, t - (last || t)); last = t;
    var cardOpen = !card.hidden && W >= 700, cxTarget = cardOpen ? (W - Math.min(330, W * 0.42) - 16) / 2 : W / 2;
    cxNow = cxNow ? cxNow + (cxTarget - cxNow) * 0.08 : cxTarget;
    // on phones the card covers the bottom, so the ball rises into the space above it
    var cyTarget = !card.hidden && W < 700 ? (H - card.offsetHeight) / 2 + 20 : H / 2 + (W < 700 ? 30 : 0);
    cyNow = cyNow ? cyNow + (cyTarget - cyNow) * 0.08 : cyTarget;
    if (aim && !drag) {
      // swing the clicked node round to the front
      var dy = Math.atan2(Math.sin(aim.y - rotY), Math.cos(aim.y - rotY));
      rotY += dy * 0.06; rotX += (aim.x - rotX) * 0.06; velY = 0;
      if (Math.abs(dy) < 0.002 && Math.abs(aim.x - rotX) < 0.002) aim = null;
    } else if (!drag) {
      var target = hover >= 0 || selected >= 0 ? 0 : auto;
      velY += (target - velY) * 0.025;
      rotY += velY * dt / 16;
    }
    draw(t);
    var moving = Math.abs(velY) > 0.00005 || drag || aim || Math.abs(cxNow - (W / 2)) > 0.5 || card.hidden === false && W < 700 || !reduce;
    if (visible && (moving || t < idleUntil)) raf = requestAnimationFrame(frame);
  }
  function loop() { kick(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(canvas);
  }

  // ── pointer: drag to spin, hover to light, click for details
  function pick(mx, my) {
    var best = -1, bd = 1e9;
    screen.forEach(function (p, k) {
      var nd = nodes[k], r = nodeR(nd, p) + 9;
      var d = Math.hypot(mx - p.x, my - p.y);
      if (d < r && (d - p.z * 4) < bd) { bd = d - p.z * 4; best = k; }
    });
    return best;
  }
  function local(e) { var b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  canvas.addEventListener('pointerdown', function (e) {
    var p = local(e); drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', function (e) {
    if (!built) return;
    var p = local(e);
    if (drag && e.pointerId === drag.id) {
      var dx = p.x - drag.x, dy = p.y - drag.y;
      if (Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) > 6) {
        if (!drag.moved) { drag.moved = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
        aim = null; rotY += dx * 0.008; rotX = Math.max(-1.2, Math.min(1.2, rotX + dy * 0.006)); velY = dx * 0.0006;
      }
      drag.x = p.x; drag.y = p.y; kick(); return;
    }
    if (e.target !== canvas) { if (hover >= 0) { hover = -1; kick(); } return; }
    var h = pick(p.x, p.y);
    if (h !== hover) { hover = h; canvas.classList.toggle('is-hot', h >= 0); kick(); }
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var wasDrag = drag.moved, p = local(e); drag = null;
    if (!wasDrag) { var k = pick(p.x, p.y); if (k >= 0) select(k); else closeCard(); }
    if (velY === 0 || Math.abs(velY) < auto) velY = velY || auto;
    kick();
  });
  canvas.addEventListener('pointerleave', function () { if (!drag && hover >= 0) { hover = -1; kick(); } });

  // ── info card
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chipsFor(k, kind) {
    return adj[k].filter(function (j) { return nodes[j].kind === kind; })
      .map(function (j) { return '<button type="button" class="sg-link" data-k="' + j + '">' + esc(nodes[j].label) + '</button>'; }).join('');
  }
  function select(k) {
    selected = k; var nd = nodes[k], html;
    if (nd.kind === 'skill') {
      var s = nd.s, projs = chipsFor(k, 'project'), rel = chipsFor(k, 'skill');
      html = '<button type="button" class="sg-close" aria-label="Close">✕</button>' +
        '<span class="sg-kicker"><span style="background:' + nd.color + '"></span>' + esc(GROUP_NAMES[s.group] || s.group) + '</span>' +
        '<h3>' + esc(s.name) + '</h3>' +
        '<div class="sg-level"><span style="width:' + s.level + '%;background:' + nd.color + '"></span></div><span class="sg-pct">' + s.level + '% comfort</span>' +
        '<ul class="sg-uses">' + s.projects.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (projs ? '<div class="sg-sub">Projects on this page</div><div class="sg-links">' + projs + '</div>' : '') +
        (rel ? '<div class="sg-sub">Goes with</div><div class="sg-links">' + rel + '</div>' : '') +
        '<button type="button" class="sg-go" data-skill="' + esc(s.name) + '">Show these projects ↓</button>';
    } else {
      var i = nd.info;
      html = '<button type="button" class="sg-close" aria-label="Close">✕</button>' +
        '<span class="sg-kicker"><span class="sg-proj-dot"></span>Project' + (i.when ? ' · ' + esc(i.when) : '') + '</span>' +
        '<h3>' + esc(i.title) + '</h3>' + (i.text ? '<p>' + esc(i.text) + '</p>' : '') +
        '<div class="sg-sub">Built with</div><div class="sg-links">' + chipsFor(k, 'skill') + '</div>' +
        '<button type="button" class="sg-go" data-project="' + esc(nd.id) + '">Open project ↓</button>';
    }
    card.innerHTML = html; card.hidden = false; card.scrollTop = 0;
    var ay = Math.atan2(-nd.x, nd.z), z1 = -nd.x * Math.sin(ay) + nd.z * Math.cos(ay);
    aim = { y: ay, x: Math.max(-1.2, Math.min(1.2, Math.atan2(nd.y, z1))) };
    kick();
  }
  function closeCard() { selected = -1; card.hidden = true; kick(); }
  card.addEventListener('click', function (e) {
    if (e.target.closest('.sg-close')) { closeCard(); return; }
    var l = e.target.closest('.sg-link'); if (l) { select(+l.dataset.k); return; }
    var g = e.target.closest('.sg-go'); if (!g) return;
    if (g.dataset.skill && window.filterProjectsBySkill) window.filterProjectsBySkill(g.dataset.skill);
    if (g.dataset.project) { if (window.revealProject) window.revealProject(g.dataset.project); else document.getElementById(g.dataset.project).scrollIntoView({ behavior: 'smooth' }); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) closeCard(); });
};
