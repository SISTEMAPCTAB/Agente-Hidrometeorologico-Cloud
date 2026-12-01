"""Paso 1c: extrae de map.js/constants.js del mapa de WeatherLink las rutas de datos y el código alrededor de ellas."""
import re, json, requests
from pathlib import Path
B='https://www.weatherlink.com/js/10.0.7.4-c92a18e7/map/'
out={}
for f in ['map.js','constants.js','search-dropdown.js']:
    try:t=requests.get(B+f,timeout=40,headers={'User-Agent':'Mozilla/5.0'}).text
    except Exception as e:out[f]=str(e);continue
    hits=[]
    for m in re.finditer(r'(data/|bbox|stationList|getBounds|ajax|\.get\(|url\s*:)',t):
        hits.append(t[max(0,m.start()-160):m.end()+220].replace('\n',' '))
    out[f]={'len':len(t),'hits':hits[:80]}
Path('data/weatherlink/inventario/js.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
