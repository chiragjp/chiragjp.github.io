"""Draw the age figure in stories/microbiome.qmd: how common 93 genera are across 11 age groups.

Input: genus_cluster_assignments.csv from the paper's public code (MIT license),
https://github.com/terry-b-cho/OralMicroNHANES/tree/main/results/analyses_results/5_age_analyses_out
Values are z-scores of mean relative abundance, one row per genus. Prints HTML to paste into the story.
Usage: python3 scripts/oral_age_figure.py genus_cluster_assignments.csv
"""
import collections
import csv
import sys

AGES = ['14-19', '20-24', '25-29', '30-34', '35-39', '40-44', '45-49', '50-54', '55-59', '60-64', '65-69']
W, H, TOP, LIM = 200, 96, 4, 3.05  # LIM: every value falls inside +/- 3.05

groups = collections.defaultdict(list)
for row in csv.DictReader(open(sys.argv[1])):
    groups[row['cluster']].append([float(row[a]) for a in AGES])

x = lambda i: 4 + i * (W - 8) / (len(AGES) - 1)
y = lambda v: TOP + (LIM - v) / (2 * LIM) * (H - 2 * TOP)
line = lambda vs: ' '.join(f'{x(i):.1f},{y(v):.1f}' for i, v in enumerate(vs))
dash = lambda a: a.replace('-', '–')

panels = []
for name, rows in groups.items():
    mean = [sum(r[i] for r in rows) / len(rows) for i in range(len(AGES))]
    panels.append((mean.index(max(mean)), name, rows, mean))
panels.sort(key=lambda p: (p[0], p[1]))

print('<div class="ages">')
for peak, name, rows, mean in panels:
    print(f'<div><p><b>{dash(AGES[peak])}</b> {len(rows)} groups</p><svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true">'
          f'<line x1="0" x2="{W}" y1="{y(0):.1f}" y2="{y(0):.1f}"/>'
          + ''.join(f'<polyline points="{line(r)}"/>' for r in rows)
          + f'<polyline class="m" points="{line(mean)}"/><path class="k" d="M{x(peak):.1f} {y(mean[peak]):.1f}h.01"/></svg></div>')
print('</div>\n<div class="age-ends" aria-hidden="true">' + '<p><span>14</span><span>69</span></p>' * 3 + '</div>')
print('<details><summary>View the averages as a table</summary><div class="wide"><table><thead><tr><th>Peak age</th><th>Groups</th>'
      + ''.join(f'<th>{dash(a)}</th>' for a in AGES) + '</tr></thead><tbody>')
for peak, name, rows, mean in panels:
    print(f'<tr><td>{dash(AGES[peak])}</td><td>{len(rows)}</td>' + ''.join(f'<td>{m:.1f}</td>'.replace('-', '−') for m in mean) + '</tr>')
print('</tbody></table></div></details>')
