"""Build data/atlas.json from ExposomeQL EP-WAS catalog exports (epwas_search, model 6, one file per phenotype).
Usage: python3 scripts/atlas_figure.py out.json export1.json [export2.json ...]
Keeps exposures measured in at least two NHANES waves. Summary statistics only."""
import json, re, sys

NAMES = {'LBXTR': 'Triglycerides', 'BMXBMI': 'Body mass index', 'LBXGH': 'Glycated hemoglobin', 'SPXNFEV1': 'Lung function (FEV1)'}
FAMILIES = [  # first match wins
    ('Fatty acids in blood', r'(decenoic|decadienoic).*umol'),
    ('Tobacco and combustion', r'cotin|nnal|anabasine|anatabine|smoked|fluorene|pyrene|phenanthr|hydroxynaphth|aminonaphth|toluidine|aminobiphenyl|acrylamide|^benzene|blood furan|dimethylfuran|ethylbenzene|styrene|xylene|toluene'),
    ('Persistent pollutants', r'pcb|dioxin|dibenzofuran|chlordane|nonachlor|dieldrin|heptachlor|ddt|dde|chloro-cyclohexane|hexachlorobenzene|chlorobiphenyl|mirex|aldrin|perfluoro|pefluoro|perfluro|\bpf|\bbde|\bpbb'),
    ('Vitamins and carotenoids in blood', r'vitamin|carot|lycopene|lutein|cryptoxanthin|tocopherol|retinyl|retinol|folate|pyridox'),
    ('Metals', r'\blead\b|cadmium|mercury|arsen|arsin|arson|cesium|cobalt|barium|antimony|thallium|tungsten|uranium|molybdenum|manganese|selenium|\btin\b|strontium|beryllium|platinum'),
    ('Plastics and personal care', r'phthal|bisphenol|paraben|triclosan|benzophenone'),
]
DIET, MOVE = 'Diet and supplements', 'Physical activity'
def family(code, desc):
    if re.match(r'D[RS]\d|DSQ|DBQ', code) or re.search(r'\((mg|mcg|gm|kcal)\)', desc): return DIET
    if re.match(r'PAQ|PA_|walk', code): return MOVE
    for n, p in FAMILIES:
        if re.search(p, desc, re.I): return n
    return 'Other'
def label(r):
    d = r['exposure_description'].strip()
    return {'PAQ_total_met': 'Total physical activity'}.get(r['exposure'], r['exposure'].replace('PAQ_', 'Activity: ').replace('_', ' ') if d == 'Unknown' else re.sub(r'\s*\((ug|ng|pg|fg|mg|umol|nmol|pmol|gm|mcg)[^)]*\)\.?|\s+result$|\s*umol/L$', '', d, flags=re.I))

out = {'families': [n for n, _ in FAMILIES] + [DIET, MOVE, 'Other'], 'phenotypes': []}
for f in sys.argv[2:]:
    d = json.load(open(f)); code = d['query']['phenotype']
    pts = [[out['families'].index(family(r['exposure'], r['exposure_description'])), round(r['estimate'], 3),
            float('%.1e' % r['p_value']), r['n_studies'], label(r)]
           for r in d['results'] if r['n_studies'] >= 2]
    floor = min(abs(r['estimate']) for r in d['results']) if d['n_results'] == 500 else 0
    out['phenotypes'].append({'code': code, 'name': NAMES[code], 'floor': round(floor, 3), 'points': pts})
out['phenotypes'].sort(key=lambda p: list(NAMES).index(p['code']))
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
