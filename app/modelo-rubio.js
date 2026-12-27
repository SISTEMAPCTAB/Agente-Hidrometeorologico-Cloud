// Portal público (Gilberto, 1-dic-2026): texto de la fuente de lluvia simplificado.
function textoLluvia(s){return String(s).replace(/ensamble\s+SMN(\s+corregido)?/gi,'pronóstico SMN')}
(()=>{
'use strict';
// Apartado "Modelo Hidrológico AMH-TAB": sólo lectura de data/modelo_rubio/latest.json, que publica la PC
// del modelo local. No altera fuentes, semáforos ni otros apartados del agente.
const SRC='../data/modelo_rubio/latest.json';
// El agente ya se actualiza solo cada 5 min y al volver a la pestaña: se oculta el botón manual.
const st=document.createElement('style');st.textContent='#refreshBtn{display:none!important}';document.head.appendChild(st);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ok=v=>v!==null&&v!==undefined&&Number.isFinite(Number(v));
const m=v=>ok(v)?Number(v).toFixed(2)+' m':'—';
const q=v=>ok(v)?Number(v).toFixed(1):'—';
const fdate=v=>{const d=new Date(v);return Number.isFinite(+d)?d.toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'s/d'};
const sit=t=>{const s=String(t||'');const c=/emergencia|alarma/i.test(s)?'#9b1c1c':/alerta/i.test(s)?'#c2410c':/prevenci/i.test(s)?'#a16207':'#15803d';return '<b style="color:'+c+'">'+esc(s||'s/d')+'</b>'};
let seq=0,mrHTML='',mrFirma='';
// 17-dic-2026 (Gilberto: "no se esté cargando a cada rato porque no se puede consultar"): al volver a pintar el apartado se muestra de inmediato
// el último cuadro; sólo se reemplaza si cambió la corrida o el corte de niveles. Revisión propia cada 5 min.
async function show(auto){
 const root=document.getElementById('modelo-rubio-root');if(!root)return;const id=++seq;
 if(mrHTML&&!root.dataset.mr){root.innerHTML=mrHTML;root.dataset.mr='1'}
 let d=null;try{const r=await fetch(SRC+'?v='+Date.now(),{cache:'no-store'});if(r.ok)d=await r.json()}catch(_){}
 // 15-nov-2026 (evaluación operativa): último intento NO publicado por la PC y su motivo (data/modelo_rubio/estado_corrida.json).
 // 30-nov-2026 (Gilberto): columna 'Ahora' (nivel observado de partida) con su NAMO, del último corte de niveles del Agente.
 let ob=null;try{const r=await fetch(SRC.replace('modelo_rubio/latest.json','niveles/Ultimo_Corte/ultimo_resumen.json')+'?v='+Date.now(),{cache:'no-store'});if(r.ok)ob=await r.json()}catch(_){}
 let ec=null;try{const r=await fetch(SRC.replace('latest.json','estado_corrida.json')+'?v='+Date.now(),{cache:'no-store'});if(r.ok)ec=await r.json()}catch(_){}
 if(id!==seq||!document.getElementById('modelo-rubio-root'))return;
 if(!d||!Array.isArray(d.estaciones)){root.innerHTML='<section class="panel wide"><h2>Modelo Hidrológico AMH-TAB</h2><p>Aún no hay una corrida publicada del modelo.</p></section>';return}
 const age=(Date.now()-Date.parse(d.calculado_utc||''))/3600000;
 const fresh=Number.isFinite(age)&&age<=6;
 const conPico=d.estaciones.some(e=>e.pico);
 const head='<tr><th rowspan="2">Río · estación · Gráfico</th><th colspan="2">Ahora</th><th colspan="3">H+24</th><th colspan="3">H+36</th><th colspan="3">H+72</th>'+(conPico?'<th rowspan="2">Pico 0–72 h</th>':'')+'</tr><tr><th>Nivel</th><th>NAMO</th>'+'<th>Nivel</th><th>Gasto</th><th>Situación</th>'.repeat(3)+'</tr>';
 const nrm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const obsDe=e=>{const n=nrm(String(e.estacion).split('·').pop());return Array.isArray(ob)?ob.find(o=>nrm(o.estacion)===n):null};
 const ahora=e=>{const o=obsDe(e),v=Number(o?.ultimo_nivel),dn=(o?.distancia_namo==null||o?.distancia_namo==='')?NaN:Number(o.distancia_namo);/* 17-dic-2026: sin NAMO (El Muelle) no se muestra +0.00 */if(!Number.isFinite(v))return '<td>—</td><td>—</td>';
  const namo=Number.isFinite(dn)?v-dn:NaN;const hh=o.fecha_hora?new Date(o.fecha_hora).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit'}):'';
  return '<td><b>'+v.toFixed(2)+' m</b>'+(hh?'<br><small class="muted">'+esc(hh)+'</small>':'')+'</td><td>'+(Number.isFinite(namo)?namo.toFixed(2)+' m<br><small class="muted">'+(dn>=0?'+':'')+dn.toFixed(2)+'</small>':'—')+'</td>'};
 // 30-nov-2026 (Gilberto): Tulijá (Salto de Agua) y Puxcatán (Macuspana) sólo a 24 h en el portal; 36 y 72 h en calibración (error alto, V111fv en prueba).
 // 16-dic-2026 (Gilberto): Puxcatán (Macuspana) ya se publica también a 36 h (creciente dic-2026: error 0.16 m a 24 h y 0.27 m a 36 h, V111im); 72 h sigue en calibración.
 // 16-dic-2026 (Gilberto, V111iy): Tulijá y Puxcatán se publican en los tres plazos con el mismo criterio que los demás ríos.
 const enCal=e=>false,CAL='<td colspan="3" style="text-align:center;color:#6b7280;font-style:italic">En calibración</td>';
 // 30-nov-2026 (Gilberto): 'Río · estación · Gráfico': clic en el nombre abre la gráfica 0–72 h (serie central que exporta el modelo, V111gb).
 const SER=d.series||{},serDe=e=>{if(enCal(e))return null;const n=nrm(String(e.estacion).split('·').pop());for(const [k,v] of Object.entries(SER)){const kk=nrm(k);if(kk===n||n.startsWith(kk)||kk.startsWith(n)||(kk==='pichucalco'&&n==='san joaquin')){const sg=d.sesgo_v107o||{},c={};for(const h of [24,36,72]){const x=+sg[k+'|'+h];if(Number.isFinite(x))c[h]=x}const NF={'Macuspana':9.85,'Salto de Agua':10.99,'El Muelle':7.23},w=(v.namo==null&&NF[k])?{...v,namo:NF[k]}:v;return Object.keys(c).length?{...w,sesgo:c}:w}}
  // 27-dic-2026 (Gilberto): gráfica de El Muelle. El modelo pronostica El Muelle como Gaviotas + diferencia observada El Muelle − Gaviotas
  // (bloque de El Muelle del modelo), así que su curva es la de Gaviotas recorrida esa diferencia (tomada del propio pronóstico a 24 h).
  // Referencia: NAME de CONAGUA 7.23 m (sin NAMO; el río va entre dos muros).
  if(n==='el muelle'&&SER['Gaviotas']){const fg=(d.estaciones||[]).find(x=>/gaviotas/i.test(x.estacion)),fm=(d.estaciones||[]).find(x=>/muelle/i.test(x.estacion));
   const dd=Number(fm?.h24?.nivel_m)-Number(fg?.h24?.nivel_m);if(Number.isFinite(dd)){const G=SER['Gaviotas'];
    return {estacion:'El Muelle',namo:7.23,name:7.23,p:(G.p||[]).map(([t,h])=>[t,+(Number(h)+dd).toFixed(2)])}}}
  return null};
 // 22-dic-2026 (Gilberto): orden hidrológico (Mezcalapa, Sierra→Grijalva, Puxcatán–Tulijá, Usumacinta); app.js define ordenHidro.
 if(typeof window.ordenHidro==='function')d.estaciones=window.ordenHidro(d.estaciones);
 window.__serMR=d.estaciones.map(e=>serDe(e));window.__nomMR=d.estaciones.map(e=>String(e.estacion));window.__calcMR=d.calculado_utc;
 const nomCel=(e,i)=>serDe(e)?'<a href="#" class="mr-graf" data-i="'+i+'" style="color:#1d4e89;text-decoration:underline" title="Ver gráfica 0–72 h">'+esc(e.estacion)+'</a> 📈':esc(e.estacion);
 const rows=d.estaciones.map((e,i)=>'<tr><td><b>'+nomCel(e,i)+'</b>'+(enCal(e)?'<br><small style="color:#6b7280">Pronóstico de menor confianza</small>':'')+'</td>'+ahora(e)+['h24','h36','h72'].map(k=>enCal(e)&&k!=='h24'&&!(k==='h36'&&/macuspana/i.test(String(e.estacion||'')))?CAL:'<td>'+m(e[k]?.nivel_m)+'</td><td>'+q(e[k]?.gasto_m3s)+'</td><td>'+sit(e[k]?.situacion)+'</td>').join('')+(conPico?'<td>'+(enCal(e)?'<i style="color:#6b7280">En calibración</i>':esc(e.pico||'—'))+'</td>':'')+'</tr>').join('');
 const alto=new Map((d.picos_sierra_alto||[]).map(p=>[p.estacion,p]));
 const picos=(d.picos_sierra||[]).map(p=>{const a=alto.get(p.estacion);return '<tr><td><b>'+esc(p.estacion)+'</b></td><td>'+q(p.gasto_m3s)+' m³/s</td><td>'+m(p.nivel_m)+'</td><td>'+esc(p.hora)+'</td>'+(alto.size?'<td>'+(a?q(a.gasto_m3s)+' m³/s · '+m(a.nivel_m)+'<br><small>'+esc(a.hora)+'</small>':'—')+'</td>':'')+'</tr>'}).join('');
 const tEc=Date.parse(ec?.intento_utc||''),noPub=Number.isFinite(tEc)&&tEc>Date.parse(d.calculado_utc||'')&&(Date.now()-tEc)<12*3600000;
 const estado=(fresh?'<span style="color:#15803d"><b>Vigente</b></span>':'<span style="color:#b45309"><b>Desactualizado</b> · el modelo no ha publicado en '+(Number.isFinite(age)?age.toFixed(0)+' h':'s/d')+'</span>')+
  (noPub?'<br><span style="color:#475569">Último intento '+fdate(ec.intento_utc)+': <b>no publicado</b> · '+esc(ec.motivo||'')+' (regla: sólo se publican corridas con niveles de la Sierra de menos de 6 h)</span>':'');
 const al=Array.isArray(d.alertas_cabecera)?d.alertas_cabecera:[];
 const aviso=al.length&&fresh?'<section class="panel wide" style="border-left:6px solid #b91c1c;background:#fef2f2"><h2 style="color:#b91c1c">⚠ Aguacero en cabecera (mucha lluvia en pocas horas)</h2><p>'+al.map(a=>'<b>'+esc(a.estacion)+'</b>: '+esc(a.mm3h)+' mm en 3 h · '+esc(a.mm6h)+' mm en 6 h → río <b>'+esc(a.rio)+'</b>').join('<br>')+'</p><p class="muted">Para esos ríos considerar el escenario alto y la tendencia observada por encima del pronóstico central. Umbral: ≥30 mm en 3 h o ≥50 mm en 6 h (WeatherLink). No es la categoría del SMN: «fuertes», «intensas», etc. se miden en 24 h; aquí se mide cuánto llovió en 3–6 h.</p></section>':'';
 // Lluvia acumulada frente a crecidas mayores (exportado por el modelo desde V106l).
 const la=d.lluvia_acumulada,mm=v=>ok(v)?Math.round(v)+' mm':'s/d';
 // V107n del modelo (24-oct-2026): si la lectura trae la frecuencia histórica de crecida mayor, el color sigue esa frecuencia.
 const probAcum=x=>{const m=String(x.lectura||'').match(/crecida mayor en (\d+) %/);return m?Number(m[1]):null};
 const col=x=>x.pct_mediana==null?'#666':(x.maximo_mm&&x.total_mm>=x.maximo_mm)?'#9b1c1c':probAcum(x)!=null?(probAcum(x)>=50?'#c2410c':'#a16207'):x.pct_mediana>=100?'#c2410c':x.pct_mediana>=50?'#a16207':'#15803d';
 const acu=la&&Array.isArray(la.rios)&&la.rios.length?'<section class="panel wide"><h2>Lluvia acumulada frente a crecidas mayores</h2>'+
  '<p style="background:#f8fafc;border-left:4px solid #64748b;padding:8px 10px"><b>Qué se analiza:</b> '+esc(la.explicacion||'')+'</p>'+
  '<div class="table-wrap"><table><thead><tr><th>Río · estación</th><th>Observada</th><th>Pronosticada 0–96 h</th><th>SMN 360 h'+(la.smn360_validez?' <small>('+esc(la.smn360_validez)+')</small>':'')+'</th>'+(la.smn360b_validez?'<th>SMN siguiente <small>('+esc(la.smn360b_validez)+'; más incierto)</small></th>':'')+'<th>Total</th><th>Crecidas mayores (mediana)</th><th>Lectura</th></tr></thead><tbody>'+
  la.rios.map(x=>'<tr><td><b>'+esc(x.rio)+'</b></td><td>'+mm(x.observada_mm)+(x.dias_obs<x.dias_tot?' <small>('+esc(x.dias_obs)+'/'+esc(x.dias_tot)+' días)</small>':'')+'</td><td>'+mm(x.pronosticada_96h_mm)+'</td><td>'+(ok(x.smn360_max_mm)&&x.smn360_max_mm!==x.smn360_mm?esc(x.smn360_mm)+'–'+mm(x.smn360_max_mm):mm(x.smn360_mm))+(x.smn360_puntual_txt?'<br><small>puntual '+esc(x.smn360_puntual_txt)+' mm</small>':'')+'</td>'+(la.smn360b_validez?'<td>'+(ok(x.smn360b_min_mm)?esc(x.smn360b_min_mm)+'–'+mm(x.smn360b_max_mm):'—')+(x.smn360b_puntual_txt?'<br><small>puntual '+esc(x.smn360b_puntual_txt)+' mm</small>':'')+'</td>':'')+'<td><b>'+mm(x.total_mm)+'</b>'+(ok(x.total_alto_mm)&&x.total_alto_mm!==x.total_mm?'<br><small>alto: '+mm(x.total_alto_mm)+'</small>':'')+'</td><td>'+(ok(x.mediana_mm)?mm(x.mediana_mm)+'<br><small>máx.: '+mm(x.maximo_mm)+' · '+esc(x.maximo_txt||'')+'</small>':'—')+'</td><td class="celda-lectura">'+
   (x.pct_mediana==null?'<span style="color:#666">'+esc(x.lectura)+'</span>':'<b style="color:'+col(x)+'">'+esc(x.pct_mediana)+' % de la mediana</b>'+(ok(x.pct_maximo)?' <span style="color:#555">· '+esc(x.pct_maximo)+' % del máximo</span>':'')+'<br><span style="color:'+col(x)+'">'+esc(x.lectura)+'</span>')+(ok(x.pct_mediana_alto)?'<br><small style="color:'+(x.maximo_mm&&x.total_alto_mm>=x.maximo_mm?'#9b1c1c':'#555')+'">Con el máximo del SMN: '+esc(x.pct_mediana_alto)+' % de la mediana'+(ok(x.pct_maximo_alto)?' · '+esc(x.pct_maximo_alto)+' % del máximo'+(x.pct_maximo_alto>=100?' <b>(pasaría el máximo histórico)</b>':''):'')+'</small>':'')+'</td></tr>').join('')+
  '</tbody></table></div><p class="muted">Lluvia observada: cortes SIH de 24 h'+(la.observada_hasta?' hasta el '+esc(la.observada_hasta):'')+'. SMN 360 h: rango del SMN (mínimo–máximo) convertido a lluvia media de cuenca con ×0.3 (indicativo, sin calibrar); debajo, el rango puntual que publica el SMN. El total usa el mínimo; «alto» usa el máximo del SMN de los primeros días. El periodo siguiente es más incierto y no se suma. No es un pronóstico de nivel.</p></section>':'';

 // 23-nov-2026: semáforo de bordos y muros (Modelo V111es) y puntos vulnerables antes y después del malecón (V111er), exportados en d.malecon.
 function bordosHtml(mc){const sb=mc&&mc.semaforo_bordos;if(!sb)return '';
  const C={'Normal':'#15803d','Prevención':'#a16207','Alerta':'#c2410c','Emergencia':'#b91c1c'},b=t=>'<b style="color:'+(C[t]||'#666')+'">'+esc(t||'s/d')+'</b>';
  const n2=v=>ok(v)?Number(v).toFixed(2)+' m':'s/d',hh=h=>h==null?'':'H+'+h;
  let h='<h3 style="margin-top:14px">Semáforo de bordos y muros (nivel en Gaviotas)</h3><div class="table-wrap"><table><thead><tr><th>Prevención · agua al pie</th><th>Alerta · bordo trabajando</th><th>Emergencia · 20 cm antes de la corona más baja</th><th>Ahora</th><th>Máximo 0–72 h central</th><th>Nivel alto probable</th></tr></thead><tbody><tr><td>'+n2(sb.prevencion_m)+'</td><td>'+n2(sb.alerta_m)+'</td><td>'+n2(sb.emergencia_m)+'</td><td>'+b(sb.estado_actual)+'</td><td>'+b(sb.estado_central)+'</td><td>'+b(sb.estado_alto)+'</td></tr></tbody></table></div><p class="muted">'+esc(sb.criterio||'')+'</p>';
  if(Array.isArray(mc.puntos)&&mc.puntos.length){h+='<h3>Puntos vulnerables antes y después del malecón</h3><div class="table-wrap"><table><thead><tr><th>Punto</th><th>Vigilar con Gaviotas en</th><th>Estado 0–72 h</th><th>Nota</th></tr></thead><tbody>'+
   mc.puntos.map(p=>'<tr><td><b>'+esc(p.punto)+'</b><br><small>'+esc(p.lado||'')+'</small></td><td>'+n2(p.gaviotas_m)+'</td><td>'+(p.ya?'<b style="color:#b91c1c">Ya en nivel de vigilancia</b>':p.central_h!=null?'<b style="color:#b91c1c">Vigilar desde '+hh(p.central_h)+'</b> (central)':p.alto_h!=null?'<b style="color:#c2410c">Posible desde '+hh(p.alto_h)+'</b> (escenario alto)':'Sin aviso en 72 h')+'</td><td><small>'+esc(p.nota||'')+'</small></td></tr>').join('')+
   '</tbody></table></div><p class="muted">'+esc(mc.puntos_nota||'')+'</p>'}
  return h}
 const mc=d.malecon,f2=v=>ok(v)?Number(v).toFixed(2)+' m':'s/d';
 const mcol={'Desbordamiento probable':'#9b1c1c','Riesgo de desbordamiento':'#b91c1c','Vigilar':'#a16207','Sin riesgo':'#15803d'}[mc?.estado]||'#666';
 // 22-dic-2026 (Gilberto: «verifica que los desbordamientos estén justificados y actualizados»): el umbral NO es «10 cm bajo la corona» (7.76 msnm):
 // es lo observado el 9-nov-2020 (Gaviotas 7.69 / El Muelle 7.59 m), cuando el agua quedó a ~10 cm de rebasar el punto MÁS BAJO del muro, la protección
 // de la planta potabilizadora (RS 297, HEC-RAS del Dr. León; no se sobreelevó con los malecones). Antes pueden salirse bordos (Bordo Armenia, 2020).
 const FUENTE_MALECON='Umbral del muro: el 9-nov-2020, con 7.69 m en Gaviotas y 7.59 m en El Muelle (SIH-CONAGUA), el agua quedó a unos 10 cm de rebasar el punto más bajo del muro, la protección de la planta potabilizadora (HEC-RAS del malecón del Dr. J. E. León Jiménez, UJAT); esa protección no se sobreelevó con los malecones. Antes del umbral pueden salirse tramos de bordos: el Bordo Armenia desbordó en un tramo en 2020 (semáforo de bordos y puntos bajos, abajo).';
 const mal=mc&&mc.estado?'<section class="panel wide" style="border-left:6px solid '+mcol+'"><h2>Malecón de Villahermosa · riesgo de desbordamiento</h2>'+
  '<p><b style="color:'+mcol+';font-size:1.1em">'+esc(mc.estado)+'</b>'+(fresh?'':' <span style="color:#b45309">(corrida desactualizada)</span>')+'</p>'+
  '<div class="table-wrap"><table><thead><tr><th>Estación</th><th>Nivel actual</th><th>Máximo 0–72 h (central)</th><th>Nivel alto probable</th><th>Umbral del muro (obs. 9-nov-2020)</th><th>Margen con nivel alto</th></tr></thead><tbody>'+
  '<tr><td><b>Río Grijalva · Gaviotas</b></td><td>'+f2(mc.gaviotas?.actual_m)+'</td><td>'+f2(mc.gaviotas?.max72_central_m)+' <small>'+esc(mc.gaviotas?.hora_central||'')+'</small></td><td>'+f2(mc.gaviotas?.max72_alto_m)+'</td><td><b>'+f2(mc.umbral_gaviotas_m)+'</b></td><td>'+f2(mc.gaviotas?.margen_alto_m)+'</td></tr>'+
  '<tr><td><b>Río Grijalva · El Muelle</b></td><td>'+f2(mc.muelle?.actual_m)+'</td><td>'+f2(mc.muelle?.max72_central_m)+'</td><td>'+f2(mc.muelle?.max72_alto_m)+'</td><td><b>'+f2(mc.umbral_muelle_m)+'</b></td><td>'+f2(mc.muelle?.margen_alto_m)+'</td></tr>'+
  '</tbody></table></div><p class="muted">'+esc(mc.criterio||'')+' '+FUENTE_MALECON+'</p>'+bordosHtml(mc)+'</section>':'';
 const viejo=fresh?'':'<section class="panel wide" style="border-left:6px solid #b45309;background:#fff7e6"><h2 style="color:#92400e;margin:0 0 4px">Pronóstico desactualizado'+((h=>h>=18||h<10)(+new Date().toLocaleString('en-US',{timeZone:'America/Mexico_City',hour:'numeric',hour12:false}))?' <span style="font-weight:400;font-size:.85em">(En espera de los niveles de la mañana)</span>':'')+'</h2><p style="margin:0">La última corrida publicada es del <b>'+esc(fdate(d.calculado_utc))+'</b> (hace '+(Number.isFinite(age)?age.toFixed(0)+' h':'s/d')+'). Los niveles y avisos de abajo corresponden a esa corrida, no al momento actual; consulte los niveles observados en el Datos hidrometeorológicos.</p></section>';
 {const f=String(d.calculado_utc)+'|'+String(ob&&JSON.stringify(ob).length)+'|'+String(ob&&ob[0]&&ob[0].fecha_hora)+'|'+String(ec&&ec.intento_utc);if(auto&&f===mrFirma&&root.dataset.mr)return;mrFirma=f}
 /* 20-dic-2026 (Gilberto; V111jn del modelo): en algunos ríos el agua sale ANTES del NAMO. Nivel de desborde identificado y una línea cuando el nivel actual
    o el pronosticado (24/36/72 h o el pico) lo alcanza. Puxcatán 8.5 m (radar y recorrido de campo 17-dic), Tulijá 10.0 m (radar 2015-2025), Teapa 36.0 m. */
 const DESB=[{k:'Macuspana',n:'río Puxcatán (Macuspana)',u:8.5,namo:9.85,t:'derrama hacia las zonas de regulación'},
  {k:'Salto de Agua',n:'río Tulijá (Salto de Agua)',u:10.0,namo:10.99,t:'empieza a salirse entre Salto de Agua y la confluencia con el Puxcatán (radar 2015-2025); en el tramo hacia Tepetitán los primeros puntos bajos se desbordan desde ~13.5 m (INED, 2023; afectaciones oct-2024 y dic-2025)'},
  {k:'Teapa',n:'río Teapa',u:36.0,namo:37.71,t:'desborda en rancherías aun abajo del NAMO'}];
 const desbHTML=(()=>{try{const L=DESB.map(x=>{const e=(d.estaciones||[]).find(y=>String(y.estacion).includes(x.k));const o=Array.isArray(ob)?ob.find(z=>nrm(z.estacion)===nrm(x.k)):null;
   const v=[['ahora',Number(o?.ultimo_nivel)],['24 h',e?.h24?.nivel_m],['36 h',e?.h36?.nivel_m],['72 h',e?.h72?.nivel_m],['pico',(/^([\d.]+) m/.exec(e?.pico||'')||[])[1]]].map(([a,b])=>[a,Number(b)]).filter(([a,b])=>Number.isFinite(b)&&b>0);
   const al=v.filter(([a,b])=>b>=x.u);const mx=v.reduce((m,[a,b])=>Math.max(m,b),-1e9);
   if(al.length)return `<li><b>${x.n}</b>: <span style="color:#b45309;font-weight:600">${al[0][0]==='ahora'?'ya rebasa':'rebasaría'} el nivel de desborde: ${al.map(z=>(z[0]==='ahora'?'ahora':z[0]==='pico'?'pico':'a '+z[0])+' '+z[1].toFixed(2)+' m').join(' · ')}</span>: ${x.t}. Desborde desde ${x.u.toFixed(2)} m · NAMO ${x.namo.toFixed(2)} m.</li>`;
   return mx>-1e9?`<li><b>${x.n}</b>: sin desborde previsto; máximo ${mx.toFixed(2)} m, a ${(x.u-mx).toFixed(2)} m del nivel de desborde (${x.u.toFixed(2)} m; NAMO ${x.namo.toFixed(2)} m).</li>`:''}).join('');
  return L?'<div class="panel" style="margin-top:10px;padding:10px 12px"><b>Nivel de desborde antes del NAMO</b><p class="muted small" style="margin:4px 0">En estos ríos el agua sale antes de llegar al NAMO. Se compara el nivel actual y el pronosticado con el nivel en que empieza a salirse.</p><ul style="margin:4px 0 0 18px">'+L+'</ul></div>':''}catch(_){return ''}})();
 mrHTML=viejo+aviso+
  '<section class="panel wide"><h2>Modelo Hidrológico AMH-TAB · pronóstico 0–72 h de todos los ríos</h2>'+
  '<p class="muted">Corrida '+esc(d.version||'')+' · calculada '+fdate(d.calculado_utc)+' · '+estado+'<br>Lluvia futura: '+esc(textoLluvia(d.lluvia_futura||'s/d'))+'</p>'+
  '<div class="table-wrap"><table><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></div><p class="muted">Río Grijalva (El Muelle): no tiene NAMO; el río pasa confinado entre dos muros de protección contra inundaciones, uno en cada margen, y se usa como referencia el NAME de CONAGUA (7.23 m). Río La Sierra en Pueblo Nuevo (Centro): ya incluye los ríos Tacotalpa (Tapijulapa), Teapa y Puyacatengo.</p>'+desbHTML+'</section>'+
  (picos?'<section class="panel wide"><h2>Picos esperados 0–72 h · Sierra</h2><div class="table-wrap"><table><thead><tr><th>Río · estación</th><th>Gasto pico</th><th>Nivel pico</th><th>Hora</th>'+((d.picos_sierra_alto||[]).length?'<th>Escenario alto (boletín SMN)</th>':'')+'</tr></thead><tbody>'+picos+'</tbody></table></div><p class="muted">Los picos pueden caer entre las columnas H+36 y H+72 del cuadro. Escenario alto: lluvia del boletín SMN 96 h del día convertida a su percentil 90 observado; no es el pronóstico central.</p></section>':'')+
  mal+acu+
 '<section class="panel wide"><p class="muted">'+(d.notas||[]).map(x=>esc(textoLluvia(x))).join('<br>')+'<br>Gasto en m³/s.</p>'+
  '<p class="muted" style="line-height:1.5"><b>Modelo Hidrológico AMH-TAB</b> — desarrollo experimental basado en antecedentes del Ma. Horacio Rubio Gutiérrez<br>'+
  '<b>Integración y desarrollo operativo:</b> Gilberto Segovia Quintero · AMH Sección Tabasco<br>'+
  '<b>Aforos, curvas escala–gasto y topografía de Gaviotas:</b> Dr. J. Enrique León Jiménez · UJAT<br>'+
  '<b>Levantamiento topográfico de la margen derecha del Grijalva y del bordo Armenia (19/10/2026):</b> M.I.H. Jesús Abraham Vidal Flores<br>'+
  '<b>Asistencia técnica:</b> ChatGPT · OpenAI · Claude · Anthropic</p></section>';
 root.innerHTML=mrHTML;root.dataset.mr='1';
}
document.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('content')?.addEventListener('app-rendered',e=>{if(e.detail?.section==='modelo')show()});
 setInterval(()=>{if(document.visibilityState==='visible'&&document.getElementById('modelo-rubio-root'))show(true)},5*60*1000);
});

// Ventana con la gráfica (mismo estilo que la del modelo: escenario central, NAMO y NAME, horas H+0..H+72 con fecha)
// 17-dic-2026 (V111jc, Gilberto): línea punteada de Flood Hub (Google) convertida a nivel, sólo donde la publicación la trae (río Tulijá).
function svgMR(v,tit,t0){const P=v.p||[];if(P.length<2)return '<p>Sin serie.</p>';const W=760,H=260,pL=56,pR=16,pT=24,pB=46;const FHp=Array.isArray(v.floodhub)?v.floodhub.filter(p=>Number.isFinite(p[1])):[];
 const ref=[v.namo,v.name].filter(Number.isFinite),vals=P.map(p=>p[1]).concat(FHp.map(p=>p[1])),lo=Math.min(...vals,...ref),hi=Math.max(...vals,...ref),pad=Math.max(.12,(hi-lo)*.12),mn=Math.max(0,lo-pad),mx=hi+pad,sp=Math.max(.05,mx-mn);
 const X=t=>pL+t/72*(W-pL-pR),Y=h=>H-pB-(h-mn)/sp*(H-pT-pB);let g='';
 for(let i=0;i<5;i++){const val=mn+sp*(4-i)/4;g+='<line x1="'+pL+'" x2="'+(W-pR)+'" y1="'+Y(val)+'" y2="'+Y(val)+'" stroke="#d9e2ea"/><text x="'+(pL-8)+'" y="'+(Y(val)+4)+'" text-anchor="end" font-size="11" fill="#4b5563">'+val.toFixed(2)+'</text>'}
 for(const t of [0,24,48,72]){const d=new Date(t0+t*3600e3),f=d.toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'2-digit',month:'2-digit',hour:'2-digit',hourCycle:'h23'}).replace(',',' ·')+'h';
  g+='<line x1="'+X(t)+'" x2="'+X(t)+'" y1="'+pT+'" y2="'+(H-pB)+'" stroke="#e5ebf0"/><text x="'+X(t)+'" y="'+(H-pB+18)+'" text-anchor="middle" font-size="11">H+'+t+'</text><text x="'+X(t)+'" y="'+(H-pB+32)+'" text-anchor="middle" font-size="10" fill="#6b7280">'+f+'</text>'}
 const rl=(val,txt,c)=>Number.isFinite(val)?'<line x1="'+pL+'" x2="'+(W-pR)+'" y1="'+Y(val)+'" y2="'+Y(val)+'" stroke="'+c+'" stroke-dasharray="6 4" stroke-width="1.6"/><text x="'+(W-pR-4)+'" y="'+(Y(val)-5)+'" text-anchor="end" font-size="11" font-weight="700" fill="'+c+'">'+txt+' '+val.toFixed(2)+' m</text>':'';
 g+=rl(v.namo,'NAMO','#b7791f')+rl(v.name,'NAME','#c53030');
 // 25-dic-2026 (Gilberto): la corrección de sesgo (V107o) sólo vale en los plazos 24/36/72 h; repartida en línea recta deformaba la curva. Se dibuja la
 // forma física (modelo sin corregir) y encima, como rombos rojos, los valores corregidos de los plazos, que son los que publica el cuadro.
 const SG=v.sesgo||null,corr=t=>{if(!SG)return 0;const n=[[0,0],[24,SG[24]||0],[36,SG[36]||0],[72,SG[72]||0]];for(let i=1;i<n.length;i++)if(t<=n[i][0]){const [a,ca]=n[i-1],[b,cb]=n[i];return ca+(cb-ca)*(t-a)/(b-a)}return n[3][1]};
 const PR=SG?P.map(p=>[p[0],+(p[1]-corr(p[0])).toFixed(2)]):P;
 g+='<polyline fill="none" stroke="#1f2937" stroke-width="2.4" points="'+PR.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')+'"/>'+PR.map(p=>'<circle cx="'+X(p[0]).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="2.6" fill="#1f2937"><title>H+'+p[0]+': '+p[1].toFixed(2)+' m'+(SG?' (modelo sin corregir)':'')+'</title></circle>').join('');
 if(SG)for(const h of [24,36,72]){if(!SG[h])continue;const q=P.find(p=>p[0]===h);if(!q)continue;const cx=X(h),cy=Y(q[1]);
  g+='<rect x="'+(cx-5)+'" y="'+(cy-5)+'" width="10" height="10" transform="rotate(45 '+cx+' '+cy+')" fill="#c53030" stroke="#fff" stroke-width="1.5"><title>H+'+h+' corregido: '+q[1].toFixed(2)+' m (sesgo '+(SG[h]>0?'+':'')+SG[h].toFixed(2)+' m)</title></rect><text x="'+(cx+8)+'" y="'+(cy+14)+'" font-size="11" font-weight="700" fill="#c53030">'+q[1].toFixed(2)+'</text>'}
 if(FHp.length>1)g+='<polyline fill="none" stroke="#2b6cb0" stroke-width="2" stroke-dasharray="7 5" points="'+FHp.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')+'"><title>Flood Hub (Google), referencia</title></polyline>';
 g+='<text x="14" y="'+(pT+(H-pT-pB)/2)+'" font-size="11" transform="rotate(-90 14 '+(pT+(H-pT-pB)/2)+')" text-anchor="middle">Nivel (m)</text>';
 return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img" aria-label="'+esc(tit)+'">'+g+'</svg>'}
document.addEventListener('click',ev=>{const a=ev.target.closest('.mr-graf');if(!a)return;ev.preventDefault();const i=+a.dataset.i,v=(window.__serMR||[])[i];if(!v)return;
 const tit=(window.__nomMR||[])[i]||v.estacion,t0=Date.parse(window.__calcMR||'')||Date.now(),vals=v.p.map(p=>p[1]);
 let m=document.getElementById('mrGrafModal');if(!m){m=document.createElement('div');m.id='mrGrafModal';m.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px';
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('.mr-cerrar'))m.remove()});document.body.appendChild(m)}
 m.innerHTML='<div style="background:#fff;border-radius:10px;max-width:860px;width:100%;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.3)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">'+esc(tit)+' · pronóstico 0–72 h</h3><button type="button" class="mr-cerrar" style="border:0;background:#e2e8f0;border-radius:6px;padding:4px 10px;font-size:16px;cursor:pointer">✕</button></div>'+
  '<p class="muted" style="margin:4px 0 8px"><b>Escenario central</b> · rango '+Math.min(...vals).toFixed(2)+'–'+Math.max(...vals).toFixed(2)+' m · <span style="color:#1f2937">— Escenario central'+(v.sesgo?' (modelo sin corregir)':'')+'</span>'+(v.sesgo?' <span style="color:#c53030">◆ valor corregido del cuadro (H+24/36/72)</span>':'')+' <span style="color:#b7791f">- - NAMO</span> <span style="color:#c53030">- - NAME</span>'+(Array.isArray(v.floodhub)&&v.floodhub.length>1?' <span style="color:#2b6cb0">- - Flood Hub (Google), referencia</span>':'')+'</p>'+svgMR(v,tit,t0)+
  '<p class="muted" style="font-size:12px;margin-top:6px">Serie central del Modelo Hidrológico AMH-TAB. La línea es la forma del modelo; cuando hay corrección de sesgo (validada sólo en H+24, H+36 y H+72), sus valores corregidos van como rombos rojos y son los del cuadro. Pronóstico experimental.'+(Array.isArray(v.floodhub)&&v.floodhub.length>1?' La línea azul es el pronóstico de gasto de Google Flood Hub (CC BY 4.0), convertido a nivel con su reanálisis 1995–2023 y el SIH, a partir del nivel observado; es una referencia independiente, no el pronóstico del modelo.':'')+'</p></div>'});
})();