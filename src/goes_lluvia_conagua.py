#!/usr/bin/env python3
"""Lluvia GOES de estaciones de CONAGUA (NOAA DADDS, dato público) para las isoyetas del Mapa situacional.

Gilberto, 22-dic-2026: «no todo es cambiar el modelo, también sirve para representar la lluvia en tiempo real (isoyetas)».
Sólo estaciones con lluvia CONFIRMADA contra la lluvia diaria CONAGUA (30 días, frentes fríos 11 y 12; diccionario en el repositorio
del modelo): formato pseudo-binario Sutron, 12 valores cada 10 min (2 h; cada mensaje repite la hora anterior), el primero el más
reciente, 0.1 mm por cuenta. NO incluye estaciones de CFE (no se publican).
Salida: data/goes_conagua/lluvia.json  ->  acumulado desde las 08:00 (ciclo vigente), 24 h y 1 h por estación.
"""
import json, os, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

API = 'https://dadds-dcs-api.data.nesdis.noaa.gov/messages'
MX = timezone(timedelta(hours=-6))
EST = {  # id GOES: (estación, bloque de lluvia, lat, lon, r contra CONAGUA)
    '15B077F6': ('Macuspana', 0, 17.46, -92.356, 0.998),
    '15B7C64C': ('González', 1, 17.966667, -93.066666, 0.984),
    '15B2D2FA': ('Boca del Cerro', 1, 17.425556, -91.49194, 0.971),
    '15B24798': ('Pueblo Nuevo', 1, 17.865278, -92.868614, 0.970),
    '1564323C': ('Balancán', 0, 17.756666, -91.53472, 0.967),
    '15F052C6': ('El Escalón (Amatán)', 9, 17.372778, -92.829445, 0.936),
    '15B28286': ('Ocotepec', 0, 17.225834, -93.15056, 0.867),
}


def v6(c):
    return 63 if c == '?' else ord(c) - 64


def bloque(ext, i):
    cuerpo = ext[4:]
    vals = []
    for k in range(0, len(cuerpo) - len(cuerpo) % 3, 3):
        a, b, c = cuerpo[k:k + 3]
        v = v6(a) * 4096 + v6(b) * 64 + v6(c)
        vals.append(v - 262144 if v >= 131072 else v)
    bl = vals[12 * i:12 * i + 12]
    return bl if len(bl) == 12 else None


def main():
    ahora = datetime.now(timezone.utc)
    desde = ahora - timedelta(hours=28)
    q = [('platforms', a) for a in EST] + [('timeFrom', desde.strftime('%Y-%m-%dT%H:%M:%S.000Z')),
                                           ('timeTo', ahora.strftime('%Y-%m-%dT%H:%M:%S.000Z')), ('pageSize', 500), ('sortField', 'time'), ('asc', 'true')]
    d = json.load(urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q),
                                         headers={'User-Agent': 'Mozilla/5.0 (Agente Hidrometeorologico)', 'Accept': 'application/json'}), timeout=90))
    m10 = {a: {} for a in EST}
    for r in d.get('data') or []:
        a, ext = r.get('address'), r.get('externalData') or ''
        if a not in EST or r.get('infoCd') != 'G' or not ext.startswith(('b', '`')) or ext[2:3] != '1':
            continue
        bl = bloque(ext, EST[a][1])
        if not bl:
            continue
        t0 = datetime.fromisoformat(r['time'][:19]).replace(tzinfo=timezone.utc, minute=0, second=0)
        for j, v in enumerate(bl):
            if 0 <= v < 1000:
                m10[a][t0 - timedelta(minutes=10 * j)] = v * 0.1
    loc = ahora.astimezone(MX)
    ini08 = loc.replace(hour=8, minute=0, second=0, microsecond=0)
    if loc.hour < 8:
        ini08 -= timedelta(days=1)
    out = []
    for a, (nom, _, la, lo, r) in EST.items():
        s = m10[a]
        if not s:
            continue
        tu = max(s)
        if (ahora - tu).total_seconds() > 3 * 3600:
            continue
        suma = lambda t0: round(sum(v for t, v in s.items() if t > t0), 1)
        # 24 h sólo si hay datos que cubran la ventana (>= 85 % de los 144 intervalos)
        n24 = sum(1 for t in s if t > tu - timedelta(hours=24))
        out.append({'estacion': nom, 'id_goes': a, 'latitude': la, 'longitude': lo, 'hasta_utc': tu.strftime('%Y-%m-%dT%H:%M:%SZ'),
                    'lluvia_desde_08_mm': suma(ini08.astimezone(timezone.utc)), 'lluvia_24h_mm': suma(tu - timedelta(hours=24)) if n24 >= 122 else None,
                    'lluvia_1h_mm': suma(tu - timedelta(hours=1)), 'r_vs_conagua': r})
    os.makedirs('data/goes_conagua', exist_ok=True)
    json.dump({'run_utc': ahora.strftime('%Y-%m-%dT%H:%M:%SZ'), 'inicio_ciclo_local': ini08.isoformat(),
               'fuente': 'NOAA GOES DCS · DADDS (estaciones de CONAGUA); 0.1 mm cada 10 min', 'estaciones': out},
              open('data/goes_conagua/lluvia.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(out), 'estaciones')


if __name__ == '__main__':
    main()
