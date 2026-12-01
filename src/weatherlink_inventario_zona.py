"""Paso 2: descarga la lista de estaciones públicas del mapa de WeatherLink (/map/data), filtra la zona de interés, la compara con las que
ya sigue el Agente y revisa cada estación nueva (/map/data/station/<uuid>): nombre, edad del dato y si trae lluvia. Sólo inventario."""
import json, time, requests
from pathlib import Path
B='https://www.weatherlink.com';H={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/152','Accept':'application/json,*/*','X-Requested-With':'XMLHttpRequest','Referer':B+'/map'}
OUT=Path('data/weatherlink/inventario');W,S,E,N=-94.6,15.6,-89.2,18.9
raw=requests.get(B+'/map/data',headers=H,timeout=120).json()
(OUT/'muestra_map_data.json').write_text(json.dumps(raw[:3] if isinstance(raw,list) else {k:(v[:3] if isinstance(v,list) else v) for k,v in list(raw.items())[:5]},ensure_ascii=False,indent=1),encoding='utf-8')
items=raw if isinstance(raw,list) else next((v for v in raw.values() if isinstance(v,list)),[])
def ll(x):
    if isinstance(x,dict):
        for a,b in (('lat','lng'),('lat','lon'),('latitude','longitude'),('fLat','fLng')):
            if a in x and b in x:return float(x[a]),float(x[b])
    if isinstance(x,list) and len(x)>=3:
        nums=[v for v in x if isinstance(v,(int,float))]
        if len(nums)>=2:return float(nums[0]),float(nums[1])
    return None,None
def uid(x):
    if isinstance(x,dict):
        for k in ('uuid','id','stationId','sUuid','deviceId'):
            if k in x:return str(x[k])
    if isinstance(x,list):
        for v in x:
            if isinstance(v,str) and len(v)==36:return v
    return None
conocidas=set()
for f in ['data/weatherlink/latest.json','data/weatherlink/extra_latest.json']:
    try:conocidas|={s.get('uuid') for s in json.load(open(f))['stations']}
    except Exception:pass
zona=[]
for x in items:
    la,lo=ll(x)
    if la is None:continue
    if S<=la<=N and W<=lo<=E:zona.append({'uuid':uid(x),'lat':la,'lon':lo,'ya':uid(x) in conocidas})
nuevas=[z for z in zona if not z['ya'] and z['uuid']]
for z in nuevas[:150]:
    try:
        r=requests.get(f"{B}/map/data/station/{z['uuid']}",headers=H,timeout=30);j=r.json() if r.ok else {}
        z['nombre']=j.get('sStation');z['edad_s']=j.get('ageInSeconds');z['actualizado']=j.get('lastUpdatedAt')
        txt=json.dumps(j).lower();z['lluvia']=('rain' in txt);z['campos']=[k for k in j.keys()][:40]
    except Exception as e:z['error']=str(e)[:80]
    time.sleep(0.3)
res={'total_mundo':len(items),'en_zona':len(zona),'ya_seguidas':sum(z['ya'] for z in zona),'conocidas_agente':len(conocidas),'nuevas':nuevas}
(OUT/'zona.json').write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding='utf-8')
print(res['total_mundo'],res['en_zona'],res['ya_seguidas'],len(nuevas))
