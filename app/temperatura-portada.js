/* Apartado Temperatura de la portada (29-nov-2026): porta el panel V111fd/V111fi del Modelo Hidrológico AMH-TAB
 * (récords y percentiles por estación y mes, onda de calor/frío CENAPRED, sensación térmica con percentiles locales).
 * Sin pronóstico ECMWF por ahora (lo publicará el modelo). */
(()=>{'use strict';
const BASE='..';const DATA={};
// Pronóstico ECMWF IFS a 2 m que publica el modelo (V111fn: data/modelo_rubio/ecmwf_t2m.json); mismas funciones del modelo (V111ao).
const Z111ao=window.Z111ao=window.Z111ao||{doc:null,t:0};
function t2mV111ao(){if(Z111ao.doc&&Date.now()-Z111ao.t<1800000)return Promise.resolve(Z111ao.doc);
 return fetch(BASE+'/data/modelo_rubio/ecmwf_t2m.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{
  if(!d?.pasos?.length){Z111ao.doc=null;return null}
  const dec=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};
  const ahora=Date.now();let best=null;for(const p of d.pasos){const dt=Math.abs(Date.parse(p.valido_utc)-ahora);if(!best||dt<best.dt)best={p,dt}}
  // 2-dic-2026: si el paso más cercano está lejos (corrida incompleta) se sigue usando para el pronóstico, pero sin corregir con lo observado.
  if(best.dt>6*3600000&&!d.pasos.some(p=>Date.parse(p.valido_utc)>ahora)){Z111ao.doc=null;return null}
  d._lejos=best.dt>6*3600000;d._t=dec(best.p.t);d._valido=best.p.valido_utc;Z111ao.doc=d;Z111ao.t=Date.now();return d})}
function bilV111ao(a,la,lo){const d=Z111ao.doc,[W,S,E,N]=d.marco,x=(lo-W)/d.paso-.5,y=(N-la)/d.paso-.5,j=Math.floor(x),i=Math.floor(y),fx=x-j,fy=y-i;
 let s=0,w=0;for(const [di,dj,ww] of [[0,0,(1-fx)*(1-fy)],[0,1,fx*(1-fy)],[1,0,(1-fx)*fy],[1,1,fx*fy]]){const ii=Math.min(d.ny-1,Math.max(0,i+di)),jj=Math.min(d.nx-1,Math.max(0,j+dj)),v=a[ii*d.nx+jj];
  if(v!==-9999&&ww>0){s+=ww*v/10;w+=ww}}return w>0?s/w:null}const TEMP_V111fd={activo:true,datos:'datos/temperatura_records_v111fd.js',boletin:BASE+'/data/niveles/Clima_CONAGUA/ultimo_corte.json',bol:null,t:0};
(function(){
 const O=TEMP_V111fd;if(!O.activo)return;
 const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const km=(a,b,c,d)=>{const kx=111.32*Math.cos((a+c)/2*Math.PI/180);return Math.hypot((b-d)*kx,(a-c)*110.57)};
 const mesMX=()=>Number(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',month:'numeric'}).format(new Date()));
 const hoy=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date());
 const COL={'Preparación':'#e8a200','Alarma':'#e8590c','Afectación':'#b71c1c','Sensación inusual':'#e8a200','Sensación muy alta':'#e8590c','Sensación extrema':'#b71c1c','Normal':'#2e7d32','Calor inusual':'#e8a200','Calor extremo':'#e8590c','Récord':'#b71c1c','Frío inusual':'#4a90d9','Frío extremo':'#1c4fb7','Récord frío':'#0b2a6f',
  'Precaución':'#e8a200','Precaución extrema':'#e8590c','Peligro':'#c92a2a','Peligro extremo':'#7a0000'};
 const chipMes=t=>{if(!t)return '';const mm=['','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][mesMX()];const lab={'Sensación inusual':'Inusual','Sensación muy alta':'Muy alta','Sensación extrema':'Extrema'}[t]||t;return chip(t).replace('>'+esc(t)+'<','>'+esc(lab+' para '+mm)+'<')};
const chip=t=>t?'<span style="display:inline-block;padding:1px 7px;border-radius:9px;color:#fff;background:'+(COL[t]||'#666')+';font-size:12px">'+esc(t)+'</span>':'';
 function clsMax(v,P,R){if(!Number.isFinite(v))return null;const rec=R?.max?.[0];if(rec!=null&&v>=rec)return 'Récord';
  if((P?.tx_p99!=null&&v>=P.tx_p99)||(rec!=null&&v>=rec-1))return 'Calor extremo';if(P?.tx_p90!=null&&v>=P.tx_p90)return 'Calor inusual';return 'Normal'}
 function clsMin(v,P,R){if(!Number.isFinite(v))return null;const rec=R?.min?.[0];if(rec!=null&&v<=rec)return 'Récord frío';
  if((P?.tn_p01!=null&&v<=P.tn_p01)||(rec!=null&&v<=rec+1))return 'Frío extremo';if(P?.tn_p10!=null&&v<=P.tn_p10)return 'Frío inusual';return 'Normal'}
 // V111fi (25-nov-2026): la escala fija de NOAA (Precaución desde 27 °C) marcaba casi todos los días en Tabasco. Ahora la sensación se compara con
 // los percentiles LOCALES del índice de calor de cada estación y mes (ERA5-Land 2000-2025, sensacion_percentiles_v111fi.json).
 const clsST=(v,S)=>!Number.isFinite(v)||!S?null:v>=S.hi_p99?'Sensación extrema':v>=S.hi_p95?'Sensación muy alta':v>=S.hi_p90?'Sensación inusual':null;
 // Onda de calor / frío con el criterio de CENAPRED: percentil 95 (máx.) / 5 (mín.) local, días consecutivos: 2 Preparación, 3 Alarma, 4+ Afectación.
 function onda(serie,umbral,frio){let n=0,ex=0;for(let i=serie.length-1;i>=0;i--){const v=serie[i];if(!Number.isFinite(v))break;const d=frio?umbral-v:v-umbral;if(d>=0){n++;ex=Math.max(ex,d)}else break}
  return {n,ex,nivel:n>=4?'Afectación':n>=3?'Alarma':n>=2?'Preparación':null}}
 function carga(){
  const a=window.TEMP_RECORDS_V111FD?Promise.resolve():new Promise(ok=>{const sc=document.createElement('script');sc.src=O.datos+'?v=1';sc.onload=ok;sc.onerror=ok;document.head.appendChild(sc)});
  const b=Date.now()-O.t<600000?Promise.resolve():fetch(O.boletin+'?t='+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(d){O.bol=d;O.t=Date.now()}});
  const c=Promise.all([fetch(BASE+'/data/weatherlink/latest.json?t='+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null),fetch(BASE+'/data/weatherlink/extra_latest.json?t='+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null)]).then(([w,x])=>{DATA.weather=w;DATA.weatherExtra=x}).then(()=>t2mV111ao());
  const h=Date.now()-(O.th||0)<1800000?Promise.resolve():fetch(BASE+'/data/niveles/Clima_CONAGUA/historico.json?t='+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(d){O.hist=d;O.th=Date.now()}});
  const sp=O.sp!==undefined?Promise.resolve():fetch('datos/sensacion_percentiles_v111fi.json?v=1').then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{O.sp=d||null});
  // 28-dic-2026 (Gilberto): temperatura de estaciones GOES confirmadas contra el boletín (Boca del Cerro, Balancán)
  const gt=fetch(BASE+'/data/goes_conagua/temperatura.json?t='+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{O.gt=d||null});
  return Promise.all([a,b,c,h,sp,gt])}
 function wl(){return [...(DATA?.weather?.stations||[]),...(DATA?.weatherExtra?.stations||[])].filter(s=>Number.isFinite(+s.latitude)&&!(window.EXCLUIR_LLUVIA_V111bz?.has?.(s.nombre)))}
 function pronostico(la,lo,obsNow){ // máximo y mínimo ECMWF de los pasos futuros, corregido con observado − ECMWF actual
  const d=window.Z111ao?.doc;if(!d||!d.pasos||typeof bilV111ao!=='function')return null;
  try{const dec=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};
   const esc10=Number(d.escala)||10,ahora=Date.now();let mx=null,mn=null,tmx=null,tmn=null;
   const cur=bilV111ao(d._t,la,lo),   // V111ff: bilV111ao ya devuelve °C (antes se dividía otra vez entre 10: mínimas de 2 °C)
   sesgo=!d._lejos&&Number.isFinite(obsNow)&&Number.isFinite(cur)?Math.max(-4,Math.min(4,obsNow-cur)):0;
   for(const p of d.pasos){const t=Date.parse(p.valido_utc);if(t<=ahora)continue;const v0=bilV111ao(dec(p.t),la,lo),v=v0===null?NaN:v0+sesgo;if(!Number.isFinite(v)||v<-50)continue;
    if(mx===null||v>mx){mx=v;tmx=t}if(mn===null||v<mn){mn=v;tmn=t}}
   return mx===null?null:{mx,tmx,mn,tmn,hasta:Date.parse(d.pasos[d.pasos.length-1].valido_utc)}}catch(e){return null}}
 // V111gg (2-dic-2026): reloj de 24 h como el resto de la tabla (antes salía "jue 12:00 am" = medianoche junto a "jue 06:00 am").
 const hh=t=>new Date(t).toLocaleString('es-MX',{timeZone:'America/Mexico_City',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function pintar(){
  const D=window.TEMP_RECORDS_V111FD;if(!D)return;const root=document.getElementById('temperatura-root');if(!root)return;
  let el=document.getElementById('tempV111fd');if(!el){root.innerHTML='';const sec=document.createElement('section');sec.className='panel wide';// V111gi (2-dic-2026, Gilberto): sin párrafo final (repetía la nota de la tabla) y sin enlace a isotermas: este apartado no tiene mapa.
  sec.innerHTML='<h2>Temperatura · récords, onda de calor o frío y sensación térmica</h2>';el=document.createElement('div');el.id='tempV111fd';sec.appendChild(el);root.appendChild(sec)}
  const m=mesMX(),invierno=[11,12,1,2].includes(m),W=wl(),B=(O.bol?.conagua_tabasco)||[],nombreMes=['','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][m];
  const filas=[];
  for(const [e,v] of Object.entries(D.estaciones)){
   const R=v.records?.[m],P=v.percentiles?.[m]||v.percentiles?.[String(m)],c=v.coord;
   // 2-dic-2026 (Gilberto): Cárdenas viene en el boletín OCFS (Frontera Sur), no en el de CONAGUA Tabasco. Nacajuca y Balancán no tienen
   // estación en ningún boletín (CONAGUA Tabasco, OCFS) ni temperatura en el SIH: se dice así en vez de dejar la celda en blanco.
   const bx={'CÁRDENAS':'Cárdenas Cárdenas'}[e],bn=D.boletin?.[e]||bx,b=bn?(bx?(O.bol?.frontera_sur||[]):B).find(x=>x.estacion===bn):null,bF=b?String(b.fecha_hora_mensaje||'').slice(0,10):'',ayerF=new Date(new Date(hoy()+'T12:00:00').getTime()-864e5).toISOString().slice(0,10),
    // 28-dic-2026 (Gilberto: «¿por qué dice sin boletín de hoy?»): de 00:00 a que llega el boletín de las 08:00 se muestra el de ayer, con su fecha
    bOk=b&&(bF===hoy()||bF===ayerF),bViejo=bOk&&bF!==hoy();
   let w=null;if(c){for(const s of W){const d=km(c[0],c[1],+s.latitude,+s.longitude);const ok=s.temp_dia&&s.temp_dia.fecha===hoy()&&s.temp_dia.desde;if(d<=15&&ok&&(!w||d<w.d))w={s,d}}}
   // V111gg (2-dic-2026, Gilberto: "ve por qué hay espacios vacíos"): la celda de hoy queda vacía cuando no hay WeatherLink con temperatura de hoy
   // a <= 15 km. Se dice así y se muestra la más cercana (<= 30 km) sólo como referencia: sin semáforo y sin contar para la onda de frío/calor.
   let wr=null;if(c&&!w){for(const s of W){const d=km(c[0],c[1],+s.latitude,+s.longitude);const ok=s.temp_dia&&s.temp_dia.fecha===hoy()&&s.temp_dia.desde;if(d<=30&&ok&&(!wr||d<wr.d))wr={s,d}}}
   const td0=w?.s?.temp_dia,tdOk=td0&&td0.fecha===hoy()&&td0.desde,td=tdOk?{...td0,max_c:td0.desde<='11:00'?td0.max_c:null,min_c:td0.desde<='06:30'?td0.min_c:null}:null,now=w&&Number(w.s.age_seconds)<=7200?Math.round(((+w.s.temperature_f)-32)*5/9*10)/10:null;
   const pr=c?pronostico(c[0],c[1],now):null;
   // serie diaria: boletín (días pasados, histórico del Agente) + hoy (WeatherLink, completo) + mañana (ECMWF) para contar días seguidos
   const H=O.hist||{},dias=Object.keys(H).sort().filter(k=>k<hoy()).slice(-10),sx=[],sn=[];
   for(const k of dias){const r=bn?H[k]?.[bn]:null;sx.push(r&&Number(r.max)>0?Number(r.max):NaN);sn.push(r&&Number(r.min)>0?Number(r.min):NaN)}
   if(td?.max_c!=null)sx.push(td.max_c);if(pr)sx.push(pr.mx);if(td?.min_c!=null)sn.push(td.min_c);if(pr)sn.push(pr.mn);
   const oC=P?.tx_p95!=null?onda(sx,P.tx_p95,false):null,oF=P?.tn_p05!=null?onda(sn,P.tn_p05,true):null;
   if(!bn&&!w)continue; // 2-dic-2026 (Gilberto): sin boletín ni WeatherLink no hay con qué comparar el récord: no se muestra
   filas.push({e,R,P,v,bn,wr,bViejo,bF,bMax:bOk?Number(b.temp_max_c):null,bMin:bOk?Number(b.temp_min_c):null,w,td,pr,oC,oF});
  }
  const rec=(R,k)=>R?.[k]?R[k][0].toFixed(1)+' °C ('+R[k][1]+(R[k][2]?', v':'')+')':'—';
  const fx=x=>Number.isFinite(x)&&x!==0?x.toFixed(1)+' °C':'—';
 // V111gg: nombres con acento sólo en pantalla (las claves de los datos no cambian)
 const NOM={'BALANCAN':'BALANCÁN','OXOLOTAN':'OXOLOTÁN'},nom=x=>NOM[x]||x;
 const GOES_T={'BOCA DE CERRO':'Boca del Cerro','BOCA DEL CERRO':'Boca del Cerro','SAN PEDRO':'Balancán','BALANCAN':'Balancán'};
 const goesT=(f,k)=>{const n=GOES_T[f.e],g=n&&(O.gt?.estaciones||[]).find(x=>x.estacion===n);if(!g)return '';
  const v=k==='min_c'?g.min_ultimas_24h_c:g.max_desde_08_c,h=new Date(g.hora_utc).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit'});
  return Number.isFinite(v)?fx(v)+' <small class="muted">GOES '+esc(n)+' · ahora '+fx(g.temp_c)+' ('+h+')</small>':''};
 const sinWL=(f,k)=>{const gq=goesT(f,k);if(gq&&!(f.w&&f.td))return gq;if(f.w&&f.td)return '<span class="muted">'+esc(f.w.s.nombre)+' reporta desde las '+esc(f.td.desde)+(k==='min_c'?' (sin la madrugada)':'')+'</span>';
  const r=f.wr,v=r?.s?.temp_dia?.[k];
  return '<span class="muted">sin WeatherLink a ≤ 15 km'+(r&&Number.isFinite(v)?'<br><small>referencia: '+esc(r.s.nombre)+' ('+r.d.toFixed(0)+' km) '+fx(v)+'</small>':'')+'</span>'};
  const peor=[];
  const filasDe=inv=>filas.map(f=>{
   const cMaxB=clsMax(f.bMax||NaN,f.P,f.R),cMaxW=clsMax(f.td?.max_c??NaN,f.P,f.R),cMaxP=clsMax(f.pr?.mx??NaN,f.P,f.R);
   const cMinB=clsMin(f.bMin||NaN,f.P,f.R),cMinW=clsMin(f.td?.min_c??NaN,f.P,f.R),cMinP=clsMin(f.pr?.mn??NaN,f.P,f.R);
   if(f.oC?.nivel)peor.push(f.e+': onda de calor, '+f.oC.nivel+' ('+f.oC.n+' días ≥ P95)');if(f.oF?.nivel)peor.push(f.e+': onda de frío, '+f.oF.nivel+' ('+f.oF.n+' días ≤ P5)');
   [[cMaxB,'máx','ayer'],[cMaxW,'máx','hoy'],[cMaxP,'máx','pronosticada'],[cMinB,'mín','ayer'],[cMinW,'mín','hoy'],[cMinP,'mín','pronosticada']].forEach(([c,g,k])=>{if(c&&c!=='Normal')peor.push(g+'|'+c+'|'+k+'|'+nom(f.e))});
   const dud='';   // V111fd-2: sin marca de 'dudoso': los récords son registros oficiales de CONAGUA (Gilberto, 24-nov-2026; p. ej. Nacajuca 48.5 °C)
   const oc=inv?f.oF:f.oC,ocel='<td>'+(oc?.nivel?chip(oc.nivel)+' <small>'+oc.n+' días, '+(inv?'−':'+')+oc.ex.toFixed(1)+' °C</small>':(oc&&oc.n===1?'<small>1 día '+(inv?'≤ P5':'≥ P95')+'</small>':'<small>no</small>'))+'</td>';
   return '<tr><td><b>'+esc(nom(f.e))+'</b>'+(f.v.percentiles_de&&f.v.percentiles_de!==f.e?'<br><small>percentiles de '+esc(nom(f.v.percentiles_de))+'</small>':'')+'</td>'+
    (inv?'':'<td>'+rec(f.R,'max')+dud+'<br><small>P90 '+fx(f.P?.tx_p90)+' · P99 '+fx(f.P?.tx_p99)+'</small></td><td>'+(Number.isFinite(f.bMax)&&f.bMax!==0?fx(f.bMax)+' '+chip(cMaxB)+(f.bViejo?' <small class="muted">boletín del '+Number(f.bF.slice(8,10))+' '+['','ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][Number(f.bF.slice(5,7))]+'</small>':''):(f.bn?'<span class="muted">aún sin boletín de hoy</span>':'—'))+'</td><td>'+(f.td&&f.td.max_c!=null?fx(f.td.max_c)+' <small>'+esc(f.td.max_hora)+'</small> '+chip(cMaxW)+'<br><small>'+esc(f.w.s.nombre)+' ('+f.w.d.toFixed(0)+' km)</small>':sinWL(f,'max_c'))+'</td><td>'+(f.pr?fx(f.pr.mx)+' <small>'+esc(hh(f.pr.tmx))+'</small> '+chip(cMaxP):'—')+'</td>')+
    (inv?'<td>'+rec(f.R,'min')+'<br><small>P10 '+fx(f.P?.tn_p10)+' · P1 '+fx(f.P?.tn_p01)+'</small></td><td>'+(Number.isFinite(f.bMin)&&f.bMin!==0?fx(f.bMin)+' '+chip(cMinB)+(f.bViejo?' <small class="muted">boletín del '+Number(f.bF.slice(8,10))+' '+['','ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][Number(f.bF.slice(5,7))]+'</small>':''):(f.bn?'<span class="muted">aún sin boletín de hoy</span>':'—'))+'</td><td>'+(f.td&&f.td.min_c!=null?fx(f.td.min_c)+' <small>'+esc(f.td.min_hora)+'</small> '+chip(cMinW)+'<br><small>'+esc(f.w.s.nombre)+' ('+f.w.d.toFixed(0)+' km)</small>':sinWL(f,'min_c'))+'</td><td>'+(f.pr?fx(f.pr.mn)+' <small>'+esc(hh(f.pr.tmn))+'</small> '+chip(cMinP):'—')+'</td>':'')+ocel+'</tr>'}).join('');
  const thDe=inv=>inv?'<th>Récord de mínima de '+nombreMes+'</th><th>Mínima de ayer (boletín CONAGUA / OCFS)</th><th>Mínima de hoy (WeatherLink)</th><th>Mínima pronosticada (ECMWF)</th><th>Onda de frío (CENAPRED, P5)</th>':'<th>Récord de máxima de '+nombreMes+'</th><th>Máxima de ayer (boletín CONAGUA / OCFS)</th><th>Máxima de hoy (WeatherLink, en curso)</th><th>Máxima pronosticada (ECMWF)</th><th>Onda de calor (CENAPRED, P95)</th>';
  const tr=filasDe(invierno),th=thDe(invierno);
  const spDe=s=>{if(!O.sp)return null;let b=null;for(const [e,v] of Object.entries(D.estaciones)){const c=v.coord;if(!c||!O.sp[e])continue;const d=km(c[0],c[1],+s.latitude,+s.longitude);if(d<=40&&(!b||d<b.d))b={e,d}}return b?(O.sp[b.e][m]||O.sp[b.e][String(m)]||null):null};
  const ST=W.map(s=>({s,t:s.temp_dia})).filter(x=>x.t&&x.t.fecha===hoy()&&Number.isFinite(x.t.st_max_c)).map(x=>({...x,c:clsST(x.t.st_max_c,spDe(x.s))})).filter(x=>O.sp?x.c:true).sort((a,b)=>b.t.st_max_c-a.t.st_max_c).slice(0,O.sp?12:6);
  // V111gh (2-dic-2026, Gilberto: "incluir las mínimas y máximas reportadas por CONAGUA las anteriores 24 horas e identificar si alguna alcanzó
  // el récord"). Todas las estaciones con temperatura en el boletín de las 8 am (CONAGUA Tabasco; Cárdenas del boletín OCFS Frontera Sur),
  // máxima Y mínima, contra el récord del mes del DATO (el boletín del día 1 trae el último día del mes anterior). Sólo hay récord para las
  // estaciones del archivo RECORDSTEMPERATURAS de CONAGUA; las demás se muestran sin comparación.
  const bolTab=(()=>{try{
   const MES=['','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
   const inv={};for(const [e,bn] of Object.entries(D.boletin||{}))if(bn)inv[bn]=e;
   const fs=(O.bol?.frontera_sur||[]).find(x=>x.estacion==='Cárdenas Cárdenas');
   const L=[...((O.bol?.conagua_tabasco)||[]).map(x=>({x,e:inv[x.estacion],n:x.estacion})),...(fs?[{x:fs,e:'CÁRDENAS',n:'Cárdenas (boletín OCFS)'}]:[])]
    .filter(r=>Number(r.x.temp_max_c)>0||Number(r.x.temp_min_c)>0);
   if(!L.length)return '';
   const dia=r=>{const t=Date.parse(r.x.fecha_hora_mensaje||'');return Number.isFinite(t)?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date(t-86400000)):null};
   const dd=s=>s?Number(s.slice(8,10))+' '+MES[Number(s.slice(5,7))].slice(0,3):'';
   const hits=[];let msg=null;
   const t1=(v,R,k,r)=>{if(!(v>0))return '—';const rr=R?.[k];let s=v.toFixed(1)+' °C';if(!rr)return s;const rec=rr[0],d=k==='max'?v-rec:rec-v;
    if(d>=0){const t=(d>0?'Supera':'Iguala')+' el récord';hits.push(r.n+': '+(k==='max'?'máxima':'mínima')+' '+v.toFixed(1)+' °C, '+t.toLowerCase()+' ('+rec.toFixed(1)+' °C, '+rr[1]+')');
     return s+' '+chip(k==='max'?'Récord':'Récord frío')+' <small>'+t+'</small>'}
    if(d>=-1)return s+' <small style="color:#b7791f">a '+Math.abs(d).toFixed(1)+' °C del récord</small>';return s};
   const tr=L.map(r=>{const f=dia(r),m=f?Number(f.slice(5,7)):null,R=r.e&&m?D.estaciones?.[r.e]?.records?.[m]:null;if(!msg)msg=r.x.fecha_hora_mensaje;
    const rec=k=>R?.[k]?R[k][0].toFixed(1)+' °C ('+R[k][1]+')':'<span class="muted">sin récord</span>';
    return '<tr><td><b>'+esc(r.n)+'</b></td><td>'+t1(Number(r.x.temp_max_c),R,'max',r)+'</td><td>'+rec('max')+'</td><td>'+t1(Number(r.x.temp_min_c),R,'min',r)+'</td><td>'+rec('min')+'</td></tr>'}).join('');
   const f0=dia(L[0]),deHoy=String(msg||'').slice(0,10)===hoy(),mesD=f0?MES[Number(f0.slice(5,7))]:'';
   return '<div style="margin:8px 0 4px"><b>Boletín CONAGUA: máximas y mínimas de las 24 h anteriores</b> (dato del '+dd(f0)+', boletín de las 8 am'+(deHoy?'':' · <span style="color:#b7791f">aún sin el boletín de hoy</span>')+') · '+
    (hits.length?'<b style="color:#b71c1c">'+esc(hits.join(' · '))+'</b>':'<b>ninguna estación alcanzó el récord de '+mesD+'</b>')+'</div>'+
    '<div class="table-wrap"><table class="small"><tr><th>Estación</th><th>Máxima 24 h</th><th>Récord de máxima de '+mesD+'</th><th>Mínima 24 h</th><th>Récord de mínima de '+mesD+'</th></tr>'+tr+'</table></div>';
  }catch(e){console.warn('V111gh',e);return ''}})();
  // 4-dic-2026 (Gilberto): el resumen mezclaba máximas en el título de mínimas y repetía cada estación; ahora va agrupado por mínimas y
  // máximas, por clase y por dato (ayer / hoy / pronosticada), con el color de la clase.
  const resumenT=P=>{const u=[...new Set(P)],ondas=u.filter(x=>!x.includes('|')),out=[];
   for(const g of ['mín','máx']){const G={};for(const x of u.filter(x=>x.startsWith(g+'|'))){const [,c,k,e]=x.split('|');((G[c]=G[c]||{})[k]=G[c][k]||[]).push(e)}
    const cl=Object.keys(G);out.push('<div style="margin-top:4px"><b>'+(g==='mín'?'Mínimas':'Máximas')+':</b> '+(cl.length?cl.map(c=>'<span style="color:'+(COL[c]||'#333')+';font-weight:700">'+esc(c)+'</span> — '+['ayer','hoy','pronosticada'].filter(k=>G[c][k]).map(k=>esc(k)+': '+esc(G[c][k].join(', '))).join(' · ')).join('<br>'):'todas en Normal')+'</div>')}
   if(ondas.length)out.push('<div style="margin-top:4px;color:#b71c1c"><b>'+esc(ondas.join(' · '))+'</b></div>');return out.join('')};
  const html='<b>Temperaturas: '+(invierno?'mínimas frente al récord (temporada de frentes fríos)':'máximas frente al récord (estiaje / calor)')+'</b>'+resumenT(peor)+
   bolTab+'<div class="table-wrap"><table class="small"><tr><th>Estación</th>'+th+'</tr>'+tr+'</table></div>'+(invierno?'<div style="margin-top:8px"><b>Máximas frente al récord</b> (en temporada de frentes fríos también puede haber días de calor)</div><div class="table-wrap"><table class="small"><tr><th>Estación</th>'+thDe(false)+'</tr>'+filasDe(false)+'</table></div>':'')+
   '<div style="margin-top:6px"><b>Sensación térmica (índice de calor) · máxima de hoy en WeatherLink</b> '+(O.sp?(ST.length?'':'<span class="muted">· ninguna estación arriba de su percentil 90 local</span>'):'<span class="muted">· niveles locales en cálculo (ERA5-Land); por ahora sólo las más altas, sin nivel</span>')+
   (ST.length?'<div class="table-wrap"><table class="small"><tr><th>Estación</th><th>Sensación máxima</th><th>Hora</th><th>Temp. / humedad</th><th>Nivel</th></tr>'+ST.map(x=>'<tr><td>'+esc(x.s.nombre)+'</td><td><b>'+x.t.st_max_c.toFixed(1)+' °C</b></td><td>'+esc(x.t.st_max_hora||'')+'</td><td>'+(Number.isFinite(x.t.max_c)?x.t.max_c.toFixed(1)+' °C máx.':'')+(x.t.st_hr!=null?' · '+Math.round(x.t.st_hr)+' % HR':'')+'</td><td>'+chipMes(x.c)+'</td></tr>').join('')+'</table></div>':'')+'</div>'+
   '<span class="muted">Semáforo por estación y mes: Normal < percentil 90 · Calor inusual ≥ P90 · Calor extremo ≥ P99 o a ≤ 1 °C del récord · Récord ≥ récord (en invierno, igual con las mínimas: P10, P1). Percentiles: SIH-CONAGUA climas. Récords: CONAGUA Tabasco ("v" = periodo vacacional, récord posiblemente incompleto). El boletín de las 8 am trae la máxima y mínima oficiales de AYER (el informe horario repite esos valores todo el día); la de hoy es de la WeatherLink más cercana (≤ 15 km; si no hay, se indica la más cercana a ≤ 30 km sólo como referencia, sin semáforo; las máximas ocurren entre 12 y 16 h). Pronóstico: ECMWF IFS a 2 m (~27 h) corregido con la WeatherLink. Onda de calor/frío (CENAPRED): días seguidos con la máxima ≥ percentil 95 local (mínima ≤ percentil 5): 2 Preparación · 3 Alarma · 4 o más Afectación; cuenta los días del boletín, hoy (WeatherLink) y mañana (ECMWF). Sensación térmica: índice de calor (fórmula NOAA) contra sus percentiles locales por estación y mes (ERA5-Land 2000-2025): inusual ≥ P90 · muy alta ≥ P95 · extrema ≥ P99 ("para el mes": qué tan fuera de lo normal está para esa época; en el Mapa situacional las clases de NOAA son absolutas).</span>';
  if(el._h!==html){el.innerHTML=html;el._h=html}
 }
 const go=()=>carga().then(pintar).catch(e=>console.warn('V111fd',e));
 window.addEventListener('temperatura-root',go);setInterval(()=>{if(document.getElementById('temperatura-root'))go()},5*60000);
})();

})();
