"""Descarga 'Datos Horarios de Precipitacion.pdf' del SIH (reportes 8:00 -> 6, 13, 18 y 21 h) y guarda texto de muestra. Diagnóstico."""
import json, requests, subprocess
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
u='https://sih.conagua.gob.mx/docs/Datos%20Horarios%20de%20Precipitacion.pdf'
r=requests.get(u,headers=H,timeout=90);Path('/tmp/h.pdf').write_bytes(r.content)
t=subprocess.run(['pdftotext','-layout','/tmp/h.pdf','-'],capture_output=True,text=True).stdout
lin=t.splitlines()
tab=[l for l in lin if 'Tabasco' in l or 'TAB' in l][:40]
out={'status':r.status_code,'bytes':len(r.content),'last_modified':r.headers.get('last-modified'),'paginas_texto':len(t),
 'inicio':'\n'.join(lin[:60]),'tabasco':tab,'chiapas':[l for l in lin if 'Chiapas' in l or 'CHIS' in l][:15]}
Path('data/sih_lluvia/descubrir_pdfs.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
