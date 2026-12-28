// Splash figure. Each row draws 100 lines, so one line is 1% of what the study tested.
(function () {
  var N = 100, rows = [].slice.call(document.querySelectorAll('.sp li[data-n]'));
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Fixed seed, so the picture is the same on every visit. Only the vertical order of the lines is arbitrary.
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var data = rows.map(function (li, k) {
    var n = li.dataset.n.split(',').map(Number), r = rng(97 + k * 131), order = [], i, j, t;
    for (i = 0; i < N; i++) order.push(i);
    for (i = N - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = order[i]; order[i] = order[j]; order[j] = t; }
    var keep = Math.round(n[n.length - 1] / n[0] * N), mid = n.length > 2 ? Math.round(n[1] / n[0] * N) : keep;
    var left = order.slice(0, keep).sort(function (a, b) { return a - b; }), lines = [];
    left.forEach(function (y, q) { lines.push({ y: y, end: 1, to: q - (keep - 1) / 2 }); });
    order.slice(keep).forEach(function (y, q) {
      lines.push({ y: y, end: (q < mid - keep ? 0.76 : 0.38) + (r() - 0.5) * 0.13 });
    });
    return { c: li.querySelector('canvas'), lines: lines };
  });
  function draw(d, p) {
    var c = d.c, w = c.clientWidth, h = c.clientHeight, s = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * s) || c.height !== Math.round(h * s)) { c.width = Math.round(w * s); c.height = Math.round(h * s); }
    var g = c.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w * p, h); g.clip();
    function y0(l) { return (l.y + 0.25) / N * h; }
    g.strokeStyle = '#8f8f8f'; g.lineWidth = 0.5; g.beginPath();
    d.lines.forEach(function (l) { if (l.end < 1) { var y = y0(l), e = l.end * w; g.moveTo(0, y); g.lineTo(e, y); } });
    g.stroke();
    g.strokeStyle = '#1d5a96'; g.lineWidth = 1.2; g.beginPath();
    d.lines.forEach(function (l) {
      if (l.end < 1) return;
      var a = y0(l), b = h / 2 + l.to * h / N;
      g.moveTo(0, a); g.lineTo(w * 0.3, a); g.bezierCurveTo(w * 0.66, a, w * 0.62, b, w * 0.94, b); g.lineTo(w, b);
    });
    g.stroke(); g.restore();
  }
  function all(p) { data.forEach(function (d) { draw(d, p); }); }
  var t0, done = still;
  function step(t) { t0 = t0 || t; var p = Math.min((t - t0) / 2400, 1); all(1 - Math.pow(1 - p, 2)); if (p < 1) requestAnimationFrame(step); else done = true; }
  if (still) all(1); else requestAnimationFrame(step);
  addEventListener('resize', function () { if (done) all(1); });
})();
