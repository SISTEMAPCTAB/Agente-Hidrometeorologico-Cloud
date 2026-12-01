"""Diagnóstico (1-dic-2026): capas de 2011 en los servicios del Atlas Nacional de Riesgos (CENAPRED) y del RMGIR."""
import json, re, requests
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
O=Path('data/fuentes_publicas/afectaciones_2020');res={}
for base in ['http://servicios1.cenapred.unam.mx:6080/arcgis/rest/services/ANR/Eventos/MapServer','http://servicios1.cenapred.unam.mx:6080/arcgis/rest/services?f=json',
             'http://servicios1.cenapred.unam.mx:6080/arcgis/rest/services/Eventos?f=json','http://rmgir.proyectomesoamerica.org/server/rest/services/Hosted?f=json']:
    try:
        j=requests.get(base+('' if '?' in base else '?f=json'),headers=H,timeout=90).json()
        if 'layers' in j:res[base]=[(l['id'],l['name']) for l in j['layers'] if re.search(r'2011|tabasco',l['name'],re.I)]
        else:res[base]={'folders':j.get('folders'),'services':[s.get('name') for s in j.get('services',[]) if re.search(r'2011|tabasco|inund',s.get('name',''),re.I)]}
    except Exception as e:res[base]=str(e)[:200]
(O/'capas_2011.json').write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding='utf-8')
