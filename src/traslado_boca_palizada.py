"""Tiempo de traslado OBSERVADO Boca del Cerro -> Palizada (SIH, niveles diarios) y Boca -> San Pedro/El Porvenir como control. Diagnóstico."""
import io, re, requests, pandas as pd, numpy as np
R = requests.Session(); R.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; R.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
def sih(c):
    t = R.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1').splitlines()
    h = next(i for i, l in enumerate(t) if re.search('fecha', l, re.I)); df = pd.read_csv(io.StringIO('\n'.join(t[h:])), skipinitialspace=True)
    fc = next(x for x in df.columns if 'fecha' in x.lower()); nc = next(x for x in df.columns if 'nivel' in x.lower())
    s = pd.Series(pd.to_numeric(df[nc], errors='coerce').values, index=pd.to_datetime(df[fc], errors='coerce')).dropna(); s = s[s > 0]
    return s[~s.index.duplicated()].sort_index().asfreq('D')
b = sih('BDCTB'); p = sih('PLZCA')
p = p.where((p > 0.3) & (p < 9)); b = b.where((b > 5) & (b < 30))   # Palizada trae valores de cientos de metros (no son nivel): fuera
p = p.where(p.diff().abs() < 1); b = b.where(b.diff().abs() < 3)   # saltos sueltos
db, dp = b.diff(), p.diff()
print('Correlación de los CAMBIOS diarios de nivel (Boca hoy contra Palizada k días después), 2002-2026:')
for k in range(0, 12):
    j = pd.concat([db, dp.shift(-k)], axis=1).dropna(); print(f'  k={k} d  r={j.iloc[:,0].corr(j.iloc[:,1]):.3f}  n={len(j)}')
print('Desfase entre picos anuales (Palizada - Boca, días), temporadas con datos:')
for y in range(2002, 2026):
    bb = b[f'{y}-08-01':f'{y+1}-01-31'].dropna(); pp = p[f'{y}-08-01':f'{y+1}-01-31'].dropna()
    if len(bb) > 120 and len(pp) > 120: print(f'  {y}: Boca {bb.idxmax().date()} {bb.max():.2f} m · Palizada {pp.idxmax().date()} {pp.max():.2f} m · {(pp.idxmax()-bb.idxmax()).days:+d} d')
