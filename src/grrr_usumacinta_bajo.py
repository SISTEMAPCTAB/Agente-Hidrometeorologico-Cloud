"""GRRR (Google, modelo distribuido 2026-11) en el bajo Usumacinta sin estación (6-dic-2026): ¿reproduce la atenuación Boca del Cerro ->
E. Zapata -> Jonuta (aforos del Dr. León 2016-2017: Zapata ~0.90 y Jonuta ~0.81 del gasto de Boca) y sigue a Palizada (PLZCA)? Diagnóstico."""
import io, re, json, requests, numpy as np, pandas as pd, xarray as xr
B = 'gs://flood-forecasting/hydrologic_predictions/distributed_model_2026_11/'
op = lambda p: xr.open_zarr(B + p, storage_options={'token': 'anon'}, consolidated=None)
loc = op('subhybas_outlet_locations_UNOFFICIAL.zarr'); q = op('reanalysis/streamflow.zarr')
LA, LO, ids = loc.latitude.values, loc.longitude.values, loc.gauge_id.values
km = lambda a, b, c, d: np.hypot((b - d) * 111.32 * np.cos(np.radians((a + c) / 2)), (a - c) * 110.57)
P = {'Boca del Cerro': (17.4333, -91.4833), 'E. Zapata': (17.752, -91.648), 'antes de Jonuta': (17.894, -91.898), 'Jonuta': (18.090, -92.131),
     'antes de Tres Brazos': (18.306, -92.440), 'Palizada (río)': (18.255, -92.090)}
S = {}
for n, (la, lo) in P.items():
    d = km(la, lo, LA, LO); c = [i for i in np.argsort(d)[:10] if d[i] <= 8]
    best = None
    for i in c:
        s = q.streamflow.sel(gauge_id=ids[i]).to_series(); s.index = pd.to_datetime(s.index).normalize(); s = s.groupby(level=0).mean()
        if best is None or s.mean() > best[1].mean(): best = (i, s)
    if best: S[n] = best[1]; print(f'{n:22s} {ids[best[0]]} a {d[best[0]]:.1f} km, gasto medio GRRR {best[1].mean():7.0f} m³/s')
R = requests.Session(); R.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; R.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
def sih(c):
    t = R.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1').splitlines()
    h = next(i for i, l in enumerate(t) if re.search('fecha', l, re.I)); df = pd.read_csv(io.StringIO('\n'.join(t[h:])), skipinitialspace=True)
    fc = next(x for x in df.columns if 'fecha' in x.lower()); gc = next(x for x in df.columns if 'gasto' in x.lower())
    s = pd.Series(pd.to_numeric(df[gc], errors='coerce').values, index=pd.to_datetime(df[fc], errors='coerce')).dropna(); return s[s > 0].sort_index()
O = {'Boca': sih('BDCTB'), 'Palizada': sih('PLZCA')}
b = S.get('Boca del Cerro')
print('\nCociente del gasto medio GRRR respecto a Boca (aforos: Zapata ~0.90, Jonuta ~0.81):')
for n, s in S.items(): print(f'  {n:22s} {s.mean() / b.mean():.2f}')
print('\nCorrelación y desfase (días) de cada punto GRRR contra lo OBSERVADO (1995-2025):')
for on, o in O.items():
    for n, s in S.items():
        j = pd.concat([o, s], axis=1, keys=['o', 'm']).dropna()
        if len(j) < 365: continue
        best = max(((j.o.corr(j.m.shift(-k)), k) for k in range(0, 8)), key=lambda x: x[0])
        print(f'  {on:9s} vs {n:22s} n={len(j):5d} r(0)={j.o.corr(j.m):.3f}  mejor r={best[0]:.3f} con {best[1]} d · sesgo {100*(j.m.mean()/j.o.mean()-1):+.0f} %')
print('\nObservado: Palizada / Boca (gasto medio en días comunes):', round(float(pd.concat([O["Palizada"], O["Boca"]], axis=1).dropna().pipe(lambda x: x.iloc[:, 0].mean() / x.iloc[:, 1].mean())), 2))
