import json, re, subprocess
from datetime import datetime, timedelta
from pathlib import Path

SRC=Path('data/latest/FUENTE2.txt')
OUT=Path('data/presas/historico_mensual.json')
OUT.parent.mkdir(parents=True,exist_ok=True)
NAMO={'Angostura':533.0,'Malpaso':182.5}

def num(s):
    s=str(s).replace(',','') if ',' in str(s) and '.' in str(s) else str(s).replace(',','.')
    try:return float(s)
    except:return None

def parse(txt):
    dm=re.search(r'(\d{2}) DE ([A-ZÁÉÍÓÚÑ]+) DEL (\d{4})',txt,re.I)
    hm=re.search(r'(\d{2}:\d{2}) horas',txt,re.I)
    months={'enero':1,'febrero':2,'marzo':3,'abril':4,'mayo':5,'junio':6,'julio':7,'agosto':8,'septiembre':9,'octubre':10,'noviembre':11,'diciembre':12}
    if not dm:return []
    day,mon,year=int(dm.group(1)),months.get(dm.group(2).lower()),int(dm.group(3))
    if not mon:return []
    hh,mm=(map(int,(hm.group(1) if hm else '08:00').split(':')))
    stamp=datetime(year,mon,day,hh,mm).isoformat()+'-06:00'
    out=[]
    for name in ('Angostura','Malpaso'):
        m=re.search(rf'^{name}\s+(.+)$',txt,re.M|re.I)
        if not m:continue
        vals=[num(x) for x in m.group(1).split()]
        vals=[v for v in vals if v is not None]
        if len(vals)>=12:
            actual,pct,dif_curve=vals[4],vals[5],vals[7]
            out.append({'fecha_hora':stamp,'presa':name,'nivel':actual,'namo':NAMO[name],'curva_guia':actual-dif_curve,'dif_curva':dif_curve,'pct_llenado':pct})
            continue
        # 30-nov-2026: formato de 10-11 cifras; par de elevaciones (ayer, hoy) con el volumen entre ellas; % = volumen / capacidad útil.
        # La curva guía del boletín no coincide con la gráfica oficial del OCFS: ya no se guarda.
        for i in range(1,len(vals)-2):
            if vals[i]>50 and abs(vals[i]-vals[i+2])<1.5 and vals[i+1]>vals[i] and vals[i-1]>vals[i+1]:
                out.append({'fecha_hora':stamp,'presa':name,'nivel':vals[i+2],'namo':NAMO[name],'curva_guia':None,'dif_curva':None,'pct_llenado':round(vals[i+1]/vals[i-1]*100,2)})
                break
    return out

def git_versions():
    texts=[]
    if SRC.exists():texts.append(SRC.read_text(encoding='utf-8',errors='ignore'))
    try:
        shas=subprocess.check_output(['git','log','--format=%H','--','data/latest/FUENTE2.txt'],text=True).splitlines()
        for sha in shas[:120]:
            try:texts.append(subprocess.check_output(['git','show',f'{sha}:data/latest/FUENTE2.txt'],text=True,stderr=subprocess.DEVNULL))
            except:pass
    except:pass
    return texts

rows={}
for txt in git_versions():
    for r in parse(txt):
        k=(r['fecha_hora'][:10],r['presa'])
        if k not in rows or (rows[k].get('curva_guia') is None and r.get('curva_guia') is not None):rows[k]=r  # un registro por día y presa
allrows=sorted(rows.values(),key=lambda r:r['fecha_hora'])
if allrows:
    last=max(datetime.fromisoformat(r['fecha_hora']) for r in allrows)
    current_start=last.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
    prev_end=current_start-timedelta(seconds=1)
    prev_start=prev_end.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
    allrows=[r for r in allrows if datetime.fromisoformat(r['fecha_hora'])>=prev_start]
OUT.write_text(json.dumps(allrows,ensure_ascii=False,indent=2),encoding='utf-8')
print(f'Historico mensual presas: {len(allrows)} registros')
