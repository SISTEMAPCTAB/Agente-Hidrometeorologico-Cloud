"""Diagnóstico (1-dic-2026): fuentes de afectaciones 2020 que mandó Gilberto (Bienestar y RMGIR)."""
import json, re, requests
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
out={}
try:
    t=requests.get('https://www.gob.mx/bienestar/prensa/censo-de-damnificados-en-tabasco',headers=H,timeout=60).text
    out['bienestar_texto']=re.sub(r'\s+',' ',re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>',' ',t,flags=re.S))[:12000]
    out['bienestar_enlaces']=sorted(set(x for x in re.findall(r'href="([^"]+)"',t) if re.search(r'\.(pdf|xlsx?|csv|zip)|attachment',x,re.I)))
except Exception as e:out['bienestar_error']=str(e)
I='b11ae483f0e6465da8fa9d16353419fd';B='https://rmgir.proyectomesoamerica.org/portal/sharing/rest/content/items/'+I
for k,u in (('item',B+'?f=json'),('data',B+'/data?f=json')):
    try:out['rmgir_'+k]=requests.get(u,headers=H,timeout=60).json()
    except Exception as e:out['rmgir_'+k+'_error']=str(e)
Path('data/fuentes_publicas/hidroestimador_diagnostico.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
