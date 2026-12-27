const BASE='..';
const SRC={
 niveles:`${BASE}/data/niveles/Ultimo_Corte/ultimo_resumen.json`,
 goesNiveles:`${BASE}/data/goes_conagua/niveles.json`,
 goesLluvia:`${BASE}/data/goes_conagua/lluvia.json`,
 history:`${BASE}/data/niveles/Historico/niveles_historicos.json`,
 weather:`${BASE}/data/weatherlink/latest.json`,
 weatherState:`${BASE}/data/weatherlink/Estado_WeatherLink_Cloud.json`,
 conagua:`${BASE}/data/niveles/Lluvia_CONAGUA/ultimo_corte.json`,
 climaConagua:`${BASE}/data/niveles/Clima_CONAGUA/ultimo_corte.json`,
 ubicaciones:`${BASE}/data/catalogos/ubicacion_estaciones_lluvia.json`,
 publicas:`${BASE}/data/fuentes_publicas/latest.json`,
 analysis:`${BASE}/data/analysis/latest.md`,
 fuente2:`${BASE}/data/latest/FUENTE2.txt`,
 fuente1:`${BASE}/data/latest/FUENTE1.txt`,
 damHistory:`${BASE}/data/presas/historico_mensual.json`,
 sih:`${BASE}/data/sih_lluvia/latest.json`,
 sihSubcuencas:`${BASE}/data/sih_lluvia/subcuencas.json`
};
const SECTIONS=[['mapa','Mapa situacional'],['resumen','Datos hidrometeorológicos'],['weather','Lluvia observada'],['modelo','Pronóstico del modelo'],['zonas','Zonas susceptibles'],['pronostico','Pronóstico de lluvia'],['temperatura','Temperatura'],['estiaje','Estiaje · niveles de los ríos'],['tonala','Coatzacoalcos–Tonalá'],['presas','Presas–Mezcalapa–Samaria y Carrizal'],['serranos','Ríos Serranos–Grijalva'],['tulija','Tulijá–Puxcatán–Chilapa'],['usumacinta','Usumacinta'],['guia','Guía de Hidrología e Inundaciones'],['analisis','Análisis y Publicaciones'],['acerca','Acerca del modelo'],['fuentes','Fuentes y referencias'],];
// 20-dic-2026 (Gilberto): «Lluvia observada» pasa al grupo «Ahora» y los ríos por cuenca van de poniente a oriente (Tonalá → Usumacinta), como en el mapa.
// 20-dic-2026 (Gilberto): «WeatherLink / CONAGUA» y «Lluvia registrada» se unen en «Lluvia observada» (tiempo real arriba, corte oficial SIH 24 h abajo; sihPage se dibuja dentro de weather-conagua-separado.js).
// 29-nov-2026 (Gilberto): orden para el público: Ahora · Pronóstico · Ríos por cuenca · Lluvia y estaciones · Más información (grupos en portada-orden.js) · Temperatura y Estiaje dentro de Pronóstico (Estiaje al final), 29-nov-2026.
const SYSTEMS={
 presas:{title:'Presas–Mezcalapa–Samaria y Carrizal',terms:['samaria','gonzalez','carrizal','mezcalapa','platanar','macayo','penitas','huimanguillo','solidaridad','posta','ocotepec']},
 serranos:{title:'Ríos Serranos–Grijalva',terms:['oxolotan','tapijulapa','teapa','puyacatengo','san joaquin','pueblo nuevo','rios de la sierra','pichucalco','gaviotas','el muelle','porvenir','rio de janeiro','chapultenango','zacajitic','mojostic','escalon','nichtalucum','nichtaculum']},
 tulija:{title:'Tulijá–Puxcatán–Chilapa',terms:['salto de agua','macuspana','tulija','puxcatan','chilapa']},
 usumacinta:{title:'Usumacinta',terms:['boca del cerro','san pedro','usumacinta','jonuta','balancan','chacamax','chable'],excl:['nichtalucum','nichtaculum']}
};
const SUMMARY_ORDER={
 presas:['samaria','gonzalez','macayo','mezcalapa','platanar','penitas'],
 serranos:['oxolotan','tapijulapa','teapa','puyacatengo','san joaquin','pueblo nuevo','pichucalco','gaviotas','el muelle','porvenir'],
 tulija:['salto de agua','macuspana','puxcatan','chilapa'],
 usumacinta:['boca del cerro','san pedro']
};
const state={current:'mapa',data:{},history:[],damHistory:[]};
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const finite=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const fmt=(v,d=2)=>finite(v)?Number(v).toFixed(d):'s/d', fToC=f=>finite(f)?(Number(f)-32)*5/9:null;
function humanDate(v){if(!v)return's/d';const d=new Date(v);if(Number.isNaN(d.getTime()))return String(v).replace('T',' ').replace(/\.\d+/,'');return d.toLocaleString('es-MX',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
function levelCutDate(v){if(!v)return's/d';const d=new Date(v);if(Number.isNaN(d.getTime()))return String(v).replace('T',' ').replace(/\.\d+/,'');return d.toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
function monthLabel(d){return d.toLocaleDateString('es-MX',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())}
async function getJSON(u){const r=await fetch(`${u}?v=${Date.now()}`,{cache:'no-store'});if(!r.ok)throw Error(r.status);return r.json()}
async function getText(u){const r=await fetch(`${u}?v=${Date.now()}`,{cache:'no-store'});if(!r.ok)throw Error(r.status);return r.text()}
const arr=v=>Array.isArray(v)?v:[];
function levels(){return arr(state.data.niveles)} function weather(){return arr(state.data.weather?.stations)} function conagua(){return arr(state.data.conagua)}
function maxLevelCutRows(rows){return Math.max(0,...arr(rows).map(r=>Date.parse(r?.fecha_hora||r?.ultima_actualizacion_real)||0))}
function weatherStamp(obj){return Date.parse(obj?.run_utc||obj?.run_local||'')||0}
function historyStamp(rows){return Math.max(0,...arr(rows).map(r=>Date.parse(r?.fecha_hora)||0))}
function acceptMonotonic(key,next){
  const prev=state.data[key];
  if(key==='niveles')return !arr(prev).length||maxLevelCutRows(next)>=maxLevelCutRows(prev);
  if(key==='weather'||key==='weatherState')return !prev||weatherStamp(next)>=weatherStamp(prev);
  if(key==='history')return !arr(prev).length||historyStamp(next)>=historyStamp(prev);
  return true;
}
function systemRows(id){const c=SYSTEMS[id];return c?levels().filter(r=>c.terms.some(t=>norm(`${r.estacion||''} ${r.rio||''}`).includes(t))):[]}
function levelState(r){if(r.estado_dato!=='observado')return'Dato anterior';if(finite(r.delta_24h)&&Number(r.delta_24h)>.20)return'Ascenso relevante';if(/asc/i.test(r.tendencia||''))return'Ascenso';if(/desc/i.test(r.tendencia||''))return'Descenso';return'Estable'}
// 22-dic-2026 (Gilberto: «sólo actualices en la tabla de niveles la lectura de nivel especificando la fuente, p. ej. Puxcatán en los horarios
// que no manda CONAGUA»): lectura de la misma estación de CONAGUA vía satélite GOES, sólo si es más reciente que el último boletín. Informativa:
// no cambia Δ24 h, tendencia, NAMO, semáforo ni el modelo. Estaciones posibles: Macuspana, González y Boca del Cerro (Agente src/goes_lluvia_conagua.py).
function goesNivelTxt(r){const g=(state.data.goesNiveles?.estaciones||[]).find(x=>norm(x.estacion)===norm(r.estacion));if(!g||!finite(g.nivel_m))return'';
 const tg=Date.parse(g.hora_utc),to=Date.parse(r.ultima_actualizacion_real||r.fecha_hora||'');if(!(tg>to+20*60e3)||Date.now()-tg>3*3600e3)return'';
 const h=new Date(tg).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'America/Mexico_City'});
 return `<br><small class="muted" title="Estación de CONAGUA vía satélite GOES (NOAA), calibrada contra el boletín; lectura informativa sin validar">${fmt(g.nivel_m)} m a las ${h} · GOES CONAGUA</small>`}
// 25-dic-2026 (Gilberto: «cuando deje de enviar correo CONAGUA utiliza GOES para el comportamiento del río Puxcatán: tendencia, diferencia al NAMO, etc.»):
// si la lectura GOES es más reciente que el boletín, la fila usa el nivel GOES y recalcula Δ24 h, tendencia y distancia al NAMO con ese nivel;
// el boletín queda abajo como referencia.
function goesFila(r){const g=(state.data.goesNiveles?.estaciones||[]).find(x=>norm(x.estacion)===norm(r.estacion));if(!g||!finite(g.nivel_m)||!finite(r.ultimo_nivel))return r;
 const tg=Date.parse(g.hora_utc),to=Date.parse(r.ultima_actualizacion_real||r.fecha_hora||'');if(!(tg>to+20*60e3)||Date.now()-tg>3*3600e3)return r;
 const dd=+g.nivel_m-Number(r.ultimo_nivel),h=t=>new Date(t).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'America/Mexico_City'});
 return {...r,ultimo_nivel:+g.nivel_m,delta_24h:finite(r.delta_24h)?Number(r.delta_24h)+dd:r.delta_24h,distancia_namo:finite(r.distancia_namo)?Number(r.distancia_namo)+dd:r.distancia_namo,
  tendencia:dd>0.02?'Ascenso':dd<-0.02?'Descenso':'Estable',_goes:`<br><small class="muted" title="Estación de CONAGUA vía satélite GOES (NOAA), calibrada contra el boletín">GOES CONAGUA ${h(tg)} · boletín ${fmt(r.ultimo_nivel)} m a las ${h(to)}</small>`}}
// 22-dic-2026 (Gilberto): orden HIDROLÓGICO en todas las tablas de niveles: Mezcalapa primero, luego la Sierra de aguas arriba a aguas abajo hasta
// el Grijalva, Puxcatán–Tulijá y Usumacinta. Las estaciones que no están en la lista van al final en su orden original.
const ORDEN_HIDRO=['samaria','gonzalez','oxolotan','tapijulapa','puyacatengo','teapa','pueblo nuevo','san joaquin','gaviotas','el muelle','porvenir','macuspana','salto de agua','boca del cerro','san pedro'];
window.ORDEN_HIDRO=ORDEN_HIDRO;
function ordenHidro(rows,nom=r=>r.estacion){const k=r=>{const n=norm(String(nom(r)||'').split('·').pop());const i=ORDEN_HIDRO.findIndex(x=>n===x||n.startsWith(x));return i<0?999:i};return rows.map((r,i)=>[r,i]).sort((a,b)=>k(a[0])-k(b[0])||a[1]-b[1]).map(x=>x[0])}
window.ordenHidro=ordenHidro;
// 27-dic-2026 (Gilberto): El Muelle no tiene NAMO; primero se usó el umbral del malecón y luego Gilberto pidió el NAME de CONAGUA (7.23 m).
// Antes: en la tabla se compara con el umbral del malecón (7.50 m, 9-nov-2020 a ~10 cm de rebasar
// la protección de la potabilizadora). Sólo referencia en la tabla: no entra al semáforo ni a «río más cerca de su NAMO».
const UMBRAL_MALECON={'el muelle':7.23};
function umbralMalecon(r){const u=UMBRAL_MALECON[String(r.estacion||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()],v=Number(r.ultimo_nivel);
 if(!u||!finite(r.ultimo_nivel))return's/d';const d=v-u;return `${Math.abs(d).toFixed(2)} m ${d<0?'abajo':'arriba'} del NAME de CONAGUA (${u.toFixed(2)} m)`}
function levelTable(rows,summary=false,preserveOrder=false){if(!rows.length)return'<p class="muted">Sin datos válidos.</p>';const rr=ordenHidro([...rows]);return `<div class="table-wrap"><table><thead><tr>${summary?'<th>Sistema / río</th>':''}<th>Estación</th><th>Nivel</th><th>Δ24 h</th><th>Tendencia</th><th>Dist. NAMO</th><th>Estado</th></tr></thead><tbody>${rr.map(r0=>{const r=goesFila(r0);return `<tr>${summary?`<td>${esc(r.rio||'s/d')}</td>`:''}<td><b>${esc(r.estacion||'s/d')}</b></td><td>${fmt(r.ultimo_nivel)} m${r._goes||goesNivelTxt(r)}</td><td>${finite(r.delta_24h)?`${Number(r.delta_24h)>=0?'+':''}${fmt(r.delta_24h)} m`:'s/d'}</td><td>${esc(r.tendencia||'s/d')}</td><td>${finite(r.distancia_namo)?`${Math.abs(Number(r.distancia_namo)).toFixed(2)} m ${Number(r.distancia_namo)<0?'abajo':'arriba'}${r.namo_referencia?` <span class="muted" title="${esc(r.namo_referencia_nota||'')}">(NAME CONAGUA 7.23 m: sin NAMO, el río va entre dos muros)</span>`:''}`:umbralMalecon(r)}</td><td>${esc(levelState(r))}</td></tr>`}).join('')}</tbody></table></div>`}
function validWeather(r){return Number(r.age_seconds)<7200&&!/rezagado|heredado/i.test(r.quality||'')}
// 18-nov-2026 (Gilberto: "que el agente no repita estaciones"): clave común para la misma estación con otra grafía (PTE TONALA = PUENTE TONALÁ)
// y para la misma localidad en otra red (CHAPULTENANGO PCIVILCHIAPAS de WeatherLink = CHAPULTENANGO de CONAGUA) en el resumen.
function canonEst(s){return norm(s).replace(/\bpte\.?\s/g,'puente ').replace(/\b(pcivilchiapas|pcivil|chis|tab|cfe|conagua)\b/g,'').replace(/[^a-z0-9]/g,'')}
function rainRows(id=null){
 const out=[],cfg=id?SYSTEMS[id]:null,m=state.data.weatherState?.window_maturity||{};
 const boletin=Array.isArray(state.data.climaConagua?.conagua_tabasco)?state.data.climaConagua.conagua_tabasco:[];
 const latestBoletin=boletin.map(r=>String(r.fecha_hora_mensaje||'').slice(0,10)).sort().at(-1)||'';
 const boletinStations=new Set();
 for(const r of boletin){
  const day=String(r.fecha_hora_mensaje||'').slice(0,10),v=r.lluvia_24h_mm,txt=norm(r.estacion);
  if(day!==latestBoletin||r.estado_dato!=='observado'||!finite(v)||Number(v)<0)continue;
  if(cfg&&(!cfg.terms.some(t=>txt.includes(t))||(cfg.excl||[]).some(t=>txt.includes(t))))continue;
  boletinStations.add(canonEst(r.estacion));
  out.push({station:r.estacion,source:'CONAGUA Tabasco · boletín',h1:null,h6:null,h24:Number(v),h48:null,temp:null,hum:null,time:r.fecha_hora_mensaje,quality:'observado'});
 }
 // 24-dic-2026 (Gilberto: «las GOES automáticas ... ¿no deberían aparecer al principio, antes que las WeatherLink?»): lluvia GOES de CONAGUA en tiempo
 // real (satélite, cada 10 min, también de noche). Van primero, luego CONAGUA (boletín y reporte horario) y al final WeatherLink.
 const goesSet=new Set();
 for(const r of (state.data.goesLluvia?.estaciones||[])){
  const t=Date.parse(r.hasta_utc||'');if(!(Date.now()-t<=3*3600e3))continue;
  const txt=norm(r.estacion);if(cfg&&(!cfg.terms.some(x=>txt.includes(x))||(cfg.excl||[]).some(x=>txt.includes(x))))continue;
  goesSet.add(canonEst(r.estacion));
  out.push({station:r.estacion,source:'CONAGUA · GOES (satélite)',h1:r.lluvia_1h_mm,h6:r.lluvia_desde_08_mm,h24:r.lluvia_dia_cerrado_mm,h48:null,temp:null,hum:null,time:r.hasta_utc,t24:r.dia_cerrado_hasta_local,quality:r.prevalidada_satelite?'GOES · escala pre-validada':'GOES · validada vs CONAGUA',goes:true});
 }
 // 25-dic-2026 (Gilberto): estaciones del reporte horario que dan 0 siempre (falta de dato; 25-nov a 25-dic, FF14 incluido) no se muestran
 const MUERTAS=['mezcalapa','paredon','reforma','dos patrias','tapilula','comalcalco','dos montes','tres brazos','tepetitan','tenosique','blasillo','tulipan','playa de catazaja','paraiso',
  'el mango','el refugio','francisco i. madero','la lagartera','la pigua','los agaves','luis gil','nuevo xochimilco','oxiacaque','pantelho','san cipriano','san julian','sunuapa','tasajero','tecoluta','viejo mezcalapa','via corta','zacajitic'];
 const muerta=n=>{const k=norm(n);return MUERTAS.some(x=>k===x||k.startsWith(x+' '))};
 for(const r of conagua()){
  if(norm(r.estado_24h)!=='observado'||!finite(r.lluvia_24h_precedentes_mm))continue;
  if(muerta(r.estacion))continue;
  if(norm(r.estacion)==='penitas'&&(Number(r.lluvia_24h_precedentes_mm)>150||r.advertencia))continue;
  const txt=norm(r.estacion);
  if(cfg&&(!cfg.terms.some(t=>txt.includes(t))||(cfg.excl||[]).some(t=>txt.includes(t))))continue;
  // No mezclar el corte anterior con el boletín vigente ni duplicar estaciones.
  if(latestBoletin&&(String(r.fecha_hora||'').slice(0,10)<latestBoletin||boletinStations.has(canonEst(r.estacion))))continue;
  if(goesSet.has(canonEst(r.estacion)))continue; // 24-dic: si la estación llega por GOES en tiempo real, manda el GOES
  out.push({station:r.estacion,source:'CONAGUA · reporte horario',h1:null,h6:null,h24:r.lluvia_24h_precedentes_mm,h48:null,temp:null,hum:null,time:r.fecha_hora,quality:'observado'});
 }
 for(const r of weather()){
  if(!validWeather(r))continue;
  const txt=norm(`${r.nombre||''} ${r.ubicacion||''}`);
  if(cfg&&(!cfg.terms.some(t=>txt.includes(t))||(cfg.excl||[]).some(t=>txt.includes(t))))continue;
  const a=r.accumulations_mm||{};
  out.push({station:r.nombre,source:'WeatherLink',t24:r.c08_hasta_local,h1:a['1'],h6:a.d08,h24:a.c08,h48:null,temp:fToC(r.temperature_f),hum:r.humidity_pct,time:r.observed_utc||r.last_updated_at,quality:r.quality||'Cloud',accumulationStatus:r.accumulation_status||{}});
 }
 // 25-dic-2026 (Gilberto): sin 24/48 h corridas; columnas por cortes (día cerrado 08-08 y hoy desde 08:00)
 const pri=r=>r.goes?0:r.source==="WeatherLink"?1:2;   // 24-dic (Gilberto): GOES y WeatherLink (tiempo real) antes que CONAGUA convencional
 return out.filter(r=>finite(r.h24)).sort((a,b)=>pri(a)-pri(b)||Number(b.h24)-Number(a.h24));
}
function rainQuality(r){if(r.source!=='WeatherLink')return r.quality||'observado';const s=r.accumulationStatus||{},hours=['24','48'].filter(h=>s[h]==='minimo_observado');return 'Cloud'+(hours.length?' · ≥ '+hours.join('/')+' h':'')+(/rezagado|heredado/i.test(r.quality||'')?' · Rezagado':'')}
function rainTable(id=null,full=false){const rows=rainRows(id);if(!rows.length)return'<p class="muted">Sin lluvia observada válida para este apartado.</p>';return `<div class="table-wrap"><table><thead><tr><th>Estación</th><th>Fuente</th>${full?'<th>1 h</th><th>Hoy desde 08:00</th>':''}<th>Día cerrado 08:00–08:00</th>${full?'<th>Temperatura</th><th>Humedad</th>':''}<th>Hora</th><th>Calidad</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.station)}</b></td><td>${r.source}</td>${full?`<td>${finite(r.h1)?fmt(r.h1,1)+' mm':'s/d'}</td><td>${finite(r.h6)?fmt(r.h6,1)+' mm':'s/d'}</td>`:''}<td>${finite(r.h24)?fmt(r.h24,1)+' mm':'s/d'}</td>${full?`<td>${finite(r.temp)?fmt(r.temp,1)+' °C':'s/d'}</td><td>${finite(r.hum)?fmt(r.hum,0)+'%':'s/d'}</td>`:''}<td>${humanDate(r.time)}</td><td class="weather-quality-cell" style="max-width:160px;width:150px;min-width:110px;white-space:normal;overflow-wrap:anywhere;font-size:.86rem;line-height:1.35" title="${esc(r.quality)}">${esc(rainQuality(r))}</td></tr>`).join('')}</tbody></table></div>`}
function tabascoWeather(){return weather().filter(r=>validWeather(r)&&/tab\.|tabasco|villahermosa|paraiso|paraíso|comalcalco|centla|cunduacan|cunduacán|nacajuca|dos bocas|centro/i.test(`${r.ubicacion||''} ${r.nombre||''}`))}
function tempLow(){return tabascoWeather().filter(r=>finite(r.temperature_f)).map(r=>({...r,_c:fToC(r.temperature_f)})).sort((a,b)=>a._c-b._c)[0]||null}   // 24-dic-2026 (Gilberto): también la menor
function tempTop(){return tabascoWeather().filter(r=>finite(r.temperature_f)).map(r=>({...r,_c:fToC(r.temperature_f)})).sort((a,b)=>b._c-a._c)[0]||null}
function priorityLevels(){return levels().map(r=>({...r,_score:(Number(r.delta_24h)>0?100+Number(r.delta_24h)*100:0)+(finite(r.distancia_namo)&&Number(r.distancia_namo)>-1?50:0)})).sort((a,b)=>b._score-a._score).slice(0,10)}
function summaryLevelRows(){
  const selected=priorityLevels().map((r,i)=>({...r,_orig:i}));
  const required=['salto de agua','macuspana','samaria','gonzalez'];   // 25-dic-2026 (Gilberto): Samaria y Carrizal (González) siempre en el resumen
  for(const name of required){
    const row=levels().find(r=>norm(r.estacion)===name);
    if(row&&!selected.some(x=>norm(x.estacion)===name))selected.push({...row,_orig:selected.length});
  }
  const groups=['presas','serranos','tulija','usumacinta'];
  const rank=r=>{const txt=norm(`${r.estacion||''} ${r.rio||''}`);for(let gi=0;gi<groups.length;gi++){const id=groups[gi];if(SYSTEMS[id].terms.some(t=>txt.includes(t))){const order=SUMMARY_ORDER[id]||[],si=order.findIndex(t=>txt.includes(t));return[gi,si<0?999:si,r._orig]}}return[999,999,r._orig]};
  const ordered=selected.sort((a,b)=>{const A=rank(a),B=rank(b);return A[0]-B[0]||A[1]-B[1]||A[2]-B[2]});
  const tulijaRows=ordered.filter(r=>required.includes(norm(r.estacion))).sort((a,b)=>required.indexOf(norm(a.estacion))-required.indexOf(norm(b.estacion)));
  const rest=ordered.filter(r=>!required.includes(norm(r.estacion)));
  let insertAt=rest.findIndex(r=>['gaviotas','el muelle','porvenir'].includes(norm(r.estacion))||norm(r.rio)==='rio grijalva');
  if(insertAt<0)insertAt=rest.findIndex(r=>SYSTEMS.usumacinta.terms.some(t=>norm(`${r.estacion||''} ${r.rio||''}`).includes(t)));
  if(insertAt<0)insertAt=rest.length;
  rest.splice(insertAt,0,...tulijaRows);
  return rest;
}
function synthesis(){const l=priorityLevels()[0],rain=rainRows().slice().sort((a,b)=>Number(b.h24)-Number(a.h24))[0],t=tempTop(),lines=[];if(l)lines.push(`${l.estacion}: ${levelState(l).toLowerCase()}${finite(l.delta_24h)?`, Δ24 h ${Number(l.delta_24h)>=0?'+':''}${fmt(l.delta_24h)} m`:''}.`);if(rain&&finite(rain.h24))lines.push(`Mayor lluvia observada: ${fmt(rain.h24,1)} mm/24 h en ${rain.station} (${rain.source}).`);if(t)lines.push(`Mayor temperatura actual válida en Tabasco: ${fmt(t._c,1)} °C en ${t.nombre}.`);const tl=tempLow();if(tl&&(!t||tl.nombre!==t.nombre))lines.push(`Menor temperatura actual válida en Tabasco: ${fmt(tl._c,1)} °C en ${tl.nombre}.`);lines.push('Revisar primero lluvia observada y después la respuesta hidrométrica de cada subcuenca.');return `<ul>${lines.slice(0,5).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
function semaforo(){return `<div class="cards">${Object.entries(SYSTEMS).map(([id,c])=>{const rr=systemRows(id),rise=Math.max(0,...rr.map(r=>Number(r.delta_24h)||0)),rain=rainRows(id)[0],label=rise>=.30||Number(rain?.h24)>=75?'Atención prioritaria':rise>0||Number(rain?.h24)>=50?'Vigilancia reforzada':'Seguimiento ordinario',cls=label==='Atención prioritaria'?'danger':label==='Vigilancia reforzada'?'warn':'ok';return `<div class="station-card"><strong>${esc(c.title)}</strong><span class="badge ${cls}">${label}</span></div>`}).join('')}</div>`}
// 15-dic-2026 (Gilberto): el resumen enlista TODA la lluvia que cumple el criterio (>= 50 mm en 24 h, "muy fuerte"; si no hay, las 5 mayores),
// con el mismo formato de nombre en todas las fuentes y la referencia geográfica (municipio, estado y localidad cercana; catálogo
// data/catalogos/ubicacion_estaciones_lluvia.json, src/ubicacion_estaciones_lluvia.py).
const LLUVIA_CRITERIO_MM=50;
function nombreEst(s){let x=String(s||'').trim();const pc=/pcivilchiapas/i.test(x);x=x.replace(/\s*pcivilchiapas\s*/i,' ').trim();
 if(x===x.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]{3}/.test(x))x=x.toLowerCase().replace(/(^|[\s(\-\/])([a-záéíóúñ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|Y|El)\b/g,w=>w.toLowerCase()).replace(/^(de|del|la|las|los|el)\b/,w=>w[0].toUpperCase()+w.slice(1)).replace(/\bPte\b/,'Puente').replace(/\b(Ii|Iii|Iv)\b/g,w=>w.toUpperCase()).replace(/\bC-(\d)/,'C-$1').replace(/\((Inifap|Cfe|Semar|Obs-Tb)\)/i,m=>m.toUpperCase());
 return pc?x+' (PC Chiapas)':x}
function ubicEst(s){const c=state.data.ubicaciones?.estaciones||{};const k=norm(s).replace(/pte/,'puente').replace(/(pcivilchiapas|pcivil|inifap|obstb|conagua)/g,'').replace(/[^a-z0-9]/g,'');return c[k]?.texto||''}
// 22-dic-2026 (Gilberto: «el modelo en ningún lado dice nada de los sistemas que pueden provocar la lluvia, p. ej. el FF14, de manera resumida»):
// sistemas meteorológicos tomados del resumen OFICIAL del SMN (pronóstico especial por cuencas 96 h, ya lo baja el Agente). Sólo informativo.
const SISTEMAS_RX=[[/frente\s+fr[ií]o\s+(?:n[úu]m(?:ero)?\.?|no\.?|n\.?\s*[º°o])\s*(\d+)/gi,m=>'Frente Frío No. '+m[1]],[/frente\s+estacionario/gi,()=>'frente estacionario'],
 [/masa\s+de\s+aire\s+(polar|[áa]rtic[oa]|fr[ií]a)/gi,m=>'masa de aire '+m[1].toLowerCase()],[/evento\s+de\s+[«"]?norte/gi,()=>'evento de norte'],
 [/onda\s+tropical(?:\s+n[úu]m\.?\s*(\d+))?/gi,m=>'onda tropical'+(m[1]?' No. '+m[1]:'')],[/(hurac[áa]n|tormenta\s+tropical|depresi[óo]n\s+tropical)\s+([A-ZÁÉÍÓÚ][a-záéíóúñ]+)?/gi,m=>(m[1][0].toUpperCase()+m[1].slice(1).toLowerCase())+(m[2]&&/^[A-ZÁÉÍÓÚ]/.test(m[2])?' '+m[2]:'')],
 [/canal\s+de\s+baja\s+presi[óo]n/gi,()=>'canal de baja presión'],[/zona\s+de\s+baja\s+presi[óo]n|(?<!canal de )baja\s+presi[óo]n/gi,()=>'baja presión'],[/vaguada/gi,()=>'vaguada'],
 [/corriente\s+en\s+chorro/gi,()=>'corriente en chorro'],[/(?:ingreso|entrada|aporte)\s+de\s+humedad/gi,()=>'ingreso de humedad'],[/(?:inestabilidad|circulaci[óo]n)\s+atmosf[ée]rica/gi,()=>'inestabilidad atmosférica']];
function sistemasSMN(p){const s=p?.smn96;const t=String(s?.resumen||'').replace(/\s+/g,' ').trim();if(!t)return null;const L=[];
 for(const [rx,f] of SISTEMAS_RX){for(const m of t.matchAll(rx)){const x=f(m);if(!L.includes(x))L.push(x)}}
 if(L.includes('canal de baja presión'))L.splice(L.indexOf('baja presión')>=0?L.indexOf('baja presión'):L.length,1);
 return{lista:L,texto:t,aviso:s.aviso,fecha:String(s.fecha||'').replace(/\.$/,''),emision:s.emision}}
function sistemasHTML(){const x=sistemasSMN(state.data.publicas);if(!x)return'';
 return `<section class="panel wide"><h2>Sistemas que pueden provocar lluvia</h2><p><b>${esc(x.lista.join(' · ')||'Ver texto del SMN')}</b></p><p class="muted" style="font-size:.9em">${esc(x.texto)}<br>Fuente: SMN-CONAGUA, pronóstico especial por cuencas 96 h, aviso ${esc(x.aviso||'s/d')} (${esc(x.fecha)}, ${esc(x.emision||'')}).</p></section>`}
function summaryHTML(){const t=tempTop(),todas=(()=>{const vis=new Set();return rainRows().filter(r=>{const k=canonEst(r.station);if(vis.has(k))return false;vis.add(k);return true})})(),fuertes=todas.filter(r=>Number(r.h24)>=LLUVIA_CRITERIO_MM),rain=fuertes.length?fuertes:todas.slice(0,5);const hoy=todas.filter(r=>finite(r.h6)&&Number(r.h6)>0).sort((a,b)=>Number(b.h6)-Number(a.h6)).slice(0,5);   // 27-dic (Gilberto): también lo que va del día hidrológico
  const met=hoy.map(r=>`<tr><td>Lluvia hoy desde las 08:00</td><td><b>${esc(nombreEst(r.station))}</b>${ubicEst(r.station)?`<br><span class="muted">${esc(ubicEst(r.station))}</span>`:''}</td><td>${fmt(r.h6,1)} mm</td><td>${esc('hasta '+humanDate(r.time))}</td><td>${esc(r.source)}</td></tr>`).join('')+rain.map(r=>`<tr><td>Lluvia 24 h (08–08)</td><td><b>${esc(nombreEst(r.station))}</b>${ubicEst(r.station)?`<br><span class="muted">${esc(ubicEst(r.station))}</span>`:''}</td><td>${finite(r.h24)?fmt(r.h24,1)+' mm':'s/d'}</td><td>${esc(r.t24?'día cerrado al '+humanDate(r.t24):humanDate(r.time))}</td><td>${esc(r.source)}</td></tr>`).join('')+(t?`<tr><td>Temperatura actual</td><td><b>${esc(nombreEst(t.nombre))}</b>${ubicEst(t.nombre)?`<br><span class="muted">${esc(ubicEst(t.nombre))}</span>`:''}</td><td>${fmt(t._c,1)} °C · HR ${finite(t.humidity_pct)?fmt(t.humidity_pct,0)+'%':'s/d'}</td><td>${esc(humanDate(t.observed_utc||t.last_updated_at))}</td><td>WeatherLink</td></tr>`:'');return `<div class="grid">${sistemasHTML()}<section class="panel wide"><h2>Resumen de niveles</h2>${levelTable(summaryLevelRows(),true,true)}<p class="muted" style="margin-top:8px">Los niveles de CONAGUA se actualizan sólo de 6:00 a 18:00 h (hora del centro de México); fuera de ese horario se muestra la última lectura del día.</p></section><section class="panel wide"><h2>Resumen de lluvia y temperatura</h2><p class="muted">${fuertes.length?`Todas las estaciones con ${LLUVIA_CRITERIO_MM} mm o más en 24 h (${fuertes.length}).`:`Ninguna estación llega a ${LLUVIA_CRITERIO_MM} mm en 24 h; se muestran las 5 mayores.`} Arriba, las 5 mayores de hoy desde las 08:00. Fuentes operativas vigentes; SIH-CONAGUA permanece separado en su propio apartado.</p><div class="table-wrap"><table><thead><tr><th>Variable</th><th>Estación</th><th>Valor</th><th>Fecha / hora</th><th>Fuente</th></tr></thead><tbody>${met||'<tr><td colspan="5">Sin datos válidos</td></tr>'}</tbody></table></div></section><section class="panel wide"><h2>Síntesis operativa</h2>${synthesis()}</section><section class="panel wide"><h2>Semáforo ejecutivo</h2>${semaforo()}</section></div>`}
function hist48(name){const n=norm(name),a=state.history.filter(r=>norm(r.estacion)===n&&r.estado_dato==='observado'&&finite(r.nivel)&&r.fecha_hora).map(r=>({...r,_t:new Date(r.fecha_hora)})).filter(r=>!isNaN(r._t)).sort((a,b)=>a._t-b._t);if(!a.length)return[];const end=a.at(-1)._t.getTime();return a.filter(r=>r._t.getTime()>=end-48*3600000)}
function lineGraph(rows,title,sub,refs=[]){if(rows.length<2)return'';const vals=rows.map(r=>Number(r.v)),refVals=refs.flatMap(x=>x.values.filter(finite).map(Number)),all=[...vals,...refVals],lo0=Math.min(...all),hi0=Math.max(...all),span=Math.max(.2,hi0-lo0),lo=lo0-span*.08,hi=hi0+span*.08,W=760,H=320,L=60,R=22,T=38,B=42,pw=W-L-R,ph=H-T-B,t0=rows[0].t.getTime(),t1=rows.at(-1).t.getTime(),x=d=>L+((d.getTime()-t0)/(t1-t0||1))*pw,y=v=>T+(hi-v)/(hi-lo||1)*ph;const grid=[0,.25,.5,.75,1].map(p=>{const yy=T+p*ph,v=hi-p*(hi-lo);return `<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="#ddd"/><text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="11" fill="#666">${v.toFixed(2)}</text>`}).join('');const main=`<polyline fill="none" stroke="#1f77b4" stroke-width="3" points="${rows.map(r=>`${x(r.t)},${y(r.v)}`).join(' ')}"/>${rows.map(r=>`<circle cx="${x(r.t)}" cy="${y(r.v)}" r="3.5" fill="#1f77b4"/>`).join('')}`;const colors=['#1f4f8f','#b7791f'];const extra=refs.map((ref,i)=>`<polyline fill="none" stroke="${colors[i%2]}" stroke-width="2" stroke-dasharray="${i?'8 5':'4 3'}" points="${rows.map((r,j)=>finite(ref.values[j])?`${x(r.t)},${y(Number(ref.values[j]))}`:'').filter(Boolean).join(' ')}"/><text x="${L+8}" y="${T+15+i*16}" font-size="11" font-weight="700" fill="${colors[i%2]}">${esc(ref.label)}</text>`).join('');return `<article class="hydro48-card"><div class="hydro48-head"><strong>${esc(title)}</strong><span>${esc(sub)}</span></div><svg viewBox="0 0 ${W} ${H}">${grid}${extra}${main}<text x="${L}" y="${H-12}" font-size="11" fill="#666">${humanDate(rows[0].t)}</text><text x="${W-R}" y="${H-12}" text-anchor="end" font-size="11" fill="#666">${humanDate(rows.at(-1).t)}</text></svg></article>`}
function hydroGraphs(id){const names=[];for(const r of state.history){const text=norm(`${r.estacion||''} ${r.rio||''}`);if(SYSTEMS[id].terms.some(t=>text.includes(t))&&!names.some(n=>norm(n)===norm(r.estacion)))names.push(r.estacion)}const cards=names.map(n=>{const h=hist48(n);if(h.length<2)return'';const last=h.at(-1),rows=h.map(r=>({t:r._t,v:Number(r.nivel)})),refs=[];if(finite(last.namo))refs.push({label:`NAMO ${fmt(last.namo)} m`,values:rows.map(()=>Number(last.namo))});if(finite(last.namino))refs.push({label:`NAMINO ${fmt(last.namino)} m`,values:rows.map(()=>Number(last.namino))});return lineGraph(rows,last.estacion,last.rio||'Nivel · 48 h',refs)}).filter(Boolean);return cards.length?`<section class="panel wide"><h2>Gráficas hidrométricas · 48 h</h2><div class="hydro48-grid">${cards.join('')}</div></section>`:'<section class="panel wide"><h2>Gráficas hidrométricas · 48 h</h2><p class="muted">Aún no hay dos observaciones válidas para graficar.</p></section>'}
function parseNum(s){let x=String(s).trim();if(x.includes(',')&&x.includes('.'))x=x.replace(/,/g,'');else x=x.replace(',','.');const n=Number(x);return Number.isFinite(n)?n:null}
function parseDams(txt){
 const ref={Angostura:533,Malpaso:182.5};
 return ['Angostura','Malpaso'].map(name=>{
  const m=txt.match(new RegExp('^'+name+'\\s+(.+)$','mi'));
  if(!m)return null;
  const v=m[1].trim().split(/\s+/).map(parseNum).filter(x=>x!==null);
  // Formato real CONAGUA: 10 cifras (Angostura/Malpaso), no 12.
  // No inferir Curva Guía desde columnas sin encabezado alineado.
  if(v.length<9)return null;
  // 30-nov-2026: la columna de % ya no viene alineada (salía 0.00 % y 2.57 %); se calcula volumen / capacidad útil
  // ubicando el par de elevaciones (ayer, hoy) con el volumen entre ellas.
  for(let i=1;i+2<v.length;i++){if(v[i]>50&&Math.abs(v[i]-v[i+2])<1.5&&v[i+1]>v[i]&&v[i-1]>v[i+1])return{name,actual:v[i+2],pct:v[i+1]/v[i-1]*100,difCurva:null,guia:null,namo:ref[name]};}
  // Formato completo de 12 columnas: preservar el cálculo histórico
  // validado de Curva Guía = nivel actual - diferencia publicada.
  if(v.length>=12)return{name,actual:v[4],pct:v[5],difCurva:v[7],guia:v[4]-v[7],namo:ref[name]};
  const offset=name==='Malpaso'&&v.length===11?1:0;
  return{name,actual:v[4+offset],pct:v[5+offset],difCurva:null,guia:null,namo:ref[name]};
 }).filter(Boolean);
}
function parsePenitas(txt,ocfs){
 const m=txt.match(/^Peñitas\s+(.+)$/mi);
 const v=m?m[1].trim().split(/\s+/).map(parseNum).filter(x=>x!==null):[];
 const q=(ocfs||'').match(/^Extracc\s+Promedio\s+O\.\s*T\.\s*\(m3\/s\)\s+(.+)$/mi);
 const flows=q?q[1].trim().split(/\s+/).map(parseNum).filter(x=>x!==null):[];
 if(v.length<6&&!flows.length)return null;
 let pv=null,nv=v.length>=5?v[4]:null;for(let i=1;i+2<v.length;i++){if(v[i]>20&&Math.abs(v[i]-v[i+2])<1.5&&v[i+1]>v[i]&&v[i-1]>v[i+1]){nv=v[i+2];pv=v[i+1]/v[i-1]*100;break}}return{nivel:nv,pct:pv,extr:flows.length>=5?flows[4]:null};
}
function damTable(){
 const d=parseDams(state.data.fuente2||''),p=parsePenitas(state.data.fuente2||'',state.data.fuente1||'');
 if(!d.length&&!p)return'<section class="panel wide"><h2>Presas · nivel y extracción</h2><p class="muted">Boletín de presas no disponible; se conserva la sección para su próxima actualización.</p></section>';
 return `<section class="panel wide"><h2>Presas · nivel y extracción</h2>${d.length?`<div class="table-wrap"><table><thead><tr><th>Presa</th><th>Nivel actual</th><th>NAMO</th><th>Dif. vs NAMO</th><th>% llenado</th></tr></thead><tbody>${d.map(x=>`<tr><td><b>${x.name}</b></td><td>${fmt(x.actual)} msnm</td><td>${fmt(x.namo)} msnm</td><td>${finite(x.actual)&&finite(x.namo)?fmt(x.actual-x.namo)+' m':'s/d'}</td><td>${fmt(x.pct,2)}%</td></tr>`).join('')}</tbody></table></div>`:''}${p?`<p><b>Peñitas:</b> nivel ${fmt(p.nivel)} msnm · extracción promedio ${p.extr!==null?fmt(p.extr,2)+' m³/s':'s/d (pendiente boletín OCFS)'}${finite(p.pct)?` · ${fmt(p.pct,2)}% al NAMO`:''}.</p>`:''}</section>`;
}
function damMonthGraph(h,name,label){if(h.length<2)return'';const rows0=h.map(r=>({...r,_t:new Date(r.fecha_hora)})).filter(r=>!isNaN(r._t)).sort((a,b)=>a._t-b._t);const rows=rows0.filter((r,i,a)=>{const p=a[i-1],q=a[i+1];if(!p||!q)return true;const v=Number(r.nivel),m=(Number(p.nivel)+Number(q.nivel))/2;return !(Math.abs(v-m)>0.8&&Math.abs(Number(p.nivel)-Number(q.nivel))<0.5)});if(rows.length<2)return'';const observed=rows.map(r=>Number(r.nivel)),plot=[...observed,...(finite(rows.at(-1).namo)?[Number(rows.at(-1).namo)]:[])],lo0=Math.min(...plot),hi0=Math.max(...plot),span=Math.max(.5,hi0-lo0),lo=lo0-span*.08,hi=hi0+span*.08,W=760,H=330,L=62,R=24,T=54,B=44,pw=W-L-R,ph=H-T-B,t0=rows[0]._t.getTime(),t1=rows.at(-1)._t.getTime(),x=d=>L+((d.getTime()-t0)/(t1-t0||1))*pw,y=v=>T+(hi-v)/(hi-lo||1)*ph;const grid=[0,.25,.5,.75,1].map(p=>{const yy=T+p*ph,v=hi-p*(hi-lo);return `<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="#ddd"/><text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="11" fill="#666">${v.toFixed(2)}</text>`}).join('');const obsPts=rows.map(r=>`${x(r._t)},${y(Number(r.nivel))}`).join(' '),guidePts=rows.map(r=>finite(r.curva_guia)?`${x(r._t)},${y(Number(r.curva_guia))}`:'').filter(Boolean).join(' '),last=rows.at(-1),namo=finite(last.namo)?Number(last.namo):null,namoIn=namo!==null&&namo>=lo&&namo<=hi;const namoLine=namoIn?`<line x1="${L}" y1="${y(namo)}" x2="${W-R}" y2="${y(namo)}" stroke="#b7791f" stroke-width="2.5" stroke-dasharray="2 6"/><text x="${W-R}" y="${y(namo)-6}" text-anchor="end" font-size="11" font-weight="700" fill="#8a5b12">NAMO ${fmt(namo)} msnm</text>`:`<text x="${W-R}" y="${T-10}" text-anchor="end" font-size="11" font-weight="700" fill="#8a5b12">NAMO ${fmt(namo)} msnm · fuera de escala</text>`;const footer=`Último nivel ${fmt(last.nivel)} msnm · NAMO ${fmt(last.namo)} msnm · ${fmt(last.pct_llenado,2)}% llenado`;return `<article class="hydro48-card"><div class="hydro48-head"><strong>${esc(name)} · ${esc(label)}</strong><span>${name==='Angostura'?'Presa Belisario Domínguez':'Presa Netzahualcóyotl'} · Alto Grijalva · Nivel y NAMO</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)} ${esc(label)}"><line x1="${L}" y1="18" x2="${L+38}" y2="18" stroke="#1f77b4" stroke-width="3"/><circle cx="${L+19}" cy="18" r="3.5" fill="#1f77b4"/><text x="${L+46}" y="22" font-size="11">Nivel observado</text><line x1="${L+160}" y1="18" x2="${L+198}" y2="18" stroke="#b7791f" stroke-width="2.5" stroke-dasharray="2 6"/><text x="${L+206}" y="22" font-size="11">NAMO</text>${grid}${namoLine}<polyline fill="none" stroke="#1f77b4" stroke-width="3" points="${obsPts}"/>${rows.map(r=>`<circle cx="${x(r._t)}" cy="${y(Number(r.nivel))}" r="3.5" fill="#1f77b4"/>`).join('')}<text x="${L}" y="${H-12}" font-size="11" fill="#666">${humanDate(rows[0].fecha_hora)}</text><text x="${W-R}" y="${H-12}" text-anchor="end" font-size="11" fill="#666">${humanDate(last.fecha_hora)}</text></svg><div class="hydro48-foot"><b>${esc(footer)}</b></div></article>`}
function damGraphs(){const cards=[];for(const name of ['Angostura','Malpaso']){const h=state.damHistory.filter(r=>r.presa===name&&finite(r.nivel)&&r.fecha_hora).map(r=>({...r,_t:new Date(r.fecha_hora)})).filter(r=>!isNaN(r._t)).sort((a,b)=>a._t-b._t);const months=[...new Set(h.map(r=>`${r._t.getFullYear()}-${String(r._t.getMonth()+1).padStart(2,'0')}`))].sort().reverse().slice(0,1);for(const key of months){const m=h.filter(r=>`${r._t.getFullYear()}-${String(r._t.getMonth()+1).padStart(2,'0')}`===key);const g=damMonthGraph(m,name,monthLabel(m[0]._t));if(g)cards.push(g)}}return cards.length?`<section class="panel wide"><h2>Angostura y Malpaso · evolución mensual</h2><div class="hydro48-grid">${cards.join('')}</div></section>`:''}
/* 18-dic-2026 (Gilberto): gráfica conjunta de los ríos relacionados de cada sistema (7 días), en distancia al NAMO para poder compararlos en un solo eje
   (0 = NAMO; arriba de 0 = rebasa). Sirve para ver el orden y el retraso con que reaccionan (p. ej. el pulso del Tulijá y el escalón del Puxcatán 1-2 días después). */
const CONJ={serranos:['Oxolotán','Tapijulapa','Teapa','Puyacatengo','San Joaquín','Pueblo Nuevo','Gaviotas'],tulija:['Salto de Agua','Macuspana'],usumacinta:['Boca del Cerro','San Pedro'],presas:['Samaria','González']};
const CONJ_RIO={'Oxolotán':'río Oxolotán','Tapijulapa':'río Tacotalpa (Tapijulapa)','Teapa':'río Teapa','Puyacatengo':'río Puyacatengo','San Joaquín':'río Pichucalco (San Joaquín)','Pueblo Nuevo':'río De la Sierra (Pueblo Nuevo)','Gaviotas':'río Grijalva (Gaviotas)','Salto de Agua':'río Tulijá (Salto de Agua)','Macuspana':'río Puxcatán (Macuspana)','Boca del Cerro':'río Usumacinta (Boca del Cerro)','San Pedro':'río San Pedro','Samaria':'río Samaria','González':'río Carrizal (González)'};
const CONJ_COL=['#2563eb','#dc2626','#16a34a','#9333ea','#ea580c','#0891b2','#4b5563'];
function conjunto(id){const L=CONJ[id];if(!L)return'';const ser=[];let tmax=0;
 for(const n of L){const a=state.history.filter(r=>norm(r.estacion)===norm(n)&&r.estado_dato==='observado'&&finite(r.nivel)&&finite(r.namo)&&r.fecha_hora).map(r=>({t:new Date(r.fecha_hora).getTime(),v:Number(r.nivel)-Number(r.namo)})).filter(x=>!isNaN(x.t)).sort((a,b)=>a.t-b.t);if(a.length>1){ser.push({n,a});tmax=Math.max(tmax,a.at(-1).t)}}
 if(!ser.length)return'';const t0=tmax-7*864e5;ser.forEach(s=>s.a=s.a.filter(x=>x.t>=t0));const vs=ser.flatMap(s=>s.a.map(x=>x.v)).concat([0]);let lo=Math.min(...vs),hi=Math.max(...vs);const sp=Math.max(.5,hi-lo);lo-=sp*.06;hi+=sp*.06;
 const W=760,H=300,ml=46,mr=12,mt=12,mb=30,X=t=>ml+(t-t0)/(tmax-t0||1)*(W-ml-mr),Y=v=>mt+(hi-v)/(hi-lo)*(H-mt-mb);
 const yt=[];const st=sp>6?2:sp>3?1:sp>1.2?.5:.25;for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)yt.push(v);
 const dias=[];for(let d=new Date(t0);d.getTime()<=tmax;d=new Date(d.getTime()+864e5)){const dd=new Date(d);dd.setHours(0,0,0,0);if(dd.getTime()>=t0)dias.push(dd.getTime())}
 const g=yt.map(v=>`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v===0?'#b7791f':'#d9e2ea'}" ${v===0?'stroke-width="1.6" stroke-dasharray="6 4"':''}/><text x="${ml-4}" y="${Y(v)+4}" font-size="11" text-anchor="end" fill="#4b5563">${v>0?'+':''}${v.toFixed(st<.5?2:1)}</text>`).join('')+dias.map(t=>`<line x1="${X(t)}" x2="${X(t)}" y1="${mt}" y2="${H-mb}" stroke="#f1f5f9"/><text x="${X(t)}" y="${H-mb+14}" font-size="10" text-anchor="middle" fill="#6b7280">${new Date(t).toLocaleDateString('es-MX',{day:'numeric',month:'short'})}</text>`).join('');
 const lin=ser.map((s,i)=>`<polyline fill="none" stroke="${CONJ_COL[i%7]}" stroke-width="2.4" points="${s.a.map(x=>X(x.t).toFixed(1)+','+Y(x.v).toFixed(1)).join(' ')}"/>`).join('');
 const ley=ser.map((s,i)=>`<span style="display:inline-flex;align-items:center;gap:4px;margin-right:12px"><span style="width:14px;height:3px;background:${CONJ_COL[i%7]};display:inline-block"></span>${esc(CONJ_RIO[s.n]||s.n)} <b>${(s.a.at(-1).v>0?'+':'')+s.a.at(-1).v.toFixed(2)} m</b></span>`).join('');
 return `<section class="panel wide"><h2>${SYSTEMS[id].title} · ríos en conjunto (7 días)</h2><p class="muted small">Nivel de cada estación respecto a su NAMO (línea punteada = NAMO; abajo de 0, metros que faltan). Permite ver el orden y el retraso con que reacciona cada río. Lecturas CONAGUA.</p><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Ríos en conjunto">${g}${lin}<text x="${W-mr-4}" y="${Y(0)-5}" font-size="11" font-weight="700" text-anchor="end" fill="#b7791f">NAMO</text></svg><div class="small" style="margin-top:6px">${ley}</div></section>`}
function systemPage(id){const rain=`<section class="panel wide"><h2>Lluvia observada · 24 y 48 h</h2>${rainTable(id,false)}</section>`;const levelsSec=`<section class="panel wide"><h2>${SYSTEMS[id].title} · niveles</h2>${levelTable(systemRows(id),false)}</section>`;if(id==='presas')return `<div class="grid">${rain}${damTable()}${levelsSec}${conjunto(id)}${damGraphs()}${hydroGraphs(id)}</div>`;return `<div class="grid">${rain}${levelsSec}${conjunto(id)}${hydroGraphs(id)}</div>`}
function weatherPage(){return `<div class="grid" data-weather-shell="1"><section class="panel wide"><h2>Lluvia observada</h2><p class="muted">Preparando la vista por sistemas y fuentes…</p></section></div>`}
function sihDateTime(d){const iso=d?.fecha_hora_dato;if(iso){const dt=new Date(iso);if(!Number.isNaN(dt.getTime()))return dt.toLocaleString('es-MX',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})+' h'}return (d?.fecha_fuente||'s/d')+(d?.hora_dato?' '+d.hora_dato+' h':' 08:00 h')}
function sihInfluence(name){const n=norm(name);for(const r of arr(state.data.sihSubcuencas?.reglas)){if(arr(r.aliases).some(a=>n.includes(norm(a))))return arr(r.subcuencas).join(' / ')}return 'Por clasificar'}
function sihGroup(title,rows,d,empty){const rr=arr(rows);const body=rr.length?rr.map(r=>{const inf=sihInfluence(r.estacion);return `<tr><td><b>${esc(r.estacion)}</b></td><td>${finite(r.precipitacion_24h_mm)?fmt(r.precipitacion_24h_mm,1)+' mm':'s/d'}</td><td>${esc(inf)}</td><td>${esc(sihDateTime(d))}</td><td>SIH-CONAGUA</td></tr>`}).join(''):`<tr><td colspan="5">${esc(empty)}</td></tr>`;return `<section class="panel wide"><h2>${esc(title)}</h2><div class="table-wrap"><table><thead><tr><th>Estación</th><th>Precipitación 24 h</th><th>Subcuenca / sistema de influencia</th><th>Fecha y hora del dato</th><th>Fuente</th></tr></thead><tbody>${body}</tbody></table></div></section>`}
function sihPage(){const d=state.data.sih||{};const chi=arr(d.estaciones_chiapas_interes),tab=arr(d.estaciones_tabasco),ver=arr(d.estaciones_veracruz_interes);return `<div class="grid"><section class="panel wide"><h2>Corte oficial de 24 h · Sistema de Información Hidrológica (SIH) de CONAGUA</h2><p><b>Fecha y hora real del dato:</b> ${esc(sihDateTime(d))} · selección operativa para cuencas de interés de Tabasco.</p><p class="muted">Orden: Chiapas → Tabasco → Veracruz. La relación con subcuencas es una capa operativa independiente: si una estación aún no está validada se muestra como “Por clasificar” y el dato SIH se conserva sin alteración.</p></section>${sihGroup('Chiapas · estaciones de interés para Tabasco',chi,d,'Sin estaciones de interés detectadas en este corte.')}${sihGroup('Tabasco',tab,d,'Sin registros válidos de Tabasco.')}${sihGroup('Veracruz · estaciones de interés para Tabasco',ver,d,'Sin estaciones de interés detectadas en este corte.')}</div>`}
function forecastPage(){const p=state.data.publicas||{},v=p.smn96?.ventanas||{};return `<div class="grid"><section class="panel wide"><h2>SMN · 96 h</h2><div class="table-wrap"><table><thead><tr><th>Ventana</th><th>Peñitas</th><th>Malpaso</th><th>La Angostura</th><th>Ríos de la Sierra</th><th>Usumacinta</th></tr></thead><tbody>${['0-24','24-48','48-72','72-96'].map(w=>`<tr><td>${w} h</td><td>${esc(v[w]?.Peñitas?.texto||'s/d')} mm</td><td>${esc(v[w]?.Malpaso?.texto||'s/d')} mm</td><td>${esc(v[w]?.['La Angostura']?.texto||'s/d')} mm</td><td>${esc(v[w]?.['Bajo Grijalva-Ríos de la Sierra']?.texto||'s/d')} mm</td><td>${esc(v[w]?.Usumacinta?.texto||'s/d')} mm</td></tr>`).join('')}</tbody></table></div></section><section class="panel wide"><h2>SMN · 360 h</h2>${arr(p.smn360?.periodos).map(x=>`<p><b>${esc(x.ventana)}</b> · ${esc(x.descripcion||'s/d')}</p>`).join('')||'<p class="muted">Sin datos.</p>'}</section></div>`}
function analysisPage(){const md=String(state.data.analysis||'');const html=esc(md).replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^# (.+)$/gm,'<h2>$1</h2>').replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br>');return `<div class="grid"><section class="panel wide analysis-body"><h2>Análisis 11:00 h</h2><p>${html||'Sin análisis disponible.'}</p></section></div>`}
function reportsPage(){return `<div class="grid"><section class="panel wide"><h2>Reportes</h2><div class="cards"><a class="station-card" href="https://github.com/SISTEMAPCTAB/Agente-Hidrometeorologico-Cloud/blob/main/data/analysis/Reportes/Analisis_Hidrometeorologico_Ultimo.docx" target="_blank"><strong>Análisis hidrometeorológico</strong><span>Word vigente</span></a><a class="station-card" href="https://github.com/SISTEMAPCTAB/Agente-Hidrometeorologico-Cloud/blob/main/data/weatherlink/Reportes/Reporte_WeatherLink_Ultimo.docx" target="_blank"><strong>WeatherLink</strong><span>Word vigente</span></a></div></section></div>`}

// operational-map-frame-fix-v1: independent map viewport, content-sized frame.
function installOperationalMapFrame(){
 const frame=document.getElementById('mapaOperativoFrame');
 if(!frame)return;
 let observer=null, pending=0, timer=0, initialized=false;
 function cleanup(){
  observer?.disconnect();
  cancelAnimationFrame(pending);
  clearInterval(timer);
  window.removeEventListener('resize',schedule);
  frame.removeEventListener('load',loaded);
 }
 function adjust(){
  pending=0;
  if(!frame.isConnected){cleanup();return;}
  try{
   const doc=frame.contentDocument, win=frame.contentWindow;
   const element=doc?.getElementById('map');
   if(!element||!doc.body)return;
   // Never use the iframe's viewport height: its height depends on this map.
   const width=frame.clientWidth;
   const minimum=width<=600?340:width<=760?470:520;
   const ratio=width<=600?.56:width<=760?.62:.66;
   const height=Math.max(minimum,Math.min(800,Math.round(window.innerHeight*ratio)));
   const value=height+'px';
   if(element.style.height!==value){
    element.style.height=value;
    win.TONALA_MAP?.invalidateSize({animate:false,pan:true});
   }
   if(!initialized&&win.TONALA_MAP){
    win.TONALA_MAP.setView([17.70,-92.65],8,{animate:false});
    initialized=true;
   }
   // body has intrinsic content height; document.scrollHeight is at least the
   // iframe viewport height, so adding pixels to it creates endless growth.
   const contentHeight=Math.ceil(doc.body.getBoundingClientRect().height)+4;
   if(contentHeight>200&&frame.style.height!==contentHeight+'px'){
    frame.style.height=contentHeight+'px';
   }
  }catch(error){console.warn('No se pudo ajustar el mapa situacional',error);}
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(adjust);}
 function loaded(){
  observer?.disconnect();initialized=false;
  try{observer=new ResizeObserver(schedule);observer.observe(frame.contentDocument.body);}catch(error){}
  schedule();
 }
 frame.addEventListener('load',loaded);
 window.addEventListener('resize',schedule);
 // Also cleans up observers when navigating away from the map section.
 timer=setInterval(()=>{if(!frame.isConnected)cleanup();else schedule();},2000);
 if(frame.contentDocument?.getElementById('map'))loaded();
}

function render(){const c=$('#content');if(!c)return;try{const map={resumen:summaryHTML,zonas:()=>{setTimeout(()=>window.dispatchEvent(new Event('zonas-root')),0);return '<div id="zonas-root" class="grid"><section class="panel wide"><h2>Zonas susceptibles</h2><p>Consultando el último mapa del modelo…</p></section></div>'},temperatura:()=>{setTimeout(()=>window.dispatchEvent(new Event('temperatura-root')),0);return '<div id="temperatura-root" class="grid"><section class="panel wide"><h2>Temperatura</h2><p>Consultando récords y estaciones…</p></section></div>'},acerca:()=>window.ACERCA_MODELO_HTML||'',fuentes:()=>'<div class="grid"></div>',mapa:()=>{const u=location.pathname.startsWith('/Agente-Hidrometeorologico-Cloud')?'/Mapa-Operativo-Hidrometeorologico-Tabasco/':'/mapa/';setTimeout(installOperationalMapFrame,0);return `<div class="grid"><section class="panel wide" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="muted">Lluvia observada, niveles y avisos sobre el mapa · se actualiza con cada corte.</span><a class="btn" href="${u}" target="_blank" rel="noopener">Abrir en pantalla completa ↗</a></section><section class="panel wide" style="padding:0;overflow:hidden"><iframe id="mapaOperativoFrame" src="${u}" title="Mapa situacional" scrolling="no" style="width:100%;height:1400px;border:0;display:block"></iframe></section></div>`},sih:sihPage,tonala:()=>'<div id="tonala-root" class="grid"><section class="panel wide"><h2>Coatzacoalcos–Tonalá</h2><p>Consultando último informe oficial…</p></section></div>',presas:()=>systemPage('presas'),serranos:()=>systemPage('serranos'),tulija:()=>systemPage('tulija'),usumacinta:()=>systemPage('usumacinta'),estiaje:()=>'<div id="estiaje-root" class="grid"><section class="panel wide"><h2>Estiaje</h2><p>Consultando umbrales y último registro…</p></section></div>',modelo:()=>'<div id="modelo-rubio-root" class="grid"><section class="panel wide"><h2>Modelo Hidrológico AMH-TAB</h2><p>Consultando la última corrida del modelo…</p></section></div>',weather:weatherPage,pronostico:forecastPage};c.innerHTML=(map[state.current]||summaryHTML)()}catch(e){console.error(e);c.innerHTML='<div class="panel wide"><h2>Información temporalmente no disponible</h2><p>La App conserva sus demás apartados. Pulse Actualizar para reintentar.</p></div>'}finally{c.dispatchEvent(new CustomEvent('app-rendered',{detail:{section:state.current}}))}}
function buildNav(){const n=$('#nav');n.innerHTML=SECTIONS.map(([id,l])=>`<button type="button" data-section="${id}">${l}</button>`).join('');n.addEventListener('click',e=>{const b=e.target.closest('button[data-section]');if(!b)return;if(b.dataset.section==='analisis'){window.open('https://analisis.modhidrologicotabrsamh.tech/','_blank','noopener,noreferrer');return;}if(b.dataset.section==='guia'){window.open('https://modhidrologicotabrsamh.tech/guia-hidrologia/','_blank','noopener,noreferrer');return;}state.current=b.dataset.section;n.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));$('#pageTitle').textContent=SECTIONS.find(x=>x[0]===state.current)?.[1]||'Monitoreo';$('#sidebar').classList.remove('open');render();window.scrollTo(0,0)});n.querySelector('button')?.classList.add('active')}
function latestLevelCut(){const dates=levels().map(r=>new Date(r.fecha_hora)).filter(d=>!Number.isNaN(d.getTime()));return dates.length?new Date(Math.max(...dates.map(d=>d.getTime()))):null}
function status(){
 const strip=$('#statusStrip');if(!strip)return;
 if(!strip.querySelector('.status-card')){
  strip.innerHTML=`<div class="status-card"><span>Niveles</span><b>s/d</b></div><div class="status-card"><span>WeatherLink</span><b>s/d</b></div><div class="status-card"><span>Actualización WeatherLink</span><b>Cada 30 min · 24/7</b></div>`;
 }
 const cards=strip.querySelectorAll('.status-card');
 const lv=latestLevelCut(),main=cards[0]?.querySelector('b');
 if(main&&lv){
  const old=Date.parse(main.dataset.hydroCut||'')||0;
  const next=new Date(lv).getTime();
  if(Number.isFinite(next)&&next>=old){
   main.textContent=levelCutDate(lv);
   main.dataset.hydroCut=new Date(next).toISOString();
  }
 }
 const w=state.data.weatherState?.run_local||state.data.weather?.run_local;
 const weatherLabel=cards[1]?.querySelector('b');if(weatherLabel)weatherLabel.textContent=humanDate(w);
}
async function refreshWeatherOnly(){
  try{
    const ws=await getJSON(SRC.weatherState);
    const prev=state.data.weatherState?.run_utc||state.data.weather?.run_utc||null;
    const next=ws?.run_utc||null;
    state.data.weatherState=ws;
    if(next&&next!==prev){
      const nw=await getJSON(SRC.weather);
      if(acceptMonotonic('weather',nw))state.data.weather=nw;
    }
    // Evitar que el refresco WeatherLink repinte niveles antiguos.
    // Recuperar niveles antes de redibujar y nunca aceptar un corte anterior.
    try {
      const latest=await getJSON(SRC.niveles);
      if(Array.isArray(latest)&&latest.length){
        const maxCut=rows=>Math.max(0,...rows.map(r=>Date.parse(r.fecha_hora)||0));
        if(maxCut(latest)>=maxCut(levels()))state.data.niveles=latest;
      }
    }catch(_){/* Mantener último nivel ya cargado */ }
    status();
    if(state.current==='weather'){
      document.getElementById('content')?.dispatchEvent(new CustomEvent('weather-data-updated'));
    }else if(state.current==='resumen'||['presas','serranos','tulija','usumacinta'].includes(state.current)){
      render();
    }
  }catch(_){/* conserva último corte válido; reintenta en el siguiente ciclo */}
}
async function loadAll(){
 // 15-dic-2026 (Gilberto: "los mapas se recargan a cada rato y así no se pueden consultar"): el aviso «Cargando…» sólo en la primera carga, y
 // en las actualizaciones automáticas (cada 5 min o al volver a la pestaña) las páginas con mapa NO se vuelven a pintar: sólo cambia la barra
 // de «Datos actualizados». Para ver el mapa con los datos nuevos: botón Actualizar o cambiar de apartado.
 const primera=!state._cargado,auto=!primera&&!state._manual;state._manual=false;
 // 15-dic-2026 (2.ª): tampoco se repintan en automático las demás páginas que traen un mapa o gráfica interactiva (Leaflet, iframe, canvas).
 const conMapa=()=>['zonas','mapa','modelo'].includes(state.current)||!!document.querySelector('#content .leaflet-container,#content iframe,#content canvas');
 if(auto&&Date.now()-(state._ultCarga||0)<120000)return;state._ultCarga=Date.now();
 const c=$('#content');if(c&&primera)c.innerHTML='<div class="panel"><p>Cargando información operativa…</p></div>';
 const tasks=[['niveles',SRC.niveles,'json'],['goesNiveles',SRC.goesNiveles,'json'],['goesLluvia',SRC.goesLluvia,'json'],['weather',SRC.weather,'json'],['weatherState',SRC.weatherState,'json'],['conagua',SRC.conagua,'json'],['climaConagua',SRC.climaConagua,'json'],['ubicaciones',SRC.ubicaciones,'json'],['publicas',SRC.publicas,'json'],['analysis',SRC.analysis,'text'],['history',SRC.history,'json'],['fuente2',SRC.fuente2,'text'],['fuente1',SRC.fuente1,'text'],['damHistory',SRC.damHistory,'json'],['sih',SRC.sih,'json'],['sihSubcuencas',SRC.sihSubcuencas,'json']];
 const fresh={};
 // 15-dic-2026 (Gilberto: "tarda mucho en cargar"): el histórico de niveles pesa ~11 MB; antes TODO esperaba a que bajara. Ahora se muestra en cuanto
 // llegan los datos ligeros y el histórico (y el de presas) se cargan después y vuelven a pintar.
 const PESADOS=new Set(['history','damHistory']);
 const aplicar=ks=>{for(const k of ks){const v=fresh[k];if(v===undefined)continue;if(acceptMonotonic(k,v))state.data[k]=v}};
 const bajar=([k,u,t])=>(async()=>{try{fresh[k]=t==='json'?await getJSON(u):await getText(u)}catch{fresh[k]=undefined}})();
 const pesadas=tasks.filter(x=>PESADOS.has(x[0])).map(bajar);
 await Promise.all(tasks.filter(x=>!PESADOS.has(x[0])).map(bajar));
 // 16-dic-2026 (Gilberto: "lo está consultando y vuelve a recargar; sólo se debería recargar cuando se actualizara"): en automático la página se vuelve
 // a pintar SÓLO si cambió algún dato (firma de lo descargado); si nada cambió no se toca. Botón Actualizar o cambio de apartado: siempre.
 const h32=t=>{let x=2166136261;for(let i=0;i<t.length;i++){x^=t.charCodeAt(i);x=Math.imul(x,16777619)}return (x>>>0).toString(36)+':'+t.length};
 const firma=ks=>ks.map(k=>{const v=fresh[k];if(v===undefined)return k+'=-';if(Array.isArray(v)&&v.length>2000)return k+'='+v.length+':'+JSON.stringify(v[v.length-1]);return k+'='+h32(typeof v==='string'?v:JSON.stringify(v))}).join('|');
 const ligeras=tasks.filter(x=>!PESADOS.has(x[0])).map(x=>x[0]);
 aplicar(ligeras);
 const fL=firma(ligeras),cambioL=fL!==state._firmaL;state._firmaL=fL;
 state.history=arr(state.data.history);state.damHistory=arr(state.data.damHistory);status();if(!auto||(cambioL&&!conMapa()))render();state._cargado=true;
 await Promise.all(pesadas);aplicar([...PESADOS]);
 const fP=firma([...PESADOS]),cambioP=fP!==state._firmaP;state._firmaP=fP;
 state.history=arr(state.data.history);state.damHistory=arr(state.data.damHistory);status();if(cambioP&&!conMapa()&&(!auto||cambioP))render()
}
document.addEventListener('DOMContentLoaded',()=>{buildNav();$('#menuBtn')?.addEventListener('click',()=>$('#sidebar')?.classList.toggle('open'));$('#refreshBtn')?.addEventListener('click',()=>{state._manual=true;loadAll()});loadAll();setInterval(loadAll,5*60*1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadAll()});if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js?v=79').catch(()=>{})});