// Front page: shows one figure per visit. Each visitor sees them all, in random order, before any repeats.
// ?figure=meta opens one directly. Figures load their data only when shown.
(function () {
  var box = document.querySelector('.views'), views = [].slice.call(box.querySelectorAll('[data-view]')), names = views.map(function (v) { return v.dataset.view; }), now, KEY = 'front-seen';
  var once = function (f) { var p; return function () { return p || (p = f()); }; };
  function seen() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } } // Private windows may block storage. The pick is then just random.
  function next() {
    var s = seen().filter(function (n) { return names.indexOf(n) >= 0; }), last = now || s[s.length - 1]; if (s.length >= names.length) s = [];
    var left = names.filter(function (n) { return s.indexOf(n) < 0 && n !== last; }), n = left[Math.floor(Math.random() * left.length)];
    try { localStorage.setItem(KEY, JSON.stringify(s.concat(n))); } catch (e) {}
    return n;
  }
  function show(n) { now = n; views.forEach(function (v) { v.hidden = v.dataset.view !== n; }); box.dispatchEvent(new CustomEvent('view', { detail: n })); if (n === 'meta') meta().then(function (f) { f(); }); }

  // 8,192 ways to adjust one association (data/voe-cadmium.json). Model m includes adjuster j when bit j of m is set.
  var meta = once(async function () {
    var v = box.querySelector('[data-view=meta]'), cv = v.querySelector('canvas'), d; try { d = await (await fetch('data/voe-cadmium.json')).json(); } catch (e) { v.querySelector('[data-say]').textContent = 'The figure could not load.'; return function () {}; }
    var N = d.hr.length, order = d.hr.map(function (_, i) { return i; }).sort(function (a, b) { return d.hr[a] - d.hr[b]; }), rank = [], model = 0, SMOKE = d.adjusters.findIndex(function (a) { return /smok/i.test(a); }); order.forEach(function (m, i) { rank[m] = i; });
    d.adjusters.forEach(function (n, j) { var l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; l.append(i, n); i.addEventListener('change', function () { model ^= 1 << j; draw(); }); v.querySelector('.ticks').append(l); });
    function draw() {
      var r = cv.getBoundingClientRect(), D = devicePixelRatio || 1, w = r.width, h = r.height; if (!w) return; cv.width = w * D; cv.height = h * D;
      var c = cv.getContext('2d'); c.scale(D, D); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.font = '13px ' + getComputedStyle(box).fontFamily; // White paint keeps labels readable if a browser darkens the page.
      var L = 34, px = function (k) { return L + 6 + k / (N - 1) * (w - L - 16); }, py = function (y) { return 14 + (1.8 - y) / .8 * (h - 28); };
      [1, 1.2, 1.4, 1.6, 1.8].forEach(function (y) { c.strokeStyle = y === 1 ? '#141414' : '#dcdcdc'; c.beginPath(); c.moveTo(L, py(y)); c.lineTo(w, py(y)); c.stroke(); c.fillStyle = '#333'; c.textAlign = 'right'; c.fillText(y.toFixed(1), L - 8, py(y) + 4); });
      c.textAlign = 'left'; c.fillText('No association', L + 6, py(1) - 7);
      [0, 1].forEach(function (on) { c.fillStyle = on ? '#1d5a96' : '#9a9a9a'; order.forEach(function (m, k) { if ((m >> SMOKE & 1) === on) c.fillRect(px(k) - .8, py(d.hr[m]) - (on ? 7 : 1), 1.6, on ? 7 : 8); }); });
      var X = px(rank[model]), Y = py(d.hr[model]); c.strokeStyle = '#c98314'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, py(1)); c.stroke(); c.fillStyle = '#c98314'; c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.stroke();
      var n = d.adjusters.filter(function (_, j) { return model >> j & 1; }).length;
      v.querySelector('[data-hr]').textContent = d.hr[model].toFixed(2); v.querySelector('[data-say]').textContent = 'is the hazard ratio when you adjust for ' + (n === 0 ? 'none' : n === 13 ? 'all' : n) + ' of 13 factors. Above 1 means a higher rate of death.';
    }
    var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 80); }); if (document.fonts) document.fonts.ready.then(draw);
    return draw;
  });

  var ask = new URLSearchParams(location.search).get('figure'); show(names.indexOf(ask) >= 0 ? ask : next());
  var b = document.querySelector('[data-another]'); b.hidden = false;
  b.addEventListener('click', function () { show(next()); document.querySelector('.told').textContent = box.querySelector('[data-view]:not([hidden]) h2').textContent; });
})();
