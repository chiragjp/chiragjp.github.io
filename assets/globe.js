// Front page: one simulated person's exposures and clinical measures around a circle.
// data/globe.json holds group percentiles and how the measures go together (scripts/globe_data.py). The person is drawn here, in the browser.
(function () { var started, box = document.querySelector('.views'); box.addEventListener('view', function (e) { if (e.detail === 'globe' && !started) { started = true; globe(); } });
async function globe() {
  var box = document.querySelector('.globe'), $ = function (s) { return document.querySelector(s); }, svg = $('.globe svg'), NS = 'http://www.w3.org/2000/svg';
  var D; try { D = await (await fetch('data/globe.json')).json(); } catch (e) { $('.about').textContent = 'The figure could not load.'; return; }
  var V = D.vars, n = V.length, person = [], pick = 1, sex = 1, age = 1, ages = ['20 to 39', '40 to 59', '60 and over'], who = ['men', 'women'];
  var el = function (t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
  var normal = function () { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); };
  var below = function (z) { var t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return 100 * (z > 0 ? 1 - p : p); };
  // Draw values that go together the way they do in the survey, then read each off its group's percentiles.
  function sample() {
    var e = V.map(normal), g = age + 3 * sex;
    person = V.map(function (v, i) {
      var z = 0; for (var j = 0; j <= i; j++) z += D.chol[i][j] * e[j];
      var p = Math.min(99, Math.max(1, below(z))), q = D.q[i][g], k = 1; while (D.p[k] < p) k++;
      var f = (p - D.p[k - 1]) / (D.p[k] - D.p[k - 1]);
      return { pct: p, low: p <= q[1] * 100, share: Math.round(q[1] * 100), value: q[0][k - 1] + f * (q[0][k] - q[0][k - 1]) };
    });
  }
  // Positions: groups in order, with a gap between them.
  var at = [], gap = 1.1, groups = [], turn = 0; V.forEach(function (v, i) { if (i && v[0] !== V[i - 1][0]) turn += gap; at.push(turn++); if (!i || v[0] !== V[i - 1][0]) groups.push([v[0], i, i]); groups[groups.length - 1][2] = i; }); turn += gap - 1 + 1;
  var angle = function (i) { return (at[i] + .5) / turn * 2 * Math.PI - Math.PI / 2; }, C = 330, xy = function (a, r) { return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
  var small, lines = [], marks = [], names = [];
  function build() {
    small = matchMedia('(max-width: 700px)').matches; svg.replaceChildren(); lines = []; marks = []; names = [];
    var rad = small ? 262 : 214; svg.setAttribute('viewBox', small ? '0 8 660 644' : '0 22 660 612');
    D.links.forEach(function (l) { var a = xy(angle(l[0]), rad - 12), b = xy(angle(l[1]), rad - 12), m = [C + ((a[0] + b[0]) / 2 - C) * .62, C + ((a[1] + b[1]) / 2 - C) * .62]; lines.push(el('path', { d: 'M' + a + ' Q' + m + ' ' + b, class: 'link' + (l[2] < 0 ? ' down' : '') }, svg)); });
    V.forEach(function (v, i) {
      var a = angle(i), p = xy(a, rad), g = el('g', { class: 'node' + (v[0] === 'Clinical' ? ' clin' : '') }, svg); g.dataset.i = i;
      el('circle', { cx: p[0], cy: p[1], r: small ? 21 : 15, class: 'hit' }, g); marks.push(el('circle', { cx: p[0], cy: p[1], class: 'dot' }, g));
      if (!small) { var t = xy(a, rad + 19), flip = Math.cos(a) < 0, d = a * 180 / Math.PI + (flip ? 180 : 0), s = el('text', { transform: 'translate(' + t + ') rotate(' + d + ')', 'text-anchor': flip ? 'end' : 'start', dy: '.34em' }, g); s.textContent = v[1]; names.push(s); }
      g.addEventListener('click', function () { choose(i); });
    });
    if (small) groups.forEach(function (g) {
      var a = (angle(g[1]) + angle(g[2])) / 2, p = xy(a, rad + 30), flip = Math.sin(a) > 0, d = a * 180 / Math.PI + (flip ? -90 : 90), t = el('text', { transform: 'translate(' + p + ') rotate(' + d + ')', 'text-anchor': 'middle', dy: '.34em', class: 'grp' }, svg); t.textContent = { 'Plastics and products': 'Plastics, products', 'Forever chemicals': 'PFAS', 'Nutrients in blood': 'Nutrients', 'Smoke and fuel': 'Smoke, fuel' }[g[0]] || g[0];
    });
  }
  var say = function (v) { return v >= 100 ? Math.round(v).toLocaleString('en-US') : String(+v.toPrecision(2)); };
  function draw() {
    person.forEach(function (p, i) { marks[i].setAttribute('r', (small ? 1.45 : 1) * (p.low ? 3 : 3.5 + p.pct / 100 * 7)); marks[i].classList.toggle('high', p.pct >= 75 && !p.low); });
    svg.querySelectorAll('.node').forEach(function (g) { g.classList.toggle('on', +g.dataset.i === pick); });
    var near = []; D.links.forEach(function (l, k) { var on = l[0] === pick || l[1] === pick; lines[k].classList.toggle('on', on); if (on) near.push([l[0] === pick ? l[1] : l[0], l[2]]); });
    svg.querySelectorAll('.node').forEach(function (g) { g.classList.toggle('near', near.some(function (x) { return x[0] === +g.dataset.i; })); });
    var v = V[pick], p = person[pick], unit = { 'µg/g': 'µg per gram of creatinine', 'ng/g': 'ng per gram of creatinine' }[v[4]] || v[4], grp = who[sex] + ' aged ' + ages[age];
    $('.about h3').textContent = v[2]; $('.about .val').textContent = p.low ? 'Too low to measure' : say(p.value) + (unit === '%' ? '%' : ' ' + unit);
    $('.about .pct').textContent = p.low ? 'About ' + p.share + '% of ' + grp + ' are below what the lab can measure.' : 'Higher than about ' + Math.round(p.pct) + '% of ' + grp + '.';
    $('.about .what').textContent = v[5]; var how = { blood: 'Measured in blood', urine: 'Measured in urine. Creatinine allows for how diluted the urine is', interview: 'From an interview about one day’s food and drink', exam: 'Measured at an exam' }[v[3]];
    $('.about .how').textContent = how + '. Survey code ' + v[6] + '.';
    var list = function (s) { return near.filter(function (x) { return x[1] * s > 0; }).sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }).map(function (x) { return V[x[0]][1]; }).join(', '); }, up = list(1), down = list(-1);
    $('.about .with').textContent = (up ? 'Tends to go up with: ' + up + '. ' : '') + (down ? 'Tends to go down with more: ' + down + '.' : '') || 'No strong link to the others shown here.';
    $('#gl-pick').value = pick; $('.who').textContent = 'A simulated ' + (sex ? 'woman' : 'man') + ', aged ' + ages[age];
  }
  function choose(i) { pick = (i + n) % n; draw(); }
  var sel = $('#gl-pick'); groups.forEach(function (g) { var o = document.createElement('optgroup'); o.label = g[0]; for (var i = g[1]; i <= g[2]; i++) o.append(new Option(V[i][1], i)); sel.append(o); });
  sel.addEventListener('change', function () { choose(+sel.value); }); $('[data-next]').addEventListener('click', function () { choose(pick + 1); });
  $('[data-again]').addEventListener('click', function () { sample(); draw(); });
  document.querySelectorAll('[data-sex],[data-age]').forEach(function (b) { b.addEventListener('click', function () { var k = b.dataset.sex != null ? 'sex' : 'age'; if (k === 'sex') sex = +b.dataset.sex; else age = +b.dataset.age; press(); sample(); draw(); }); });
  function press() { document.querySelectorAll('[data-sex],[data-age]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.sex != null ? +b.dataset.sex === sex : +b.dataset.age === age); }); }
  build(); press(); sample(); draw(); box.classList.add('ready'); matchMedia('(max-width: 700px)').addEventListener('change', function () { build(); draw(); });
  window.GLOBE = { sample: sample, get person() { return person; }, D: D };
} })();
