#!/usr/bin/env python3
"""Catálogo de ubicación de las estaciones de lluvia para el resumen del portal (Gilberto, 15-dic-2026: "sin las referencias geográficas de las
estaciones como municipios o algo cercano"). Para cada estación (boletín CONAGUA Tabasco, reporte horario CONAGUA y WeatherLink): coordenada
(WeatherLink: la del equipo; CONAGUA: referencia del Mapa situacional o, si no hay, la localidad INEGI del mismo nombre) y referencia geográfica =
municipio y estado de la localidad INEGI 2020 más cercana, y la localidad de >= 1,000 hab. más cercana si está a <= 8 km.
Uso: python src/ubicacion_estaciones_lluvia.py <config.js del mapa> <localidades_inegi_v111aw.js> -> data/catalogos/ubicacion_estaciones_lluvia.json"""
import json, re, sys, math, unicodedata, os
CFG, LOC = sys.argv[1:3]
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', str(s).lower()).encode('ascii', 'ignore').decode())
canon = lambda s: re.sub(r'(pcivilchiapas|pcivil|inifap|obstb|conagua)', '', norm(s).replace('pte', 'puente'))
txt = open(CFG, encoding='utf-8').read()
coords = {canon(k): (float(a), float(b)) for k, a, b in re.findall(r'"([^"]+)":\[\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\]', txt)}
s = open(LOC, encoding='utf-8').read(); L = json.loads(s[s.index('{'):s.rindex('}') + 1])['puntos']  # lat, lon, pob, nombre, municipio, cvegeo, alt
EDO = {'27': 'Tab.', '07': 'Chis.', '30': 'Ver.', '04': 'Camp.'}
porNombre = {}
for p in sorted(L, key=lambda p: -p[2]): porNombre.setdefault(canon(p[3]), p)
def d(a, b): return math.hypot((a[0] - b[0]), (a[1] - b[1]) * math.cos(math.radians(17.8))) * 111.2
def ref(la, lo):
    cer = min(L, key=lambda p: d((la, lo), p)); edo = EDO.get(cer[5][:2], '')
    ciudad = [p for p in L if p[2] >= 100000 and d((la, lo), p) <= 6]
    grande = ciudad[0] if ciudad else min((p for p in L if p[2] >= 1000), key=lambda p: d((la, lo), p))
    r = {'municipio': cer[4], 'estado': edo}
    dk = d((la, lo), grande)
    if dk <= 8: r['cerca_de'] = grande[3]; r['km'] = round(dk, 1)
    return r
A = '/'.join(CFG.split('/')[:-1])
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
nombres = {r['estacion'] for r in json.load(open(f'{base}/niveles/Clima_CONAGUA/ultimo_corte.json'))['conagua_tabasco']}
try:
    for r in json.load(open(f'{base}/niveles/Clima_CONAGUA/historico.json')): nombres.add(r['estacion']) if isinstance(r, dict) and r.get('estacion') else None
except Exception: pass
try:
    U = json.load(open(f'{base}/niveles/Ultimo_Corte/ultimo_resumen.json')); U = U if isinstance(U, list) else (U.get('estaciones') or U.get('niveles') or [])
    for r in U: nombres.add(r['estacion']) if isinstance(r, dict) and r.get('estacion') else None
except Exception as e: print('niveles', e)
w = json.load(open(f'{base}/weatherlink/latest.json')); W = w.get('stations') or []
out = {}
for x in W:
    if x.get('latitude') is None: continue
    la, lo = float(x['latitude']), float(x['longitude'])
    u = re.sub(r',\s*Mexico$', '', str(x.get('ubicacion') or '')).replace('Tabasco', 'Tab.').replace('Chiapas', 'Chis.')
    out[canon(x['nombre'])] = {'nombre': x['nombre'], 'lat': la, 'lon': lo, 'origen': 'WeatherLink (ubicación del equipo)', 'texto': u}
for n in sorted(nombres):
    c = canon(n); p = coords.get(c)
    if p is None:
        out[c] = {'nombre': n, 'origen': 'sin coordenada'}; continue
    else: orig = 'referencia del Mapa situacional'
    r = ref(*p); t = f"{r['municipio']}, {r['estado']}" + (f" (cerca de {r['cerca_de']})" if r.get('cerca_de') and norm(r['cerca_de']) != norm(r['municipio']) else '')
    out[c] = {'nombre': n, 'lat': p[0], 'lon': p[1], 'origen': orig, **r, 'texto': t}
MANUAL = {'macayoizquierda': 'Estructura El Macayo (bifurcación Mezcalapa–Samaria–Carrizal)', 'macayomargenizquierda': 'Estructura El Macayo (bifurcación Mezcalapa–Samaria–Carrizal)',
          'puentesolidaridad': 'Villahermosa, Centro, Tab. (río Grijalva)', 'pobladoc11': 'Cárdenas, Tab. (Plan Chontalpa)'}
for k, t in MANUAL.items():
    if k in out and not out[k].get('texto'): out[k].update(texto=t, origen='referencia manual')
# 24-dic-2026 (Gilberto: «sólo a las GOES faltantes que estén funcionando»): automáticas del boletín que sí reportan lluvia y no tenían coordenada.
# Coordenada de la plataforma GOES (catálogo DCS de CONAGUA, modelo servidor/goes_conagua_catalogo.json) o, si no la trae, de la localidad INEGI.
COORD_GOES = {
    'puentesolidaridad': (17.815, -93.38333, 'Huimanguillo, Tab. (río Mezcalapa, Puente Solidaridad)', 'plataforma GOES 1A52F630'),
    'macayomargenizquierda': (17.9585, -93.2795, 'Estructura El Macayo, margen izquierda (bifurcación Mezcalapa–Samaria–Carrizal)', 'aprox. junto a Macayo margen derecha (GOES 1563D3FA); su plataforma no trae coordenada'),
    'postapuentelosmonos': (17.980278, -92.976944, 'Centro, Tab. (río Carrizal, Puente Los Monos)', 'plataforma GOES 15DBF078'),
    'sanpedronichtaculum': (17.03467, -92.72706, 'El Bosque, Chis. (San Pedro Nichtalucum)', 'localidad INEGI'),
    'sanchezmagallanez': (18.176, -93.5152, 'Cárdenas, Tab. (Sánchez Magallanes)', 'plataforma GOES 15F346BE'),
    'jonutaciudad': (18.090834, -92.13778, 'Jonuta, Tab. (ciudad)', 'plataforma GOES 15F36052'),
    'jonuta2puente': (18.100555, -92.16722, 'Jonuta, Tab. (puente sobre el Usumacinta)', 'plataforma GOES 15646240'),
    'pobladoc11': (18.17392, -93.62591, 'Cárdenas, Tab. (Poblado C-11 José María Morelos y Pavón)', 'localidad INEGI'),
    'zanapa': (17.934168, -93.96861, 'Huimanguillo, Tab. (río Zanapa)', 'plataforma GOES 15647136'),
    'balancan': (17.756666, -91.53472, 'Balancán, Tab.', 'plataforma GOES 1564323C'),
}
for k, (la, lo, t, o) in COORD_GOES.items():
    if out.get(k, {}).get('lat') is None:
        out.setdefault(k, {'nombre': k}).update(lat=la, lon=lo, texto=t, origen=o)
json.dump({'generado': 'ver src/ubicacion_estaciones_lluvia.py', 'estaciones': out}, open(f'{base}/catalogos/ubicacion_estaciones_lluvia.json', 'w'), ensure_ascii=False, indent=1)
for k, v in out.items(): print(v['nombre'], '|', v.get('texto'))
