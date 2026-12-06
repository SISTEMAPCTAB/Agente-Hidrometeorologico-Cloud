"""GRRR (Google Runoff Reanalysis, modelo distribuido 2026-11, CC BY 4.0) contra el gasto diario del SIH-CONAGUA (6-dic-2026).
Sólo diagnóstico para el Modelo Hidrológico AMH-TAB: no publica nada en el portal. Salida: grrr_resultados/ (artefacto del workflow)."""
import io, json, math, re, sys, urllib.request
import numpy as np, pandas as pd, xarray as xr, gcsfs
B = 'flood-forecasting/hydrologic_predictions/distributed_model_2026_11/'
EST = {'BDCTB': ('Boca del Cerro', 17.4333, -91.4833), 'PNVTB': ('Pueblo Nuevo', 17.8542, -92.8792), 'TAPTB': ('Tapijulapa', 17.4569, -92.7786),
       'OXOTB': ('Oxolotán', 17.3806, -92.75), 'TEATB': ('Teapa', 17.5667, -92.9667), 'PUYTB': ('Puyacatengo', 17.5667, -92.9375),
       'PICCP': ('San Joaquín', 17.5119, -93.1139), 'SAACP': ('Salto de Agua', 17.5667, -92.35), 'MACTB': ('Macuspana', 17.7667, -92.6),
       'GABTB': ('Gaviotas', 17.9667, -92.9167), 'SAMTB': ('Samaria', 17.9969, -93.2756), 'GONTB': ('González', 17.975, -93.0)}
fs = gcsfs.GCSFileSystem(token='anon')
def abrir(p):
    return xr.open_zarr('gs://' + B + p, storage_options={'token': 'anon'}, consolidated=None)
loc = abrir('subhybas_outlet_locations_UNOFFICIAL.zarr'); print(loc)
q = abrir('reanalysis/streamflow.zarr'); print(q)
lat = next(v for v in list(loc.data_vars) + list(loc.coords) if 'lat' in v.lower()); lon = next(v for v in list(loc.data_vars) + list(loc.coords) if 'lon' in v.lower())
LA, LO = loc[lat].values.astype(float), loc[lon].values.astype(float)
dimg = loc[lat].dims[0]; ids = loc[dimg].values
dq = [d for d in q.dims if d != 'time' and 'time' not in d.lower()][0]; tdim = [d for d in q.dims if 'time' in d.lower()][0]
var = list(q.data_vars)[0]; print('variable', var, 'dims', q[var].dims)
def km(a, b, c, d): return np.hypot((b - d) * 111.32 * np.cos(np.radians((a + c) / 2)), (a - c) * 110.57)
def sih(c):
    import requests
    S = requests.Session(); S.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'
    S.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
    t = S.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1')
    if c == 'BDCTB': print(t[:600])
    L = t.splitlines(); h = next(i for i, l in enumerate(L) if re.search(r'fecha', l, re.I))
    df = pd.read_csv(io.StringIO('\n'.join(L[h:])), skipinitialspace=True)
    fc = next(c for c in df.columns if 'fecha' in c.lower()); gc = next((c for c in df.columns if 'gasto' in c.lower()), None)
    if gc is None: print(c, 'sin columna de gasto:', list(df.columns)); return None
    s = pd.Series(pd.to_numeric(df[gc], errors='coerce').values, index=pd.to_datetime(df[fc], errors='coerce', dayfirst=False)).dropna()
    s = s[s > 0]; s = s[~s.index.duplicated()]; return s.sort_index()
def met(o, m):
    j = pd.concat([o, m], axis=1, keys=['o', 'm']).dropna()
    if len(j) < 365: return None
    o, m = j.o.values, j.m.values; r = np.corrcoef(o, m)[0, 1]
    nse = 1 - ((m - o) ** 2).sum() / ((o - o.mean()) ** 2).sum()
    kge = 1 - math.sqrt((r - 1) ** 2 + (m.std() / o.std() - 1) ** 2 + (m.mean() / o.mean() - 1) ** 2)
    ev = {}
    for y in (1999, 2007, 2008, 2010, 2020):
        jj = j[(j.index >= f'{y}-09-01') & (j.index <= f'{y}-12-31')]
        if len(jj) > 60: ev[y] = [round(float(jj.o.max())), round(float(jj.m.max())), int((jj.m.idxmax() - jj.o.idxmax()).days)]
    return {'n': len(j), 'desde': str(j.index[0].date()), 'hasta': str(j.index[-1].date()), 'sesgo_%': round(100 * (m.mean() / o.mean() - 1), 1),
            'r': round(r, 3), 'NSE': round(nse, 3), 'KGE': round(kge, 3), 'picos_obs_mod_desfase': ev}
import os; os.makedirs('grrr_resultados', exist_ok=True)
res = {}
for c, (n, la, lo) in EST.items():
    d = km(la, lo, LA, LO); cand = np.argsort(d)[:8]; cand = [i for i in cand if d[i] <= 10]
    try:
        o = sih(c)
        if o is not None: o.to_csv(f'grrr_resultados/sih_{c}.csv')
    except Exception as e: print(c, 'SIH:', e); o = None
    out = []
    for i in cand:
        s = q[var].sel({dq: ids[i]}).to_series(); s.index = pd.to_datetime(s.index).normalize()
        s = s.groupby(level=0).mean()
        s.to_csv(f'grrr_resultados/grrr_{c}_{ids[i]}.csv')
        out.append({'id': str(ids[i]), 'dist_km': round(float(d[i]), 2), 'q_media': round(float(s.mean()), 1), 'met': met(o, s) if o is not None else None})
    res[c] = {'nombre': n, 'obs_media': round(float(o.mean()), 1) if o is not None else None, 'candidatos': out}
    print(c, n, json.dumps(res[c], ensure_ascii=False)[:900]); sys.stdout.flush()
import os; os.makedirs('grrr_resultados', exist_ok=True)
json.dump(res, open('grrr_resultados/grrr_vs_sih.json', 'w'), ensure_ascii=False, indent=1)
print('\n== Mejor punto por estación (máx. NSE contra el SIH; empate -> más cercano)')
for c, v in res.items():
    cs = [k for k in v['candidatos'] if k['met']]
    if not cs: print('MEJOR|', c, v['nombre'], 'sin comparación'); continue
    b = max(cs, key=lambda k: (k['met']['NSE'], -k['dist_km']))
    print('MEJOR|', c, v['nombre'], b['id'], b['dist_km'], 'km Qm', b['q_media'], 'obs', v['obs_media'], 'NSE', b['met']['NSE'], 'r', b['met']['r'])
