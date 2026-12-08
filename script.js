/* ═══════════════════════════════════════════════════════
   CARLOS ZABALA — PORTFOLIO SCRIPTS
   ═══════════════════════════════════════════════════════ */

/* ─── DARK MODE ──────────────────────────────────────── */
const toggle = document.querySelector('#dark-mode-toggle');
// the site always opens in day mode; the switch still changes it for the visit
document.body.classList.remove('dark');
if (toggle) toggle.checked = false;
if (toggle) {
  toggle.addEventListener('change', () => {
    const isDark = toggle.checked;
    const apply = () => {
      document.body.classList.toggle('dark', isDark);
      localStorage.setItem('color-mode', isDark ? 'dark' : 'light');
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) { apply(); return; }
    // the new theme grows out of the bulb (or the toggle on pages without one)
    const origin = document.querySelector('.sm-knob') || document.querySelector('.bulb-glass') || toggle.closest('label') || toggle;
    const r = origin.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement.style;
    root.setProperty('--vt-x', x + 'px');
    root.setProperty('--vt-y', y + 'px');
    root.setProperty('--vt-r', radius + 'px');
    document.startViewTransition(apply);
  });
}

/* ─── ASCII WAVE (Hokusai's Great Wave, drawn with characters) ─── */
// While the dark tiles slide away (loader) or the panel rises (page change), they show
// "The Great Wave off Kanagawa" (Hokusai, 1831, public domain) as ASCII art: the picture is
// shrunk to one pixel per character cell, and each cell gets a character by how dark it is
// ( @ # 8 for the deep water, : . for the foam, nothing for the sky). Where the picture has a
// strong edge, the cell gets a "line" key that follows it ( _ - / \ | ). The wave rolls in
// from the left and keeps rippling, row by row, like water.
const ascii = (() => {
  const RAMP = ' .:*IV$FNM';                      // light -> dense (the shader-art set, by how much ink each letter has)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CW = 5, CH = 8;                          // one character cell, in px (small = more detail)
  const master = document.createElement('canvas');
  const mctx = master.getContext('2d');
  const small = document.createElement('canvas');            // the picture at one pixel per cell
  const sctx = small.getContext('2d', { willReadFrequently: true });
  const img = new Image();
  img.src = 'img/great-wave.webp';
  const views = [];
  let label = '', running = false, t = 0, last = 0, cols = 0, rows = 0, dpr = 1, started = 0;
  let p = 1, comeIn = 900;                       // p: how far the wave has rolled in (0 -> 1)
  let appearAt = new Float32Array(0);           // when each character shows up (0..1 of the reveal)
  let edge = null;                               // the moving outline of the sweep, if there is one
  const splash = [];                             // drops of spray flying off the crest
  let crashed = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cols = Math.ceil(innerWidth / CW); rows = Math.ceil(innerHeight / CH);
    master.width = innerWidth * dpr; master.height = innerHeight * dpr;
    small.width = cols; small.height = rows;
    // each character gets its own moment to appear: left side first, with some randomness
    appearAt = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) appearAt[y * cols + x] = (x / cols) * 0.55 + Math.random() * 0.45;
  }

  // 1. the picture, one pixel per cell: it slides in from the left, and every row is
  //    nudged sideways by a little wave so the water moves
  function density() {
    sctx.fillStyle = '#fff';
    sctx.fillRect(0, 0, cols, rows);
    if (!img.complete || !img.naturalWidth) return null;
    // "cover": fill the screen, keep the picture's shape, crop what's left over
    const scale = Math.max(cols / img.naturalWidth, (rows * CH / CW) / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale * CW / CH;
    const ox = (cols - w) / 2 - (1 - p) * cols * 0.7, oy = (rows - h) / 2;
    const band = 1;                                            // each row moves on its own
    for (let y = 0; y < rows; y += band) {
      // the sea moves more than the sky: no sway at the top, the most at the bottom
      const sway = 0.8 + 3.5 * (y / rows);
      const shift = Math.sin(y * 0.16 + t * 3.2) * sway * (1 + 3 * (1 - p)) + Math.sin(y * 0.045 - t * 1.8) * sway;
      const sy = (y - oy) / h * img.naturalHeight, sh = band / h * img.naturalHeight;
      sctx.drawImage(img, 0, sy, img.naturalWidth, sh, ox + shift, y, w, band);
    }
    const px = sctx.getImageData(0, 0, cols, rows).data;
    const D = new Array(rows);
    for (let y = 0; y < rows; y++) {
      D[y] = new Array(cols);
      for (let x = 0; x < cols; x++) D[y][x] = 1 - px[(y * cols + x) * 4] / 255;   // dark = dense
    }
    return D;
  }

  function render() {
    const k = Math.min(1, (performance.now() - started) / comeIn);
    p = 1 - Math.pow(1 - k, 3);                 // ease out: fast at first, then it settles
    const reveal = Math.min(1.1, (performance.now() - started) / (comeIn * 0.8));   // 0 -> 1 as the letters appear
    // ink on cream in light mode, cream on ink in dark mode
    const ink = document.body.classList.contains('dark') ? '#E9DFC8' : '#2E3A44';
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#C84B2F';
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.clearRect(0, 0, innerWidth, innerHeight);
    mctx.font = '8px "DM Mono", "Courier New", monospace';
    mctx.textBaseline = 'top';
    mctx.fillStyle = ink;
    const labelRow = Math.floor(rows / 2);
    let text = '';
    if (label) {
      const shown = Math.min(label.length, Math.floor((performance.now() - started) / 30));   // one letter every 30 ms
      text = '[ ' + label.split('').map((c, i) => i < shown ? c : RAMP[1 + ((Math.random() * 9) | 0)]).join('') + ' ]';
    }
    const x0 = ((cols - text.length) / 2) | 0;
    const D = density();
    if (D) {
      const at = (x, y) => (y >= 0 && y < rows && x >= 0 && x < cols) ? D[y][x] : 0;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (label && y === labelRow && x >= x0 - 1 && x <= x0 + text.length) continue;   // a clear strip for the label
          const d = D[y][x];
          // the reveal: a character only shows once its moment has come, and for a short while
          // after that it flickers through random letters before settling on the right one
          const due = appearAt[y * cols + x];
          if (due > reveal) continue;
          const fresh = reveal - due < 0.08;
          if (d < 0.06) {
            // foam: now and then a light speck blinks on in the white parts of the water
            if (y > rows * 0.3 && Math.random() < 0.03) { mctx.globalAlpha = 0.5; mctx.fillText(Math.random() < 0.5 ? '.' : '*', x * CW, y * CH); }
            continue;
          }
          // how strongly, and which way, the picture changes around this cell
          const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1);
          let ch;
          if (Math.abs(gx) + Math.abs(gy) > 0.85 && d > 0.45) {
            let a = Math.atan2(gy, gx) * 180 / Math.PI + 90;                             // the edge runs across the change
            a = ((a % 180) + 180) % 180;
            ch = a < 22 || a > 158 ? (gy > 0 ? '_' : '-') : a < 68 ? '\\' : a < 112 ? '|' : '/';
            mctx.globalAlpha = 1;
          } else {
            const i = Math.max(1, Math.min(RAMP.length - 1, Math.round(d * (RAMP.length - 1))));
            ch = fresh ? RAMP[1 + ((Math.random() * (RAMP.length - 1)) | 0)] : RAMP[i];
            mctx.globalAlpha = 0.45 + 0.55 * d;
          }
          mctx.fillText(ch, x * CW, y * CH);
        }
      }
    }
    // foam along the outline of the wave, and spray thrown off the tip of the lip
    mctx.globalAlpha = 1;
    if (edge) {
      mctx.fillStyle = accent;
      mctx.font = 'bold 13px "DM Mono", "Courier New", monospace';
      const curls = ['(', '{', '~', '@', ')', '~', 'o'];
      const P = edge.pts;
      for (let i = 1; i < P.length; i++) {
        const [x1, y1] = P[i - 1], [x2, y2] = P[i];
        const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 11));
        for (let j = 0; j < steps; j++) {
          const x = x1 + (x2 - x1) * j / steps, y = y1 + (y2 - y1) * j / steps;
          if (y < 0 || y > innerHeight - 2 || x < 0 || x > innerWidth) continue;
          mctx.fillText(curls[(i + j + ((t * 20) | 0)) % curls.length], x, y);
        }
      }
      if (edge.tip) {
        // new drops leave the lip going forward and up, then gravity pulls them down
        for (let n = 0; n < 10; n++) {
          splash.push({ x: edge.tip[0], y: edge.tip[1], vx: 3 + Math.random() * 9, vy: -3 - Math.random() * 8, life: 1 });
        }
        // spray blown off the top of the crest
        for (let n = 0; n < 6; n++) {
          splash.push({ x: edge.crest[0] - Math.random() * 120, y: edge.crest[1], vx: Math.random() * 6 - 1, vy: -4 - Math.random() * 7, life: 1 });
        }
        // the crash: when the wave lands, a big burst of spray right across the screen
        if (edge.crash && !crashed) {
          crashed = true;
          for (let n = 0; n < 260; n++) {
            splash.push({ x: Math.random() * innerWidth, y: innerHeight * (0.1 + Math.random() * 0.5),
                          vx: Math.random() * 10 - 3, vy: -6 - Math.random() * 12, life: 1.4 });
          }
        }
      }
      mctx.fillStyle = ink;
    }
    for (let i = splash.length - 1; i >= 0; i--) {
      const d = splash[i];
      d.x += d.vx; d.y += d.vy; d.vy += 0.6; d.life -= 0.04;
      if (d.life <= 0 || d.y > innerHeight) { splash.splice(i, 1); continue; }
      mctx.globalAlpha = Math.min(1, d.life);
      mctx.fillText(d.life > 0.9 ? '@' : d.life > 0.66 ? '*' : d.life > 0.33 ? 'o' : '.', d.x, d.y);
    }
    mctx.globalAlpha = 1;
    if (label) {
      mctx.font = '13px "DM Mono", "Courier New", monospace';
      mctx.fillStyle = accent;
      mctx.fillText(text, x0 * CW, labelRow * CH - 2);
    }
    // copy the same picture into every tile / the panel (each one only shows its own band)
    views.forEach(([cv, host]) => {
      const r = host.getBoundingClientRect();
      if (cv.width !== master.width || cv.height !== master.height) { cv.width = master.width; cv.height = master.height; }
      const c = cv.getContext('2d');
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(master, 0, 0);
      cv.style.transform = 'translate(' + (-r.left) + 'px,' + (-r.top) + 'px)';   // pinned to the screen, not the moving tile
    });
  }

  function loop(now) {
    if (!running) return;
    if (now - last > 33) { t += 0.05; last = now; render(); }
    requestAnimationFrame(loop);
  }

  function attach(host) {
    let cv = host.querySelector('canvas.ascii-art');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'ascii-art';
      cv.setAttribute('aria-hidden', 'true');
      host.appendChild(cv);
    }
    views.push([cv, host]);
  }

  window.addEventListener('resize', () => { if (running) resize(); });

  return {
    start(hosts, newLabel, duration) {
      comeIn = duration || 900;
      views.length = 0;
      hosts.forEach(attach);
      label = newLabel || '';
      t = 0;
      started = performance.now();
      resize();
      render();
      if (!img.complete) img.onload = () => { started = performance.now(); render(); };
      if (reduce || running) return;
      running = true;
      requestAnimationFrame(loop);
    },
    stop() { running = false; },
    setEdge(fn) { edge = fn; if (!fn) crashed = false; }
  };
})();

/* ─── WAVE SWEEP (the cream panel arrives as a breaking wave) ─── */
// The panel's outline is a wave drawn with clip-path and redrawn every frame:
//   'in'  : a low swell starts at the bottom left, rises as it travels to the right, its crest
//           curls over into a lip and throws spray ahead of it, until the water covers the page
//   'out' : the water runs off to the right with a wavy back edge and uncovers the page
// The ASCII layer draws foam along the outline and the splash flying off the lip.
function waveSweep(el, dir, ms, done) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { el.style.clipPath = dir === 'in' ? 'none' : 'inset(0 0 0 100%)'; if (done) done(); return; }
  const start = performance.now();

  // the outline of a breaking wave at moment k (0 -> 1), as a list of [x, y] points
  function breaker(k, time) {
    const W = innerWidth, H = innerHeight;
    const grow = Math.pow(k, 1.2);                          // rises steadily while it travels
    const r = 0.22 + 1.05 * grow;                           // how tall the water is (1 = full screen)
    const y0 = H * (1 - r);                                 // the water line behind the crest
    const front = -0.02 * W + k * 1.4 * W;                  // where the crest is, left to right
    const crestH = H * 0.36 * Math.min(1, r + 0.2), lip = W * 0.15 * Math.min(1, r + 0.2), crestW = W * 0.3;
    const pts = [[0, H]];
    // the water behind the crest: a gentle surface with ripples
    for (let i = 0; i <= 12; i++) {
      const x = (front - crestW) * i / 12;
      pts.push([x, y0 + 10 * Math.sin(x * 0.02 + time * 7) + 6 * Math.sin(x * 0.05 - time * 11)]);
    }
    // the crest standing up, then the lip curling forward and down, hollow underneath
    pts.push([front - crestW * 0.45, y0 - crestH * 0.55]);
    pts.push([front - crestW * 0.15, y0 - crestH * 0.9]);
    pts.push([front, y0 - crestH]);
    pts.push([front + lip * 0.55, y0 - crestH * 0.92]);
    pts.push([front + lip * 0.95, y0 - crestH * 0.62]);
    pts.push([front + lip, y0 - crestH * 0.3]);              // the tip of the lip
    pts.push([front + lip * 0.78, y0 - crestH * 0.42]);
    pts.push([front + lip * 0.45, y0 - crestH * 0.55]);      // under the lip
    pts.push([front + lip * 0.15, y0 - crestH * 0.35]);
    // the face of the wave going down to the bottom
    pts.push([front + lip * 0.1, y0 + (H - y0) * 0.35]);
    pts.push([front + lip * 0.4, H]);
    return { pts, tip: [front + lip, y0 - crestH * 0.3], crest: [front, y0 - crestH], crash: k > 0.86 };
  }

  // a wavy edge going down the screen (for 'out')
  function backEdge(k, time) {
    const W = innerWidth, H = innerHeight, pad = Math.min(220, W * 0.18), amp = Math.min(110, W * 0.09);
    const base = -pad + k * (W + pad * 2);
    const pts = [[W, 0]];
    for (let i = 0; i <= 28; i++) {
      const v = i / 28;
      pts.push([base + amp * Math.sin(v * Math.PI * 2.2 + time * 6) + amp * 0.35 * Math.sin(v * Math.PI * 7 - time * 9)
                     + amp * (1 - v) * (1 - v), v * H]);
    }
    pts.push([W, H]);
    return { pts, tip: null };
  }

  function frame(now) {
    const k = Math.min(1, (now - start) / ms);
    const time = (now - start) / 1000;
    const shape = dir === 'in' ? breaker(k, time) : backEdge(1 - Math.pow(1 - k, 3), time);
    el.style.clipPath = 'polygon(' + shape.pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(', ') + ')';
    ascii.setEdge(shape);
    if (k < 1) requestAnimationFrame(frame);
    else {
      ascii.setEdge(null);
      if (dir === 'in') el.style.clipPath = 'none';
      if (done) done();
    }
  }
  requestAnimationFrame(frame);
}

/* ─── PAGE LOADER ────────────────────────────────────── */
const $loader = document.querySelector('.loader');
if ($loader) {
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '').replace('index', 'home');
  ascii.start([$loader], 'carlos zabala / ' + page);
}
window.addEventListener('load', () => {
  if ($loader) {
    // the wave carries on to the right and leaves the page behind it
    setTimeout(() => waveSweep($loader, 'out', 1100, () => {
      $loader.style.clipPath = 'inset(0 0 0 100%)';   // stays hidden while it shrinks away
      $loader.classList.remove('loader--active');
      ascii.stop();
    }), 350);
  }
  initAfterLoad();
});
// coming back with the browser's Back button: the page is restored with the panel still up
window.addEventListener('pageshow', e => {
  if (e.persisted) { transitionOverlay.classList.remove('active'); transitionOverlay.style.clipPath = ''; document.body.classList.remove('page-leaving'); ascii.stop(); }
});
document.querySelectorAll('nav a').forEach(link => {
  link.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto')) return;
    e.preventDefault();
    pageTransitionOut(href);
  });
});

/* ─── SMOOTH PAGE TRANSITIONS ────────────────────────── */
const transitionOverlay = document.createElement('div');
transitionOverlay.id = 'page-transition';
document.body.appendChild(transitionOverlay);

function pageTransitionOut(href) {
  document.body.classList.add('page-leaving');
  transitionOverlay.style.clipPath = 'polygon(0 100%, 0 100%, 0 100%)';
  transitionOverlay.classList.add('active');
  ascii.start([transitionOverlay], '> ' + href.replace('.html', '').replace('index', 'home'), 900);
  // the wave rises from the left, curls, crashes over the page, then the next page opens
  waveSweep(transitionOverlay, 'in', 1100, () => { setTimeout(() => { window.location.href = href; }, 250); });
}

/* ─── ACTIVE NAV LINK ────────────────────────────────── */
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('nav a').forEach(link => {
  const linkPage = link.getAttribute('href');
  if (linkPage === currentPage || (currentPage === '' && linkPage === 'index.html')) {
    link.classList.add('active');
  }
});

/* ─── FOOTER YEAR ─────────────────────────────────── */
document.querySelectorAll('.copywright .year').forEach(el => { el.textContent = new Date().getFullYear(); });

/* ─── BACK TO TOP ────────────────────────────────────── */
document.querySelectorAll('a[href="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/* ─── SCROLL PROGRESS BAR ────────────────────────────── */
const progressBar = document.createElement('div');
progressBar.id = 'scroll-progress';
document.body.appendChild(progressBar);
window.addEventListener('scroll', () => {
  const pct = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
  progressBar.style.width = Math.min(pct, 100) + '%';
}, { passive: true });

/* ─── CUSTOM CURSOR ──────────────────────────────────── */
const dot  = document.createElement('div'); dot.id  = 'cursor-dot';
const ring = document.createElement('div'); ring.id = 'cursor-ring';
document.body.appendChild(dot);
document.body.appendChild(ring);

let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0, trailTimer = 0;
document.addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  dot.style.left = mouseX + 'px'; dot.style.top = mouseY + 'px';
  trailTimer++;
  if (trailTimer % 4 === 0) spawnTrail(mouseX, mouseY);
});
(function animateRing() {
  ringX += (mouseX - ringX) * 0.12;
  ringY += (mouseY - ringY) * 0.12;
  ring.style.left = ringX + 'px'; ring.style.top = ringY + 'px';
  requestAnimationFrame(animateRing);
})();
document.querySelectorAll('a, button, label, li, .cert-card, .article-media').forEach(el => {
  el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
  el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
});
function spawnTrail(x, y) {
  const t = document.createElement('div');
  t.className = 'cursor-trail';
  t.style.left = x + 'px'; t.style.top = y + 'px';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 500);
}

/* ─── SPOTLIGHT BACKGROUND ───────────────────────────── */
const spotlight = document.createElement('div');
spotlight.id = 'spotlight';
document.body.insertBefore(spotlight, document.body.firstChild);
document.addEventListener('mousemove', e => {
  spotlight.style.background =
    `radial-gradient(600px circle at ${e.clientX}px ${e.clientY}px,
      rgba(200,75,47,0.07) 0%, rgba(200,75,47,0.02) 40%, transparent 70%)`;
});

/* ─── NOISE / GRAIN OVERLAY ──────────────────────────── */
const grain = document.createElement('canvas');
grain.id = 'grain';
document.body.appendChild(grain);
(function animateGrain() {
  const W = grain.width  = window.innerWidth;
  const H = grain.height = window.innerHeight;
  const ctx = grain.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d   = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255 | 0;
    d[i] = d[i+1] = d[i+2] = v;
    d[i+3] = 12;
  }
  ctx.putImageData(img, 0, 0);
  setTimeout(animateGrain, 80);
})();
window.addEventListener('resize', () => {
  grain.width  = window.innerWidth;
  grain.height = window.innerHeight;
});

/* ─── TYPEWRITER HERO TEXT ───────────────────────────── */
const heroH2 = document.querySelector('.bio-text h2');
if (heroH2) {
  const fullText = heroH2.textContent.trim();
  heroH2.innerHTML = '<span class="typewriter-text"></span><span class="typewriter-cursor"></span>';
  const textSpan   = heroH2.querySelector('.typewriter-text');
  const cursorSpan = heroH2.querySelector('.typewriter-cursor');
  let i = 0;
  setTimeout(() => {
    (function typeChar() {
      if (i < fullText.length) { textSpan.textContent += fullText[i++]; setTimeout(typeChar, 38); }
      else { setTimeout(() => { cursorSpan.style.opacity = '0'; }, 2400); }
    })();
  }, 600);
}

/* ─── SCRAMBLE TEXT ──────────────────────────────────── */
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
function scramble(el, onDone) {
  const original = el.getAttribute('data-original') || el.textContent;
  if (!el.getAttribute('data-original')) el.setAttribute('data-original', original);
  clearInterval(el._scrambleIv);
  let frame = 0; const totalFrames = 18;
  el._scrambleIv = setInterval(() => {
    el.textContent = original.split('').map((ch, i) => {
      if (ch === ' ') return ' ';
      if (frame / totalFrames > i / original.length) return ch;
      return CHARS[Math.floor(Math.random() * CHARS.length)];
    }).join('');
    if (++frame > totalFrames) {
      el.textContent = original; clearInterval(el._scrambleIv);
      if (onDone) onDone();
    }
  }, 35);
}
document.querySelectorAll('article h3').forEach(h3 => {
  const article = h3.closest('article');
  // once the letters settle, the title lights up (glow is dark-mode only, see style.css)
  article.addEventListener('mouseenter', () => {
    h3.classList.remove('is-lit');
    scramble(h3, () => { if (article.matches(':hover')) h3.classList.add('is-lit'); });
  });
  article.addEventListener('mouseleave', () => h3.classList.remove('is-lit'));
});

/* ─── TAG PARTICLE BURST ─────────────────────────────── */
function burst(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  for (let i = 0; i < 8; i++) {
    const p = document.createElement('div');
    p.className = 'tag-particle';
    const angle = (i / 8) * Math.PI * 2;
    const r = 28 + Math.random() * 18;
    p.style.cssText = `left:${cx}px;top:${cy}px;--tx:${Math.cos(angle)*r}px;--ty:${Math.sin(angle)*r}px;width:${3+Math.random()*3}px;height:${3+Math.random()*3}px;`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 600);
  }
}
document.querySelectorAll('article li, .cert-skills span').forEach(tag => {
  tag.addEventListener('mouseenter', () => burst(tag));
});

/* ─── IMAGE ZOOM MODAL ───────────────────────────────── */
const modal = document.createElement('div');
modal.id = 'img-modal';
modal.innerHTML = `<div id="img-modal-backdrop"></div><div id="img-modal-content"><img id="img-modal-img" src="" alt=""><button id="img-modal-close" aria-label="Close">✕</button></div>`;
document.body.appendChild(modal);
const modalImg   = document.getElementById('img-modal-img');
const modalClose = document.getElementById('img-modal-close');
const modalBack  = document.getElementById('img-modal-backdrop');
function openModal(src, alt) { modalImg.src = src; modalImg.alt = alt || ''; modal.classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeModal() { modal.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { modalImg.src = ''; }, 300); }
modalClose.addEventListener('click', closeModal);
modalBack.addEventListener('click', closeModal);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ─── SCROLL REVEAL ──────────────────────────────────── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const idx = [...(entry.target.parentElement?.children || [])].indexOf(entry.target);
      entry.target.style.transitionDelay = `${idx * 0.07}s`;
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

document.querySelectorAll('.section-header, article, .cert-card, .contact-wrapper').forEach(el => {
  el.classList.add('reveal'); revealObserver.observe(el);
});
const bioEl = document.querySelector('.bio');
if (bioEl) { bioEl.classList.add('reveal'); revealObserver.observe(bioEl); }

/* ─── MEDIA SCALE-IN + TILT ──────────────────────────── */
const mediaObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); mediaObserver.unobserve(entry.target); }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.article-media').forEach(el => {
  el.classList.add('media-reveal'); el.style.transitionDelay = '0.12s'; mediaObserver.observe(el);
});

function initTilt(el) {
  const glare = document.createElement('div'); glare.className = 'glare'; el.appendChild(glare);
  const MAX = 8;
  el.addEventListener('mousemove', e => {
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width/2)  / (rect.width/2);
    const dy = (e.clientY - rect.top  - rect.height/2) / (rect.height/2);
    el.style.transform = `perspective(800px) rotateX(${-dy*MAX}deg) rotateY(${dx*MAX}deg) scale(1.03)`;
    el.style.boxShadow = `${-dx*12}px ${-dy*12}px 40px rgba(26,26,24,0.18)`;
    const gx = ((e.clientX - rect.left) / rect.width)  * 100;
    const gy = ((e.clientY - rect.top)  / rect.height) * 100;
    glare.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 65%)`;
    glare.style.opacity = '1';
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; el.style.boxShadow = ''; glare.style.opacity = '0'; });
}
document.querySelectorAll('.article-media').forEach(initTilt);

function initCardTilt(el) {
  const MAX = 6;
  el.addEventListener('mousemove', e => {
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width/2)  / (rect.width/2);
    const dy = (e.clientY - rect.top  - rect.height/2) / (rect.height/2);
    el.style.transform = `perspective(600px) rotateX(${-dy*MAX}deg) rotateY(${dx*MAX}deg) translateY(-6px)`;
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
}
document.querySelectorAll('.cert-card').forEach(initCardTilt);

/* ─── PROJECT NUMBER BADGES ──────────────────────────── */
document.querySelectorAll('.recent-work article').forEach((el, i) => {
  el.setAttribute('data-index', String(i + 1).padStart(2, '0'));
});

/* ─── PARALLAX PROFILE PHOTO ─────────────────────────── */
const profileImg = document.querySelector('.bio .profile-img');
if (profileImg) {
  window.addEventListener('scroll', () => {
    profileImg.style.transform = `translateY(${window.scrollY * 0.12}px)`;
  }, { passive: true });
}

/* ─── MAGNETIC BUTTONS ───────────────────────────────── */
document.querySelectorAll('a.btn').forEach(btn => {
  btn.addEventListener('mousemove', e => {
    const rect = btn.getBoundingClientRect();
    btn.style.transform = `translate(${(e.clientX - rect.left - rect.width/2) * 0.3}px, ${(e.clientY - rect.top - rect.height/2) * 0.3 - 2}px)`;
  });
  btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
});

/* ─── SECTION LINE DRAW ──────────────────────────────── */
const lineObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); lineObserver.unobserve(entry.target); }
  });
}, { threshold: 0.3 });
document.querySelectorAll('.section-header').forEach(el => lineObserver.observe(el));

/* ─── CONTACT LIVE STATUS ────────────────────────────── */
function initContactStatus() {
  const infoEl = document.querySelector('.contact-info');
  if (!infoEl) return;
  const hour = new Date().getHours();
  const available = hour >= 8 && hour < 23;
  const wrap = document.createElement('div'); wrap.id = 'live-status';
  wrap.innerHTML = `<span class="live-dot" style="background:${available ? '#2D7A4A' : '#7A7A72'}"></span><span class="live-text">${available ? 'Carlos is available — usually replies within 24h' : 'Carlos is offline — will reply first thing tomorrow'}</span>`;
  infoEl.appendChild(wrap);
}
initContactStatus();

/* ─── POST-LOAD INIT ─────────────────────────────────── */
function initAfterLoad() {
  document.querySelectorAll('.article-media:not(.w98-live) img, article .article-img, .project-update img').forEach(img => {
    if (!img.dataset.modalAttached) {
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', () => openModal(img.src, img.alt));
      img.dataset.modalAttached = 'true';
    }
  });
}

/* ═══════════════════════════════════════════════════════
   SKILLS CONSTELLATION
   ═══════════════════════════════════════════════════════ */
function initConstellation() {
  const host = document.querySelector('.recent-work');
  if (!host) return;
  const skills = [
    { name: 'C++',           level: 95, group: 'lang',   projects: ['Warm Rain of Summer (UE 5.8, ~19.5k lines)', 'Employee Mgmt', 'GPA Calc', 'HangMan'] },
    { name: 'Java',          level: 90, group: 'lang',   projects: ['Library System', 'DMV Project', 'Library of Tomorrow (same class design)'] },
    { name: 'C#',            level: 80, group: 'lang',   projects: ['Flappy Bird', 'Gunbound'] },
    { name: 'Kotlin',        level: 85, group: 'lang',   projects: ['Retro Hub (55k+ lines)'] },
    { name: 'SwiftUI',       level: 65, group: 'lang',   projects: ['iOS Win98 App', 'SwiftUI Shop'] },
    { name: 'HTML/CSS/JS',   level: 85, group: 'web',    projects: ['FLIXDEX — Netflix DB web app', 'Voice of the Desert', 'Library of Tomorrow', 'This Portfolio', 'Win98 Blog', 'PetHome Vet'] },
    { name: 'PHP',           level: 68, group: 'web',    projects: ['Library of Tomorrow (PHP + MySQL API)', 'Voice of the Desert (MAC 272 back end)', 'Pet Adoption Center'] },
    { name: 'Node.js',       level: 65, group: 'web',    projects: ['FLIXDEX API — Express + mysql2 (Netflix DB)', 'Netflix DB data-cleaning pipeline', 'MAC 272 coursework (Web Dev II)'] },
    { name: 'SQL',           level: 88, group: 'data',   projects: ['Netflix DB — 3NF schema, views, procedures, trigger', 'Library of Tomorrow (SQLite + MySQL)', 'Voice of the Desert (Cloud SQL, next)'] },
    { name: 'Unity',         level: 78, group: 'engine', projects: ['Flappy Bird', 'Gunbound', 'Pixel City'] },
    { name: 'Unreal Engine', level: 72, group: 'engine', projects: ['Warm Rain of Summer (UE 5.8 · C++)'] },
    { name: 'Android',       level: 85, group: 'mobile', projects: ['Retro Hub — Compose, MVVM, FCM'] },
    { name: 'GCP',           level: 75, group: 'data',   projects: ['Netflix DB (Cloud SQL, Auth Proxy, Compute Engine, Storage)', 'Retro Hub (Cloud Functions)', 'Voice of the Desert (Cloud SQL + Storage)'] },
    { name: 'Firebase',      level: 78, group: 'data',   projects: ['Retro Hub', 'Win98 Blog DevFeed'] },
    { name: 'OOP',           level: 95, group: 'cs',     projects: ['All Projects'] },
    { name: 'Data Structs',  level: 88, group: 'cs',     projects: ['Library System', 'DMV'] },
    { name: 'Algorithms',    level: 85, group: 'cs',     projects: ['GPA Calc', 'Employee Mgmt'] },
    { name: 'Python',        level: 70, group: 'lang',   projects: ['The MP3 Wizard (PyQt6 desktop app)', 'SpotifyConverted for Zune (Sunnify fork)', 'Netflix DB v1 (pymysql ingestion)'] },
    { name: 'React',         level: 78, group: 'web',    projects: ['Voice of the Desert', 'Library of Tomorrow', 'Win98 Blog'] },
    { name: 'TypeScript',    level: 60, group: 'web',    projects: ['Library of Tomorrow'] },
    { name: 'Git/GitHub',    level: 85, group: 'cs',     projects: ['Every project', 'GitHub Actions + Pages deploys'] },
    { name: 'Three.js',      level: 62, group: 'web',    projects: ['This Portfolio — 3D Queens skyline footer (WebGL)'] },
  ];
  const connections = [[0,14],[0,16],[1,14],[1,15],[2,14],[3,11],[5,12],[8,12],[8,13],[9,10],[11,13],[14,15],[14,16],[15,16],[6,8],[5,6],[5,7],[7,12],[6,7],[6,12],[7,8],[17,14],[17,16],[18,5],[18,19],[19,5],[18,13],[18,7],[20,5],[20,3],[20,14],[21,5],[21,18],[21,10],[17,8],[5,8],[7,13]];
  const groupColors = { lang:'#C84B2F', web:'#2D7A8A', data:'#7A4A8A', engine:'#4A8A2D', mobile:'#8A6A2D', cs:'#8A2D4A' };

  const section = document.createElement('section');
  section.className = 'constellation-section';
  section.innerHTML = `
    <div class="section-header"><h2>Skills</h2><div class="section-line"></div></div>
    <p class="constellation-hint">Hover a star to explore · click it to see those projects · connected skills share projects</p>
    <div class="constellation-wrap">
      <canvas id="constellation-canvas"></canvas>
      <div id="constellation-tooltip"></div>
    </div>`;
  host.parentNode.insertBefore(section, host);

  const canvas  = section.querySelector('#constellation-canvas');
  const tooltip = section.querySelector('#constellation-tooltip');
  const ctx     = canvas.getContext('2d');
  const W = () => canvas.offsetWidth;
  const H = 380;

  function layout() {
    const w = W(); canvas.width = w; canvas.height = H;
    const cols = Math.ceil(Math.sqrt(skills.length * (w / H)));
    skills.forEach((s, i) => {
      if (!s.x || canvas._lastW !== w) {
        const col = i % cols, row = Math.floor(i / cols);
        s.x = (col + 0.5 + (Math.random()-0.5)*0.7) / cols * w;
        // keep a margin so the bottom row's labels never get cut off
        s.y = 26 + (row + 0.5 + (Math.random()-0.5)*0.7) / Math.ceil(skills.length/cols) * (H - 70);
      }
    });
    canvas._lastW = w;
  }

  let hoveredIdx = -1;

  // mix a #rrggbb color toward white (amt > 0) or black (amt < 0)
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const mix = c => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
    return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
  }

  // the neumorphism theme exposes its light/dark shadow colors as CSS variables
  function neuTheme() {
    const cs = getComputedStyle(document.body);
    const light = cs.getPropertyValue('--nm-light').trim();
    const dark  = cs.getPropertyValue('--nm-dark').trim();
    const bg    = cs.getPropertyValue('--bg').trim();
    return light && dark ? { light, dark, bg } : null;
  }

  function draw() {
  const w = W();
  const isDark = document.body.classList.contains('dark');
  const neu = neuTheme();
  ctx.clearRect(0, 0, w, H);

  // draw connections
  connections.forEach(([a, b]) => {
    const sa = skills[a], sb = skills[b];
    const isH = hoveredIdx === a || hoveredIdx === b;
    if (neu && !isH) {
      // soft groove carved into the panel: dark edge on top, light edge below
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = neu.light;
      ctx.beginPath(); ctx.moveTo(sa.x + 0.9, sa.y + 0.9); ctx.lineTo(sb.x + 0.9, sb.y + 0.9); ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = neu.dark;
      ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.lineTo(sb.x, sb.y);
    ctx.strokeStyle = isH
      ? 'rgba(200,75,47,0.7)'
      : isDark
        ? 'rgba(232,103,74,0.25)'
        : 'rgba(26,26,24,0.15)';
    ctx.lineWidth = isH ? (neu ? 2.2 : 1.5) : 0.8;
    // hovered strings light up (and glow in dark mode)
    ctx.shadowColor = 'rgba(232,103,74,0.9)';
    ctx.shadowBlur  = isH && (isDark || neu) ? (isDark ? 10 : 6) : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
  ctx.shadowBlur = 0;

  // draw stars
  skills.forEach((s, i) => {
    const r = 4 + (s.level / 100) * 8;
    const col = groupColors[s.group];
    const isHov = i === hoveredIdx;

    // glow on hover
    if (isHov) {
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 3.5);
      grd.addColorStop(0, col + 'AA');
      grd.addColorStop(1, col + '00');
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 3.5, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    }

    if (neu) {
      // raised soft button the star sits in (pressed in while hovered)
      const R = r + 6;
      ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
      if (isHov) {
        const g = ctx.createLinearGradient(s.x - R, s.y - R, s.x + R, s.y + R);
        g.addColorStop(0, neu.dark); g.addColorStop(0.5, neu.bg); g.addColorStop(1, neu.light);
        ctx.fillStyle = neu.bg; ctx.fill();
        ctx.fillStyle = g; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = neu.bg;
        ctx.shadowColor = neu.dark;  ctx.shadowBlur = 8; ctx.shadowOffsetX = 3;  ctx.shadowOffsetY = 3;  ctx.fill();
        ctx.shadowColor = neu.light; ctx.shadowBlur = 8; ctx.shadowOffsetX = -3; ctx.shadowOffsetY = -3; ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      }
      // glossy colored gem in the middle
      const cr = isHov ? r * 1.05 : r * 0.82;
      const gem = ctx.createRadialGradient(s.x - cr * 0.35, s.y - cr * 0.4, cr * 0.1, s.x, s.y, cr);
      gem.addColorStop(0, shade(col, 0.45));
      gem.addColorStop(0.7, col);
      gem.addColorStop(1, shade(col, -0.25));
      ctx.beginPath(); ctx.arc(s.x, s.y, cr, 0, Math.PI * 2);
      ctx.fillStyle = gem;
      ctx.shadowColor = col;
      ctx.shadowBlur  = isHov ? (isDark ? 24 : 12) : 0;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      // star body
      ctx.beginPath();
      ctx.arc(s.x, s.y, isHov ? r * 1.35 : r, 0, Math.PI * 2);
      ctx.fillStyle = isHov ? col : col + 'DD';
      ctx.shadowColor = col;
      ctx.shadowBlur  = isDark && isHov ? 24 : 0;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // label
    const ly = s.y + r + (neu ? 20 : 14);
    ctx.font = isHov
      ? '600 12px DM Sans, sans-serif'
      : '500 11px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    if (neu && !isHov) {
      // letterpress: a light edge under the text
      ctx.fillStyle = neu.light;
      ctx.fillText(s.name, s.x + 0.8, ly + 0.8);
    }
    ctx.fillStyle = isHov
      ? col
      : isDark
        ? 'rgba(240,237,228,0.80)'
        : 'rgba(26,26,24,0.70)';
    ctx.shadowColor = col;
    ctx.shadowBlur  = isDark && isHov ? 12 : 0;
    ctx.fillText(s.name, s.x, ly);
    ctx.shadowBlur = 0;
  });
}

  // redraw when the theme changes so the glow turns on/off immediately
  const themeToggle = document.getElementById('dark-mode-toggle');
  if (themeToggle) themeToggle.addEventListener('change', () => requestAnimationFrame(draw));

  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX-rect.left, my = e.clientY-rect.top;
    hoveredIdx = skills.findIndex(s => Math.hypot(s.x-mx,s.y-my) < 4+(s.level/100)*8+8);
    if (hoveredIdx >= 0) {
      const s = skills[hoveredIdx];
      tooltip.innerHTML = `<strong>${s.name}</strong><div class="tt-bar"><div class="tt-fill" style="width:${s.level}%;background:${groupColors[s.group]}"></div></div><span class="tt-pct">${s.level}% proficiency</span><ul>${s.projects.map(p=>`<li>${p}</li>`).join('')}</ul><span class="tt-cta">Click to see projects →</span>`;
      tooltip.style.opacity = '1';
      tooltip.style.left = Math.min(mx+16,W()-200)+'px';
      tooltip.style.top  = Math.max(my-60,8)+'px';
    } else { tooltip.style.opacity = '0'; }
    draw();
  });
  canvas.addEventListener('mouseleave', () => { hoveredIdx=-1; tooltip.style.opacity='0'; draw(); });
  canvas.addEventListener('click', () => {
    if (hoveredIdx < 0 || !window.filterProjectsBySkill) return;
    window.filterProjectsBySkill(skills[hoveredIdx].name);
  });
  layout(); draw();
  window.addEventListener('resize', () => { layout(); draw(); });
  section.querySelector('.section-header').classList.add('reveal');
  revealObserver.observe(section.querySelector('.section-header'));
}

/* ═══════════════════════════════════════════════════════
   TERMINAL EASTER EGG
   ═══════════════════════════════════════════════════════ */
function initTerminal() {
  const termEl = document.createElement('div');
  termEl.id = 'terminal';
  termEl.innerHTML = `
    <div id="terminal-bar">
      <span class="term-dot" style="background:#ff5f57"></span>
      <span class="term-dot" style="background:#febc2e"></span>
      <span class="term-dot" style="background:#28c840"></span>
      <span id="terminal-title">carlos@portfolio ~ </span>
      <button id="terminal-close" aria-label="Close terminal">✕</button>
    </div>
    <div id="terminal-output"></div>
    <div id="terminal-input-line">
      <span class="term-prompt">❯</span>
      <input id="terminal-input" type="text" autocomplete="off" spellcheck="false" placeholder="type a command...">
    </div>`;
  document.body.appendChild(termEl);

  const output   = document.getElementById('terminal-output');
  const input    = document.getElementById('terminal-input');
  const closeBtn = document.getElementById('terminal-close');
  let open = false, history = [], histIdx = -1;

  const COMMANDS = {
    help:     () => `<span class="t-dim">Available commands:</span>\n<span class="t-acc">about</span>      — who is Carlos?\n<span class="t-acc">skills</span>     — tech stack\n<span class="t-acc">projects</span>   — list all projects\n<span class="t-acc">contact</span>    — get in touch\n<span class="t-acc">clear</span>      — clear terminal\n<span class="t-acc">github</span>     — open GitHub\n<span class="t-acc">linkedin</span>   — open LinkedIn\n<span class="t-acc">blog</span>       — open blog\n<span class="t-acc">resume</span>     — open resume\n<span class="t-acc">courses</span>    — LaGuardia coursework\n<span class="t-dim">press / or Esc to toggle</span>`,
    about:    () => `<span class="t-acc">Carlos Zabala</span> — Programmer & Software Developer\nProgramming &amp; Software Development — LaGuardia Community College\nGraduating December 2026 · capstone: MAC 272 (PHP · Node.js · MySQL · GCP)\n\nStrengths: OOP · Data Structures · Algorithms\nInterests: Retro hardware · Game dev · Music`,
    skills:   () => `<span class="t-acc">Languages</span>   C++ · Java · C# · Kotlin · Python · SwiftUI · HTML/CSS/JS\n<span class="t-acc">Engines</span>     Unity · Unreal Engine 5\n<span class="t-acc">Data</span>        SQL · Firebase · GCP · MySQL\n<span class="t-acc">Concepts</span>    OOP · Data Structures · Algorithms · Threading`,
    projects: () => `<span class="t-acc">01</span> Netflix Database &amp; GCP         MySQL · Cloud SQL · Node.js\n<span class="t-acc">02</span> Voice of the Desert            React · Vite · Framer Motion\n<span class="t-acc">03</span> Retro Hub — Android            Kotlin · Compose · Firebase\n<span class="t-acc">04</span> The MP3 Wizard                 Python · PyQt6 · yt-dlp\n<span class="t-acc">05</span> SpotifyConverted for Zune      Python · Sunnify fork\n<span class="t-acc">06</span> Win98 Blog &amp; Portfolio         React · Vite · Firestore\n<span class="t-acc">07</span> Personal Portfolio             HTML · CSS · JS\n<span class="t-acc">08</span> iOS Win98 Retro App            SwiftUI · AVFoundation\n<span class="t-acc">09</span> SwiftUI Shop                   SwiftUI · ObservableObject\n<span class="t-acc">10</span> Employee Management System     C++ · Threads · File I/O\n<span class="t-acc">11</span> GunBound Replica               Unity 6 · C#\n<span class="t-acc">12</span> Flappy Bird Replica            Unity · C#\n<span class="t-acc">13</span> Library Management System      Java · OOP\n<span class="t-acc">14</span> DMV Project                    Java · Data Structures\n<span class="t-acc">15</span> College GPA Calculator         C++\n<span class="t-acc">16</span> HangMan                        C++ · OOP\n<span class="t-acc">17</span> Pet Adoption Center            PHP · SDLC\n<span class="t-dim">in progress:</span> PetHome Veterinary Clinic (HTML · CSS · JS → PHP · MySQL) · Warm Rain of Summer (UE5) · 2D Pixel Art City (Unity)`,
    contact:  () => `<span class="t-acc">Email</span>     czabala1998@gmail.com\n<span class="t-acc">LinkedIn</span>  linkedin.com/in/carloszabala98\n<span class="t-acc">GitHub</span>    github.com/carlosz98`,
    courses:  () => { document.getElementById('education')?.scrollIntoView({ behavior: 'smooth' }); return `<span class="t-acc">Foundations</span>   MAC 101 Intro to CS · MAC 109 Visual C# · MAC 172 Web Dev I · MAC 125 Advanced C++\n<span class="t-acc">Core</span>          MAC 190 OOP · MAC 250 Databases · MAC 221 iOS · MAC 232 UNIX · MAC 280 Game Programming\n<span class="t-acc">Capstone</span>      MAC 110 Systems Analysis · MAC 220 Android · MAC 272 Web Dev II <span class="t-dim">(in progress)</span>`; },
    clear:    () => { output.innerHTML = ''; return null; },
    github:   () => { window.open('https://github.com/carlosz98?tab=repositories','_blank'); return '<span class="t-dim">Opening GitHub...</span>'; },
    linkedin: () => { window.open('https://www.linkedin.com/in/carloszabala98/','_blank'); return '<span class="t-dim">Opening LinkedIn...</span>'; },
    blog:     () => { window.open('https://carlosz98.github.io/Win98Blog/','_blank'); return '<span class="t-dim">Opening blog...</span>'; },
    resume:   () => { window.open('resume/CAZV-RESUME.pdf','_blank'); return '<span class="t-dim">Opening resume...</span>'; },
  };

  function print(cmd, resp) {
    const line = document.createElement('div');
    line.className = 'term-line';
    line.innerHTML = `<span class="t-prompt-echo">❯ ${cmd}</span>${resp !== null ? `\n${resp}` : ''}`;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    history.unshift(cmd); histIdx = -1;
    const fn = COMMANDS[cmd];
    if (fn) { const res = fn(); if (res !== null) print(cmd, res); }
    else print(cmd, `<span class="t-err">command not found: ${cmd} — type <span class="t-acc">help</span></span>`);
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { runCommand(input.value); input.value = ''; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (histIdx < history.length-1) input.value = history[++histIdx]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (histIdx > 0) input.value = history[--histIdx]; else { histIdx=-1; input.value=''; } }
  });

  function openTerm()  { open=true;  termEl.classList.add('open'); if (output.innerHTML==='') print('', COMMANDS.help()); setTimeout(()=>input.focus(),50); }
  function closeTerm() { open=false; termEl.classList.remove('open'); }
  closeBtn.addEventListener('click', closeTerm);
  document.addEventListener('keydown', e => {
    if (e.target===input) return;
    if (e.key==='/' && !open) { e.preventDefault(); openTerm(); }
    else if (e.key==='Escape' && open) closeTerm();
  });

  const hint = document.createElement('div');
  hint.id = 'terminal-hint';
  hint.innerHTML = `<kbd>/</kbd> terminal`;
  hint.addEventListener('click', () => open ? closeTerm() : openTerm());
  document.body.appendChild(hint);
}

/* ═══════════════════════════════════════════════════════
   PROJECT FILTER BAR
   ═══════════════════════════════════════════════════════ */
function initFilterBar() {
  const workSection = document.querySelector('.recent-work');
  if (!workSection) return;
  const filters = ['All','Java','C++','C#','Kotlin','Python','Unity','Web','Android','SwiftUI','SQL'];
  const tagMap  = { 'Java':['java'],'C++':['c++'],'C#':['c#','unity'],'Kotlin':['kotlin'],'Python':['python'],'Unity':['unity'],'Web':['html','css','js','javascript','react','php'],'Android':['android','kotlin'],'SwiftUI':['swift'],'SQL':['sql','mysql','gcp'] };
  // keywords for each star in the skills constellation
  const skillMap = {
    'C++':['c++'], 'Java':['java'], 'C#':['c#'], 'Kotlin':['kotlin'], 'SwiftUI':['swift'],
    'HTML/CSS/JS':['html','css','js','javascript','react'], 'PHP':['php'], 'Node.js':['node'],
    'SQL':['sql','mysql'], 'Unity':['unity'], 'Unreal Engine':['unreal'], 'Android':['android'],
    'GCP':['gcp','google cloud','cloud functions'], 'Firebase':['firebase'],
    'OOP':['oop','inheritance','polymorphism','abstract classes','class hierarchies','classes'],
    'Data Structs':['data structures','stl','queues','std::vector','linked'],
    'Algorithms':['algorithm','weighted averages','procedural','random word','physics','pathfinding','song-matching'],
    'Python':['python'],
    'React':['react'], 'TypeScript':['typescript'], 'Git/GitHub':['git','github','github actions','github pages','version control'], 'Three.js':['three.js','threejs','webgl'],
  };
  const bar = document.createElement('div');
  bar.id = 'filter-bar';
  bar.innerHTML = filters.map((f,i) => `<button class="filter-btn${i===0?' active':''}" data-filter="${f}">${f}</button>`).join('');
  workSection.insertBefore(bar, workSection.firstChild);
  const note = document.createElement('p');
  note.className = 'skill-empty-note'; note.hidden = true;
  bar.after(note);

  const sections = [...document.querySelectorAll('.recent-work')];
  const allArticles = sections.flatMap(sec => [...sec.querySelectorAll('article')]);
  const mainArticles = [...workSection.querySelectorAll('article')];

  // match whole words so "java" never matches "javascript"
  const esc = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasKeyword = (texts, kws) => kws.some(kw => {
    const re = new RegExp('(^|[^a-z0-9#+])' + esc(kw) + '($|[^a-z0-9#+])');
    return texts.some(t => re.test(t));
  });
  const textsOf = art => [...art.querySelectorAll('li, h3')].map(el => (el.dataset.original || el.textContent).toLowerCase());

  function clearSkill() {
    bar.querySelector('.skill-chip')?.remove();
    note.hidden = true;
    sections.forEach(sec => sec.classList.remove('section-empty'));
    allArticles.forEach(art => { if (!mainArticles.includes(art)) art.classList.remove('filtered-out'); });
  }

  function applyFilter(filter) {
    clearSkill();
    bar.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
    mainArticles.forEach(art => {
      if (filter === 'All') { art.classList.remove('filtered-out'); return; }
      art.classList.toggle('filtered-out', !hasKeyword(textsOf(art), tagMap[filter] || [filter.toLowerCase()]));
    });
  }

  bar.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn'); if (!btn) return;
    if (btn.classList.contains('skill-chip')) { applyFilter('All'); return; }
    applyFilter(btn.dataset.filter);
  });

  // called by the constellation when a star is clicked
  window.filterProjectsBySkill = name => {
    const kws = skillMap[name] || [name.toLowerCase()];
    clearSkill();
    bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    const chip = document.createElement('button');
    chip.className = 'filter-btn active skill-chip';
    chip.setAttribute('aria-label', `Clear ${name} filter`);
    chip.innerHTML = `★ ${name} <span class="chip-x" aria-hidden="true">✕</span>`;
    bar.appendChild(chip);
    let shown = 0;
    allArticles.forEach(art => {
      const match = hasKeyword(textsOf(art), kws);
      art.classList.toggle('filtered-out', !match);
      if (match) shown++;
    });
    sections.forEach((sec, i) => {
      if (i === 0) return;   // keep the main section (it holds the filter bar)
      sec.classList.toggle('section-empty', !sec.querySelector('article:not(.filtered-out)'));
    });
    note.hidden = false;
    note.textContent = shown ? `${shown} project${shown > 1 ? 's' : ''} using ${name}` : `No projects tagged ${name} yet`;
    bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // jumping to a project (e.g. from the timeline) clears any filter that hides it
  window.revealProject = id => {
    const art = document.getElementById(id);
    if (!art) return;
    if (art.classList.contains('filtered-out')) applyFilter('All');
    art.scrollIntoView({ behavior: 'smooth', block: 'start' });
    art.classList.remove('is-flash'); void art.offsetWidth; art.classList.add('is-flash');
    setTimeout(() => art.classList.remove('is-flash'), 1700);
  };
}

/* ═══════════════════════════════════════════════════════
   HOVER VIDEO PREVIEWS — project videos play muted on hover
   ═══════════════════════════════════════════════════════ */
function initHoverPreviews() {
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduce) return;

  const yt = (frame, func, args = []) => {
    try { frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch (e) {}
  };

  document.querySelectorAll('.recent-work article').forEach(art => {
    const media = art.querySelector('.article-media');
    const frame = media && media.querySelector('iframe[src*="youtube.com/embed"]');
    const video = media && media.querySelector('video');
    if (!frame && !video) return;

    const chip = document.createElement('span');
    chip.className = 'preview-chip';
    chip.textContent = 'Preview · muted';
    media.appendChild(chip);

    let timer = null, previewing = false, engaged = false;

    const start = () => {
      if (engaged) return;
      previewing = true; media.classList.add('is-previewing');
      if (video) { video.muted = true; video.play().catch(() => {}); }
      else { yt(frame, 'mute'); yt(frame, 'playVideo'); }
    };
    const stop = () => {
      clearTimeout(timer);
      if (!previewing || engaged) return;
      previewing = false; media.classList.remove('is-previewing');
      if (video) video.pause(); else yt(frame, 'pauseVideo');
    };

    art.addEventListener('mouseenter', () => { clearTimeout(timer); timer = setTimeout(start, 450); });
    art.addEventListener('mouseleave', stop);

    // once someone actually clicks into the player, hand control back to them
    const engage = () => {
      if (engaged) return;
      engaged = true; clearTimeout(timer); media.classList.remove('is-previewing');
      if (video) video.muted = false;
      else if (previewing) { yt(frame, 'unMute'); setTimeout(() => yt(frame, 'playVideo'), 120); }
      previewing = false;
    };
    if (video) {
      video.addEventListener('click', engage);
      video.addEventListener('volumechange', () => { if (!video.muted) engage(); });
    } else {
      window.addEventListener('blur', () => setTimeout(() => { if (document.activeElement === frame) engage(); }, 0));
    }
  });
}

/* ═══════════════════════════════════════════════════════
   EDUCATION TIMELINE
   ═══════════════════════════════════════════════════════ */
function initTimeline() {
  const section = document.querySelector('.timeline-section');
  if (!section) return;
  const timeline = section.querySelector('.timeline');
  const fill = section.querySelector('.timeline-line');

  const header = section.querySelector('.section-header');
  if (header) { header.classList.add('reveal'); revealObserver.observe(header); }

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
  section.querySelectorAll('.timeline-item, .timeline-stage').forEach(el => io.observe(el));

  // the line fills as you scroll through the timeline
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = timeline.getBoundingClientRect();
    const focus = innerHeight * 0.6;
    const p = Math.min(1, Math.max(0, (focus - r.top) / r.height));
    fill.style.setProperty('--tl-progress', p.toFixed(4));
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  // related-project links scroll to (and highlight) the project
  section.querySelectorAll('.timeline-projects a').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const id = a.getAttribute('href').slice(1);
      if (window.revealProject) window.revealProject(id);
      else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/* ═══════════════════════════════════════════════════════
   AMBIENT PARTICLES
   ═══════════════════════════════════════════════════════ */
function initParticles() {
  if (document.getElementById('particles-canvas')) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'particles-canvas';
  document.body.insertBefore(canvas, document.body.firstChild);
  const ctx = canvas.getContext('2d');
  let W, H;
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize, { passive: true });
  class Particle {
    constructor() { this.reset(true); }
    reset(initial) {
      this.x=Math.random()*W; this.y=initial?Math.random()*H:H+10;
      this.r=0.6+Math.random()*1.8; this.vx=(Math.random()-0.5)*0.18; this.vy=-(0.12+Math.random()*0.28);
      this.life=0; this.maxLife=180+Math.random()*200;
    }
    update() { this.x+=this.vx; this.y+=this.vy; this.life++; if(this.y<-10||this.life>this.maxLife) this.reset(false); }
    draw() {
      const alpha=Math.sin((this.life/this.maxLife)*Math.PI)*0.18;
      const isDark=document.body.classList.contains('dark');
      ctx.beginPath(); ctx.arc(this.x,this.y,this.r,0,Math.PI*2);
      ctx.fillStyle=isDark?`rgba(200,75,47,${alpha})`:`rgba(26,26,24,${alpha*0.7})`; ctx.fill();
    }
  }
  const particles = Array.from({length:55},()=>new Particle());
  let raf;
  function loop() { ctx.clearRect(0,0,W,H); particles.forEach(p=>{p.update();p.draw();}); raf=requestAnimationFrame(loop); }
  loop();
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) cancelAnimationFrame(raf); else loop(); });
}

/* ═══════════════════════════════════════════════════════
   LAST COMMIT BADGE
   ═══════════════════════════════════════════════════════ */
async function initLastCommit() {
  if (document.getElementById('last-commit-badge')) return;
  const bio = document.querySelector('.bio-text');
  if (!bio) return;
  const badge = document.createElement('div');
  badge.id = 'last-commit-badge';
  badge.innerHTML = `<span class="commit-dot"></span><span class="commit-text">fetching activity…</span>`;
  const statusBadge = bio.querySelector('.status-badge');
  if (statusBadge) statusBadge.insertAdjacentElement('afterend', badge);
  else bio.insertBefore(badge, bio.firstChild);
  const textEl = badge.querySelector('.commit-text');
  function timeAgo(d) {
    const s=Math.floor((Date.now()-new Date(d))/1000);
    if(s<60) return `${s}s ago`; if(s<3600) return `${Math.floor(s/60)}m ago`;
    if(s<86400) return `${Math.floor(s/3600)}h ago`; if(s<604800) return `${Math.floor(s/86400)}d ago`;
    if(s<2592000) return `${Math.floor(s/604800)}w ago`; return `${Math.floor(s/2592000)}mo ago`;
  }
  try {
    const res  = await fetch('https://api.github.com/users/carlosz98/events/public?per_page=10');
    if (!res.ok) throw new Error();
    const data = await res.json();
    const push = data.find(e=>e.type==='PushEvent'||e.type==='CreateEvent'||e.type==='PullRequestEvent');
    textEl.textContent = push ? `last commit ${timeAgo(push.created_at)} · ${push.repo?.name?.replace('carlosz98/','') || 'a repo'}` : 'actively building on GitHub';
    badge.classList.add('loaded');
  } catch { textEl.textContent='actively building on GitHub'; badge.classList.add('loaded'); }
}

/* ═══════════════════════════════════════════════════════
   ANIMATED STAT COUNTERS
   ═══════════════════════════════════════════════════════ */
function initCounters() {
  if (document.getElementById('stat-strip')) return;
  const workHeader = document.querySelector('.recent-work .section-header');
  if (!workHeader) return;
  const stats = [
    {label:'Projects',value:23,suffix:''},
    {label:'Languages',value:9,suffix:''},
    {label:'Certificates',value:9,suffix:''},
    {label:'Commits',value:200,suffix:'+'},
  ];
  const strip = document.createElement('div');
  strip.id = 'stat-strip';
  strip.innerHTML = stats.map(s=>`<div class="stat-item"><span class="stat-number" data-target="${s.value}" data-suffix="${s.suffix}">0${s.suffix}</span><span class="stat-label">${s.label}</span></div>`).join('');
  workHeader.insertAdjacentElement('afterend', strip);
  new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.stat-number').forEach(el => {
        const target=parseInt(el.dataset.target), suffix=el.dataset.suffix||'';
        let current=0; const inc=target/(1200/16);
        const iv=setInterval(()=>{ current=Math.min(current+inc,target); el.textContent=Math.round(current)+suffix; if(current>=target) clearInterval(iv); },16);
      });
      entry.target.dispatchEvent(new Event('counted'));
    });
  },{threshold:0.4}).observe(strip);
}

/* ═══════════════════════════════════════════════════════
   PROJECT DETAIL EXPAND
   ═══════════════════════════════════════════════════════ */
const PROJECT_DETAILS = {
  'Android Development — Retro Hub': {
    problem:   'Retro gaming fans have their news, music, magazines, streams and trading spread across a dozen sites. RetroHub puts all of it — plus a real community with profiles, chat and a marketplace — into one native Android app.',
    learned:   'How to structure a large Compose app: MVVM with ViewModels and Flow, a shared design system, Firestore data models across many collections and subcollections, Security Rules for every collection, and Cloud Functions for push notifications. Also wiring several third-party APIs (IGDB, YouTube, Twitch, Internet Archive) through OkHttp on background threads.',
    challenge: 'Debugging production-style failures: YouTube 403s from API-key restrictions, Twitch token errors, Storage uploads blocked by misplaced rules, and an IGDB secret mismatch between two classes. As the codebase passed 50k lines, keeping each composable owned by a single file was what stopped duplicate-declaration build errors.',
  },
  'Win98 Blog — My Blog as a Windows 98 Desktop': {
    problem:   'A standard portfolio is easy to forget. This one boots like a 1998 PC, so visitors explore my projects, blog posts and music the way they would a real desktop.',
    learned:   'Building a windowing system in React from scratch — dragging, focus and z-order, minimize/maximize, taskbar state and context menus — and backing the DevFeed with Firestore plus Google sign-in so only the admin account can post.',
    challenge: 'Keeping many live apps — Webamp, WebSocket chat, the in-app browser and API-driven widgets — inside one React state tree without slowdowns, and deploying to GitHub Pages after trimming large assets and resetting git history.',
  },
  'iOS Development — Win98 Retro App': {
    problem:   'Bring the Win98 look to iPhone: a retro desktop-style app with a working media player, marketplace and account flow.',
    learned:   'SwiftUI navigation patterns, AVFoundation playback for MP3 and MP4, state management across screens, and hand-building retro window chrome with shapes, overlays and custom modifiers.',
    challenge: 'SwiftUI has no pixel-art or bitmap UI kit, so every bevelled border and title bar had to be recreated by hand while still behaving like native controls.',
  },
  'Employee Management System — C++': {
    problem:   'Show the full advanced C++ toolset in one program: OOP hierarchies, file persistence, custom error handling and threading, all behind a simple menu.',
    learned:   'Virtual functions for polymorphic display, writing InvalidInputException and FileIOException classes, saving and reloading records with fstream, and running work on std::thread.',
    challenge: 'Threads sharing one std::vector of employees cause data races. Adding synchronization without freezing the menu loop was the hardest part.',
  },
  'GunBound Replica — Unity 6': {
    problem:   'My first version was a three-day class prototype: two players, a power bar and basic shots. I wanted it to actually play like GunBound, with the real weapons, turn order, wind and a map that breaks apart.',
    learned:   'Structuring a bigger Unity project: a GameManager state machine (menu, aiming, flying, resolving, game over), data-driven weapons editable in the Inspector, editor tools that rebuild the whole scene, and a test bot that plays matches for me.',
    challenge: 'Destructible terrain: carving craters into the map texture at runtime, keeping collisions correct, and having mobiles tilt to the new slope or fall into the hole.',
  },
  'Flappy Bird — Unity Replica': {
    problem:   'Recreate Flappy Bird as a first full Unity 2D game covering physics, collisions and procedural spawning.',
    learned:   'Keeping input, movement and spawning in separate scripts, using collider triggers for scoring and game over, and building a UI Canvas.',
    challenge: 'Tuning pipe spacing and gap size so the game feels fair but still hard — pure trial and adjustment.',
  },
  'Library Management System — Java': {
    problem:   'Handle three different media types — vinyl, books and movies — with one set of rent, return and donate workflows.',
    learned:   'An abstract Item base class lets the same rental code work for every media type; polymorphism keeps the menu logic short.',
    challenge: 'Edge cases without a database: renting an item that is already out, donating duplicates, and returning something that was never rented.',
  },
  'DMV Project — Java': {
    problem:   'Simulate a DMV office — registrations, licenses, renewals and a waiting line — using only Java and in-memory data structures.',
    learned:   'Modeling real-world status changes as classes and using queues to process customers in order.',
    challenge: 'Keeping states consistent when they overlap, such as a valid registration paired with an expired license.',
  },
  'College GPA Calculator — C++': {
    problem:   'Give students a quick way to compute a credit-weighted GPA from all their classes.',
    learned:   'Wrapping course data in classes instead of loose arrays, and validating every user input.',
    challenge: 'Rejecting bad grades and credit values without making the input flow annoying.',
  },
  'Netflix Database & GCP': {
    problem:   'Turn a messy 7,787-row Kaggle CSV into a cloud database people can actually query, chart and browse.',
    learned:   'Third Normal Form in practice, Cloud SQL setup (Auth Proxy, utf8mb4, database flags), views, stored procedures and triggers, and reading query plans.',
    challenge: 'Spotting that my own v1 charts were wrong (zero dates, genre combos counted as genres) and redesigning the schema so the data is right at the source.',
  },
  'Pet Adoption Center — Project Management': {
    problem:   'Run a project through the whole systems analysis and design lifecycle, from SWOT and WBS to a delivered PHP website.',
    learned:   'How planning documents drive the build: the Decision Table defined the logic, the DFD set the page flow, and the Gantt chart kept the schedule honest.',
    challenge: 'Holding scope — every website feature had to trace back to the WBS and fit the Gantt timeline.',
  },
  'Personal Portfolio — This Website': {
    problem:   'Most student portfolios look like the same template. I wanted a site that felt designed and personal, and that proved I can build rich interactions without leaning on a framework.',
    learned:   'How far vanilla JavaScript goes: canvas drawing for the constellation and particles, IntersectionObserver for scroll effects, CSS custom properties for theming, localStorage for preferences, and fetching live data from the GitHub API.',
    challenge: 'Layering many effects — cursor, grain, particles, tilt, transitions, terminal — without them fighting over z-index or slowing the page, and keeping light and dark mode readable everywhere.',
  },
  'SwiftUI Shop — E-Commerce App': {
    problem:   'Practice the core loop of every shopping app — browse, add to cart, review, pay — in SwiftUI.',
    learned:   'Sharing one source of truth across screens with an ObservableObject and @Published properties, and breaking the UI into small reusable components.',
    challenge: 'Keeping the cart total and item list in sync on add, remove and after checkout, and updating the UI cleanly when the async payment completes.',
  },
  'HangMan — C++ Console Game': {
    problem:   'Build a complete, replayable game in pure C++ with clear structure instead of one long main function.',
    learned:   'Separating game state from presentation with two classes, validating character input, and picking random words with srand and rand.',
    challenge: 'Handling every bad input case — numbers, symbols and repeated letters — without counting it as a miss or breaking the game loop.',
  },
  'Voice of the Desert — Media Website': {
    problem:   'Felipe Lerma shares music, news and his podcast across scattered places. He needed one warm, easy site that opens in Spanish and keeps everything together, with his own take on every story.',
    learned:   'Building a full bilingual React site where every string goes through one translation layer, a cinematic photo slideshow with Framer Motion, and a music player that keeps playing while you move around the page.',
    challenge: 'Making a heavy, photo-led design feel fast and readable for an older audience: large type, high contrast over moving photos, and a layout that still works on a phone.',
  },
  'PetHome Veterinary Clinic — MAC 272': {
    problem:   'Turn my old Pet Adoption Center class site into a real-feeling veterinary clinic app that a pet owner could actually use: book a visit, check vaccines and pay bills in one place.',
    learned:   'Designing the front end around the future database: every list in the demo data (services, vets, hours, owners, pets, appointments, vaccinations, invoices) already maps to a MySQL table, so the PHP step can swap it in without redesigning pages.',
    challenge: 'Building a 4-step booking flow that only shows open slots for the chosen vet and day, keeps the summary in sync at every step, and validates everything before the review screen.',
  },
  'SpotifyConverted for Zune 30GB — Python': {
    problem:   'Sunnify downloads Spotify playlists well, but on a Zune the songs showed up without covers, lumped under one album, and with no playlists, because the Zune only reads a narrow set of tag and image formats.',
    learned:   'Working inside someone else\'s open-source codebase: reading its engine before changing it, keeping the original credit and license, and adding features (cover pipeline, queue, Zune playlists, new UI) without breaking what already worked.',
    challenge: 'Making covers show up on the Zune every time: converting art to baseline JPEG at 640×640, writing ID3v2.3 instead of v2.4, and re-reading each file after saving to prove the cover was really embedded.',
  },
  'The MP3 Wizard — Python Desktop App': {
    problem:   'Getting playlists onto my Zune 30GB was painful: downloaders grabbed the wrong versions, skipped album art, or wrote tags the Zune could not read, so songs showed up blank or lumped under one cover.',
    learned:   'Building a full PyQt6 desktop app with a threaded download engine, scoring search results to find the right song, writing ID3v2.3 tags and covers the Zune software actually reads, and packaging it all with PyInstaller and Inno Setup.',
    challenge: 'Guaranteeing every song is correct before it is saved: matching length to Spotify, rejecting remixes and 30-second previews, and re-reading the cover from the finished file, while several downloads run at once.',
  },
  'Warm Rain of Summer — Unreal Engine 5': {
    problem:   'I wanted to make a game about slowing down: a long trip through real places in Bolivia and South America where the camera, the road and two animal companions carry the story instead of combat.',
    learned:   'Prototyping fast in Unity, then moving the whole game to Unreal Engine 5.8 in C++: vehicles, companions, a save system, day/night and weather, Megascans streets placed from code, and roads traced from real OpenStreetMap routes.',
    challenge: 'Making flat pixel-art characters belong in a realistic 3D world, with a lit sprite shader so they catch the same sun, shadow and rim light as everything around them.',
  },
  '2D Pixel Art City — Unity': {
    problem:   'Create a 2D city that feels alive rather than a static backdrop, entirely from custom pixel art.',
    learned:   'Slicing and animating sprite sheets in Unity, building environments from tiles, and composing a scene that reads well at pixel scale.',
    challenge: 'Keeping the pixel art crisp — correct import settings, consistent pixels-per-unit and no blurry scaling — while many animated sprites run at once.',
  },
};

function initExpandButtons() {
  document.querySelectorAll('.recent-work article').forEach(article => {
    const h3 = article.querySelector('h3');
    if (!h3) return;
    const title  = h3.getAttribute('data-original') || h3.textContent.trim();
    const detail = PROJECT_DETAILS[title];
    if (!detail) return;
    const btn = document.createElement('button');
    btn.className = 'article-expand-btn';
    btn.innerHTML = `<span>More details</span> <span class="expand-icon">↓</span>`;
    const meta = article.querySelector('.article-meta');
    if (meta) meta.appendChild(btn);
    const panel = document.createElement('div');
    panel.className = 'article-detail';
    panel.innerHTML = `<div class="article-detail-inner"><div class="article-detail-content"><div class="detail-block"><span class="detail-block-label">Problem</span><p>${detail.problem}</p></div><div class="detail-block"><span class="detail-block-label">What I Learned</span><p>${detail.learned}</p></div><div class="detail-block"><span class="detail-block-label">Biggest Challenge</span><p>${detail.challenge}</p></div></div></div>`;
    article.appendChild(panel);
    btn.addEventListener('click', () => {
      const isOpen = panel.classList.contains('open');
      panel.classList.toggle('open', !isOpen);
      btn.classList.toggle('open', !isOpen);
      btn.innerHTML = isOpen
        ? `<span>More details</span> <span class="expand-icon">↓</span>`
        : `<span>Less details</span> <span class="expand-icon" style="transform:rotate(180deg)">↓</span>`;
    });
  });
}

/* ═══════════════════════════════════════════════════════
   PROJECT VIEW TOGGLE (grid / list)
   ═══════════════════════════════════════════════════════ */
function initViewToggle() {
  const workSection = document.querySelector('.recent-work');
  if (!workSection) return;
  const header = workSection.querySelector('.section-header');
  if (!header) return;

  const toggleEl = document.createElement('div');
  toggleEl.id = 'view-toggle';
  toggleEl.innerHTML = `
    <button class="view-btn active" data-view="list" title="List view">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="0" y="1" width="14" height="2" rx="1" fill="currentColor"/>
        <rect x="0" y="6" width="14" height="2" rx="1" fill="currentColor"/>
        <rect x="0" y="11" width="14" height="2" rx="1" fill="currentColor"/>
      </svg>
    </button>
    <button class="view-btn" data-view="grid" title="Grid view">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="0" y="0" width="6" height="6" rx="1" fill="currentColor"/>
        <rect x="8" y="0" width="6" height="6" rx="1" fill="currentColor"/>
        <rect x="0" y="8" width="6" height="6" rx="1" fill="currentColor"/>
        <rect x="8" y="8" width="6" height="6" rx="1" fill="currentColor"/>
      </svg>
    </button>`;
  header.appendChild(toggleEl);

  // wrap articles
  const articles = [...workSection.querySelectorAll('article')];
  const gridWrap = document.createElement('div');
  gridWrap.className = 'articles-grid';
  const firstArticle = workSection.querySelector('article');
  if (firstArticle) {
    workSection.insertBefore(gridWrap, firstArticle);
    articles.forEach(a => gridWrap.appendChild(a));
  }

  function triggerAnimation() {
    // clone and re-insert each article to re-fire CSS animation
    const arts = [...gridWrap.querySelectorAll('article')];
    arts.forEach(art => {
      art.style.animation = 'none';
      // force reflow
      void art.offsetWidth;
      art.style.animation = '';
    });
  }

  toggleEl.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleEl.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      workSection.classList.toggle('grid-view', view === 'grid');
      triggerAnimation();
      localStorage.setItem('project-view', view);
    });
  });

  const saved = localStorage.getItem('project-view');
  if (saved === 'grid') {
    toggleEl.querySelector('[data-view="grid"]').click();
  }
}

/* ═══════════════════════════════════════════════════════
   PULL-CHAIN LIGHT BULB (dark / light toggle)
   ═══════════════════════════════════════════════════════ */
function initBulbToggle() {
  const label = document.querySelector('.toggle-switch');
  const input = document.getElementById('dark-mode-toggle');
  if (!label || !input || label.querySelector('.bulb')) return;

  input.setAttribute('aria-label', 'Toggle light and dark mode');

  const bulb = document.createElement('span');
  bulb.className = 'bulb';
  bulb.setAttribute('aria-hidden', 'true');
  bulb.innerHTML = `
    <span class="bulb-cord"></span>
    <span class="bulb-body">
      <span class="bulb-room"></span>
      <span class="bulb-glow"></span>
      <svg viewBox="0 0 30 46">
        <rect class="bulb-socket" x="9" y="0" width="12" height="13" rx="2"/>
        <line class="bulb-thread" x1="9.5" y1="4.5" x2="20.5" y2="4.5"/>
        <line class="bulb-thread" x1="9.5" y1="8.5" x2="20.5" y2="8.5"/>
        <path class="bulb-glass" d="M10 13 C10 17 2 20 2 29 A13 13 0 0 0 28 29 C28 20 20 17 20 13 Z"/>
        <path class="bulb-filament" d="M12 14 L12 26 L13.5 23.5 L15 26 L16.5 23.5 L18 26 L18 14"/>
        <ellipse class="bulb-shine" cx="8.5" cy="27" rx="2" ry="5" transform="rotate(18 8.5 27)"/>
      </svg>
    </span>
    <span class="bulb-chain"><span class="bulb-bead"></span></span>`;
  label.appendChild(bulb);

  const restart = (cls, ms) => {
    bulb.classList.remove(cls);
    void bulb.offsetWidth;          // restart the animation
    bulb.classList.add(cls);
    setTimeout(() => bulb.classList.remove(cls), ms);
  };

  input.addEventListener('change', () => {
    restart('is-pulled', 450);
    restart('is-swinging', 1100);
    if (!input.checked) restart('is-flicker', 450);   // turning the light ON
  });
}

/* ═══════════════════════════════════════════════════════
   SUN & MOON SWITCH — soft neumorphic toggle beside the name
   Moon on the left (dark), sun on the right (light); the raised
   knob slides to whichever is on. Replaces the hanging bulb.
   ═══════════════════════════════════════════════════════ */
function initSunMoonToggle() {
  const label = document.querySelector('.toggle-switch');
  const input = document.getElementById('dark-mode-toggle');
  if (!label || !input || label.querySelector('.sm-toggle')) return;

  input.setAttribute('aria-label', 'Switch between light and dark mode');
  label.classList.add('is-sun-moon');

  const MOON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sm-moon-body" d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1Z"/><circle class="sm-crater" cx="10.2" cy="14.8" r="1.25"/><circle class="sm-crater" cx="14.6" cy="17.6" r=".85"/><circle class="sm-crater" cx="7.6" cy="10.6" r=".7"/></svg>`;
  const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true"><g class="sm-rays">${
    Array.from({ length: 8 }, (_, i) => `<line x1="12" y1="1.8" x2="12" y2="4.4" transform="rotate(${i * 45} 12 12)"/>`).join('')
  }</g><circle class="sm-sun-core" cx="12" cy="12" r="5.2"/></svg>`;

  const sm = document.createElement('span');
  sm.className = 'sm-toggle';
  sm.setAttribute('aria-hidden', 'true');
  sm.innerHTML = `
    <span class="sm-track">
      <span class="sm-stars"><i></i><i></i><i></i><i></i></span>
      <span class="sm-slot sm-slot-moon">${MOON}</span>
      <span class="sm-slot sm-slot-sun">${SUN}</span>
      <span class="sm-knob">
        <span class="sm-knob-icon sm-knob-sun">${SUN}</span>
        <span class="sm-knob-icon sm-knob-moon">${MOON}</span>
      </span>
    </span>`;
  label.appendChild(sm);

  // keep the switch on the same line as the name
  const nav = document.querySelector('header nav');
  const h1 = nav && nav.querySelector('h1');
  const controls = label.closest('.controls');
  if (h1 && controls && !nav.querySelector('.nav-brand')) {
    const brand = document.createElement('div');
    brand.className = 'nav-brand';
    h1.before(brand);
    brand.append(h1, controls);
  }

  input.addEventListener('change', () => {
    sm.classList.remove('is-switching'); void sm.offsetWidth; sm.classList.add('is-switching');
    setTimeout(() => sm.classList.remove('is-switching'), 700);
  });
}

/* ═══════════════════════════════════════════════════════
   SINGLE DOMContentLoaded — ALL INITS HERE
   ═══════════════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('page-entering');
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('page-entered')));

  initConstellation();
  initTerminal();
  initFilterBar();
  initParticles();
  initLastCommit();
  initCounters();
  initExpandButtons();
  initViewToggle();
  initSunMoonToggle();   // (initBulbToggle() is the old hanging bulb)
  initHoverPreviews();
  initTimeline();
});