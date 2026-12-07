"""Pronósticos pasados (reforecast) del modelo distribuido de Google 2026-11 en Boca del Cerro contra el gasto SIH: ¿cuánta anticipación da?
Diagnóstico (6-dic-2026)."""
import io, re, requests, numpy as np, pandas as pd, xarray as xr
B = 'gs://flood-forecasting/hydrologic_predictions/distributed_model_2026_11/'
r = xr.open_zarr(B + 'reforecast/streamflow.zarr', storage_options={'token': 'anon'}, consolidated=None)
import os
GID = os.environ.get('GID', 'subhybas_7120858060')   # V111gg-2 (7-dic-2026): punto fijo de Boca del Cerro; antes subhybas_7120857630
gdim = [d for d in r.dims if 'gauge' in d][0]
x = r[list(r.data_vars)[0]].sel({gdim: GID}).load()
R = requests.Session(); R.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; R.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
t = R.get('https://sih.conagua.gob.mx/basedatos/Hidros/BDCTB.csv', timeout=180).content.decode('latin-1').splitlines()
h = next(i for i, l in enumerate(t) if re.search('fecha', l, re.I)); df = pd.read_csv(io.StringIO('\n'.join(t[h:])), skipinitialspace=True)
fc = next(c for c in df.columns if 'fecha' in c.lower()); gc = next(c for c in df.columns if 'gasto' in c.lower())
o = pd.Series(pd.to_numeric(df[gc], errors='coerce').values, index=pd.to_datetime(df[fc], errors='coerce')).dropna(); o = o[o > 0]; o = o[~o.index.duplicated()]
# dimensiones: fecha de emisión y plazo (lead)
dims = [d for d in x.dims]; idim = next(d for d in dims if 'issue' in d or d == 'time' or 'init' in d); ldim = next(d for d in dims if d != idim)
print('dims', idim, ldim, x[ldim].values[:12])
rows = []
f0 = pd.Series(x.isel({ldim: 0}).values, index=pd.to_datetime(x[idim].values).normalize()); f0 = f0[~f0.index.duplicated()]
iss = pd.to_datetime(x[idim].values)
for j, L in enumerate(x[ldim].values):
    Ld = int(pd.to_timedelta(np.timedelta64(L, 'ns') if isinstance(L, (int, np.integer)) else L).days)
    v = pd.Series(x.isel({ldim: j}).values, index=(iss + pd.Timedelta(days=Ld)).normalize())
    v = v[~v.index.duplicated()]
    jj = pd.concat([o, v], axis=1, keys=['o', 'f']).dropna()
    if len(jj) < 200: continue
    nse = 1 - ((jj.f - jj.o) ** 2).sum() / ((jj.o - jj.o.mean()) ** 2).sum()
    # persistencia: el gasto observado el día de emisión
    p = pd.Series(o.reindex(jj.index - pd.Timedelta(days=Ld)).values, index=jj.index); pp = pd.concat([jj.o, p], axis=1).dropna()
    nsep = 1 - ((pp.iloc[:, 1] - pp.iloc[:, 0]) ** 2).sum() / ((pp.iloc[:, 0] - pp.iloc[:, 0].mean()) ** 2).sum()
    # subidas: días en que Boca sube > 1,000 m³/s respecto al día de emisión
    sube = (jj.o - p.reindex(jj.index)) > 1000; fs = (jj.f - p.reindex(jj.index)) > 500
    pod = (sube & fs).sum() / max(sube.sum(), 1); far = (~sube & fs).sum() / max(fs.sum(), 1)
    fa = p + (jj.f - pd.Series(f0.reindex(jj.index - pd.Timedelta(days=Ld)).values, index=jj.index))   # anclado: observado al emitir + cambio pronosticado
    qa = pd.concat([jj.o, fa], axis=1).dropna(); nsea = 1 - ((qa.iloc[:, 1] - qa.iloc[:, 0]) ** 2).sum() / ((qa.iloc[:, 0] - qa.iloc[:, 0].mean()) ** 2).sum()
    rows.append((Ld, round(nsea, 3), len(jj), round(jj.o.corr(jj.f), 3), round(nse, 3), round(nsep, 3), round(100 * (jj.f.mean() / jj.o.mean() - 1), 1), int(sube.sum()), round(pod, 2), round(far, 2)))
print('\nplazo_d NSE_anclado  n  r  NSE  NSE_persistencia  sesgo_%  subidas>1000  POD  FAR')
for z in rows: print(*z)
