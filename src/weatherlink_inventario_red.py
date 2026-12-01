"""Paso 1b: abre el mapa público de WeatherLink en un navegador, centrado en la zona de interés, y guarda las peticiones de datos
que hace el mapa (para identificar el servicio que lista estaciones) y sus respuestas JSON. Sólo diagnóstico."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('data/weatherlink/inventario');OUT.mkdir(parents=True,exist_ok=True)
reqs=[];bodies={}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1400,'height':1000})
    def on_resp(r):
        u=r.url
        if not any(x in u for x in ('google-analytics','googletagmanager','fonts.g','doubleclick')) and not u.split('?')[0].endswith(('.css','.svg','.woff2','.woff','.ttf')):
            reqs.append([r.status,u[:300]])
            try:
                ct=r.headers.get('content-type','')
                if ('json' in ct or 'javascript' in ct) and len(bodies)<40 and not u.split('?')[0].endswith('.js'):bodies[u[:200]]=r.text()[:200000]
            except Exception:pass
    pg.on('response',on_resp)
    for url in ['https://www.weatherlink.com/map/fefb3d52-6c19-4922-b679-c1302e724124','https://www.weatherlink.com/map']:
        try:pg.goto(url,timeout=60000,wait_until='networkidle')
        except Exception as e:reqs.append(['goto-error',url,str(e)[:100]])
        pg.wait_for_timeout(6000)
        try:
            pg.mouse.move(700,500);pg.mouse.wheel(0,-300);pg.wait_for_timeout(4000);pg.mouse.wheel(0,300);pg.wait_for_timeout(4000)
        except Exception:pass
    b.close()
(OUT/'red.json').write_text(json.dumps({'peticiones':reqs,'json':bodies},ensure_ascii=False,indent=1),encoding='utf-8')
print(len(reqs),'peticiones;',len(bodies),'json');print('\n'.join(str(r) for r in reqs[:200]))
