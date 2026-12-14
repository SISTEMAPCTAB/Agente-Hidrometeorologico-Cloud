#!/usr/bin/env python3
# Producto aislado del Agente de Pronostico. Lee FUENTE1 para hidrometría general
# y selecciona la fuente más reciente disponible para la extracción de Peñitas.
import json,re,unicodedata
from pathlib import Path
from datetime import datetime,timezone

SRC=Path("data/latest/FUENTE1.txt")
SRC2=Path("data/latest/FUENTE2.txt")
OUT=Path("data/pronostico_hidrologico/gastos_conagua.json")

ROWS={"Samaria":("Samaria","Samaria"),"Gonzalez":("González","Carrizal"),"Oxolotan":("Oxolotán","Tacotalpa"),"Tapijulapa":("Tapijulapa","La Sierra"),"Teapa":("Teapa","Teapa"),"Puyacatengo":("Puyacatengo","Puyacatengo"),"San Joaquin":("San Joaquín","Pichucalco"),"Pueblo Nuevo":("Pueblo Nuevo","La Sierra"),"Porvenir":("Porvenir","Grijalva"),"Salto de Agua":("Salto de Agua","Tulijá"),"Macuspana":("Macuspana","Puxcatán"),"Platanar":("Platanar","Platanar"),"Boca del Cerro":("Boca del Cerro","Usumacinta")}  # Boca del Cerro: 12-nov-2026, para el semáforo de estiaje

def norm(s): return "".join(c for c in unicodedata.normalize("NFD",s) if unicodedata.category(c)!="Mn").lower()
# 3-dic-2026: el boletín FUENTE1 del 2-dic traía "4..02" en Pueblo Nuevo; se partía en 4 y 2 y desplazaba las columnas
# (Q = 4 m³/s, h = 167.5 m). Puntos repetidos entre dígitos = un solo punto decimal.
def nums(s): return [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?",re.sub(r"(?<=\d)\.{2,}(?=\d)",".",s))]
def item(est,rio): return {"estacion":est,"rio":rio,"h_anterior_m":None,"q_anterior_m3s":None,"h_actual_m":None,"q_actual_m3s":None,"delta_h_m":None,"delta_q_m3s":None,"fuente_fecha_hora":None,"validacion":"sin_q_validado"}

def source_iso(txt):
 m=re.search(r"FECHA/HORA MENSAJE:\s*([^\r\n]+)",txt,re.I)
 return m.group(1).strip() if m else None

def source_time(txt):
 s=source_iso(txt)
 if not s:return None
 try:return datetime.fromisoformat(s).timestamp()
 except Exception:return None

def penitas_fuente1(txt):
 m=re.search(r"Extracc\s+Promedio\s+O\.\s*T\.\s*\(m3/s\)\s+([^\r\n]+)",txt,re.I)
 if not m:return None
 a=nums(m.group(1))
 return a[4] if len(a)>=5 else None

def penitas_fuente2(txt):
 # En FUENTE2 el PDF extrae primero la fila y después el encabezado
 # "Ext. Prom. (m3/s) en 24:00 hrs". La extracción de Peñitas es la
 # octava columna numérica de esa fila una vez eliminados separadores de miles.
 if not re.search(r"Ext\.\s*Prom\.\s*\(m3/s\)",txt,re.I):return None
 line=next((x.strip() for x in txt.splitlines() if re.match(r"^Peñitas\s+",x.strip(),re.I)),None)
 if not line:return None
 clean=re.sub(r"(?<=\d),(?=\d)","",line)
 a=nums(clean)
 if len(a)<8:return None
 q=a[7]
 return q if 0<=q<=10000 else None

def _layout_columns(block):
 # Encabezado "Escala Gasto Escala Gasto Escala Gasto Escala Gasto Precip. Máx. Min." del layout.
 # Devuelve los centros de columna para asignar cada número por su posición (no por su orden),
 # así una celda vacía (p. ej. "Gasto actual" en el boletín de 06:00) queda vacía y no se desplaza.
 for line in block.splitlines():
  if len(re.findall(r"\bEscala\b",line))>=4 and len(re.findall(r"\bGasto\b",line))>=4:
   cols=[(m.group(0),(m.start()+m.end())/2) for m in re.finditer(r"Escala|Gasto|Precip\.?|M[aá]x\.?|M[ií]n\.?",line)]
   eg=[c for c in cols if c[0] in ("Escala","Gasto")]
   if len(eg)>=8 and [c[0] for c in eg[:8]]==["Escala","Gasto"]*4:
    return cols,[c[1] for c in eg[:8]]
 return None,None

def fuente2_gastos(txt):
 # El bloque layout proviene del mismo PDF; no desplazar columnas por el texto aplanado.
 marker="===== GASTOS_LAYOUT_FUENTE2 ====="
 if marker not in txt:return {}
 block=txt.split(marker,1)[1]
 cols,eg=_layout_columns(block)
 rows={}
 for line in block.splitlines():
  m=re.match(r"^\s*([*]?\s*[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+?)\s{2,}(.+)$",line)
  if not m:continue
  key=norm(m.group(1).strip("* "))
  numeric_line=m.group(2)
  if key=="penitas":
   # La columna de porcentaje en este PDF usa decimal 82,87; no partirla en dos.
   numeric_line=re.sub(r"(?<=\d),(?=\d{2}(?:\s|$))",".",numeric_line)
  tokens=re.findall(r"(?<!\S)-?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?!\S)|(?<!\S)-?\d+(?:\.\d+)?(?!\S)",numeric_line)
  a=[float(x.replace(",","")) for x in tokens]
  if key=="penitas" and len(a)>=12:
   # Fila de presa: Ext. Prom. (m3/s) en 24:00 horas, columna 9.
   if 0<=a[8]<=10000:rows["penitas"]={"q":a[8]}
   continue
  if key not in {"samaria","oxolotan","puyacatengo","tapijulapa","san joaquin","teapa","gonzalez","pueblo nuevo","salto de agua","macuspana","boca del cerro","porvenir"}:continue
  if not cols:continue  # sin encabezado verificable no se arriesga una lectura por orden
  # Asignar cada número a la columna de encabezado más cercana por posición de carácter.
  off=m.start(2)
  cell={}
  for t in re.finditer(r"(?<!\S)-?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?!\S)|(?<!\S)-?\d+(?:\.\d+)?(?!\S)",numeric_line):
   c=off+(t.start()+t.end())/2
   j=min(range(len(cols)),key=lambda i:abs(cols[i][1]-c))
   if abs(cols[j][1]-c)>12:continue
   if cols[j][0] in ("Escala","Gasto"):
    k=eg.index(cols[j][1]) if cols[j][1] in eg else None
    if k is not None and k not in cell:cell[k]=float(t.group(0).replace(",",""))
  if not all(k in cell for k in (4,5,6,7)):continue  # falta escala o gasto anterior/actual: sin Q validado
  hp,qp,ha,qa=cell[4],cell[5],cell[6],cell[7]
  if not (0<=qp<=20000 and 0<=qa<=20000 and -5<=hp<=60 and -5<=ha<=60):continue
  rows[key]={"hp":hp,"qp":qp,"ha":ha,"qa":qa}
 return rows

def conservar_lecturas_recientes(rows):
 # La llegada tardía de FUENTE1 o de un PDF sin tabla no puede borrar el Q vigente.
 try:
  prev=json.loads(OUT.read_text(encoding="utf-8"))
  antiguos={x["estacion"]:x for x in prev.get("estaciones",[]) if isinstance(x,dict)}
 except (OSError,ValueError,KeyError,TypeError):
  return rows
 for i,candidato in enumerate(rows):
  anterior=antiguos.get(candidato["estacion"])
  if not anterior or anterior.get("q_actual_m3s") is None:continue
  viejo=source_time_from_iso(anterior.get("fuente_fecha_hora"))
  nuevo=source_time_from_iso(candidato.get("fuente_fecha_hora"))
  if nuevo is None or (viejo is not None and nuevo<viejo):
   rows[i]=anterior
 return rows

# 6-dic-2026 (diagnóstico semanal, Gilberto: "adelante con los cambios"): desde el boletín del 4-dic el gasto de Tapijulapa
# bajó de 91 a 15 m³/s con la escala casi igual (16.37 -> 16.34 m) y quedó MENOR que el de Oxolotán (41 m³/s), que está aguas
# arriba (Tapijulapa = Oxolotán + Amatán, CLAUDE.md). Eso es físicamente imposible: dato erróneo del boletín, y el modelo
# arrancaba la Sierra con Q0 = 12 m³/s. Regla: si Q Tapijulapa < Q Oxolotán, se estima con la última pareja (escala, gasto)
# válida de los boletines archivados (<= 10 días) más la pendiente local dQ/dh de los mismos boletines (mediana de los pares
# del día anterior/actual con |dh| >= 0.03 m, ~100 m³/s por m en 16.3-17.2 m), y nunca por debajo de Oxolotán. Se marca en
# "validacion" y se guarda el valor del boletín en "q_boletin_m3s". Respaldo: CORREGIR_TAPIJULAPA=False.
CORREGIR_TAPIJULAPA=True
ARCHIVO=Path("data/archive")

def _fila_aft(txt,key):
 for line in (x.strip() for x in txt.splitlines() if x.strip()):
  for part in re.split(r"(?=AFT\d+\s+)",line):
   if re.match(r"AFT\d+\s+",part,re.I) and norm(key) in norm(part):
    seg=re.split(r"\s+(?:ACNA|AFC|AFT)\d+\s+",part,maxsplit=1,flags=re.I)[0]
    a=nums(re.sub(r"^AFT\d+\s+","",seg,flags=re.I))
    if len(a)>=6:
     hp,qp,ha,qa=a[1:5]
     if 0<qp<=20000 and 0<qa<=20000 and abs(ha-hp)<=5:return hp,qp,ha,qa
    return None
 return None

def corregir_tapijulapa(rows):
 if not CORREGIR_TAPIJULAPA:return rows
 by={r["estacion"]:r for r in rows}
 tp,ox=by.get("Tapijulapa"),by.get("Oxolotán")
 if not tp or not ox:return rows
 qt,qo,ht=tp.get("q_actual_m3s"),ox.get("q_actual_m3s"),tp.get("h_actual_m")
 if qt is None or qo is None or ht is None or qt>=qo:return rows
 # 14-dic-2026 (diagnóstico semanal del Modelo): si el error es de OXOLOTÁN (su gasto no cuadra con su propia escala: más de 400 m³/s
 # por metro entre el día anterior y el actual, p. ej. 318 -> 56 m³/s con 34.40 -> 34.32 m), no se copia Oxolotán a Tapijulapa:
 # se deja el gasto del boletín de Tapijulapa y se marca Oxolotán como dudoso.
 ho0,qo0,ho1=ox.get("h_anterior_m"),ox.get("q_anterior_m3s"),ox.get("h_actual_m")
 if None not in (ho0,qo0,ho1) and abs(qo-qo0)>50 and abs(qo-qo0)>400*max(abs(ho1-ho0),0.03):
  ox["validacion"]=(ox.get("validacion") or "")+"|q_oxolotan_dudoso_no_cuadra_con_escala"
  return rows
 hoy=(tp.get("fuente_fecha_hora") or "")[:10]
 pares=[];ultimo=None
 for f in sorted(ARCHIVO.glob("*/FUENTE1.txt"))[-30:]:
  dia=f.parent.name
  if hoy and dia>=hoy:continue
  try:txt=f.read_text(encoding="utf-8",errors="replace")
  except OSError:continue
  a,b=_fila_aft(txt,"Tapijulapa"),_fila_aft(txt,"Oxolotan")
  if not a:continue
  hp,qp,ha,qa=a
  if b and qa<b[3]:continue  # mismo error en ese boletín: no sirve de referencia
  if abs(ha-hp)>=0.03:pares.append((qa-qp)/(ha-hp))
  ultimo=(dia,ha,qa)
 if not ultimo:return rows
 try:
  if (datetime.fromisoformat(hoy)-datetime.fromisoformat(ultimo[0])).days>10:return rows
 except ValueError:return rows
 pend=sorted(p for p in pares if 20<=p<=400)
 dqdh=pend[len(pend)//2] if pend else 100.0
 q=max(qo,round(ultimo[2]+dqdh*(ht-ultimo[1]),1))
 tp.update(q_boletin_m3s=qt,q_actual_m3s=q,validacion=(tp.get("validacion") or "")+
  f"|q_menor_que_oxolotan_estimado_con_boletin_{ultimo[0]}_dqdh_{round(dqdh)}")
 qpo,hpt=ox.get("q_anterior_m3s"),tp.get("h_anterior_m")
 if tp.get("q_anterior_m3s") is not None and qpo is not None and tp["q_anterior_m3s"]<qpo:
  tp["q_anterior_m3s"]=max(qpo,round(ultimo[2]+dqdh*(hpt-ultimo[1]),1)) if hpt is not None else None
 tp["delta_q_m3s"]=round(q-tp["q_anterior_m3s"],3) if tp.get("q_anterior_m3s") is not None else None
 return rows

def source_time_from_iso(s):
 try:return datetime.fromisoformat(s).timestamp() if s else None
 except (ValueError,TypeError):return None

def main():
 t=SRC.read_text(encoding="utf-8",errors="replace")
 t2=SRC2.read_text(encoding="utf-8",errors="replace") if SRC2.exists() else ""
 lines=[x.strip() for x in t.splitlines() if x.strip()]
 tab2=fuente2_gastos(t2)
 out=[]

 # Resto de estaciones: comportamiento previo intacto (FUENTE1).
 for key,(est,rio) in ROWS.items():
  d=item(est,rio); seg=None
  for line in lines:
   for part in re.split(r"(?=AFT\d+\s+)",line):
    if re.match(r"AFT\d+\s+",part,re.I) and norm(key) in norm(part):
     # 15-nov-2026 (evaluación operativa): cortar también en la siguiente estación AFC/AFT; con la fila de Macuspana incompleta
     # (sin el par actual) se leían los números de Candelaria (37.15) como gasto de Macuspana.
     seg=re.split(r"\s+(?:ACNA|AFC|AFT)\d+\s+",part,maxsplit=1,flags=re.I)[0]; break
   if seg: break
  if seg:
   a=nums(re.sub(r"^AFT\d+\s+","",seg,flags=re.I))
   if len(a)>=6:
    hp,qp,ha,qa=a[1:5]
    # 3-dic-2026: mismo filtro de rangos que FUENTE2; columnas desplazadas (escala > 60 m o cambio de escala > 5 m en 24 h) = sin Q validado.
    if not (0<=qp<=20000 and 0<=qa<=20000 and -5<=hp<=150 and -5<=ha<=150 and abs(ha-hp)<=5): a=[]
   if len(a)>=6:
    d.update(h_anterior_m=hp,q_anterior_m3s=qp,h_actual_m=ha,q_actual_m3s=qa,delta_h_m=round(ha-hp,3),delta_q_m3s=round(qa-qp,3),fuente_fecha_hora=source_iso(t),validacion="columnas_gasto_conagua_dia_anterior_actual")
  newer=tab2.get(norm(key))
  if newer and (source_time(t2) or 0) > (source_time(t) or 0):
   hp,qp,ha,qa=(newer[x] for x in ("hp","qp","ha","qa"))
   d.update(h_anterior_m=hp,q_anterior_m3s=qp,h_actual_m=ha,q_actual_m3s=qa,delta_h_m=round(ha-hp,3),delta_q_m3s=round(qa-qp,3),fuente_fecha_hora=source_iso(t2),validacion="fuente2_layout_columnas_actual_gasto")
  # 3-nov-2026: el boletín del 29-oct traía el gasto ACTUAL en 0 (celda vacía) en todas las estaciones y el modelo arrancó
  # con Q0 = 0 durante 23 h (González +4.8 m, Samaria +2.3 m a 72 h). Un gasto actual 0 con gasto anterior > 0 es dato faltante:
  # se usa el gasto anterior del mismo boletín y se marca.
  if d.get("q_actual_m3s") is not None and d["q_actual_m3s"]<=0 and (d.get("q_anterior_m3s") or 0)>0:
   d.update(q_actual_m3s=d["q_anterior_m3s"],delta_q_m3s=0.0,validacion=d["validacion"]+"|gasto_actual_vacio_se_usa_anterior")
  out.append(d)

 # Peñitas: elegir el boletín más reciente entre FUENTE1 y FUENTE2.
 d=item("Peñitas","Mezcalapa")
 candidates=[]
 q1=penitas_fuente1(t)
 if q1 is not None:candidates.append((source_time(t) or 0,q1,"extraccion_promedio_ot_penitas_fuente1",source_iso(t)))
 # FUENTE2 se admite exclusivamente con columna Ext. Prom. verificada en PDF.
 q2=tab2.get('penitas',{}).get('q')
 if q2 is not None:candidates.append((source_time(t2) or 0,q2,"extraccion_promedio_24h_penitas_fuente2",source_iso(t2)))
 if candidates:
  _,q,validation,source_iso_value=max(candidates,key=lambda x:x[0])
  d.update(q_actual_m3s=q,fuente_fecha_hora=source_iso_value,validacion=validation)
 out.append(d)
 out=conservar_lecturas_recientes(out)
 out=corregir_tapijulapa(out)

 payload={
  "fuente":"CONAGUA OCFS / fuentes ya recolectadas",
  "producto":"Gastos para modelo hidrologico",
  "generado_utc":datetime.now(timezone.utc).isoformat(),
  "fuente1_fecha_hora":source_iso(t),
  "fuente2_fecha_hora":source_iso(t2) if t2 else None,
  "regla":"Q FUENTE2: columna Actual/Gasto verificada por layout del PDF; FUENTE1 respaldo; Peñitas extracción promedio 24 h; ausente=null",
  "estaciones":out
 }
 OUT.parent.mkdir(parents=True,exist_ok=True)
 OUT.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")

if __name__=="__main__": main()
