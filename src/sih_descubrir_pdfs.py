"""Lista los PDF que enlaza la portada del SIH (1-dic-2026: reportes de lluvia de 6, 13, 18 y 21 h). Sólo diagnóstico."""
import re, json, requests
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
out={}
for u in ['https://sih.conagua.gob.mx/','https://sih.conagua.gob.mx/index.html']:
    try:
        t=requests.get(u,headers=H,timeout=60).text
        out[u]=sorted(set(re.findall(r'(?:href|src)=["\']([^"\']+\.pdf[^"\']*)',t,re.I)))
        i=t.find('Productos generados');out[u+'#fragmento']=re.sub(r'\s+',' ',t[i:i+4000]) if i>=0 else None
    except Exception as e:out[u]=str(e)
for f in ['precipitacion6horas','precipitacion13horas','precipitacion18horas','precipitacion21horas','precipitacionacumulada','precipitacion']:
    u=f'https://sih.conagua.gob.mx/docs/{f}.pdf'
    try:r=requests.head(u,headers=H,timeout=30,allow_redirects=True);out[u]=[r.status_code,r.headers.get('content-type'),r.headers.get('last-modified')]
    except Exception as e:out[u]=str(e)
Path('data/sih_lluvia/descubrir_pdfs.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
print(json.dumps(out,ensure_ascii=False)[:4000])
