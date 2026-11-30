# Versión estable restaurada del apartado WeatherLink/CONAGUA.
import json
import re
from pathlib import Path

F1 = Path('data/latest/FUENTE1.txt')
F2 = Path('data/latest/FUENTE2.txt')
OUT_DIR = Path('data/niveles/Clima_CONAGUA')
OUT = OUT_DIR / 'ultimo_corte.json'
STATE = OUT_DIR / 'Estado_Clima_CONAGUA.json'
HIST = OUT_DIR / 'historico.json'   # 25-nov-2026 (Modelo V111fi): máx./mín. diarias del boletín 8 am por estación, 120 días (ondas de calor/frío)


def header(text, key):
    m = re.search(rf'^{re.escape(key)}:\s*(.+)$', text, re.M | re.I)
    return m.group(1).strip() if m else None


def nums(text):
    return [float(x.replace(',', '')) for x in re.findall(r'(?<![A-Za-z])[-+]?\d+(?:,\d{3})*(?:\.\d+)?', text)]


def plausible_temp(tmax, tmin):
    return 10 <= tmax <= 55 and -5 <= tmin <= 40 and tmax >= tmin


def local_name(line):
    names = [
        'Samaria','Oxolotán','Puyacatengo','Tapijulapa','San Joaquín','Teapa','González',
        'Pueblo Nuevo','Gaviotas','Muelle','Porvenir','Observatorio de Villahermosa (OBS-TB)',
        'Salto de Agua','Macuspana','Boca del Cerro','San Pedro'
    ]
    low = line.lower().lstrip('* ').strip()
    for name in names:
        if low.startswith(name.lower()):
            return 'El Muelle' if name == 'Muelle' else name
    return None


LAYOUT_MARKER = '===== GASTOS_LAYOUT_FUENTE2 ====='


def parse_fuente2(text):
    rows = []
    msg = header(text, 'FECHA/HORA MENSAJE')
    rec = header(text, 'FECHA/HORA RECOLECCIÓN')
    # El respaldo Gmail anexa una segunda lectura del mismo PDF (para gastos).
    # Para clima sólo se usa la primera lectura; la copia de gastos no se toca.
    body = text.split(LAYOUT_MARKER, 1)[0]
    seen = set()
    for raw in body.splitlines():
        line = raw.strip()
        name = local_name(line)
        if not name or name in seen:
            continue
        n = nums(line)
        # Formato local: ... precip, Tmax, Tmin, diferencia 24h, diferencia NAMO.
        # Sólo se acepta cuando Tmax/Tmin son físicamente plausibles; de lo contrario queda s/d.
        rain = tmax = tmin = None
        if len(n) >= 5:
            cand_rain, cand_tmax, cand_tmin = n[-5], n[-4], n[-3]
            if 0 <= cand_rain <= 500 and plausible_temp(cand_tmax, cand_tmin):
                rain, tmax, tmin = cand_rain, cand_tmax, cand_tmin
        elif len(n) == 3:
            # Fila sin escalas (Observatorio de Villahermosa): sólo precip, Tmax, Tmin.
            if 0 <= n[0] <= 500 and plausible_temp(n[1], n[2]):
                rain, tmax, tmin = n[0], n[1], n[2]
        if rain is None and tmax is None and tmin is None:
            continue
        seen.add(name)
        rows.append({
            'estacion': name,
            'lluvia_24h_mm': rain,
            'temp_max_c': tmax,
            'temp_min_c': tmin,
            'fecha_hora_mensaje': msg,
            'fecha_hora_recoleccion': rec,
            'fuente': 'CONAGUA Tabasco / FUENTE2',
            'estado_dato': 'observado'
        })
    # Bloque "* Estaciones Automaticas": una fila por estación con sólo la precipitación
    # ("* HUIMANGUILLO (INIFAP) 177.8"). Antes no se leía. Exactamente un número al final;
    # "N/A" o celdas vacías no generan fila (nunca se convierten a cero).
    auto_rx = re.compile(r'^\*\s*([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ0-9 ().\-]*?[A-ZÁÉÍÓÚÜÑ0-9)])\s+(\d{1,3}(?:\.\d+)?)\s*$')
    for raw in body.splitlines():
        m = auto_rx.match(raw.strip())
        if not m:
            continue
        name, val = re.sub(r'\s+', ' ', m.group(1)).strip(), float(m.group(2))
        if (local_name(name) or '').lower() == name.lower() or name in seen or not 0 <= val <= 500:
            continue
        seen.add(name)
        rows.append({
            'estacion': name,
            'lluvia_24h_mm': val,
            'temp_max_c': None,
            'temp_min_c': None,
            'fecha_hora_mensaje': msg,
            'fecha_hora_recoleccion': rec,
            'fuente': 'CONAGUA Tabasco / FUENTE2 · estación automática',
            'tipo': 'automatica',
            'estado_dato': 'observado'
        })
    return rows


def parse_fuente1(text):
    rows = []
    msg = header(text, 'FECHA/HORA MENSAJE')
    rec = header(text, 'FECHA/HORA RECOLECCIÓN')
    code_rx = re.compile(r'^(BHG\d+|AFT\d+|AF\d+|OB\d+|PIAE|ACNA\d+|ACFE\d+|APC\d+|ATUX\d+|CT\d+|CLIM-?\d+)\s+(.+)$', re.I)
    # 30-nov-2026: el boletín trae dos columnas de estaciones en la misma línea (p. ej. 'BHG4 ... AF15 ...'); se separan
    # por código para que una estación no tome los números de la de al lado.
    split_rx = re.compile(r'(?=(?<!\S)(?:BHG\d+|AFT\d+|AF\d+|OB\d+|PIAE|ACNA\d+|ACFE\d+|APC\d+|ATUX\d+|CT\d+|CLIM-?\d+)\s)', re.I)
    segs = [sg.strip() for raw in text.splitlines() for sg in split_rx.split(raw.strip()) if sg.strip()]
    for line in segs:
        m = code_rx.match(line)
        if not m:
            continue
        code, rest = m.group(1), m.group(2)
        n = nums(rest)
        if len(n) < 3:
            continue
        cand_rain, cand_tmax, cand_tmin = n[-3], n[-2], n[-1]
        if not (0 <= cand_rain <= 500 and plausible_temp(cand_tmax, cand_tmin)):
            continue
        # 30-nov-2026: filas hidrométricas sin columnas de clima (p. ej. BHG10 Santo Domingo: NAMO, nivel, gasto, nivel,
        # gasto, lluvia) daban 'lluvia' = nivel (455 mm) y 'temperaturas' = gasto y lluvia. Una lluvia grande que repite
        # un número anterior de la fila es una elevación, no lluvia.
        if cand_rain > 50 and cand_rain in n[:-3]:
            continue
        first_num = re.search(r'(?<![A-Za-z])[-+]?\d', rest)
        label = rest[:first_num.start()].strip() if first_num else rest.strip()
        label = re.sub(r'\s+', ' ', label).strip(' -')
        if not label:
            label = code
        rows.append({
            'codigo': code,
            'estacion': label,
            'lluvia_24h_mm': cand_rain,
            'temp_max_c': cand_tmax,
            'temp_min_c': cand_tmin,
            'fecha_hora_mensaje': msg,
            'fecha_hora_recoleccion': rec,
            'fuente': 'OCFS Frontera Sur / FUENTE1',
            'estado_dato': 'observado'
        })
    # Deduplicar por código conservando la última fila válida del boletín.
    d = {}
    for r in rows:
        d[r.get('codigo') or r['estacion']] = r
    return list(d.values())


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    t1 = F1.read_text(encoding='utf-8-sig') if F1.exists() else ''
    t2 = F2.read_text(encoding='utf-8-sig') if F2.exists() else ''
    r2 = parse_fuente2(t2)
    r1 = parse_fuente1(t1)
    payload = {'conagua_tabasco': r2, 'frontera_sur': r1}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    state = {
        'complete': bool(r1 or r2),
        'conagua_tabasco_estaciones_con_clima': len(r2),
        'frontera_sur_estaciones_con_clima': len(r1),
        'regla': 'Sólo se publican lluvia y temperaturas cuando la fila contiene valores numéricos estructurados y físicamente plausibles. Ausencia = s/d; nunca se inventa ni se convierte a cero.'
    }
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    try:
        historico(r2)
    except Exception as e:
        print('historico clima:', e)
    print(json.dumps(state, ensure_ascii=False))


def historico(rows, H=None):
    """Guarda por fecha DEL DATO (día anterior al boletín de las 8 am) la máxima y mínima de cada estación de CONAGUA Tabasco."""
    import datetime as _dt
    H = H if H is not None else (json.loads(HIST.read_text(encoding='utf-8')) if HIST.exists() else {})
    for r in rows:
        f = str(r.get('fecha_hora_mensaje') or '')[:10]
        if not f or r.get('estado_dato') != 'observado':
            continue
        dia = (_dt.date.fromisoformat(f) - _dt.timedelta(days=1)).isoformat()
        tx, tn = r.get('temp_max_c'), r.get('temp_min_c')
        if tx is None and tn is None:
            continue
        H.setdefault(dia, {})[r['estacion']] = {'max': tx, 'min': tn, 'lluvia': r.get('lluvia_24h_mm')}
    for k in sorted(H)[:-120]:
        H.pop(k)
    HIST.write_text(json.dumps(H, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    return H


def rellenar_desde_archivo():
    """Uso único: reconstruye el histórico con data/archive/*/FUENTE2.txt."""
    H = json.loads(HIST.read_text(encoding='utf-8')) if HIST.exists() else {}
    for f in sorted(Path('data/archive').glob('*/FUENTE2.txt')):
        try:
            H = historico(parse_fuente2(f.read_text(encoding='utf-8-sig')), H)
        except Exception as e:
            print('archivo', f, e)
    print('días en histórico:', len(H))


if __name__ == '__main__':
    import sys
    if '--rellenar' in sys.argv:
        rellenar_desde_archivo()
    main()
