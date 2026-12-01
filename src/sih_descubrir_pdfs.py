"""Extrae la tabla 'Umbral 12h (mm)' de 'Datos Horarios de Precipitacion.pdf' del SIH (archivo de abr-2023) para Tabasco, Chiapas, Veracruz y Campeche."""
import json, re, requests, subprocess
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
u='https://sih.conagua.gob.mx/docs/Datos%20Horarios%20de%20Precipitacion.pdf'
r=requests.get(u,headers=H,timeout=90);Path('/tmp/h.pdf').write_bytes(r.content)
t=subprocess.run(['pdftotext','-layout','/tmp/h.pdf','-'],capture_output=True,text=True).stdout
rx=re.compile(r'^\s*(.+?)\s{2,}(.+?)\s{2,}([\d.]+)\s+(\d{4}/\d{2}/\d{2} \d{2}:\d{2})\s+([\d.]+)\s*$')
rows=[];prev=''
for l in t.splitlines():
    m=rx.match(l)
    if m:
        est=m.group(1).strip()
        if not re.search(r'\b(Tab|Chis|Ver|Camp)\.',est) and prev:est=(prev+' '+est).strip()
        rows.append({'estacion':est,'municipio':m.group(2).strip(),'umbral_12h_mm':float(m.group(3)),'fecha':m.group(4),'mm':float(m.group(5))});prev=''
    else:
        s=l.strip()
        prev=s if s and len(s)<45 and not any(k in s for k in ('Estación','Precipitación','Datos horarios')) else ''
sel=[x for x in rows if re.search(r'(Tab|Chis|Ver|Camp)\.',x['estacion'])]
Path('data/sih_lluvia/umbrales_12h_sih_2023.json').write_text(json.dumps({'fuente':'CONAGUA-SIH, Datos Horarios de Precipitacion.pdf (archivo del 13-abr-2023; corte 12-abr-2023)','url':u,'total_pdf':len(rows),'estaciones':sel},ensure_ascii=False,indent=1),encoding='utf-8')
print(len(rows),len(sel))
