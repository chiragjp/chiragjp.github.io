// Paper rotation for the opening. Vibration of effects is drawn by voe.js and the other figures here.
// Values: data/papers.json (transcribed from each paper, preprint or app) and data/atlas.json (scripts/atlas_figure.py).
(() => {
  const root = document.querySelector('.papers');
  if (!root) return;
  const page = root.closest('.lab'), $ = s => page.querySelector(s), $$ = s => [...page.querySelectorAll(s)];
  const BLUE = '#1d5a96', OCHRE = '#c98314', INK = '#141414', GREY = '#9a9a9a';
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const signed = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
  function table(host, head, rows) {
    const t = el('table'), h = t.createTHead().insertRow(), b = t.createTBody();
    head.forEach(s => { const c = el('th', '', s); c.scope = 'col'; h.append(c); });
    rows.forEach(r => { const tr = b.insertRow(); r.forEach((v, i) => { const c = el(i ? 'td' : 'th', '', v); if (!i) c.scope = 'row'; tr.append(c); }); });
    host.closest('figure').querySelector('[data-table]')?.replaceChildren(t); // The front page shows short versions with no table.
  }
  const key = items => { const k = el('p', 'key'); items.forEach(([c, s]) => { const i = el('span', '', s), m = el('i', c); i.prepend(m); k.append(i); }); return k; };

  function shares(d) {
    const h = $('[data-shares]'), pc = v => (v * 100).toFixed(v < .001 ? 2 : 1) + '%';
    h.append(key([['p', 'Genes'], ['r', 'Shared surroundings'], ['n', 'Everything else']]));
    d.rows.forEach(([n, g, c]) => {
      const r = el('div', 'share'), b = el('div', 'bar'); r.append(el('p', '', n), b);
      [[g, 'p'], [c, 'r'], [1 - g - c, 'n']].forEach(([v, k]) => { const s = el('span', k, pc(v)); s.style.width = v * 100 + '%'; b.append(s); });
      h.append(r);
    });
    h.append(el('p', 'sub', 'Three measured features of the neighborhood, on the same scale'));
    d.env.forEach(([n, v]) => {
      const r = el('div', 'share thin'), b = el('div', 'bar'), s = el('span', 'r'); s.style.width = v * 100 + '%';
      b.append(s, el('em', '', pc(v))); r.append(el('p', '', n), b); h.append(r);
    });
    table(h, ['Phenotype', 'Genes', 'Shared surroundings', 'Everything else'], [...d.rows.map(([n, g, c]) => [n, pc(g), pc(c), pc(1 - g - c)]), ...d.env.map(([n, v]) => [n + ' (all phenotypes)', '', pc(v), ''])]);
  }

  function dots(d) {
    const h = $('[data-dots]'), cv = [];
    h.append(key([['p', 'Genetic support'], ['g', 'Tested, no support'], ['o', 'Not tested']]));
    d.forEach(([n, all, tested, yes]) => {
      const r = el('div', 'dotrow'), c = el('canvas'), p = el('p', '', n); p.append(el('small', '', `${all} proteins`));
      c.setAttribute('aria-hidden', 'true'); r.append(p, c); h.append(r); cv.push([c, all, tested, yes]);
    });
    table(h, ['Exposure', 'Proteins linked', 'Genetically tested', 'With support'], d);
    return () => cv.forEach(([c, all, tested, yes]) => {
      const w = c.parentNode.clientWidth - c.offsetLeft; if (w <= 0) return; const D = devicePixelRatio || 1;
      const s = w > 420 ? 7 : 5, per = Math.floor(w / s), H = Math.ceil(all / per) * s;
      c.style.height = H + 'px'; c.width = w * D; c.height = H * D;
      const x = c.getContext('2d'); x.scale(D, D);
      for (let i = 0; i < all; i++) {
        x.beginPath(); x.arc((i % per) * s + s / 2, Math.floor(i / per) * s + s / 2, s / 2 - (i < tested ? .7 : 1.1), 0, 7);
        if (i < tested) { x.fillStyle = i < yes ? BLUE : '#b5b5b5'; x.fill(); } else { x.strokeStyle = '#8a8a8a'; x.lineWidth = .8; x.stroke(); }
      }
    });
  }

  function intervals(h, d) {
    const pos = v => (v - d.min) / (d.max - d.min) * 100 + '%', f = v => v.toFixed(d.digits);
    h.append(key([['p', d.names[0]], ['g', d.names[1]]]));
    d.rows.forEach(([n, ...est]) => {
      const g = el('div', 'range'), plot = el('div', 'plot'); g.append(el('p', '', n), plot);
      d.ticks.forEach(t => { const l = el('u'); l.style.left = pos(t); plot.append(l); });
      if (d.mark) { const l = el('u', 'mark'); l.style.left = pos(d.mark[0]); plot.append(l); }
      est.forEach(([v, lo, hi], i) => {
        const y = 28 + i * 44 + '%', k = i ? 'g' : 'p', bar = el('span', 'ci ' + k), dot = el('span', 'pt ' + k), t = el('b', '', f(v));
        bar.style.left = pos(lo); bar.style.width = (hi - lo) / (d.max - d.min) * 100 + '%';
        dot.style.left = t.style.left = pos(v); [bar, dot, t].forEach(e => { e.style.top = y; }); plot.append(bar, dot, t);
      });
      h.append(g);
    });
    const a = el('div', 'range axis'), p = el('div', 'plot'); a.append(el('p', '', d.unit), p);
    d.ticks.forEach(t => { const l = el('span', '', d.mark && t === d.mark[0] ? d.mark[1] : String(t)); l.style.left = pos(t); p.append(l); }); h.append(a);
    table(h, ['', ...d.names], d.rows.map(([n, ...e]) => [n, ...e.map(([v, lo, hi]) => `${f(v)} (${f(lo)} to ${f(hi)})`)]));
  }

  function fates(d) {
    const h = $('[data-fates]'), cv = [];
    h.append(key([['p', 'Moved back'], ['r', 'Did not move back']]));
    d.forEach(([n, s, all, back]) => { const r = el('div', 'fate'), p = el('p', '', n), c = el('canvas'); c.setAttribute('aria-hidden', 'true'); p.append(el('small', '', `${s}: ${back} moved back, ${all - back} did not`)); r.append(p, c); h.append(r); cv.push([c, all, back]); });
    table(h, ['Trial', 'Proteins changed', 'Moved back', 'Did not'], d.map(([n, s, all, back]) => [`${s.split(',')[0]}: ${n}`, all, back, all - back]));
    return () => cv.forEach(([c, all, back]) => {
      const w = c.parentNode.clientWidth; if (!w) return; const D = devicePixelRatio || 1, s = w > 420 ? 13 : 9, per = Math.floor(w / s), H = Math.ceil(all / per) * s;
      c.style.height = H + 'px'; c.width = w * D; c.height = H * D; const x = c.getContext('2d'); x.scale(D, D);
      for (let i = 0; i < all; i++) { x.beginPath(); x.arc((i % per) * s + s / 2, Math.floor(i / per) * s + s / 2, s / 2 - 1.2, 0, 7); x.fillStyle = i < back ? BLUE : OCHRE; x.fill(); }
    });
  }

  // One square per 100 tests. Counts are from Table 1 of the preprint.
  function tests(d) {
    const h = $('[data-tests]'), cv = [], n = v => v.toLocaleString('en-US'), pc = (a, b) => (a / b * 100).toFixed(1) + '%';
    h.append(key([['p', 'Passed the correction'], ['g', 'Did not pass']]));
    d.forEach(([s, all, yes]) => { const r = el('div', 'fate'), p = el('p', '', s), c = el('canvas'); c.setAttribute('aria-hidden', 'true'); p.append(el('small', '', `${n(yes)} of ${n(all)} tests, ${pc(yes, all)}`)); r.append(p, c); h.append(r); cv.push([c, Math.round(all / 100), Math.round(yes / 100)]); });
    table(h, ['Bacteria tested against', 'Tests', 'Passed', 'Share'], d.map(([s, all, yes]) => [s, n(all), n(yes), pc(yes, all)]));
    return () => cv.forEach(([c, all, yes]) => {
      const w = c.parentNode.clientWidth; if (!w) return; const D = devicePixelRatio || 1, s = w > 420 ? 5 : 4, per = Math.floor(w / s), H = Math.ceil(all / per) * s;
      c.style.height = H + 'px'; c.width = w * D; c.height = H * D; const x = c.getContext('2d'); x.scale(D, D);
      for (let i = 0; i < all; i++) { x.fillStyle = i < yes ? BLUE : '#c9c9c9'; x.fillRect((i % per) * s, Math.floor(i / per) * s, s - 1, s - 1); }
    });
  }

  function levels(d) {
    const h = $('[data-levels]'), lg = Math.log(d.max / d.min), pos = v => Math.log(v / d.min) / lg * 100 + '%';
    const ctl = el('label', 'level'), say = el('b'), inp = el('input'), set = el('span', '', 'PFOS in blood: '); set.append(say);
    Object.assign(inp, { type: 'range', min: 0, max: 200, step: 1, value: Math.round(Math.log(d.start / d.min) / lg * 200) }); ctl.append(set, inp); h.append(ctl);
    const names = ['bottom 5%', 'bottom quarter', 'middle half', 'top quarter', 'top 5%'], rank = (v, q) => v < q[0] ? 0 : v < q[1] ? 1 : v <= q[3] ? 2 : v <= q[4] ? 3 : 4;
    const rows = d.rows.map(([n, s, k, q]) => {
      const r = el('div', 'lvl'), p = el('p', '', n), plot = el('div', 'plot'), out = el('p', 'rank'), here = el('u', 'here'); p.append(el('small', '', `${s}, ${k} children`));
      d.ticks.forEach(x => { const l = el('u'); l.style.left = pos(x); plot.append(l); });
      [[0, 4, 'thin'], [1, 3, 'thick']].forEach(([a, b, c]) => { const e = el('span', c); e.style.left = pos(q[a]); e.style.width = `calc(${pos(q[b])} - ${pos(q[a])})`; plot.append(e); });
      const m = el('span', 'med'); m.style.left = pos(q[2]); plot.append(m, here); r.append(p, plot, out); h.append(r); return [q, here, out];
    });
    const a = el('div', 'lvl axis'), ap = el('div', 'plot'); a.append(el('p', '', 'ng/mL'), ap, el('p')); d.ticks.forEach(x => { const l = el('span', '', String(x)); l.style.left = pos(x); ap.append(l); }); h.append(a);
    function set_(v) {
      const s = v.toFixed(v < 1 ? 2 : v < 10 ? 2 : 1) + ' ng/mL', r = rows.map(([q, here, out]) => { const k = rank(v, q); here.style.left = pos(v); out.textContent = names[k][0].toUpperCase() + names[k].slice(1); return k; });
      const hi = Math.max(...r), lo = Math.min(...r); say.textContent = $('[data-level]').textContent = s;
      const w = hi === lo ? `in the ${names[hi]} of every study shown.` : `in the ${names[hi]} of one group of children and the ${names[lo]} of another.`;
      $('[data-level-say]').textContent = 'of the chemical PFOS in blood is ' + w; inp.setAttribute('aria-valuetext', s + ', ' + w);
    }
    inp.addEventListener('input', () => set_(d.min * Math.exp(inp.value / 200 * lg))); set_(d.start);
    table(h, ['Study', 'Children', '5th', '25th', 'Median', '75th', '95th (ng/mL)'], d.rows.map(([n, s, k, q]) => [`${s}: ${n}`, k, ...q]));
  }

  function atlas(d) {
    const cv = $('.strip'), box = $('[data-pick]'), tip = el('div', 'tip'); tip.hidden = true; cv.after(tip);
    let k = 0, hot = null, hits = [];
    const btn = d.phenotypes.map((p, i) => { const b = el('button', '', p.name); b.type = 'button'; b.addEventListener('click', () => { k = i; hot = null; tip.hidden = true; pick(); draw(); }); box.append(b); return b; });
    const best = pts => pts.filter(p => p[2] < .01).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    function pick() {
      const p = d.phenotypes[k], b = best(p.points);
      btn.forEach((x, i) => x.setAttribute('aria-pressed', i === k));
      $('[data-top]').textContent = signed(b[1]) + ' SD';
      $('[data-top-say]').textContent = `for ${b[4]}: the largest association with ${p.name[0].toLowerCase() + p.name.slice(1)} at p < 0.01, among ${p.points.length} exposures.`;
      table(cv, ['Exposure family', 'Exposures', 'Largest with p < 0.01', 'Association (SD)'], d.families.map((f, i) => { const q = p.points.filter(x => x[0] === i), t = best(q); return [f, q.length, t ? t[4] : 'None', t ? signed(t[1]) : '']; }));
    }
    function draw() {
      const r = cv.getBoundingClientRect(), D = devicePixelRatio || 1, w = r.width, h = r.height, narrow = w < 480;
      cv.width = w * D; cv.height = h * D; const c = cv.getContext('2d'); c.scale(D, D); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); // Keeps labels readable if a browser darkens the page.
      const font = getComputedStyle(page).fontFamily, L = narrow ? 0 : 214, lo = -.45, hi = .7, px = v => L + 8 + (v - lo) / (hi - lo) * (w - L - 16), n = d.families.length, rh = (h - 26) / n;
      c.font = `13px ${font}`; c.textAlign = 'center';
      [-.4, -.2, 0, .2, .4, .6].forEach(v => { c.strokeStyle = v ? '#dcdcdc' : INK; c.beginPath(); c.moveTo(px(v), 0); c.lineTo(px(v), h - 22); c.stroke(); c.fillStyle = '#333'; c.fillText(v ? signed(v).replace(/0$/, '') : '0', px(v), h - 6); });
      hits = []; const mh = narrow ? rh - 24 : rh - 12;
      d.families.forEach((f, i) => {
        const y = i * rh, top = narrow ? y + 20 : y + 6; c.textAlign = 'left'; c.fillStyle = INK;
        if (narrow) { const m = c.measureText(f).width; c.fillStyle = '#fff'; c.fillRect(0, y + 1, m + 6, 17); c.fillStyle = INK; }
        c.fillText(f, 0, narrow ? y + 14 : y + rh / 2 + 5);
        d.phenotypes[k].points.filter(p => p[0] === i).sort((a, b) => b[2] - a[2]).forEach(p => {
          const s = p[2] < .01; c.globalAlpha = s ? .85 : .45; c.fillStyle = s ? BLUE : GREY; c.fillRect(px(p[1]) - 1, top, 2, mh); hits.push([px(p[1]), top, p]);
        });
        c.globalAlpha = 1;
      });
      const m = hot || hits.find(q => q[2] === best(d.phenotypes[k].points));
      if (m) { c.fillStyle = OCHRE; c.fillRect(m[0] - 2, m[1] - 3, 4, mh + 6); }
    }
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, rh = (r.height - 26) / d.families.length;
      let b = null, q = 9; hits.forEach(m => { const g = Math.abs(m[0] - x); if (Math.floor(m[1] / rh) === Math.floor(y / rh) && g < q) { q = g; b = m; } });
      if (b && hot && b[2] === hot[2]) return; hot = b; draw(); tip.hidden = !b; if (!b) return;
      tip.replaceChildren(el('b', '', b[2][4]), el('span', '', `${signed(b[2][1])} SD, p = ${b[2][2] < .001 ? b[2][2].toExponential(0).replace('e-', ' × 10^−') : b[2][2].toFixed(3)}, ${b[2][3]} survey waves`));
      tip.style.left = Math.max(0, Math.min(cv.offsetLeft + b[0] + 12, cv.offsetLeft + r.width - 250)) + 'px'; tip.style.top = cv.offsetTop + b[1] - 64 + 'px';
    });
    cv.addEventListener('pointerleave', () => { hot = null; tip.hidden = true; draw(); });
    pick(); return draw;
  }

  // The glucose slide holds two papers. The buttons swap the figure and the number beside the headline.
  const models = $$('[data-model]');
  models.forEach(b => b.addEventListener('click', () => {
    models.forEach(m => m.setAttribute('aria-pressed', m === b));
    $$('[data-step]').forEach(s => { s.hidden = s.dataset.step !== b.dataset.model; });
  }));

  if ($('[data-pause]')) rotate();
  function rotate() {
  // Rotation. It holds while the pointer or focus is on it, off screen or in a background tab, and stops for good once a visitor chooses.
  const slides = $$('[data-slide]'), results = $$('[data-result]'), tabs = $$('[data-go]'), pause = $('[data-pause]');
  let now = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, over = false, seen = false, left = 12;
  function show(i) {
    now = i; left = 12;
    slides.forEach((s, j) => { s.inert = j !== i; s.classList.toggle('on', j === i); }); results.forEach((r, j) => { r.hidden = j !== i; });
    tabs.forEach((t, j) => t.setAttribute('aria-current', j === i));
  }
  function play(p) { playing = p; pause.textContent = p ? 'Pause' : 'Play'; pause.setAttribute('aria-label', p ? 'Pause the rotation' : 'Play the rotation'); $('.results').setAttribute('aria-live', p ? 'off' : 'polite'); }
  tabs.forEach((t, i) => t.addEventListener('click', () => { play(false); show(i); }));
  pause.addEventListener('click', () => { left = 2; play(!playing); });
  const stack = $('.stack'); ['pointerdown', 'keydown'].forEach(e => stack.addEventListener(e, () => play(false)));
  stack.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; }); stack.addEventListener('pointerleave', () => { over = false; });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: .35 }).observe(stack);
  setInterval(() => { if (playing && !over && seen && !document.hidden && !stack.contains(document.activeElement) && --left <= 0) show((now + 1) % slides.length); }, 1000);
  pause.hidden = false; // A link such as #figure-3 opens that figure and leaves the rotation paused.
  const asked = Number((location.hash.match(/^#figure-(\d+)$/) || [])[1]) - 1;
  if (tabs[asked]) { play(false); show(asked); } else { play(playing); show(0); }
  }

  const get = u => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const fail = h => () => h.prepend(el('p', '', 'This figure could not load. The caption gives the main result.'));
  const redraw = []; let t;
  let gotPapers, gotAtlas;
  const papers = () => { if (gotPapers) return; gotPapers = true; get(root.dataset.papers).then(d => { shares(d.shares); levels(d.hhear); redraw.push(dots(d.dots), fates(d.mapd), tests(d.microbiome)); $$('[data-intervals]').forEach(h => intervals(h, d[h.dataset.intervals])); redraw.forEach(f => f()); }).catch(fail($('[data-shares]'))); };
  const strip = () => { if (gotAtlas) return; gotAtlas = true; get(root.dataset.atlas).then(d => { const f = atlas(d); redraw.push(f); f(); }).catch(fail($('[data-pick]'))); };
  const all = () => redraw.forEach(f => f());
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(all, 80); }); document.fonts?.ready.then(all);
  // The research page draws everything. The front page asks for one figure at a time.
  if ($('[data-pause]')) { papers(); strip(); } else root.addEventListener('view', e => { if (e.detail === 'exposome') strip(); else if (!['globe', 'meta', 'glucose'].includes(e.detail)) papers(); all(); });
})();
