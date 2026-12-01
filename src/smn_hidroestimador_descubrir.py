"""Descarga (1-dic-2026) las capas de afectaciones de la inundación de 2020 del mapa RMGIR (Proyecto Mesoamérica) y el texto del comunicado
de Bienestar del censo de damnificados. Sólo para la validación de localidades del modelo; se guardan en data/fuentes_publicas/afectaciones_2020/."""
import json, re, requests
from pathlib import Path
H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152'}
O=Path('data/fuentes_publicas/afectaciones_2020');O.mkdir(parents=True,exist_ok=True)
S='http://rmgir.proyectomesoamerica.org/server/rest/services/Hosted/'
capas={'localidades_sedatu':S+'lOCALIDADES_SEDATU/FeatureServer/0','municipios_sedatu':S+'Tabasco_concentrado_VivAfect/FeatureServer/0',
 'localidades_pc_tabasco_20201106':S+'LocalidadesAfectadas/FeatureServer/0','refugios_20201113':S+'Refugios_Temporales_13_de_Nov_1200/FeatureServer/0',
 'zonas_inundadas_tabasco':S+'INUNDACION_TABASCO/FeatureServer/0'}
res={}
for k,u in capas.items():
    try:
        meta=requests.get(u+'?f=json',headers=H,timeout=60).json()
        feats=[];off=0
        while True:
            j=requests.get(u+'/query',params={'where':'1=1','outFields':'*','f':'geojson','resultOffset':off,'resultRecordCount':2000,'outSR':4326},headers=H,timeout=120).json()
            f=j.get('features',[]);feats+=f
            if len(f)<2000 or k=='zonas_inundadas_tabasco' and len(feats)>=20000:break
            off+=2000
        (O/f'{k}.geojson').write_text(json.dumps({'type':'FeatureCollection','fuente':u,'descripcion':meta.get('description') or meta.get('name'),'features':feats},ensure_ascii=False),encoding='utf-8')
        res[k]={'n':len(feats),'campos':[x.get('name') for x in meta.get('fields',[])],'ejemplo':(feats[0]['properties'] if feats else None)}
    except Exception as e:res[k]={'error':str(e)[:200]}
try:
    t=requests.get('https://www.gob.mx/bienestar/prensa/censo-de-damnificados-en-tabasco',headers=H,timeout=60).text
    x=re.sub(r'\s+',' ',re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>',' ',t,flags=re.S));i=x.find('Consulta aquí las localidades')
    res['bienestar']={'texto':x[i:i+6000],'enlaces':sorted(set(re.findall(r'href="([^"]*(?:\.pdf|\.xlsx?|attachment|docs\.google|drive)[^"]*)"',t)))}
except Exception as e:res['bienestar']={'error':str(e)}
(O/'resumen.json').write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding='utf-8')
