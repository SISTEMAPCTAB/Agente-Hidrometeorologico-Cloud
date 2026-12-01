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
  // 30-nov-2026 (Gilberto): desplegable con el método, como «¿Cómo se lee este mapa?» del mapa operativo
  '<details class="como-leer" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700;color:#1d4e89">¿Cómo se genera este mapa?</summary>'+
  '<p><b>1. Zonas.</b> Se analizaron unas 300 imágenes de radar Sentinel-1 por zona (2015-2025; el radar ve el agua aun con nubes). Las áreas que se llenan y vacían juntas se agruparon en zonas numeradas (Villahermosa, La Sierra, Puxcatán–Tulijá, Chilapa, Usumacinta, Samaria, bajo Tonalá y otras). Cada zona fue revisada e identificada por río con el conocimiento de campo de la AMH Sección Tabasco; no son polígonos dibujados a mano.</p>'+
  '<p><b>2. Estación de referencia.</b> Para cada zona se eligió la estación hidrométrica cuyo nivel mejor explica su superficie inundada, probando cada año fuera de la calibración (por ejemplo, las de Villahermosa siguen a Gaviotas; las del Samaria, al gasto de Samaria; las del Puxcatán, a Macuspana con Salto de Agua; las del Usumacinta oriente, a Palizada). En algunas zonas se usa el promedio de varios días, porque la planicie se llena poco a poco.</p>'+
  '<p><b>3. Mancha según el nivel.</b> Para cada horizonte (ahora, 24, 36 y 72 h) se toma el nivel pronosticado por el Modelo Hidrológico AMH-TAB (escenario central) y se muestra la mancha que el radar observó en fechas con un nivel parecido. En azul claro, el agua que crece con el nivel; en azul oscuro, las lagunas y el agua permanente con el río bajo. En los humedales de Centla y el bajo Usumacinta sólo se muestra lo que crece sobre el nivel base del humedal.</p>'+
  '<p><b>4. Localidades.</b> Las manchas se cruzan con las localidades del Censo INEGI 2020: «dentro» si la mancha del nivel pronosticado cubre al menos 1 % más de la localidad que con el nivel normal; «cerca» si hay al menos 5 % más agua en 1 km alrededor.</p>'+
  '<p><b>Manchas de referencia.</b> Las capas de eventos pasados (por ejemplo 2007 y 2020) son referencia histórica, no pronóstico; la de 2007 es anterior a las obras de protección.</p>'+
  '<p><b>Limitaciones.</b> El radar no ve el agua bajo techos, calles ni vegetación densa: dentro de la ciudad la inundación real puede ser mayor que la mancha. En la Sierra la creciente es rápida y el radar (cada 6-12 días) casi no la capta. La Chontalpa por lluvia tiene su propio mapa. No sustituye los avisos oficiales de CONAGUA ni de Protección Civil.</p></details></section>';
 root.querySelectorAll('.zon-h').forEach(b=>b.addEventListener('click',()=>ver(+b.dataset.i)));
 try{await leaflet()}catch(e){document.getElementById('zonasMapaPortada').innerHTML='<p style="padding:12px">No se pudo cargar el visor de mapas.</p>';return}
 const el=document.getElementById('zonasMapaPortada');if(!el)return;
 map=L.map(el,{minZoom:7,maxBounds:L.latLngBounds([16.5,-95.5],[19.5,-90.0]),maxBoundsViscosity:1}).fitBounds(D.bounds);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Imagen: Esri · agua: Copernicus Sentinel-1 · Modelo Hidrológico AMH-TAB'}).addTo(map);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:18}).addTo(map);
 referencias();
 let peor=0;D.horizontes.forEach((h,i)=>{if(parseFloat(h.total)>parseFloat(D.horizontes[peor].total))peor=i});ver(peor);
 window.dispatchEvent(new Event('zonas-root-listo'));
}
const REF={capas:{},datos:null};
async function referencias(){const box=document.getElementById('zonasRef');if(!box||!map)return;
 if(!REF.datos){try{const r=await fetch('datos/referencias/referencias.json?v=3');REF.datos=r.ok?await r.json():null}catch(e){}}
 const R=REF.datos;if(!R?.capas?.length){box.style.display='none';return}REF.capas={};
 box.innerHTML='<b>Manchas de referencia (eventos pasados)</b> <span class="muted">· no son pronóstico</span><div class="zon-ref-l">'+R.capas.map(c=>'<label title="'+esc(c.fuente)+'"><input type="checkbox" data-ref="'+esc(c.id)+'"> <i style="background:'+esc(c.color)+'"></i>'+esc(c.nombre)+'</label>').join('')+'</div><small class="muted">'+esc(R.nota||'')+'</small>';
 box.querySelectorAll('input[data-ref]').forEach(inp=>inp.addEventListener('change',()=>{const c=R.capas.find(x=>x.id===inp.dataset.ref);if(!c)return;
  if(inp.checked){REF.capas[c.id]=L.imageOverlay('datos/referencias/'+c.png,c.bounds,{opacity:.8,interactive:false,className:'zonas-ov'}).addTo(map);if(capa)capa.bringToFront()}
  else if(REF.capas[c.id]){map.removeLayer(REF.capas[c.id]);delete REF.capas[c.id]}}))}
window.addEventListener('zonas-root',mostrar);
})();
