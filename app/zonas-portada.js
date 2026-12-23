/* Apartado "Zonas susceptibles de inundación" de la portada (29-nov-2026). Lee data/modelo_rubio/zonas.json, que publica el modelo
 * (V111fm): una imagen por horizonte (ahora, 24, 48 y 72 h, escenario central) con las manchas de agua observadas por radar
 * Sentinel-1 en fechas con un nivel parecido al pronosticado. Debajo va la tabla de localidades (envolvente de la temporada). */
(()=>{'use strict';
const SRC='../data/modelo_rubio/zonas.json';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fh=x=>{const t=Date.parse(x||'');return Number.isFinite(t)?new Date(t).toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'s/d'};
let D=null,map=null,capa=null,sel=0;
function leaflet(){if(window.L&&L.map)return Promise.resolve();return new Promise((ok,mal)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';s.onload=ok;s.onerror=()=>{const s2=document.createElement('script');s2.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s2.onload=ok;s2.onerror=mal;document.head.appendChild(s2)};document.head.appendChild(s)})}
// 29-nov-2026 (Gilberto): toda el agua pronosticada en un solo color, que se distinga del agua permanente del satélite
// (el modelo pinta cada sector con su color; para el público el color no debe sugerir gravedad). La capa tenue del modelo (agua mínima o
// permanente, alfa < 150) se omite: el satélite ya la muestra.
const COLOR=[0,229,255],cache={};
function recolor(url){if(cache[url])return Promise.resolve(cache[url]);return new Promise(ok=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
 const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let k=0;k<a.length;k+=4){const r=a[k],gg=a[k+1],b=a[k+2],al=a[k+3];if(al<40){a[k+3]=0;continue}if(b>r+40&&b>=gg){if(al<95){a[k+3]=0;continue}a[k]=20;a[k+1]=60;a[k+2]=140;a[k+3]=Math.min(210,al*1.7)}else{a[k]=COLOR[0];a[k+1]=COLOR[1];a[k+2]=COLOR[2];a[k+3]=Math.min(230,al*1.8)}}  /* 29-nov-2026: agua permanente (azul del modelo) aparte, como en el original */
 g.putImageData(d,0,0);cache[url]=c.toDataURL('image/png')}catch(e){cache[url]=url}ok(cache[url])};im.onerror=()=>ok(url);im.src=url})}
async function ver(i){if(!D||!map)return;sel=i;const h=D.horizontes[i];if(!h)return;const url=await recolor(h.png);if(sel!==i)return;
 const nueva=L.imageOverlay(url,D.bounds,{opacity:.9,interactive:false,className:'zonas-ov'}).addTo(map);if(capa)map.removeLayer(capa);capa=nueva;
 document.querySelectorAll('.zon-h').forEach((b,k)=>b.classList.toggle('activa',k===i));
 const info=document.getElementById('zonasInfo');if(info)info.innerHTML='<b>'+(h.t===0?'Ahora':'En '+h.t+' h')+'</b> · Gaviotas '+esc(h.gaviotas||'s/d')+' · zonas de Villahermosa '+esc(h.total||'—')+' · '+(h.mapas||[]).length+' zonas con mancha'}
async function mostrar(){
 const root=document.getElementById('zonas-root');if(!root)return;
 try{const r=await fetch(SRC+'?v='+Date.now(),{cache:'no-store'});D=r.ok?await r.json():null}catch(e){D=null}
 if(!document.getElementById('zonas-root'))return;
 if(!D||!Array.isArray(D.horizontes)||!D.horizontes.length){root.innerHTML='<section class="panel wide"><h2>Zonas susceptibles</h2><p>Todavía no hay un mapa publicado por el modelo. Se publica con la próxima corrida del modelo.</p></section>';return}
 const age=(Date.now()-Date.parse(D.calculado_utc||''))/3600e3,viejo=!(age<=6);
 root.innerHTML=(viejo?'<section class="panel wide" style="border-left:6px solid #b45309;background:#fff7e6"><h2 style="color:#92400e;margin:0 0 4px">Mapa desactualizado</h2><p style="margin:0">El último mapa publicado es del <b>'+esc(fh(D.calculado_utc))+'</b> (hace '+(Number.isFinite(age)?age.toFixed(0)+' h':'s/d')+').</p></section>':'')+
  '<section class="panel wide"><h2>Zonas susceptibles · según el nivel pronosticado</h2>'+
  '<p class="muted">Corrida del '+esc(fh(D.calculado_utc))+' · escenario central. Cada zona se muestra con la mancha de agua que el radar Sentinel-1 observó (2015-2025) en fechas con un nivel parecido al pronosticado de su estación de referencia.</p>'+
  '<div class="zon-barra">'+D.horizontes.map((h,i)=>'<button type="button" class="zon-h btn" data-i="'+i+'">'+(h.t===0?'Ahora':h.t+' h')+'</button>').join('')+'</div>'+
  '<div id="zonasMapaPortada" style="height:min(70vh,560px);border-radius:12px;overflow:hidden;border:1px solid #d7dee8;margin-top:8px"></div>'+
  '<p class="zon-ley"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px;background:#00e5ff"></i>Agua que crece con el nivel pronosticado (radar, escenario central) &nbsp; <i style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px;background:#143c8c"></i>Lagunas y agua permanente con el río bajo</p><div id="zonasRef" class="zon-ref"></div><p id="zonasInfo" style="margin:8px 0 4px"></p><p class="muted" style="font-size:.85rem">'+esc(D.nota||'')+' Después de 2007 se construyeron bordos, muros y canales de alivio: las manchas ya reflejan esas obras.</p>'+
  // 30-nov-2026 (Gilberto): desplegable con el método, como «¿Cómo se lee este mapa?» del mapa situacional
  '<details class="como-leer" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700;color:#1d4e89">¿Cómo se genera este mapa?</summary>'+
  '<p><b>1. Zonas.</b> Se analizaron unas 300 imágenes de radar Sentinel-1 por zona (2015-2025; el radar ve el agua aun con nubes). Las áreas que se llenan y vacían juntas se agruparon en zonas numeradas (Villahermosa, La Sierra, Puxcatán–Tulijá, Chilapa, Usumacinta, Samaria, bajo Tonalá y otras). Cada zona fue revisada e identificada por río con el conocimiento de campo de la AMH Sección Tabasco; no son polígonos dibujados a mano.</p>'+
  '<p><b>2. Estación de referencia.</b> Para cada zona se eligió la estación hidrométrica cuyo nivel mejor explica su superficie inundada, probando cada año fuera de la calibración (por ejemplo, las de Villahermosa siguen a Gaviotas; las del Samaria, al gasto de Samaria; las del Puxcatán, a Macuspana con Salto de Agua; las del Usumacinta oriente, a Palizada). En algunas zonas se usa el promedio de varios días, porque la planicie se llena poco a poco.</p>'+
  '<p><b>3. Mancha según el nivel.</b> Para cada horizonte (ahora, 24, 36 y 72 h) se toma el nivel pronosticado por el Modelo Hidrológico AMH-TAB (escenario central) y se muestra la mancha que el radar observó en fechas con un nivel parecido. En azul claro, el agua que crece con el nivel; en azul oscuro, las lagunas y el agua permanente con el río bajo. En los humedales de Centla y el bajo Usumacinta sólo se muestra lo que crece sobre el nivel base del humedal.</p>'+
  '<p><b>4. Localidades.</b> Las manchas se cruzan con las localidades del Censo INEGI 2020: «en la localidad» si la mancha del nivel pronosticado cubre al menos 1 % más de la localidad que con el nivel normal; «a menos de 1 km» si hay al menos 5 % más agua en 1 km alrededor. Estos porcentajes son criterios provisionales del modelo, en análisis.</p>'+
  '<p><b>Manchas de referencia.</b> Las capas de eventos pasados (por ejemplo 2007 y 2020) son referencia histórica, no pronóstico; la de 2007 es anterior a las obras de protección.</p>'+
  '<p><b>Limitaciones.</b> El radar no ve el agua bajo techos, calles ni vegetación densa: dentro de la ciudad la inundación real puede ser mayor que la mancha. En la Sierra la creciente es rápida y el radar (cada 6-12 días) casi no la capta. La Chontalpa por lluvia tiene su propio mapa. No sustituye los avisos oficiales de CONAGUA ni de Protección Civil.</p></details></section>';
 root.querySelectorAll('.zon-h').forEach(b=>b.addEventListener('click',()=>ver(+b.dataset.i)));
 try{await leaflet()}catch(e){document.getElementById('zonasMapaPortada').innerHTML='<p style="padding:12px">No se pudo cargar el visor de mapas.</p>';return}
 const el=document.getElementById('zonasMapaPortada');if(!el)return;
 map=L.map(el,{minZoom:7,maxBounds:L.latLngBounds([16.5,-95.5],[19.5,-90.0]),maxBoundsViscosity:1}).fitBounds(D.bounds);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Imagen: Esri · agua: Copernicus Sentinel-1 · Modelo Hidrológico AMH-TAB'}).addTo(map);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:18}).addTo(map);
 window.ZONAS_MAP=map; // 22-dic-2026: para capas adicionales (puntos bajos del río Tulijá)
 referencias();
 let peor=0;D.horizontes.forEach((h,i)=>{if(parseFloat(h.total)>parseFloat(D.horizontes[peor].total))peor=i});ver(peor);
 window.dispatchEvent(new Event('zonas-root-listo'));
}
const REF={capas:{},datos:null};
async function referencias(){const box=document.getElementById('zonasRef');if(!box||!map)return;
 if(!REF.datos){try{const r=await fetch('datos/referencias/referencias.json?v=3');REF.datos=r.ok?await r.json():null}catch(e){}}
 const R=REF.datos;if(!R?.capas?.length){box.style.display='none';return}REF.capas={};
 // 1-dic-2026: orden de lectura: Villahermosa 2020, máximo histórico 2007 y después la Chontalpa
 const ord=c=>/villahermosa/i.test(c.nombre)?(/EMS|pl[eé]iades/i.test(c.nombre)?0:1):/2007/.test(c.nombre)&&!/chontalpa/i.test(c.nombre)?2:/chontalpa/i.test(c.nombre)?(/zonas/i.test(c.nombre)?3:/2020/.test(c.nombre)?4:5):9;
 R.capas.sort((a,b)=>ord(a)-ord(b));
 // 1-dic-2026 (Gilberto: "demasiado espacio vacío"): tres columnas compactas: Localidades | Villahermosa | Chontalpa; nota abajo.
 const lab=c=>'<label title="'+esc(c.fuente)+'"><input type="checkbox" data-ref="'+esc(c.id)+'"> <i style="background:'+esc(c.color)+'"></i>'+esc(c.nombre.replace(/^Villahermosa 2020 · /,'2020 · ').replace(/^Chontalpa · /,'').replace(/^Máximo histórico 2007/,'Máximo histórico 2007'))+'</label>';
 const vh=R.capas.filter(c=>ord(c)<=2),ch=R.capas.filter(c=>ord(c)>2);
 box.innerHTML='<div class="zon-cols"><div id="locCol"></div><div><b>Villahermosa</b> <span class="muted">· eventos pasados</span>'+vh.map(lab).join('')+'</div><div><b>Chontalpa</b> <span class="muted">· eventos pasados</span>'+ch.map(lab).join('')+'</div></div><small class="muted">Manchas de referencia de eventos pasados: no son pronóstico. '+esc((R.nota||'').replace(/^Manchas de REFERENCIA de eventos pasados; no son pronóstico\.\s*/,''))+'</small>';
 if(!document.getElementById('zonColsCss')){const st=document.createElement('style');st.id='zonColsCss';st.textContent='.zon-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 18px;margin-bottom:6px}.zon-cols>div>label{display:flex;align-items:flex-start;gap:6px;margin:3px 0;line-height:1.3;font-size:.9rem}.zon-cols>div>label i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-top:3px;flex:none}.zon-cols>div>b{display:inline-block;margin-bottom:2px}';document.head.appendChild(st)}
 box.querySelectorAll('input[data-ref]').forEach(inp=>inp.addEventListener('change',()=>{const c=R.capas.find(x=>x.id===inp.dataset.ref);if(!c)return;
  if(inp.checked){REF.capas[c.id]=L.imageOverlay('datos/referencias/'+c.png,c.bounds,{opacity:.8,interactive:false,className:'zonas-ov'}).addTo(map);if(capa)capa.bringToFront()}
  else if(REF.capas[c.id]){map.removeLayer(REF.capas[c.id]);delete REF.capas[c.id]}}))}
// 1-dic-2026 (Gilberto): opciones de localidades como en el modelo (V111aw y V111bj).
//  - «Localidades INEGI (Censo 2020)»: Tabasco completo y, fuera de Tabasco, sólo las de riberas de los ríos de interés (V111br); tamaño por población.
//  - «Localidades con agua pronosticada en su entorno»: las que el modelo marca «dentro» (rojo) o «cerca» (naranja) en el horizonte elegido, escenario central y alto.
const LOC={datos:null,capa:null,af:null,capaAf:null,on:false,onAf:false};
const fmtN=n=>Number(n||0).toLocaleString('es-MX');
async function locDatos(){if(LOC.datos)return LOC.datos;try{const r=await fetch('../data/modelo_rubio/localidades_mapa.json?v=1');LOC.datos=r.ok?await r.json():null}catch(e){}return LOC.datos}
async function locAf(){try{const r=await fetch('../data/modelo_rubio/latest.json?v='+Date.now(),{cache:'no-store'});const d=r.ok?await r.json():null;LOC.af=d?.localidades_v111bj||null}catch(e){}return LOC.af}
async function capaLoc(){if(!map)return;if(LOC.capa){map.removeLayer(LOC.capa);LOC.capa=null}if(!LOC.on)return;const D_=await locDatos();if(!D_||!LOC.on)return;
 const r=L.canvas({padding:.3}),c=[];for(const [la,lo,pob,n,mun] of D_.puntos){const rad=pob>=10000?6:pob>=2500?4.5:pob>=500?3:2;
  c.push(L.circleMarker([la,lo],{renderer:r,radius:rad,color:'#4a148c',weight:pob>=2500?1:.5,fillColor:pob>=2500?'#ab47bc':'#e1bee7',fillOpacity:.9}).bindTooltip('<b>'+esc(n)+'</b> ('+esc(mun)+')<br>'+fmtN(pob)+' habitantes · INEGI 2020'))}
 LOC.capa=L.layerGroup(c).addTo(map)}
async function capaAf(){if(!map)return;if(LOC.capaAf){map.removeLayer(LOC.capaAf);LOC.capaAf=null}if(!LOC.onAf)return;
 const [A,D_]=await Promise.all([locAf(),locDatos()]);if(!A||!D_||!LOC.onAf)return;const t=D?.horizontes?.[sel]?.t??0;
 const pos=new Map(D_.puntos.map(p=>[p[5],p]));const c=[];
 for(const e of (A.lista||[]).filter(x=>x.t===t)){const p=pos.get(String(e.cve));if(!p)continue;const col=e.cerca?'#f59e0b':'#dc2626';
  c.push(L.circleMarker([p[0],p[1]],{radius:7,color:'#fff',weight:2,fillColor:col,fillOpacity:1}).bindTooltip('<b>'+esc(e.n)+'</b> ('+esc(e.mun)+') · '+fmtN(e.pob)+' hab.<br>'+(e.cerca?'a menos de 1 km':'en la localidad')+' · '+(t?t+' h':'ahora')+' '+esc(e.esc||'')+(e.extra!=null?' · +'+esc(e.extra)+' % de mancha':'')+(e.ref?' · '+esc(e.ref)+' '+esc(e.x)+' '+esc(e.u||'m'):'')))}
 LOC.capaAf=L.layerGroup(c).addTo(map);
 const m=document.getElementById('locAfMsg');if(m)m.textContent=c.length?c.length+' localidad(es) en este horizonte':'ninguna localidad en este horizonte'}
async function capaCab(){if(!map)return;if(LOC.capaCab){map.removeLayer(LOC.capaCab);LOC.capaCab=null}if(!LOC.onCab)return;
 if(!LOC.cab){try{const r=await fetch('../data/modelo_rubio/cabeceras.json?v=2');LOC.cab=r.ok?await r.json():null}catch(e){}}if(!LOC.cab||!LOC.onCab)return;
 const c=[];for(const [n,mun,edo,la,lo,pob] of LOC.cab.cabeceras){c.push(L.marker([la,lo],{icon:L.divIcon({className:'',html:'<div style="width:11px;height:11px;background:#111827;border:2px solid #fff;transform:rotate(45deg);box-shadow:0 0 2px #000"></div>',iconSize:[11,11],iconAnchor:[6,6]})})
  .bindTooltip('<b>'+esc(n)+'</b> · cabecera de '+esc(mun)+', '+esc(edo)+'<br>'+fmtN(pob)+' habitantes · INEGI 2020'))}
 // 1-dic-2026 (Gilberto): también el contorno urbano de cada cabecera (INEGI, Marco Geoestadístico 2020)
 if(LOC.cab.contornos)c.unshift(L.geoJSON(LOC.cab.contornos,{style:{color:'#111827',weight:1.6,fillColor:'#fbbf24',fillOpacity:.18},
  onEachFeature:(f,l)=>l.bindTooltip('<b>'+esc(f.properties.n)+'</b> · cabecera de '+esc(f.properties.mun||'')+'<br>'+fmtN(f.properties.pob)+' habitantes · INEGI 2020')}));
 LOC.capaCab=L.layerGroup(c).addTo(map)}
function controlesLoc(){const box=document.getElementById('zonasRef');if(!box||document.getElementById('locIneg'))return;for(const k of ['capa','capaAf','capaCab'])if(LOC[k]&&map){try{map.removeLayer(LOC[k])}catch(e){}}LOC.on=LOC.onAf=LOC.onCab=false;LOC.capa=LOC.capaAf=LOC.capaCab=null;
 const col=document.getElementById('locCol');if(!col)return;const d=col;d.id='locCol';
 d.innerHTML='<b>Localidades</b> <span class="muted">· INEGI 2020</span><label><input type="checkbox" id="locCab"> <i style="background:#111827;border-radius:1px;transform:rotate(45deg) scale(.85)"></i>Cabeceras municipales</label><label><input type="checkbox" id="locIneg"> <i style="background:#ab47bc;border-radius:50%"></i>Localidades INEGI</label><label><input type="checkbox" id="locAf"> <i style="background:#dc2626;border-radius:50%"></i><span>Con agua pronosticada en su entorno<br><small class="muted">rojo en la localidad · naranja a menos de 1 km · <span id="locAfMsg"></span></small></span></label>';
 box.style.display='';
 d.querySelector('#locCab').addEventListener('change',e=>{LOC.onCab=e.target.checked;capaCab()});
 d.querySelector('#locIneg').addEventListener('change',e=>{LOC.on=e.target.checked;capaLoc()});
 d.querySelector('#locAf').addEventListener('change',e=>{LOC.onAf=e.target.checked;capaAf()})}
setInterval(()=>{try{if(map&&document.getElementById('zonasRef'))controlesLoc()}catch(e){}},1500);
document.addEventListener('click',e=>{if(e.target.closest('.zon-h')&&LOC.onAf)setTimeout(capaAf,300)});
window.addEventListener('zonas-root',mostrar);
})();
