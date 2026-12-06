"""Diagnóstico (6-dic-2026) de las curvas nivel-gasto del SIH en Salto de Agua (SAACP) y Macuspana (MACTB), con Tapijulapa (TAPTB) de referencia.
Sólo para el Modelo Hidrológico AMH-TAB; no publica nada."""
import io, re, json, requests, numpy as np, pandas as pd
S = requests.Session(); S.headers['User-Agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'; S.get('https://sih.conagua.gob.mx/hidros.html', timeout=60)
def sih(c):
    t = S.get(f'https://sih.conagua.gob.mx/basedatos/Hidros/{c}.csv', timeout=180).content.decode('latin-1').splitlines()
    h = next(i for i, l in enumerate(t) if re.search('fecha', l, re.I)); df = pd.read_csv(io.StringIO('\n'.join(t[h:])), skipinitialspace=True)
    fc = next(x for x in df.columns if 'fecha' in x.lower()); nc = next(x for x in df.columns if 'nivel' in x.lower()); gc = next(x for x in df.columns if 'gasto' in x.lower())
    df = df.rename(columns={fc: 'fecha', nc: 'nivel', gc: 'gasto'}); df['fecha'] = pd.to_datetime(df.fecha, errors='coerce')
    for k in ('nivel', 'gasto'): df[k] = pd.to_numeric(df[k], errors='coerce')
    return df.dropna(subset=['fecha']).set_index('fecha')[['nivel', 'gasto']]
AREA = {'SAACP': 3276, 'MACTB': None, 'TAPTB': 2792}
D = {c: sih(c) for c in AREA}
for c, df in D.items():
    g = df[(df.nivel > 0) & (df.gasto > 0)]
    print(f'\n== {c}: {g.index.min().date()} a {g.index.max().date()}, {len(g)} días con nivel y gasto')
    # curva por periodos: gasto a niveles fijos (interpolado con los pares de cada año)
    ref = np.percentile(g.nivel, [50, 90, 99]); print('niveles de referencia P50/P90/P99:', np.round(ref, 2))
    for y, gy in g.groupby(g.index.year):
        if len(gy) < 100: continue
        row = []
        for n in ref:
            s = gy[(gy.nivel - n).abs() <= 0.15].gasto
            row.append(f'{s.median():7.0f}' if len(s) >= 3 else '      -')
        mx = gy.loc[gy.gasto.idxmax()]
        print(f'  {y}: Q a esos niveles {" ".join(row)} | máx {mx.gasto:7.0f} m³/s con {mx.nivel:.2f} m ({gy.gasto.idxmax().date()})')
# eventos: picos sep-dic por año, específico por km²
print('\n== Picos sep-dic (m³/s y m³/s/km²)')
for y in range(1995, 2026):
    out = []
    for c in ('SAACP', 'TAPTB', 'MACTB'):
        g = D[c][(D[c].index >= f'{y}-09-01') & (D[c].index <= f'{y}-12-31')]
        if g.gasto.notna().sum() < 60: out.append(f'{c} -'); continue
        i = g.gasto.idxmax(); q = g.gasto[i]; a = AREA[c]
        out.append(f'{c} {q:6.0f} ({g.nivel[i]:.2f} m, {i.date()}' + (f', {q/a:.2f}/km²)' if a else ')'))
    print(y, ' | '.join(out))
