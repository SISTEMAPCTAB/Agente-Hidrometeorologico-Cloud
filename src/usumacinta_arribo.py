"""Localidades ribereñas del bajo Usumacinta y tiempo estimado de arribo del pico desde Boca del Cerro (Gilberto, 6-dic-2026).
Cauces: OpenStreetMap (Overpass, ODbL). Localidades: data/modelo_rubio/localidades_mapa.json (INEGI 2020). Sólo se usa en crecientes.
Tiempos (días después del pico de Boca del Cerro): Boca 0, E. Zapata ~1, Jonuta ~2, Tres Brazos ~3 (simulados por el modelo distribuido de
Google y coherentes con lo MEDIDO Boca -> Palizada: cambios a 3 días, picos 2-9 días, mediana ~5), Frontera ~3.5; Palizada (Campeche) ~3."""
import json, math, requests
BBOX = (17.30, -92.75, 18.75, -91.20)
q = f'[out:json][timeout:120];(way["waterway"="river"]["name"~"Usumacinta|Palizada|San Pedro y San Pablo|Grijalva"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]}););out geom;'
import time
d = None
for u in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'):
    for k in range(3):
        try:
            rr = requests.post(u, data={'data': q}, timeout=180, headers={'User-Agent': 'AMH-TAB/1.0 (modelo hidrologico Tabasco)'})
            d = rr.json(); break
        except Exception as e:
            print('Overpass', u, rr.status_code if 'rr' in dir() else '', str(e)[:80]); time.sleep(20)
    if d: break
ways = [(w['tags'].get('name', ''), [(p['lat'], p['lon']) for p in w['geometry']]) for w in d['elements'] if w.get('geometry')]
print('tramos OSM:', len(ways), sorted({n for n, _ in ways}))
km = lambda a, b: math.hypot((a[1] - b[1]) * 111.32 * math.cos(math.radians((a[0] + b[0]) / 2)), (a[0] - b[0]) * 110.57)
CTRL = [('Boca del Cerro', (17.4333, -91.4833), 0.0), ('Emiliano Zapata', (17.746, -91.757), 1.0), ('Jonuta', (18.090, -92.131), 2.0),
        ('Tres Brazos', (18.440, -92.648), 3.0), ('Frontera', (18.534, -92.646), 3.5)]
PAL = [('bifurcación del Palizada', (18.030, -92.090), None), ('Palizada', (18.255, -92.090), 3.0), ('Laguna de Términos', (18.55, -91.95), 3.5)]
segs = [(n, p, q2) for n, pts in ways for p, q2 in zip(pts, pts[1:])]
def dseg(x, p, q2):
    kx = 111.32 * math.cos(math.radians(x[0])); ax, ay = (p[1] - x[1]) * kx, (p[0] - x[0]) * 110.57; bx, by = (q2[1] - x[1]) * kx, (q2[0] - x[0]) * 110.57
    dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy; t = 0 if L == 0 else max(0, min(1, -(ax * dx + ay * dy) / L)); return math.hypot(ax + t * dx, ay + t * dy)
def eta(x):
    # interpolación por la distancia a los puntos de control (cadena más cercana: tronco o Palizada)
    def interp(ch):
        ds = [km(x, c[1]) for c in ch]; i = min(range(len(ch)), key=lambda k: ds[k])
        j = i + 1 if i + 1 < len(ch) and (i == 0 or ds[i + 1] < ds[i - 1]) else i - 1
        a, b = sorted([i, j]); ta, tb = ch[a][2], ch[b][2]
        if ta is None: ta = interp(CTRL)[0]
        w = ds[a] / max(ds[a] + ds[b], 1e-6); return ta + w * (tb - ta), min(ds)
    t1, d1 = interp(CTRL); t2, d2 = interp(PAL)
    return (t2, 'Palizada') if d2 < d1 else (t1, 'Usumacinta')
L = json.load(open('data/modelo_rubio/localidades_mapa.json'))['puntos']
out = []
for la, lo, pob, nom, mun, cve in L:
    if not (BBOX[0] <= la <= BBOX[2] and BBOX[1] <= lo <= BBOX[3]): continue
    near = [(dseg((la, lo), p, q2), n) for n, p, q2 in segs]
    dm, rio = min(near) if near else (99, '')
    if dm > 1.5 or (lo > -91.48 and la < 17.45): continue   # a <= 1.5 km del cauce; sin lo de aguas arriba de Boca
    t, rama = eta((la, lo)); out.append({'nombre': nom, 'municipio': mun, 'cvegeo': cve, 'pob': pob, 'lat': la, 'lon': lo, 'cauce': rio, 'dist_cauce_km': round(dm, 2), 'arribo_dias': round(t, 1), 'rama': rama})
out.sort(key=lambda z: (z['arribo_dias'], -z['pob']))
doc = {'fuente': 'Localidades: INEGI, Censo 2020. Cauces: OpenStreetMap (ODbL). Tiempos: Modelo Hidrológico AMH-TAB (traslado Boca del Cerro -> Palizada medido en el SIH; tramos intermedios estimados)',
       'regla': 'localidades a <= 1.5 km del cauce del Usumacinta, Palizada, San Pedro y San Pablo y Grijalva bajo, aguas abajo de Boca del Cerro',
       'control': [{'punto': n, 'dias': t} for n, _, t in CTRL] + [{'punto': n, 'dias': t} for n, _, t in PAL if t is not None], 'localidades': out}
json.dump(doc, open('data/usumacinta_arribo/localidades.json', 'w'), ensure_ascii=False, indent=0)
print('localidades ribereñas:', len(out)); print([ (z['nombre'], z['municipio'], z['arribo_dias']) for z in out if z['pob'] > 2000])
