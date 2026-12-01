"""Diagnóstico (1-dic-2026): detalle de capas 2011 (ANR) y de capas de comunidades afectadas del RMGIR."""
import json, re, requests
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
O=Path('data/fuentes_publicas/afectaciones_2020');res={}
A='http://servicios1.cenapred.unam.mx:6080/arcgis/rest/services/ANR/Eventos/MapServer/'
R='http://rmgir.proyectomesoamerica.org/server/rest/services/Hosted/'
urls={f'ANR_{i}':A+str(i) for i in (33,34,35,36,37,38)}
for s in []:urls['RMGIR_'+s]=R+s+'/FeatureServer/0'
try:
    j=requests.get(R+'?f=json',headers=H,timeout=60).json();res['rmgir_servicios']=[x['name'] for x in j.get('services',[])]
except Exception as e:res['rmgir_servicios']=str(e)
for k,u in urls.items():
    try:
        m=requests.get(u+'?f=json',headers=H,timeout=60).json()
        d={'nombre':m.get('name'),'tipo':m.get('type'),'geom':m.get('geometryType'),'desc':(m.get('description') or '')[:500],'sublayers':[(s['id'],s['name']) for s in m.get('subLayers',[])],'campos':[f['name'] for f in m.get('fields') or []]}
        if m.get('geometryType'):
            q=requests.get(u+'/query',params={'where':'1=1','returnCountOnly':'true','f':'json'},headers=H,timeout=60).json();d['n']=q.get('count')
            q=requests.get(u+'/query',params={'where':'1=1','outFields':'*','returnGeometry':'false','resultRecordCount':3,'f':'json'},headers=H,timeout=60).json();d['ejemplo']=[f.get('attributes') for f in q.get('features',[])]
        res[k]=d
    except Exception as e:res[k]=str(e)[:200]

import pathlib
for i in (33,34,35,36,37):
    try:
        g=requests.get(A+f'{i}/query',params={'where':'1=1','outFields':'*','f':'geojson','outSR':4326},headers=H,timeout=180).json()
        (O/f'anr_2011_capa{i}.geojson').write_text(json.dumps(g,ensure_ascii=False),encoding='utf-8')
    except Exception as e:res[f'descarga_{i}']=str(e)[:200]
(O/'capas_2011.json').write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding='utf-8')
