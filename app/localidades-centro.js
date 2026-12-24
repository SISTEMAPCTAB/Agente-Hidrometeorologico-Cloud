(()=>{
'use strict';
// 23-dic-2026 (Gilberto): localidades de Centro aguas arriba de los malecones, fuera de la ciudad. Lo relevante: el Viejo Mezcalapa (le meten agua La Sierra y
// el Pichucalco) y aguas arriba de los canales de alivio (desborda en el camino Torno Largo–Villahermosa). Sin el Carrizal; Parrilla sólo con niveles extremos.
// Cada localidad tiene el nivel de Gaviotas desde el que el modelo le pone agua (data/catalogos/localidades_centro_arriba.json, V111ky-2); se compara con el
// pronóstico máximo de Gaviotas (data/modelo_rubio/latest.json): «tomaría agua» si lo alcanza, «cerca» a 0.50 m o menos.
const CAT2='../data/modelo_rubio/localidades_centro_arriba.json',CAT='../data/catalogos/localidades_centro_arriba.json',MOD='../data/modelo_rubio/latest.json',CERCA=0.5;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async u=>{try{const r=await fetch(u+'?v='+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
const osm=(la,lo)=>`<a href="https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=15/${la}/${lo}" target="_blank" rel="noopener">ver</a>`;
const fec=s=>{try{return new Date(s+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'short'})}catch(e){return s}};
let ocupado=false;
function maxPron(e){const v=[e?.h24?.nivel_m,e?.h36?.nivel_m,e?.h72?.nivel_m,parseFloat(String(e?.pico||''))].map(Number).filter(Number.isFinite);return v.length?Math.max(...v):null}
async function poner(){
 const root=document.getElementById('zonas-root');if(!root||ocupado||document.getElementById('locCentroArriba')||!root.querySelector('section'))return;ocupado=true;
 try{let [C,M,C2]=await Promise.all([get(CAT),get(MOD),get(CAT2)]);if(C2&&C2.localidades)C=C2;   // la versión que actualiza el VPS con cada pasada nuevaif(!C||!M||document.getElementById('locCentroArriba'))return;
  const g=(M.estaciones||[]).find(x=>/Gaviotas/.test(String(x.estacion||'')));const p=maxPron(g);
  // 23-dic-2026 (Gilberto): el Viejo Mezcalapa se marca cuando el río Pichucalco (San Joaquín) y Pueblo Nuevo están SOBRE EL NAMO A LA VEZ (mismo horizonte).
  const NV=C.vm_condicion||{'San Joaquín':23.12,'Pueblo Nuevo':7.49};
  const eSJ=(M.estaciones||[]).find(x=>/San Joaqu/.test(String(x.estacion||''))),ePN=(M.estaciones||[]).find(x=>/Pueblo Nuevo/.test(String(x.estacion||'')));
  const hz=['h24','h36','h72'].map(k=>[k,Number(eSJ?.[k]?.nivel_m),Number(ePN?.[k]?.nivel_m)]).filter(([k,a,b])=>Number.isFinite(a)&&Number.isFinite(b));
  const vmE=hz.some(([k,a,b])=>a>=NV['San Joaquín']&&b>=NV['Pueblo Nuevo'])?'sobre':hz.some(([k,a,b])=>a>=NV['San Joaquín']-CERCA&&b>=NV['Pueblo Nuevo']-CERCA)?'cerca':'';
  const vmTxt=hz.map(([k,a,b])=>`${k.replace('h','')} h: San Joaquín ${a.toFixed(2)} / Pueblo Nuevo ${b.toFixed(2)} m`).join(' · ');
  const L=C.localidades.map(l=>{if(l.vm2020)return {...l,e:vmE};const d=l.gaviotas_desde_m;const e=p==null||d==null?'':p>=d?'sobre':p>=d-CERCA?'cerca':'';return {...l,e}});
  const col={sobre:'#b91c1c',cerca:'#b45309'},txt={sobre:'tomaría agua',cerca:'cerca'};
  const n=k=>L.filter(l=>l.e===k).length;
  const fila=l=>`<tr><td>${esc(l.n)}</td><td>${(l.pob||0).toLocaleString('es-MX')}</td><td>${l.vm2020?'Pichucalco y Pueblo Nuevo sobre el NAMO a la vez'+(l.ems2020_pct>=5?` <span class="muted">(2020: ${l.ems2020_pct} % con agua)</span>`:''):(l.gaviotas_desde_m!=null?l.gaviotas_desde_m.toFixed(2)+' m':'—')}${l.e?` · <b style="color:${col[l.e]}">${txt[l.e]}</b>`:''}</td>`+
   `<td>${l.agua_hoy_500m_pct} %${l.agua_antes_500m_pct!=null?` <span class="muted">(antes ${l.agua_antes_500m_pct} %)</span>`:''}</td><td>${osm(l.lat,l.lon)}</td></tr>`;
  const tabla=s=>{const X=L.filter(l=>l.sector===s);return `<h3 style="margin:10px 0 4px">${esc(s==='Viejo Mezcalapa'?'Viejo Mezcalapa (agua de La Sierra y el río Pichucalco)':'Aguas arriba de los canales de alivio (camino Torno Largo–Villahermosa, Los Zapotes)')}</h3>`+
   `<div class="table-wrap"><table><thead><tr><th>Localidad</th><th>Habitantes</th><th>Toma agua cuando</th><th>Agua por radar en sus 500 m (${fec(C.radar)})</th><th>Mapa</th></tr></thead><tbody>${X.map(fila).join('')}</tbody></table></div>`};
  const s=document.createElement('section');s.className='panel wide';s.id='locCentroArriba';
  s.innerHTML=`<h2>Centro aguas arriba de los malecones · localidades fuera de la ciudad</h2>`+
   `<p>Pronóstico máximo de Gaviotas: <b>${p!=null?p.toFixed(2)+' m':'s/d'}</b>. Viejo Mezcalapa: <b>${vmE==='sobre'?'el río Pichucalco y Pueblo Nuevo sobre el NAMO a la vez':vmE==='cerca'?'los dos ríos a 0.50 m o menos del NAMO a la vez':'los dos ríos no están sobre el NAMO a la vez'}</b> <span class="muted">(NAMO San Joaquín ${NV['San Joaquín'].toFixed(2)} m, Pueblo Nuevo ${NV['Pueblo Nuevo'].toFixed(2)} m; ${vmTxt})</span>. `+(n('sobre')||n('cerca')?`<b style="color:#b91c1c">${n('sobre')} localidad${n('sobre')===1?'':'es'} tomaría${n('sobre')===1?'':'n'} agua</b> con ese nivel y ${n('cerca')} quedan a 0.50 m o menos.`:'Ninguna localidad llega a su nivel con el pronóstico.')+`</p>`+
   tabla('Viejo Mezcalapa')+tabla('La Sierra–Los Zapotes')+
   `<p class="muted" style="font-size:.85rem">El nivel de Gaviotas sale de los mapas del modelo con imágenes de radar 2015-2025, ya con las obras de protección, y cuenta sólo si al menos dos imágenes le ponen agua dentro de la localidad. En el Viejo Mezcalapa el radar casi no ve el agua dentro de los poblados: ahí la lista son las localidades con agua en 2020 (Copernicus, Pléiades 0.5 m, y radar) y se marcan cuando el río Pichucalco y Pueblo Nuevo están sobre el NAMO a la vez. El radar actual ve poco dentro de los poblados: es agua en el entorno. ${esc(C.fuentes)}</p>`;
  const prev=document.getElementById('locSierraUmbral');(prev&&prev.after)?prev.after(s):root.appendChild(s)}finally{ocupado=false}}
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('content');if(c)new MutationObserver(()=>{if(document.getElementById('zonas-root')&&!document.getElementById('locCentroArriba'))poner()}).observe(c,{childList:true,subtree:true})});
})();
