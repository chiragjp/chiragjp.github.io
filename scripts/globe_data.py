"""Data for the exposome globe: NHANES 2011-2018, adults aged 20 and over.
Writes, for six age and sex groups, survey-weighted percentiles of each measure, and how the measures go together.
A page can then draw a person from these summaries. No participant's record is written."""
import sqlite3,urllib.parse,sys,json,numpy as np,collections
n=sqlite3.connect('file:'+urllib.parse.quote(sys.argv[1])+'?mode=ro&immutable=1',uri=True); q=n.execute
YEARS='GHIJ'; P=[1,2.5,5,10,20,30,40,50,60,70,80,90,95,97.5,99]
# group, short name, full name, variables (first found per cycle), where, unit, what it is, digits
V=[('Metals','Lead','Lead',['LBXBPB'],'blood','µg/dL','A metal. Old paint and lead pipes are known sources.'),
('Metals','Cadmium','Cadmium',['LBXBCD'],'blood','µg/L','A metal found in tobacco smoke and some foods.'),
('Metals','Mercury','Mercury, total',['LBXTHG'],'blood','µg/L','A metal. In most people it comes mainly from eating fish.'),
('Metals','Arsenic','Arsenic, total',['URXUAS'],'urine','µg/g','An element found in seafood, rice and some drinking water.'),
('Smoke and fuel','Cotinine','Cotinine',['LBXCOT'],'blood','ng/mL','What the body makes from nicotine. It shows smoking or being near smoke.'),
('Smoke and fuel','Benzene','Benzene',['LBXVBZ'],'blood','ng/mL','A chemical in fuel and tobacco smoke.'),
('Smoke and fuel','Xylene','m- and p-Xylene',['LBXVXY'],'blood','ng/mL','A chemical in fuel, paint and tobacco smoke.'),
('Smoke and fuel','Acrylamide','AAMA, from acrylamide',['URXAAM'],'urine','µg/g','What the body makes from acrylamide, found in smoke and in starchy foods cooked at high heat.'),
('Smoke and fuel','Pyrene','1-Hydroxypyrene, from pyrene',['URXP10'],'urine','ng/g','What the body makes from pyrene, which forms when fuel, tobacco or food burns.'),
('Smoke and fuel','Naphthalene','2-Naphthol, from naphthalene',['URXP02'],'urine','ng/g','What the body makes from naphthalene, found in smoke, fuel and some mothballs.'),
('Plastics and products','DBP','Mono-n-butyl phthalate, from DBP',['URXMBP'],'urine','µg/g','What the body makes from a phthalate used in some plastics and cosmetics.'),
('Plastics and products','DEP','Monoethyl phthalate, from DEP',['URXMEP'],'urine','µg/g','What the body makes from a phthalate used in some fragrances.'),
('Plastics and products','BBzP','Monobenzyl phthalate, from BBzP',['URXMZP'],'urine','µg/g','What the body makes from a phthalate used in some vinyl flooring.'),
('Plastics and products','DEHP','MEHHP, from DEHP',['URXMHH'],'urine','µg/g','What the body makes from a phthalate that softens plastic.'),
('Plastics and products','BPA','Bisphenol A',['URXBPH'],'urine','µg/g','A chemical used in some hard plastics and can linings.'),
('Plastics and products','BPS','Bisphenol S',['URXBPS'],'urine','µg/g','A chemical used in place of BPA, for example in some receipts.'),
('Plastics and products','Paraben','Methylparaben',['URXMPB'],'urine','µg/g','A preservative used in some cosmetics and foods.'),
('Plastics and products','Triclosan','Triclosan',['URXTRS'],'urine','µg/g','An antibacterial used in some soaps and toothpastes.'),
('Plastics and products','Oxybenzone','Benzophenone-3',['URXBP3'],'urine','µg/g','A sunscreen ingredient, also called oxybenzone.'),
('Forever chemicals','PFOS','n-PFOS',['LBXNFOS'],'blood','ng/mL','A “forever chemical” once used in stain repellents and firefighting foam.'),
('Forever chemicals','PFOA','n-PFOA',['LBXNFOA'],'blood','ng/mL','A “forever chemical” once used to make nonstick coatings.'),
('Forever chemicals','PFHxS','PFHxS',['LBXPFHS'],'blood','ng/mL','A “forever chemical” used in firefighting foam and stain repellents.'),
('Forever chemicals','PFNA','PFNA',['LBXPFNA'],'blood','ng/mL','A “forever chemical” used to make some coatings.'),
('Pesticides','2,5-DCP','2,5-Dichlorophenol',['URX14D'],'urine','µg/g','What the body makes from a chemical in some mothballs and room deodorizers.'),
('Pesticides','Pyrethroids','3-PBA, from pyrethroids',['URXOPM'],'urine','µg/g','What the body makes from several common insecticides.'),
('Nutrients in blood','Vitamin D','25-Hydroxyvitamin D',['LBXVIDMS'],'blood','nmol/L','A vitamin from sunlight, food and supplements.'),
('Nutrients in blood','Folate','Folate in red blood cells',['LBDRFO'],'blood','ng/mL','A B vitamin from food, fortified grain and supplements.'),
('Nutrients in blood','Vitamin C','Vitamin C',['LBXVIC'],'blood','mg/dL','A vitamin from fruit, vegetables and supplements.'),
('Nutrients in blood','β-Carotene','trans-β-Carotene',['LBXBEC'],'blood','µg/dL','A pigment from orange and green vegetables.'),
('Nutrients in blood','Selenium','Selenium',['LBXBSE'],'blood','µg/L','A mineral the body needs, found in grains, meat and fish.'),
('Diet','Fiber','Fiber',['DR1TFIBE'],'interview','g','How much was eaten in one day.'),
('Diet','Sodium','Sodium',['DR1TSODI'],'interview','mg','How much was eaten in one day.'),
('Diet','Sugars','Sugars, total',['DR1TSUGR'],'interview','g','How much was eaten in one day.'),
('Diet','Saturated fat','Saturated fat',['DR1TSFAT'],'interview','g','How much was eaten in one day.'),
('Diet','Caffeine','Caffeine',['DR1TCAFF'],'interview','mg','How much was taken in one day.'),
('Clinical','BMI','Body mass index',['BMXBMI'],'exam','kg/m²','Weight relative to height.'),
('Clinical','Blood pressure','Systolic blood pressure',['BPXSY1'],'exam','mm Hg','The first of several readings.'),
('Clinical','HDL cholesterol','HDL cholesterol',['LBDHDD'],'blood','mg/dL','Often called good cholesterol.'),
('Clinical','Cholesterol','Total cholesterol',['LBXTC'],'blood','mg/dL','All the cholesterol in the blood.'),
('Clinical','Triglycerides','Triglycerides',['LBXTR'],'blood','mg/dL','A blood fat, measured after fasting.'),
('Clinical','HbA1c','Hemoglobin A1c',['LBXGH'],'blood','%','Average blood sugar over about three months.'),
('Clinical','CRP','C-reactive protein',['LBXHSCRP'],'blood','mg/L','A marker of inflammation.'),
('Clinical','Uric acid','Uric acid',['LBXSUA'],'blood','mg/dL','A waste product cleared by the kidneys.')]
T=[r[0] for r in q("select name from sqlite_master where type='table'")]; C={t:[x[1] for x in q(f'pragma table_info("{t}")')] for t in T if t[-2:] in['_'+y for y in YEARS]}
D={}
for y in YEARS:
    for s,a,g,w in q(f'select SEQN,RIDAGEYR,RIAGENDR,WTMEC2YR from DEMO_{y}'):
        if a is not None and a>=20 and w: D[int(s)]=((0 if a<40 else 1 if a<60 else 2)+3*(int(g)-1),w)
cr={}
for y in YEARS:
    t=next(t for t in C if t.startswith('ALB_CR_') and t.endswith(y))
    for s,v in q(f'select SEQN,URXUCR from "{t}"'):
        if v: cr[int(s)]=v
print('adults',len(D),'creatinine',len(cr)); ids=sorted(D); at={s:i for i,s in enumerate(ids)}; grp=np.array([D[s][0] for s in ids]); N=len(ids)
X=np.full((len(V),N),np.nan); W=np.zeros((len(V),N)); L=np.zeros((len(V),N),bool); meta=[]
for j,v in enumerate(V):
    used=[]
    for var in v[3]:
        for t,cs in C.items():
            if var not in cs or (t[:-2] in('UHMS','UMS','UASS','UTASS','PAHS','UVOCS','VOCWBS','PERNTS')): continue
            i=cs.index(var); fl=next((c for c in cs[i+1:i+4] if (c.endswith('LC') or c.endswith('L') or c=='LBDBPBLC') and c[:3] in('LBD','URD')),None) if v[4] in('blood','urine') and v[0]!='Clinical' else None
            wt=next((c for c in cs if c.startswith('WTS') or c=='WTDRD1' or c=='WTFOLAB'),None)
            for r in q(f'select SEQN,"{var}",{fl or "NULL"},{wt or "NULL"} from "{t}"'):
                s=int(r[0])
                if s not in at or r[1] is None: continue
                x=float(r[1]); 
                if v[4]=='urine':
                    if s not in cr: continue
                    x=x*100/cr[s]
                k=at[s]; w=float(r[3]) if wt and r[3] else (0 if wt else D[s][1])
                if w<=0: continue
                X[j,k]=x; W[j,k]=w; L[j,k]=(r[2]==1)
            used.append((t,fl,wt))
    print(v[1],int(np.isfinite(X[j]).sum()),'low',round(100*L[j].sum()/np.isfinite(X[j]).sum(),1),[u for u in used][:4],q('select distinct "Variable.Description" from e_v where 1=0').fetchall() if 0 else '')
    yy=''.join(sorted({u[0][-1] for u in used})); meta.append(yy)
Z=np.full_like(X,np.nan); Q=[]
from math import sqrt
def ppf(p):  # inverse normal, Acklam
    a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239];b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572];c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783];d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416]
    p=np.clip(p,1e-6,1-1e-6); lo=p<.02425; hi=p>1-.02425; r=np.empty_like(p)
    u=np.sqrt(-2*np.log(np.where(lo,p,1-p))); t=(((((c[0]*u+c[1])*u+c[2])*u+c[3])*u+c[4])*u+c[5])/((((d[0]*u+d[1])*u+d[2])*u+d[3])*u+1)
    h=p-.5; s=h*h; m=(((((a[0]*s+a[1])*s+a[2])*s+a[3])*s+a[4])*s+a[5])*h/(((((b[0]*s+b[1])*s+b[2])*s+b[3])*s+b[4])*s+1)
    r=np.where(lo,t,np.where(hi,-t,m)); return r
for j in range(len(V)):
    row=[]
    for g in range(6):
        k=np.where(np.isfinite(X[j])&(grp==g))[0]; o=k[np.argsort(X[j,k],kind='stable')]; w=W[j,o]; c=(np.cumsum(w)-w/2)/w.sum()
        x=X[j,o]; low=(W[j,k]*L[j,k]).sum()/w.sum()
        row.append([[float('%.3g'%v) for v in np.interp(np.array(P)/100,c,x)],round(float(low),3),len(k)])
        u,inv=np.unique(x,return_inverse=True); m=np.array([c[inv==i].mean() for i in range(len(u))]) if len(u)<len(x) else c
        Z[j,o]=ppf(m[inv] if len(u)<len(x) else c)
    Q.append(row)
M=len(V); R=np.eye(M); K=np.zeros((M,M),int)
for i in range(M):
    for j in range(i):
        k=np.isfinite(Z[i])&np.isfinite(Z[j]); K[i,j]=K[j,i]=k.sum()
        if k.sum()>=500: w=np.sqrt(W[i,k]*W[j,k]); a,b=Z[i,k],Z[j,k]; a=a-np.average(a,weights=w); b=b-np.average(b,weights=w); R[i,j]=R[j,i]=(w*a*b).sum()/sqrt((w*a*a).sum()*(w*b*b).sum())
miss=int((K[np.tril_indices(M,-1)]<500).sum()); print('pairs',M*(M-1)//2,'not measured in the same people',miss,'min group n',min(r[2] for q_ in Q for r in q_))
S=R.copy()
for _ in range(200):
    e,U=np.linalg.eigh(S); S=(U*np.clip(e,.01,None))@U.T; np.fill_diagonal(S,1)
e,U=np.linalg.eigh(S); S=(U*np.clip(e,.005,None))@U.T; d_=np.sqrt(np.diag(S)); S/=np.outer(d_,d_); print('largest change to any measured correlation',np.abs((S-R)[K>=500]).max())
Lc=np.linalg.cholesky(S)
E=[[i,j,round(float(R[i,j]),2)] for i in range(M) for j in range(i) if K[i,j]>=500 and abs(R[i,j])>=.3]
print(len(E),'links'); print(sorted([(r,V[i][1],V[j][1]) for i,j,r in E],reverse=True)[:12]); print([(r,V[i][1],V[j][1]) for i,j,r in E if r<0 or 'Clinical' in(V[i][0],V[j][0])])
json.dump({'p':P,'vars':[[v[0],v[1],v[2],v[4],v[5],v[6],v[3][0],m] for v,m in zip(V,meta)],'q':Q,'links':E,'chol':[[round(float(x),3) for x in Lc[i,:i+1]] for i in range(M)]},open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
