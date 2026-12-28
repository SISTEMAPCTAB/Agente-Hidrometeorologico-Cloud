#!/usr/bin/env python3
"""Lluvia GOES de estaciones de CONAGUA (NOAA DADDS, dato público) para las isoyetas del Mapa situacional.

Gilberto, 22-dic-2026: «no todo es cambiar el modelo, también sirve para representar la lluvia en tiempo real (isoyetas)».
Sólo estaciones con lluvia CONFIRMADA contra la lluvia diaria CONAGUA (30 días, frentes fríos 11 y 12; diccionario en el repositorio
del modelo): formato pseudo-binario Sutron, 12 valores cada 10 min (2 h; cada mensaje repite la hora anterior), el primero el más
reciente, 0.1 mm por cuenta. NO incluye estaciones de CFE (no se publican).
Salida: data/goes_conagua/lluvia.json  ->  acumulado desde las 08:00 (ciclo vigente), 24 h y 1 h por estación.
"""
import csv, json, os, statistics, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import goes_ott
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
    # 22-dic-2026 (Gilberto: «pre-validarlas con registro satelital»): sin CONAGUA en el mismo punto; escala 0.1 mm PRE-VALIDADA con IMERG y GSMaP
    # (las dos coinciden con la de las 7 de control; r diario 0.53-0.92). Se marcan como pre-validadas; confirmación final con el FF14.
    '1A53D226': ('Río de Janeiro', 1, 17.49762, -93.10284, None),
    '1A54150C': ('Zacajitic', 0, 17.25292, -92.76335, None),
    '1A542096': ('Mojostic', 1, 17.18561, -92.67385, None),
    '159FE5E8': ('Chacamax', 0, 17.472221, -91.70333, None),
    # 24-dic-2026 (Gilberto: «son GOES y reportan en tiempo real»): automáticas del boletín CONAGUA que faltaban. Bloque confirmado contra la lluvia
    # diaria CONAGUA del reporte horario, 31 días (23-nov a 23-dic; goes_historico del modelo): Posta r 0.96, Jonuta ciudad r 0.84, Jonuta puente r 0.83.
    # No entran: Puente Solidaridad (formato OTT, otro decodificador), Macayo margen izquierda y Sánchez Magallanes (ningún bloque coincide, r <= 0.53)
    # y Zanapa (casi todos sus mensajes llegan como «Missing Data»).
    '15DBF078': ('Posta (Puente Los Monos)', 1, 17.980278, -92.976944, 0.96),
    # Puente Solidaridad (río Mezcalapa) transmite en formato OTT (src/goes_ott.py, portado de Tide Tool/NOAA): canal 1 = CONTADOR de lluvia que sube
    # y vuelve a 0 al pasar de 99; 0.2 mm por cuenta. Validado 31 días contra CONAGUA: r 0.97, escala 0.201 (Gilberto 24-dic: «es importante el dato»).
    '1A52F630': ('Puente Solidaridad', 'ott1', 17.815, -93.38333, 0.97),
    # 24-dic-2026 (Gilberto: «busca cómo decodificarlas ahora que tienes con qué comparar»): automáticas del boletín, 31 días contra CONAGUA.
    # Platanar: bloque 1, 0.1 mm por cuenta (r 0.993). Chapultenango: su trama usa bloques de 6 valores (abajo).
    # Sin coincidencia (r <= 0.65): Huimanguillo, Chablé, Sánchez Magallanes, Macayo margen izquierda, Peñitas, San Pedro Nichtalucum; sin lluvia en la
    # trama: El Mango, Francisco I. Madero, Playa de Catazajá; sin mensajes guardados: Puente Tonalá, Tapilula, Sunuapa, Mezcalapa, Dos Patrias, San Julián.
    '15B27202': ('Platanar', 1, 17.577778, -93.3875, 0.993),
    # Bloques de 6 valores (1 h de 10 min, 0.1 mm) en otra posición de la trama (Gilberto 24-dic «sí», seguir decodificando); 31 días contra CONAGUA:
    '1A53912C': ('Chapultenango', 's6_0', 17.34139, -93.13111, 0.995),
    '1A54067A': ('San Pedro Nichtalucum', 's6_0', 17.03467, -92.72706, 0.979),
    '1A526352': ('Macayo margen izquierda', 's6_24', 17.9585, -93.2795, 0.996),
    # Huimanguillo: nota «Decodificación lluvia GOES» (Gilberto, 24-dic): posición 84, 0.001 mm por unidad; verificado aquí con los 31 días: r 0.981
    # (suma 755 contra 632 mm de CONAGUA; marca lluvia el 25-nov y el 18-dic con 0 en el boletín, igual que Puente Solidaridad ese 18-dic).
    # Sánchez Magallanes (pos. 84) y Chablé (pos. 26) de la misma nota NO se confirman con los 31 días (r 0.26 y 0.40): fuera.
    '15F355C8': ('Huimanguillo', 's6_84@0.001', 17.851389, -93.39611, 0.981),
    '15F36052': ('Jonuta (ciudad)', 7, 18.090834, -92.13778, 0.842),
    '15646240': ('Jonuta 2 (puente)', 0, 18.100555, -92.16722, 0.829),
}


def v6(c):
    return 63 if c == '?' else ord(c) - 64


def bloque(ext, i):
    # 23-dic-2026: también se aceptan mensajes con aviso de paridad («?»); el bloque sólo cuenta si sus 36 caracteres son válidos (? a DEL)
    # y vienen ANTES de la basura que a veces trae el final del mensaje.
    if any(not (63 <= ord(ch) <= 127) for ch in ext[4 + 36 * i:4 + 36 * i + 36]):
        return None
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
    desde = ahora - timedelta(hours=50)   # 25-dic: 50 h para cubrir el día cerrado 08-08 y el corte 06-06 completos
    # 23-dic-2026: una consulta POR plataforma, de la más reciente a la más vieja. Con las 11 juntas pasaban de 500 mensajes en 28 h y, en
    # orden ascendente, la página traía sólo los más viejos: ninguna estación quedaba «reciente» y el archivo salía vacío (desde 22-dic 20:00).
    datos = []
    for a in EST:
        q = [('platforms', a), ('timeFrom', desde.strftime('%Y-%m-%dT%H:%M:%S.000Z')), ('timeTo', ahora.strftime('%Y-%m-%dT%H:%M:%S.000Z')),
             ('pageSize', 500), ('sortField', 'time'), ('asc', 'false')]
        try:
            datos += json.load(urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q),
                               headers={'User-Agent': 'Mozilla/5.0 (Agente Hidrometeorologico)', 'Accept': 'application/json'}), timeout=60)).get('data') or []
        except Exception as e:
            print(a, 'sin respuesta:', type(e).__name__)
    m10 = {a: {} for a in EST}
    ott = {}
    for r in datos:   # formato OTT: muestras del contador; el incremento entre muestras consecutivas es la lluvia del intervalo
        a = r.get('address')
        if a in EST and str(EST[a][1]).startswith('ott') and r.get('infoCd') in ('G', '?'):
            d = goes_ott.decodificar(r.get('externalData') or '')
            for c in (d or {}).get('canales', []):
                if c['canal'] == int(EST[a][1][3:]):
                    for t, v in c['muestras']:
                        if 0 <= v < 100:
                            ott.setdefault(a, {})[t] = v
    for a, cont in ott.items():
        ts = sorted(cont)
        for t1, t2 in zip(ts, ts[1:]):
            dx = cont[t2] - cont[t1]
            if dx < 0 and cont[t1] > 80 and cont[t2] < 20:
                dx += 100
            if 0 <= dx < 60 and (t2 - t1) <= timedelta(minutes=20):
                m10[a][t2] = round(dx * 0.2, 1)
    cnt = {}
    for r in datos:   # pseudo-binario con contador acumulado (Chapultenango): la lluvia es el incremento entre valores consecutivos de 10 min
        a, ext = r.get('address'), r.get('externalData') or ''
        if a in EST and str(EST[a][1]).startswith('cnt') and r.get('infoCd') in ('G', '?') and ext.startswith(('b', '`')):
            bl = bloque(ext, int(EST[a][1][3:]))
            if bl:
                t0 = datetime.fromisoformat(r['time'][:19]).replace(tzinfo=timezone.utc, minute=0, second=0)
                for j, v in enumerate(bl):
                    cnt.setdefault(a, {})[t0 - timedelta(minutes=10 * j)] = v
    for a, c in cnt.items():
        ts = sorted(c)
        for t1, t2 in zip(ts, ts[1:]):
            dx = c[t2] - c[t1]
            if 0 <= dx < 100 and (t2 - t1) <= timedelta(minutes=20):
                m10[a][t2] = round(dx * 0.2, 1)
    for r in sorted(datos, key=lambda x: x.get('time') or ''):   # bloques de 6 valores (1 h cada 10 min) a partir de la posición indicada
        a, ext = r.get('address'), r.get('externalData') or ''
        if a in EST and str(EST[a][1]).startswith('s6_') and r.get('infoCd') in ('G', '?') and ext.startswith(('b', '`')):
            esp = EST[a][1][3:].split('@')
            ini, fac = int(esp[0]), (float(esp[1]) if len(esp) > 1 else 0.1)
            cuerpo, vals = ext[4:], []
            for k in range(0, len(cuerpo) - len(cuerpo) % 3, 3):
                tri = cuerpo[k:k + 3]
                if any(not (63 <= ord(ch) <= 127) for ch in tri):
                    break
                v = v6(tri[0]) * 4096 + v6(tri[1]) * 64 + v6(tri[2])
                vals.append(v - 262144 if v >= 131072 else v)
            bl = vals[ini:ini + 6]
            if len(bl) == 6:
                t0 = datetime.fromisoformat(r['time'][:19]).replace(tzinfo=timezone.utc, minute=0, second=0)
                for j, v in enumerate(bl):
                    if 0 <= v * fac < 100:
                        m10[a][t0 - timedelta(minutes=10 * j)] = round(v * fac, 2)
    for r in sorted(datos, key=lambda x: x.get('time') or ''):
        a, ext = r.get('address'), r.get('externalData') or ''
        if a in EST and str(EST[a][1]).startswith(('ott', 'cnt', 's6_')):
            continue
        if a not in EST or r.get('infoCd') not in ('G', '?') or not ext.startswith(('b', '`')) or ext[2:3] != '1':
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
        # 25-dic-2026 (Gilberto: «24 horas corridas no sirve; se corta primero de 6:00 a 6:00 y luego de 8:00 a 8:00»): ventanas de norma
        def ventana(fin_loc):
            f = fin_loc.astimezone(timezone.utc); i = f - timedelta(hours=24)
            n = sum(1 for t in s if i < t <= f)
            return round(sum(v for t, v in s.items() if i < t <= f), 1) if n >= 122 else None
        fin06 = loc.replace(hour=6, minute=0, second=0, microsecond=0)
        if loc.hour < 6:
            fin06 -= timedelta(days=1)
        out.append({'estacion': nom, 'lluvia_dia_cerrado_mm': ventana(ini08), 'dia_cerrado_hasta_local': ini08.isoformat(),
                    'lluvia_06_06_mm': ventana(fin06), 'corte_06_hasta_local': fin06.isoformat(),
                     'id_goes': a, 'latitude': la, 'longitude': lo, 'hasta_utc': tu.strftime('%Y-%m-%dT%H:%M:%SZ'),
                    'lluvia_desde_08_mm': suma(ini08.astimezone(timezone.utc)), 'lluvia_24h_mm': suma(tu - timedelta(hours=24)) if n24 >= 122 else None,
                    'lluvia_1h_mm': suma(tu - timedelta(hours=1)), 'r_vs_conagua': r, 'prevalidada_satelite': r is None})
    os.makedirs('data/goes_conagua', exist_ok=True)
    json.dump({'run_utc': ahora.strftime('%Y-%m-%dT%H:%M:%SZ'), 'inicio_ciclo_local': ini08.isoformat(),
               'fuente': 'NOAA GOES DCS · DADDS (estaciones de CONAGUA); 0.1 mm cada 10 min', 'estaciones': out},
              open('data/goes_conagua/lluvia.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(out), 'estaciones')


# ---------------------------------------------------------------------------------------------------------------------------
# Nivel GOES para la TABLA de niveles (Gilberto, 22-dic-2026: «sólo actualices en la tabla de niveles la lectura de nivel especificando
# la fuente, p. ej. Puxcatán en los horarios que no manda CONAGUA»). Sólo lectura informativa: no cambia el boletín, el semáforo ni el
# modelo. Estaciones con nivel CONFIRMADO contra el boletín (30 días): Macuspana b1, González b0, Boca del Cerro b0 (cuentas/100).
# Desfase = mediana (GOES − boletín) de los últimos 3 días; se publica sólo si la dispersión es <= 0.03 m y si a la hora del último
# boletín el GOES coincide con él a <= 0.10 m (si no, la escala o el sensor brincó: se omite).
NIV = {'15B077F6': ('Macuspana', 'Río Puxcatán', 1), '15B7C64C': ('González', 'Río Carrizal', 0), '15B2D2FA': ('Boca del Cerro', 'Río Usumacinta', 0)}


def oficiales(desde):
    so = {}
    try:
        for r in csv.DictReader(open('data/niveles/Historico/niveles_historicos.csv', encoding='utf-8-sig')):
            if r.get('estacion') in {v[0] for v in NIV.values()} and r.get('estado_dato', 'observado') == 'observado':
                try:
                    t = datetime.fromisoformat(r['fecha_hora']).astimezone(timezone.utc)
                    if t >= desde:
                        so.setdefault(r['estacion'], {})[t.replace(minute=0, second=0)] = float(r['nivel'])
                except Exception:
                    pass
    except FileNotFoundError:
        pass
    return so


def niveles(ahora):
    desde = ahora - timedelta(hours=72)
    q = [('platforms', a) for a in NIV] + [('timeFrom', desde.strftime('%Y-%m-%dT%H:%M:%S.000Z')),
                                           ('timeTo', ahora.strftime('%Y-%m-%dT%H:%M:%S.000Z')), ('pageSize', 500), ('sortField', 'time'), ('asc', 'false')]
    d = json.load(urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q),
                                         headers={'User-Agent': 'Mozilla/5.0 (Agente Hidrometeorologico)', 'Accept': 'application/json'}), timeout=90))
    m10 = {a: {} for a in NIV}
    tx = {}
    for r in d.get('data') or []:
        a, ext = r.get('address'), r.get('externalData') or ''
        if a not in NIV or r.get('infoCd') not in ('G', '?') or not ext.startswith(('b', '`')) or ext[2:3] != '1':
            continue
        bl = bloque(ext, NIV[a][2])
        if not bl:
            continue
        tx[a] = max(tx.get(a, ''), r['time'][:16] + 'Z')  # hora de transmisión (la lectura más reciente es de unos minutos antes)
        t0 = datetime.fromisoformat(r['time'][:19]).replace(tzinfo=timezone.utc, minute=0, second=0)
        for j, v in enumerate(bl):
            if 0 < v < 100000:
                m10[a][t0 - timedelta(minutes=10 * j)] = v / 100
    of = oficiales(desde)
    out = []; desc = []
    for a, (nom, rio, _) in NIV.items():
        s, so = m10[a], of.get(nom) or {}
        difs = [s[t] - so[t] for t in so if t in s]
        if not s or len(difs) < 6:
            desc.append({'estacion': nom, 'razon': 'sin mensajes GOES' if not s else f'solo {len(difs)} pares con el boletín', 'ultimo_mensaje_utc': tx.get(a)})
            continue
        des = statistics.median(difs)
        disp = statistics.median([abs(x - des) for x in difs])
        tu = max(s)
        t_of = max(so)
        # 25-dic-2026: si falta justo la lectura de la hora del boletín (un mensaje perdido), se usa la más cercana a <= 60 min
        t_c = t_of if t_of in s else min((t for t in s if abs((t - t_of).total_seconds()) <= 3600), key=lambda t: abs((t - t_of).total_seconds()), default=None)
        coincide = t_c is not None and abs(s[t_c] - des - so[t_of]) <= 0.10
        lim = 0.05 if nom == 'Boca del Cerro' else 0.03   # 25-dic-2026 (Gilberto): Boca del Cerro con límite de 5 cm
        if disp > lim or not coincide or (ahora - tu).total_seconds() > 2 * 3600:
            # 25-dic-2026: registrar por qué se descarta (Macuspana dejó de salir tras el boletín de las 18:00)
            desc.append({'estacion': nom, 'razon': 'dispersión %.3f m' % disp if disp > lim else ('no coincide con el boletín de %s (GOES %s, boletín %s)' % (t_of.strftime('%H:%MZ'), round(s[t_of] - des, 2) if t_of in s else 'sin lectura a esa hora', so[t_of]) if not coincide else 'última lectura GOES con más de 2 h (%s)' % tu.strftime('%H:%MZ')), 'ultimo_mensaje_utc': tx.get(a)})
            continue
        horas = [[t.strftime('%Y-%m-%dT%H:%MZ'), round(v - des, 2)] for t, v in sorted(s.items()) if t > t_of and t.minute == 0]
        out.append({'estacion': nom, 'rio': rio, 'id_goes': a, 'nivel_m': round(s[tu] - des, 2), 'hora_utc': tx.get(a, tu.strftime('%Y-%m-%dT%H:%MZ')),
                    'boletin_m': so[t_of], 'boletin_utc': t_of.strftime('%Y-%m-%dT%H:%MZ'), 'despues_del_boletin_h': horas,
                    'desfase_m': round(des, 3), 'dispersion_m': round(disp, 3), 'pares': len(difs)})
    json.dump({'run_utc': ahora.strftime('%Y-%m-%dT%H:%M:%SZ'),
               'fuente': 'Estación de CONAGUA vía satélite GOES (NOAA DADDS), calibrada contra el boletín CONAGUA; lectura informativa sin validar',
               'estaciones': out, 'descartadas': desc}, open('data/goes_conagua/niveles.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(out), 'niveles GOES')


# 28-dic-2026 (Gilberto: «de acuerdo»): temperatura del aire de las estaciones GOES cuyo canal se confirmó contra el boletín CONAGUA
# (30 días, nov-dic 2026): Boca del Cerro bloque 2 (máx r 0.92, −1.4 °C; mín r 0.78, +0.9 °C) y Balancán bloque 4 contra San Pedro
# (máx r 0.91, +1.7 °C; mín r 0.83, +0.7 °C). Centésimas de °C. Lectura informativa: la máxima y mínima oficiales siguen siendo las del boletín.
TEMP = {'15B2D2FA': ('Boca del Cerro', 2), '1564323C': ('Balancán', 4)}


def temperatura(ahora):
    from zoneinfo import ZoneInfo
    mx = ZoneInfo('America/Mexico_City')
    desde = ahora - timedelta(hours=30)
    serie = {a: {} for a in TEMP}
    for a in TEMP:
        q = [('platforms', a), ('timeFrom', desde.strftime('%Y-%m-%dT%H:%M:%S.000Z')), ('timeTo', ahora.strftime('%Y-%m-%dT%H:%M:%S.000Z')),
             ('pageSize', 500), ('sortField', 'time'), ('asc', 'false')]
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q),
                          headers={'User-Agent': 'Mozilla/5.0 (Agente Hidrometeorologico)', 'Accept': 'application/json'}), timeout=60))
        except Exception as e:
            print(a, 'temperatura sin respuesta:', type(e).__name__); continue
        for r in d.get('data') or []:
            ext = r.get('externalData') or ''
            if r.get('infoCd') not in ('G', '?') or not ext.startswith(('b', '`')) or ext[2:3] != '1':
                continue
            bl = bloque(ext, TEMP[a][1])
            if not bl:
                continue
            t0 = datetime.fromisoformat(r['time'][:19]).replace(tzinfo=timezone.utc, minute=0, second=0)
            for j, v in enumerate(bl):
                if 0 < v < 4500:
                    serie[a][t0 - timedelta(minutes=10 * j)] = v / 100
    out = []
    hoy8 = datetime.now(mx).replace(hour=8, minute=0, second=0, microsecond=0)
    if datetime.now(mx) < hoy8:
        hoy8 -= timedelta(days=1)
    for a, (nom, _) in TEMP.items():
        s = serie[a]
        if not s:
            continue
        tu = max(s)
        if (ahora - tu).total_seconds() > 3 * 3600:
            continue
        dia = [v for t, v in s.items() if t >= hoy8.astimezone(timezone.utc)]
        out.append({'estacion': nom, 'id_goes': a, 'temp_c': round(s[tu], 1), 'hora_utc': tu.strftime('%Y-%m-%dT%H:%MZ'),
                    'max_desde_08_c': round(max(dia), 1) if dia else None, 'min_desde_08_c': round(min(dia), 1) if dia else None,
                    'min_ultimas_24h_c': round(min(v for t, v in s.items() if (ahora - t).total_seconds() <= 86400), 1)})
    json.dump({'run_utc': ahora.strftime('%Y-%m-%dT%H:%M:%SZ'),
               'fuente': 'Estación de CONAGUA vía satélite GOES (NOAA DADDS); canal de temperatura confirmado contra el boletín CONAGUA; lectura informativa',
               'estaciones': out}, open('data/goes_conagua/temperatura.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(out), 'temperaturas GOES')


if __name__ == '__main__':
    main()
    try:
        temperatura(datetime.now(timezone.utc))
    except Exception as e:
        print('temperatura GOES:', e)
    try:
        niveles(datetime.now(timezone.utc))
    except Exception as e:
        print('niveles GOES:', e)
