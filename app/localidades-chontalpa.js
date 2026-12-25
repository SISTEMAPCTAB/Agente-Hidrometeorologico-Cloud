(()=>{
'use strict';
// 23-dic-2026 (Gilberto: «haz localidades de la Chontalpa por lluvia»). En la Chontalpa, Huimanguillo y el bajo Tonalá la inundación es por lluvia, no por río:
// localidades con agua en la envolvente de 2020 (radar + Copernicus EMS, Modelo AMH-TAB V111cw) y las estaciones de lluvia a 30 km o menos
// (data/catalogos/localidades_chontalpa_lluvia.json). Lluvia: CONAGUA (reporte horario: desde las 08:00 y 24 h) y WeatherLink (lluvia del día; mide
// ~0.85 de CONAGUA, por eso su umbral se multiplica por 0.85). Avisos del modelo: 50, 75, 150 y 250 mm en el día.
const CAT='../data/catalogos/localidades_chontalpa_lluvia.json',LL='../data/niveles/Lluvia_CONAGUA/ultimo_corte.json',WL='../data/weatherlink/latest.json',SAT='../data/modelo_rubio/lluvia_satelite_chontalpa.json';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async u=>{try{const r=await fetch(u+'?v='+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
const clave=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace('pte','puente').replace(/[^a-z0-9]/g,'').replace(/(pcivilchiapas|pcivil|inifap|obstb|conagua)/g,'');
const osm=(la,lo)=>`<a href="https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=15/${la}/${lo}" target="_blank" rel="noopener">ver</a>`;
let ocupado=false;
async function poner(){
 const root=document.getElementById('zonas-root');if(!root||ocupado||document.getElementById('locChontalpaLluvia')||!root.querySelector('section'))return;ocupado=true;
 try{const [C,R,W,S]=await Promise.all([get(CAT),get(LL),get(WL),get(SAT)]);
  const satOk=S&&(Date.now()-Date.parse(S.hasta_utc||''))<=48*3600e3;  const satDia=S&&(Date.now()-Date.parse(S.hasta_utc||''))<=12*3600e3;   // 25-dic: con más de 12 h de retraso no cubre el evento en curso   // GSMaP en Earth Engine llega con ~23 h de retraso: sólo referencia, no entra al avisoif(!C||document.getElementById('locChontalpaLluvia'))return;
  const con={};for(const r of (Array.isArray(R)?R:[])){const k=clave(r.estacion);const v=Math.max(Number(r.lluvia_hoy_desde_08_mm)||0,Number(r.lluvia_24h_precedentes_mm)||0);
   if(r.estado_24h==='observado'||r.estado_hoy==='observado')con[k]={mm:v,t:r.fecha_hora}}
  const wl={};const ahora=Date.now();for(const s of (W?.stations||[]))if(Number.isFinite(Number(s.daily_mm))&&(s.age_seconds??1e9)<=3*3600)wl[s.nombre]={mm:Number(s.daily_mm)};
  const U=C.umbrales_mm;
  const L=C.localidades.map(l=>{let mejor=null;
   // 25-dic-2026 (Gilberto): la más cargada a 30 km arrastraba lluvia de la sierra (Platanar 75 mm a 27 km de Pedro C. Colorado, Huimanguillo).
   // Ahora manda la estación con dato MÁS CERCANA a 15 km o menos; sólo si no hay ninguna tan cerca, la más cargada a 30 km.
   const cand=[];for(const e of l.estaciones){const d=e.tipo==='C'?con[e.clave]:wl[e.clave];if(!d)continue;cand.push({...e,mm:d.mm,ef:e.tipo==='W'?d.mm/0.85:d.mm})}
   const cerca=cand.filter(x=>Number(x.km)<=15).sort((a,b)=>a.km-b.km);
   mejor=cerca[0]||cand.sort((a,b)=>b.ef-a.ef)[0]||null;
   const sv=satDia?S.localidades?.[l.cve]:null;const sat=sv?(sv.h24_mm||0):null;
   const ref=mejor?mejor.ef:0;const porSat=false;
   const c=U.filter(u=>ref>=u).length;return {...l,mejor,c,sat,porSat}});
  const act=L.filter(l=>l.c>0).sort((a,b)=>b.c-a.c||Math.max(b.mejor?.ef||0,b.sat||0)-Math.max(a.mejor?.ef||0,a.sat||0));
  const mx=L.filter(l=>l.mejor).sort((a,b)=>b.mejor.ef-a.mejor.ef)[0];const mxs=L.filter(l=>l.sat!=null).sort((a,b)=>b.sat-a.sat)[0];
  const col=['#2f6f4e','#ca8a04','#ea580c','#b91c1c','#7f1d1d'],nom=['sin aviso','50 mm o más','75 mm o más','150 mm o más','250 mm o más'];
  const fila=l=>`<tr><td>${esc(l.n)}</td><td>${esc(l.mun)}</td><td>${(l.pob||0).toLocaleString('es-MX')}</td><td>${l.agua2020_pct} %</td>`+
   `<td>${l.mejor?`<b style="color:${col[l.c]}">${l.mejor.mm.toFixed(0)} mm</b> · ${esc(l.mejor.nombre)} (${l.mejor.km} km${l.mejor.tipo==='W'?', WeatherLink':''})`:`<span class="muted">${l.estaciones.length?'sin dato reciente':'sin estación a 30 km'}</span>`}</td><td>${l.sat!=null?`<b style="color:${l.porSat?col[l.c]:'inherit'}">${l.sat.toFixed(0)} mm</b>`:(satOk?'<span class="muted">aún sin dato del evento</span>':'<span class="muted">s/d</span>')}</td><td>${osm(l.lat,l.lon)}</td></tr>`;
  const tabla=X=>`<div class="table-wrap"><table><thead><tr><th>Localidad</th><th>Municipio</th><th>Habitantes</th><th>Agua 2020</th><th>Lluvia en la estación de referencia (la más cercana a 15 km o menos)</th><th>Satélite, 24 h (con 1 día de retraso)</th><th>Mapa</th></tr></thead><tbody>${X.map(fila).join('')}</tbody></table></div>`;
  const s=document.createElement('section');s.className='panel wide';s.id='locChontalpaLluvia';
  s.innerHTML=`<h2>Chontalpa, Huimanguillo y bajo Tonalá · localidades por lluvia</h2>`+
   (act.length?`<p><b style="color:${col[act[0].c]}">${act.length} localidad${act.length>1?'es':''} con lluvia de aviso</b> en sus estaciones cercanas.</p>`+tabla(act)
    :`<p>Ninguna estación cercana a estas localidades llega a 50 mm. ${mx?`Lo más alto en estaciones: ${mx.mejor.mm.toFixed(0)} mm en ${esc(mx.mejor.nombre)}.`:''} ${mxs?`Por satélite (24 h hasta ayer): ${mxs.sat.toFixed(0)} mm como máximo.`:''}</p>`)+
   `<details style="margin-top:6px"><summary style="cursor:pointer">Las ${L.length} localidades que se inundaron en 2020 y su estación de lluvia</summary>${tabla(L)}</details>`+
   `<p class="muted" style="font-size:.85rem">Aquí la inundación es por lluvia, no por río: avisos con 50, 75, 150 y 250 mm en el día (WeatherLink con 0.85 del umbral). Pocas estaciones: algunas localidades quedan a más de 20 km de la más cercana; como referencia se muestra la lluvia por satélite de las 24 h anteriores (JAXA GSMaP corregida con pluviómetros; llega con ~1 día de retraso, así que no entra al aviso; sirve para saber cuánta lluvia ya cayó).${satOk?` Satélite hasta el ${new Date(S.hasta_utc).toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.`:' Satélite sin dato.'} ${esc(C.fuentes)}</p>`;
  const sierra=document.getElementById('locSierraUmbral');(sierra&&sierra.after)?sierra.after(s):root.appendChild(s)}finally{ocupado=false}}
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('content');if(c)new MutationObserver(()=>{if(document.getElementById('zonas-root')&&!document.getElementById('locChontalpaLluvia'))poner()}).observe(c,{childList:true,subtree:true})});
})();
