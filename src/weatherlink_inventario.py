"""Inventario de estaciones WeatherLink públicas en la zona de interés (30-nov-2026, Gilberto).
Paso 1: descubre el servicio que usa el mapa público para listar estaciones (busca rutas 'map/data/...' en la página y sus scripts)
y prueba rutas candidatas por recuadro. Guarda todo en data/weatherlink/inventario/ para revisarlo. No cambia la lista operativa."""
import json, re, sys
from pathlib import Path
import requests
BASE='https://www.weatherlink.com'
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/152 Safari/537.36','Accept':'*/*','X-Requested-With':'XMLHttpRequest','Referer':BASE+'/map'}
OUT=Path('data/weatherlink/inventario');OUT.mkdir(parents=True,exist_ok=True)
W,S,E,N=-94.6,15.6,-89.2,18.9   # Tabasco, norte de Chiapas, sur de Campeche, Petén, frontera con Veracruz
log={'rutas_en_js':[],'pruebas':[]}
try:
    html=requests.get(BASE+'/map',headers=H,timeout=40).text
    js=re.findall(r'src="([^"]+\.js[^"]*)"',html)
    txt=html
    for s in js[:25]:
        u=s if s.startswith('http') else BASE+('' if s.startswith('/') else '/')+s
        try:txt+='\n'+requests.get(u,headers=H,timeout=40).text
        except Exception as e:log['pruebas'].append(['js',u,str(e)[:80]])
    log['rutas_en_js']=sorted(set(re.findall(r'["\'`](/?map/data/[A-Za-z0-9_/${}.\-]+)',txt)))[:200]
except Exception as e:
    log['error_html']=str(e)[:200]
cands=[f'/map/data/bbox/{W}/{S}/{E}/{N}', f'/map/data/bbox/{W}/{S}/{E}/{N}/7', f'/map/data/stations?bbox={W},{S},{E},{N}',
       f'/map/data/bbox?west={W}&south={S}&east={E}&north={N}', f'/map/data/stations/{W}/{S}/{E}/{N}']
for r in log['rutas_en_js']:
    if 'bbox' in r.lower() or 'stations' in r.lower():
        cands.append(re.sub(r'\$\{[^}]+\}','7',r.replace('${west}',str(W))))
for c in cands:
    u=BASE+('' if c.startswith('/') else '/')+c
    try:
        r=requests.get(u,headers=H,timeout=40)
        body=r.text
        log['pruebas'].append([c,r.status_code,len(body),body[:300]])
        if r.ok and body.strip().startswith(('[','{')) and len(body)>200:
            (OUT/'respuesta_bbox.json').write_text(body,encoding='utf-8')
    except Exception as e:log['pruebas'].append([c,'error',str(e)[:120]])
(OUT/'descubrimiento.json').write_text(json.dumps(log,ensure_ascii=False,indent=1),encoding='utf-8')
print(json.dumps(log,ensure_ascii=False)[:3000])
