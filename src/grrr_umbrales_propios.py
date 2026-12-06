"""Prueba al estilo OCHA-DAP (evaluación del modelo de Google en Somalia, nov-2026): en vez de comparar gastos absolutos, cada fuente se juzga
con SUS PROPIOS umbrales (crecida de 1 en 3 y 1 en 5 años, del máximo anual) y se mide si GRRR detecta los años en que el SIH los rebasa.
Además, correlación de rangos (Spearman) diaria. Estaciones: Boca del Cerro, Salto de Agua, Macuspana, Tapijulapa, Pueblo Nuevo. Diagnóstico."""
import io, re, requests, numpy as np, pandas as pd, xarray as xr
B = 'gs://flood-forecasting/hydrologic_predictions/distributed_model_2026_11/'
op = lambda p: xr.open_zarr(B + p, storage_options={'token': 'anon'}, consolidated=None)
q = op('reanalysis/streamflow.zarr')
PT = {'BDCTB': ('Boca del Cerro', 'subhybas_7120857630'), 'SAACP': ('Salto de Agua', 'subhybas_7120856980'), 'MACTB': ('Macuspana', 'subhybas_7121208240'),
      'TAPTB': ('Tapijulapa', 'subhybas_7120857500'), 'PNVTB': ('Pueblo Nuevo', 'subhybas_7120855090')}
R = requests.Session(); R.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; R.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
def sih(c):
    t = R.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1').splitlines()
    h = next(i for i, l in enumerate(t) if re.search('fecha', l, re.I)); df = pd.read_csv(io.StringIO('\n'.join(t[h:])), skipinitialspace=True)
    fc = next(x for x in df.columns if 'fecha' in x.lower()); nc = next(x for x in df.columns if 'nivel' in x.lower())
    s = pd.Series(pd.to_numeric(df[nc], errors='coerce').values, index=pd.to_datetime(df[fc], errors='coerce')).dropna(); return s[s > 0].sort_index()
def anual(s): s = s[(s.index.month >= 6)]; g = s.groupby(s.index.year); return g.max()[g.size() >= 120]   # temporada jun-dic con datos
for c, (n, gid) in PT.items():
    o = sih(c)   # NIVEL observado (no depende de la curva)
    m = q.streamflow.sel(gauge_id=gid).to_series(); m.index = pd.to_datetime(m.index).normalize(); m = m.groupby(level=0).mean()
    j = pd.concat([o, m], axis=1, keys=['o', 'm']).dropna()
    rho = j.o.rank().corr(j.m.rank())
    ao, am = anual(j.o), anual(j.m); yrs = ao.index.intersection(am.index); ao, am = ao[yrs], am[yrs]
    print(f'\n{n}: {len(yrs)} temporadas comunes; Spearman diario nivel SIH vs gasto GRRR = {rho:.2f}; Spearman de máximos anuales = {ao.rank().corr(am.rank()):.2f}')
    for T in (3, 5):
        uo, um = ao.quantile(1 - 1 / T), am.quantile(1 - 1 / T); eo, em = ao >= uo, am >= um
        hit, miss, fa = int((eo & em).sum()), int((eo & ~em).sum()), int((~eo & em).sum())
        pod = hit / max(hit + miss, 1); far = fa / max(hit + fa, 1)
        print(f'   1 en {T} años: SIH {int(eo.sum())} años · aciertos {hit} · no detectados {miss} · falsas alarmas {fa} · POD {pod:.2f} · FAR {far:.2f}')
        print(f'      años SIH: {sorted(int(y) for y in yrs[eo])} | años GRRR: {sorted(int(y) for y in yrs[em])}')
