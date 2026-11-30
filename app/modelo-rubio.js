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
let seq=0;
async function show(){
 const root=document.getElementById('modelo-rubio-root');if(!root)return;const id=++seq;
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
 const head='<tr><th rowspan="2">Río · estación</th><th colspan="2">Ahora</th><th colspan="3">H+24</th><th colspan="3">H+36</th><th colspan="3">H+72</th>'+(conPico?'<th rowspan="2">Pico 0–72 h</th>':'')+'</tr><tr><th>Nivel</th><th>NAMO</th>'+'<th>Nivel</th><th>Gasto</th><th>Situación</th>'.repeat(3)+'</tr>';
 const nrm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const obsDe=e=>{const n=nrm(String(e.estacion).split('·').pop());return Array.isArray(ob)?ob.find(o=>nrm(o.estacion)===n):null};
 const ahora=e=>{const o=obsDe(e),v=Number(o?.ultimo_nivel),dn=Number(o?.distancia_namo);if(!Number.isFinite(v))return '<td>—</td><td>—</td>';
  const namo=Number.isFinite(dn)?v-dn:NaN;const hh=o.fecha_hora?new Date(o.fecha_hora).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit'}):'';
  return '<td><b>'+v.toFixed(2)+' m</b>'+(hh?'<br><small class="muted">'+esc(hh)+'</small>':'')+'</td><td>'+(Number.isFinite(namo)?namo.toFixed(2)+' m<br><small class="muted">'+(dn>=0?'+':'')+dn.toFixed(2)+'</small>':'—')+'</td>'};
 // 30-nov-2026 (Gilberto): Tulijá (Salto de Agua) y Puxcatán (Macuspana) sólo a 24 h en el portal; 36 y 72 h en calibración (error alto, V111fv en prueba).
 const enCal=e=>/salto de agua|macuspana/i.test(String(e.estacion||'')),CAL='<td colspan="3" style="text-align:center;color:#6b7280;font-style:italic">En calibración</td>';
 const rows=d.estaciones.map(e=>'<tr><td><b>'+esc(e.estacion)+'</b>'+(enCal(e)?'<br><small style="color:#6b7280">Pronóstico de menor confianza</small>':'')+'</td>'+ahora(e)+['h24','h36','h72'].map(k=>enCal(e)&&k!=='h24'?CAL:'<td>'+m(e[k]?.nivel_m)+'</td><td>'+q(e[k]?.gasto_m3s)+'</td><td>'+sit(e[k]?.situacion)+'</td>').join('')+(conPico?'<td>'+(enCal(e)?'<i style="color:#6b7280">En calibración</i>':esc(e.pico||'—'))+'</td>':'')+'</tr>').join('');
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
  '<div class="table-wrap"><table><thead><tr><th>Río · estación</th><th>Observada</th><th>Pronosticada 0–96 h</th><th>SMN 360 h'+(la.smn360_validez?' <small>('+esc(la.smn360_validez)+')</small>':'')+'</th><th>Total</th><th>Crecidas mayores (mediana)</th><th>Lectura</th></tr></thead><tbody>'+
  la.rios.map(x=>'<tr><td><b>'+esc(x.rio)+'</b></td><td>'+mm(x.observada_mm)+(x.dias_obs<x.dias_tot?' <small>('+esc(x.dias_obs)+'/'+esc(x.dias_tot)+' días)</small>':'')+'</td><td>'+mm(x.pronosticada_96h_mm)+'</td><td>'+mm(x.smn360_mm)+'</td><td><b>'+mm(x.total_mm)+'</b></td><td>'+(ok(x.mediana_mm)?mm(x.mediana_mm)+'<br><small>máx.: '+mm(x.maximo_mm)+' · '+esc(x.maximo_txt||'')+'</small>':'—')+'</td><td>'+
   (x.pct_mediana==null?'<span style="color:#666">'+esc(x.lectura)+'</span>':'<b style="color:'+col(x)+'">'+esc(x.pct_mediana)+' % de la mediana</b>'+(ok(x.pct_maximo)?' <span style="color:#555">· '+esc(x.pct_maximo)+' % del máximo</span>':'')+'<br><span style="color:'+col(x)+'">'+esc(x.lectura)+'</span>')+'</td></tr>').join('')+
  '</tbody></table></div><p class="muted">Lluvia observada: cortes SIH de 24 h'+(la.observada_hasta?' hasta el '+esc(la.observada_hasta):'')+'. SMN 360 h convertido a lluvia media con ×0.3 (indicativo). No es un pronóstico de nivel.</p></section>':'';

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
 const mal=mc&&mc.estado?'<section class="panel wide" style="border-left:6px solid '+mcol+'"><h2>Malecón de Villahermosa · riesgo de desbordamiento</h2>'+
  '<p><b style="color:'+mcol+';font-size:1.1em">'+esc(mc.estado)+'</b>'+(fresh?'':' <span style="color:#b45309">(corrida desactualizada)</span>')+'</p>'+
  '<div class="table-wrap"><table><thead><tr><th>Estación</th><th>Nivel actual</th><th>Máximo 0–72 h (central)</th><th>Nivel alto probable</th><th>Umbral (10 cm bajo la corona)</th><th>Margen con nivel alto</th></tr></thead><tbody>'+
  '<tr><td><b>Río Grijalva · Gaviotas</b></td><td>'+f2(mc.gaviotas?.actual_m)+'</td><td>'+f2(mc.gaviotas?.max72_central_m)+' <small>'+esc(mc.gaviotas?.hora_central||'')+'</small></td><td>'+f2(mc.gaviotas?.max72_alto_m)+'</td><td><b>'+f2(mc.umbral_gaviotas_m)+'</b></td><td>'+f2(mc.gaviotas?.margen_alto_m)+'</td></tr>'+
  '<tr><td><b>Río Grijalva · El Muelle</b></td><td>'+f2(mc.muelle?.actual_m)+'</td><td>'+f2(mc.muelle?.max72_central_m)+'</td><td>'+f2(mc.muelle?.max72_alto_m)+'</td><td><b>'+f2(mc.umbral_muelle_m)+'</b></td><td>'+f2(mc.muelle?.margen_alto_m)+'</td></tr>'+
  '</tbody></table></div><p class="muted">'+esc(mc.criterio||'')+' '+esc(mc.fuente||'')+'</p>'+bordosHtml(mc)+'</section>':'';
 const viejo=fresh?'':'<section class="panel wide" style="border-left:6px solid #b45309;background:#fff7e6"><h2 style="color:#92400e;margin:0 0 4px">Pronóstico desactualizado'+((h=>h>=18||h<10)(+new Date().toLocaleString('en-US',{timeZone:'America/Mexico_City',hour:'numeric',hour12:false}))?' <span style="font-weight:400;font-size:.85em">(En espera de los niveles de la mañana)</span>':'')+'</h2><p style="margin:0">La última corrida publicada es del <b>'+esc(fdate(d.calculado_utc))+'</b> (hace '+(Number.isFinite(age)?age.toFixed(0)+' h':'s/d')+'). Los niveles y avisos de abajo corresponden a esa corrida, no al momento actual; consulte los niveles observados en el Resumen operativo.</p></section>';
 root.innerHTML=viejo+aviso+
  '<section class="panel wide"><h2>Modelo Hidrológico AMH-TAB · pronóstico 0–72 h de todos los ríos</h2>'+
  '<p class="muted">Corrida '+esc(d.version||'')+' · calculada '+fdate(d.calculado_utc)+' · '+estado+'<br>Lluvia futura: '+esc(d.lluvia_futura||'s/d')+'</p>'+
  '<div class="table-wrap"><table><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></div><p class="muted">Río La Sierra en Pueblo Nuevo (Centro): ya incluye los ríos Tacotalpa (Tapijulapa), Teapa y Puyacatengo.</p></section>'+
  (picos?'<section class="panel wide"><h2>Picos esperados 0–72 h · Sierra</h2><div class="table-wrap"><table><thead><tr><th>Río · estación</th><th>Gasto pico</th><th>Nivel pico</th><th>Hora</th>'+((d.picos_sierra_alto||[]).length?'<th>Escenario alto (boletín SMN)</th>':'')+'</tr></thead><tbody>'+picos+'</tbody></table></div><p class="muted">Los picos pueden caer entre las columnas H+36 y H+72 del cuadro. Escenario alto: lluvia del boletín SMN 96 h del día convertida a su percentil 90 observado; no es el pronóstico central.</p></section>':'')+
  mal+acu+
 '<section class="panel wide"><p class="muted">'+(d.notas||[]).map(esc).join('<br>')+'<br>Gasto en m³/s.</p>'+
  '<p class="muted" style="line-height:1.5"><b>Modelo Hidrológico AMH-TAB</b> — desarrollo experimental basado en antecedentes del Ma. Horacio Rubio Gutiérrez<br>'+
  '<b>Integración y desarrollo operativo:</b> Gilberto Segovia Quintero · AMH Sección Tabasco<br>'+
  '<b>Aforos, curvas escala–gasto y topografía de Gaviotas:</b> Dr. J. Enrique León Jiménez · UJAT<br>'+
  '<b>Levantamiento topográfico de la margen derecha del Grijalva y del bordo Armenia (19/10/2026):</b> M.I.H. Jesús Abraham Vidal Flores<br>'+
  '<b>Asistencia técnica:</b> ChatGPT · OpenAI · Claude · Anthropic</p></section>';
}
document.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('content')?.addEventListener('app-rendered',e=>{if(e.detail?.section==='modelo')show()});
});
})();
