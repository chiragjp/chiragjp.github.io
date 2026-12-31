// Opening figure: all 8,192 ways to adjust one association (scripts/voe_cadmium.R).
// Model m includes adjuster j when bit j of m is set.
(() => {
  const root = document.querySelector('[data-voe]');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const has = (m, j) => (m >> j) & 1;
  const median = a => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
  const fit = c => {
    const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, r.width, r.height); // Keeps labels readable if a browser darkens the page.
    x.font = `13px ${getComputedStyle(root).fontFamily}`;
    return [x, r.width, r.height];
  };
  const el = (t, s) => { const e = document.createElement(t); if (s != null) e.textContent = s; return e; };

  function table(d) {
    const t = el('table'), h = t.createTHead().insertRow(), b = t.createTBody();
    ['Adjusted for', 'Median hazard ratio with', 'Without'].forEach(s => { const c = el('th', s); c.scope = 'col'; h.append(c); });
    d.adjusters.forEach((n, j) => {
      const r = b.insertRow(), c = el('th', n); c.scope = 'row'; r.append(c);
      [1, 0].forEach(v => r.append(el('td', median(d.hr.filter((_, m) => has(m, j) === v)).toFixed(2))));
    });
    ($('.curve')?.closest('figure') || root).querySelector('[data-table]').append(t);
  }

  function plate(d) {
    const N = d.hr.length, order = d.hr.map((_, i) => i).sort((a, b) => d.hr[a] - d.hr[b]);
    const rank = []; order.forEach((m, i) => { rank[m] = i; });
    const curve = $('.curve'), bars = $('.bars'), rows = $('.rows');
    let active = 8, model = 0, pos = 0, raf;
    const labels = d.adjusters.map((n, j) => {
      const l = el('label'), i = el('input'); i.type = 'checkbox'; l.append(i, el('span', n));
      i.addEventListener('change', () => { model ^= 1 << j; setActive(j); move(); });
      l.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setActive(j); });
      i.addEventListener('focus', () => setActive(j));
      rows.insertBefore(l, bars); return l;
    });
    function setActive(j) { active = j; labels.forEach((l, i) => l.classList.toggle('active', i === j)); draw(); }
    function draw() {
      const left = bars.offsetLeft;
      let [c, w, h] = fit(curve);
      const px = r => left + 3 + r / (N - 1) * (w - left - 6), lo = 1, hi = 1.8, py = v => 12 + (hi - v) / (hi - lo) * (h - 26);
      c.lineWidth = 1;
      [1, 1.2, 1.4, 1.6, 1.8].forEach(v => {
        c.strokeStyle = v === 1 ? '#141414' : '#dcdcdc'; c.beginPath(); c.moveTo(left, py(v)); c.lineTo(w, py(v)); c.stroke();
        c.fillStyle = '#333'; c.textAlign = 'right'; c.fillText(v.toFixed(1), left - 8, py(v) + 4);
      });
      c.textAlign = 'left'; c.fillText('No association', left + 4, py(1) - 6);
      c.fillText('Hazard ratio', 0, 16);
      for (const on of [0, 1]) {
        c.fillStyle = on ? '#1d5a96' : '#9a9a9a';
        order.forEach((m, i) => { if (has(m, active) === on) c.fillRect(px(i) - .8, py(d.hr[m]) - (on ? 5 : 1), 1.6, on ? 5 : 6); });
      }
      const name = d.adjusters[active].toLowerCase();
      c.fillStyle = '#1d5a96'; c.fillRect(left + 12, 20, 14, 8); c.fillStyle = '#141414'; c.fillText(`Adjusted for ${name}`, left + 32, 29);
      c.fillStyle = '#9a9a9a'; c.fillRect(left + 12, 39, 14, 8); c.fillStyle = '#141414'; c.fillText('Not adjusted', left + 32, 48);
      const X = px(pos), v = d.hr[order[Math.round(pos)]];
      c.strokeStyle = '#c98314'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, py(v)); c.lineTo(X, h); c.stroke();
      c.fillStyle = '#c98314'; c.beginPath(); c.arc(X, py(v), 7, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.stroke();

      let bw, bh; [c, bw, bh] = fit(bars);
      const rh = bh / 13, bins = Math.max(60, Math.floor(bw / 3)), bx = r => 3 + r / (N - 1) * (bw - 6);
      for (let j = 0; j < 13; j++) for (let b = 0; b < bins; b++) {
        const s = Math.floor(b * N / bins), e = Math.floor((b + 1) * N / bins); let k = 0;
        for (let i = s; i < e; i++) k += has(order[i], j);
        c.globalAlpha = Math.pow(k / (e - s), 1.5); c.fillStyle = j === active ? '#1d5a96' : '#141414';
        c.fillRect(bx(s), j * rh + 4, Math.max(1, (bw - 6) / bins - .8), rh - 8);
      }
      c.globalAlpha = 1; c.strokeStyle = '#c98314'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx(pos), 0); c.lineTo(bx(pos), bh); c.stroke();
    }
    function move() {
      const to = rank[model], from = pos, t0 = performance.now(), n = d.adjusters.filter((_, j) => has(model, j)).length;
      $('[data-hr]').textContent = d.hr[model].toFixed(2);
      $('[data-say]').textContent = `is the hazard ratio when you adjust for ${n === 0 ? 'none' : n === 13 ? 'all' : n} of the 13 factors. Across all 8,192 choices it runs from ${Math.min(...d.hr).toFixed(2)} to ${Math.max(...d.hr).toFixed(2)}.`;
      cancelAnimationFrame(raf);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pos = to; return draw(); }
      (function step(t) { const p = Math.min(1, Math.max(0, (t - t0) / 350)); pos = from + (to - from) * (1 - (1 - p) ** 3); draw(); if (p < 1) raf = requestAnimationFrame(step); })(t0);
    }
    pos = rank[0]; setActive(8); move(); return draw;
  }

  function cloud(d) {
    const cv = $('.cloud canvas'), tip = $('.tip'), opts = $('.opts'); let pick = 8, pts = [], hot = -1;
    const btn = d.adjusters.map((n, j) => { const b = el('button', n); b.type = 'button'; b.addEventListener('click', () => { pick = j; draw(); }); opts.append(b); return b; });
    const x0 = 1.24, x1 = 1.75, y0 = 2.5, y1 = Math.ceil(Math.max(...d.nlp));
    function draw() {
      btn.forEach((b, j) => b.setAttribute('aria-pressed', j === pick));
      const [c, w, h] = fit(cv), wide = w > 900, L = wide ? 40 : 20, R = w - (wide ? 60 : 20), T = wide ? 10 : 24, B = h - 44;
      const px = v => L + (v - x0) / (x1 - x0) * (R - L), py = v => B - (v - y0) / (y1 - y0) * (B - T);
      c.strokeStyle = c.fillStyle = '#141414'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, B + 8); c.lineTo(R, B + 8); c.stroke();
      c.textAlign = 'center';
      [1.3, 1.4, 1.5, 1.6, 1.7].forEach(v => { c.beginPath(); c.moveTo(px(v), B + 8); c.lineTo(px(v), B + 14); c.stroke(); c.fillText(v.toFixed(1), px(v), B + 28); });
      c.textAlign = 'left'; c.fillText(wide ? 'Hazard ratio' : 'HR', L, B + 28);
      pts = d.hr.map((v, m) => [px(v), py(d.nlp[m])]);
      const s = wide ? 2.1 : 1.3, mid = [[], []];
      for (const on of [0, 1]) {
        c.fillStyle = on ? '#141414' : '#fff'; c.strokeStyle = '#6b4e00'; c.lineWidth = .7;
        pts.forEach(([x, y], m) => { if (has(m, pick) !== on) return; mid[on].push(m); c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); if (!on) c.stroke(); });
      }
      c.font = `700 ${wide ? 15 : 13}px ${getComputedStyle(root).fontFamily}`;
      const name = d.adjusters[pick].toLowerCase(), kx = wide ? R - 250 : L, ky = wide ? B - 60 : 12;
      [['#141414', `Adjusted for ${name}`], ['#fff', 'Not adjusted']].forEach(([f, t], i) => {
        const X = kx + (wide ? 0 : i * 215), Y = ky + (wide ? i * 24 : 0);
        c.fillStyle = f; c.strokeStyle = '#6b4e00'; c.lineWidth = 1; c.beginPath(); c.arc(X + 5, Y, 5, 0, 7); c.fill(); if (i) c.stroke();
        c.fillStyle = '#141414'; c.fillText(t, X + 17, Y + 5);
      });
      const md = v => median(mid[v].map(m => d.hr[m])).toFixed(2);
      $('[data-say]').textContent = `Typical hazard ratio: ${md(1)} when models adjust for ${name}, ${md(0)} when they do not.`;
      if (hot >= 0) { c.strokeStyle = '#141414'; c.lineWidth = 2.5; c.beginPath(); c.arc(...pts[hot], 8, 0, 7); c.stroke(); }
    }
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 484, k = -1;
      pts.forEach((p, m) => { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < best) { best = q; k = m; } });
      if (k === hot) return; hot = k; draw(); tip.hidden = k < 0; if (k < 0) return;
      tip.replaceChildren(el('b', `Hazard ratio ${d.hr[k].toFixed(2)}`), el('span', 'Adjusted for: ' + (d.adjusters.filter((_, j) => has(k, j)).join(', ').toLowerCase() || 'age and sex only')));
      tip.style.left = Math.max(8, Math.min(pts[k][0] + 16, r.width - 276)) + 'px'; tip.style.top = Math.max(0, pts[k][1] - 90) + 'px';
    });
    cv.addEventListener('pointerleave', () => { hot = -1; tip.hidden = true; draw(); });
    draw(); return draw;
  }

  fetch(root.dataset.voe).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
    const draw = (root.classList.contains('oa') ? plate : cloud)(d); table(d);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 80); });
    document.fonts?.ready.then(draw);
  }).catch(() => { $('[data-say]').textContent = 'The interactive figure could not load. The caption gives the main result.'; });
})();
