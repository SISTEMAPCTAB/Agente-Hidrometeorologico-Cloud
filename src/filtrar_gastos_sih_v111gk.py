#!/usr/bin/env python3
"""V111gk-3 (6-dic-2026) · Filtro de gastos SIH que no cuadran con el nivel del mismo día (plan Tulijá–Puxcatán, punto 2).
Para cada estación ajusta, por año hidrológico, la curva log(Q) = a + b·log(h − h0) con los pares (nivel, gasto) del SIH (robusta: mediana
por clases de nivel) y marca como DUDOSO el día cuyo gasto se aparta más de un factor 2 (|log2(Q/Qcurva)| > 1) de la curva de su año y de la
de los años vecinos. No borra nada: escribe la lista para excluirla de la calibración.
Uso: python filtrar_gastos_sih_v111gk.py <hidros_XXXXX.csv ...>   (o --sih SAACP MACTB para bajarlos del SIH)
Salida: resultados/gastos_dudosos_v111gk.json y texto en pantalla."""
import io, json, re, sys
from pathlib import Path
import numpy as np, pandas as pd

def leer(texto):
    L = texto.splitlines(); h = next(i for i, l in enumerate(L) if re.search('fecha', l, re.I))
    df = pd.read_csv(io.StringIO('\n'.join(L[h:])), skipinitialspace=True)
    fc = next(x for x in df.columns if 'fecha' in x.lower()); nc = next(x for x in df.columns if 'nivel' in x.lower()); gc = next(x for x in df.columns if 'gasto' in x.lower())
    df = df.rename(columns={fc: 'fecha', nc: 'nivel', gc: 'gasto'}); df['fecha'] = pd.to_datetime(df.fecha, errors='coerce')
    for k in ('nivel', 'gasto'): df[k] = pd.to_numeric(df[k], errors='coerce')
    return df.dropna(subset=['fecha']).set_index('fecha')[['nivel', 'gasto']]

def curva(g):
    """Mediana de log(Q) por clase de nivel de 0.25 m; interpolación lineal en nivel."""
    c = g.assign(k=(g.nivel / 0.25).round() * 0.25).groupby('k').gasto.agg(['median', 'size'])
    c = c[c['size'] >= 3]
    if len(c) < 4: return None
    x, y = c.index.values.astype(float), np.log(c['median'].values)
    return lambda n: np.interp(n, x, y, left=np.nan, right=np.nan)

def dudosos(df, codigo):
    g = df[(df.nivel > 0) & (df.gasto > 0)].copy(); g['anio'] = g.index.year
    out = []
    for y in sorted(g.anio.unique()):
        ref = g[(g.anio >= y - 1) & (g.anio <= y + 1)]
        f = curva(ref)
        if f is None: continue
        gy = g[g.anio == y]; pred = f(gy.nivel.values); r = np.log2(gy.gasto.values / np.exp(pred))
        for t, n, q, qc, rr in zip(gy.index, gy.nivel, gy.gasto, np.exp(pred), r):
            if np.isfinite(rr) and abs(rr) > 1: out.append({'estacion': codigo, 'fecha': str(t.date()), 'nivel_m': round(float(n), 2), 'gasto_sih': round(float(q), 1), 'gasto_curva': round(float(qc), 1), 'factor': round(float(2 ** rr), 2)})
            elif not np.isfinite(rr) and q > 3 * np.nanmax(np.exp(pred[np.isfinite(pred)]) if np.isfinite(pred).any() else q):
                out.append({'estacion': codigo, 'fecha': str(t.date()), 'nivel_m': round(float(n), 2), 'gasto_sih': round(float(q), 1), 'gasto_curva': None, 'factor': None})
    return out

if __name__ == '__main__':
    a = sys.argv[1:]; series = {}
    if a and a[0] == '--sih':
        import requests
        S = requests.Session(); S.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; S.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
        for c in a[1:]: series[c] = leer(S.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1'))
    else:
        for p in a: series[Path(p).stem.replace('hidros_', '')] = leer(Path(p).read_text(encoding='latin-1'))
    todo = []
    for c, df in series.items():
        d = dudosos(df, c); todo += d
        print(f'{c}: {len(d)} días dudosos')
        for x in sorted(d, key=lambda x: -(x['factor'] or 99))[:15]: print('   ', x)
    o = Path(__file__).resolve().parent / 'resultados'; o.mkdir(exist_ok=True)
    (o / 'gastos_dudosos_v111gk.json').write_text(json.dumps(todo, ensure_ascii=False, indent=1), encoding='utf-8')
