"""Viento registrado en aeropuertos (METAR, NOAA Aviation Weather Center), 25-dic-2026 (Gilberto).
Veracruz, Minatitlán, Villahermosa y Ciudad del Carmen. Escribe data/viento/metar.json con el mismo formato que usa el mapa
para las WeatherLink de la SEMAR (wind_mph, wind_gust_mph, wind_dir_deg, observed_utc, age_seconds)."""
import json, datetime as dt
from pathlib import Path
import requests
EST = {'MMVR': 'Aeropuerto de Veracruz (METAR)', 'MMMT': 'Aeropuerto de Minatitlán (METAR)',
       'MMVA': 'Aeropuerto de Villahermosa (METAR)', 'MMCE': 'Aeropuerto de Cd. del Carmen (METAR)'}
OUT = Path('data/viento/metar.json')
def main():
    ahora = dt.datetime.now(dt.timezone.utc)
    url = 'https://aviationweather.gov/api/data/metar?ids=' + ','.join(EST) + '&format=json'
    out = {'fuente': 'NOAA Aviation Weather Center (METAR)', 'url': url, 'run_utc': ahora.isoformat(), 'stations': []}
    try:
        d = requests.get(url, timeout=40, headers={'User-Agent': 'AMH-TAB modelo hidrologico'}).json()
    except Exception as e:
        out['error'] = str(e)[:200]; d = []
    vistos = set()
    for m in sorted(d, key=lambda x: x.get('obsTime') or 0, reverse=True):
        k = m.get('icaoId')
        if k not in EST or k in vistos:
            continue
        vistos.add(k)
        t = dt.datetime.fromtimestamp(m['obsTime'], dt.timezone.utc) if m.get('obsTime') else None
        kt = m.get('wspd'); g = m.get('wgst'); dr = m.get('wdir')
        out['stations'].append({'nombre': EST[k], 'icao': k, 'latitude': m.get('lat'), 'longitude': m.get('lon'),
            'wind_mph': round(kt * 1.15078, 1) if isinstance(kt, (int, float)) else None,
            'wind_gust_mph': round(g * 1.15078, 1) if isinstance(g, (int, float)) else None,
            'wind_dir_deg': dr if isinstance(dr, (int, float)) and kt else None,   # 'VRB' = variable y calma (00000KT): sin rumbo
            'observed_utc': t.isoformat() if t else None, 'age_seconds': int((ahora - t).total_seconds()) if t else None,
            'raw': m.get('rawOb')})
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('METAR', len(out['stations']), out.get('error', ''))
if __name__ == '__main__':
    main()
