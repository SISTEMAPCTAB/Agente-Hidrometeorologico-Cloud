"""Diagnóstico (1-dic-2026): qué ofrece el SMN del Hidroestimador (imágenes o datos en malla). Lista enlaces e imágenes de la página
y prueba las rutas de archivos que encuentre (HEAD: tipo y tamaño)."""
import re, json, requests
from pathlib import Path
from urllib.parse import urljoin
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
U='https://smn.conagua.gob.mx/es/14-smn-general/observando-el-tiempo/41-estimacion-de-lluvias-con-satelite-a-tiempo-real'
out={'pagina':U}
try:
    r=requests.get(U,headers=H,timeout=60);t=r.text;out['status']=r.status_code
    i=t.lower().find('hidroestim');out['texto']=re.sub(r'<[^>]+>',' ',t[max(0,i-500):i+6000]) if i>=0 else re.sub(r'<[^>]+>',' ',t)[:4000]
    links=set(urljoin(U,x) for x in re.findall(r'(?:href|src|data-src)=["\']([^"\']+)',t))
    out['enlaces']=sorted(l for l in links if re.search(r'hidro|satel|lluv|precip|estim|\.(gif|png|jpg|txt|csv|asc|tif|tiff|kmz|kml|nc|grb|grib2?|zip|dat)(\?|$)',l,re.I))[:150]
    pr={}
    for l in out['enlaces'][:60]:
        if re.search(r'\.(txt|csv|asc|tif|tiff|kmz|kml|nc|grb|grib2?|zip|dat|gif|png|jpg)(\?|$)',l,re.I):
            try:h=requests.head(l,headers=H,timeout=30,allow_redirects=True);pr[l]=[h.status_code,h.headers.get('content-type'),h.headers.get('content-length'),h.headers.get('last-modified')]
            except Exception as e:pr[l]=str(e)[:80]
    out['archivos']=pr
except Exception as e:out['error']=str(e)[:300]
Path('data/fuentes_publicas/hidroestimador_diagnostico.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
