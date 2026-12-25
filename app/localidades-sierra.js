(()=>{
'use strict';
// 23-dic-2026 (Gilberto: «¿cómo garantizamos que la Sierra se cubra con su propia capa?»). Antes (15-dic) sólo se mostraba la referencia del Frente Frío 11
// para el río Teapa y el río Pichucalco. Ahora es un catálogo PERMANENTE por río (data/catalogos/localidades_sierra_umbral.json): río Teapa, Pichucalco,
// Puyacatengo, La Sierra (Jalapa), Puxcatán y Tulijá, cada uno con su umbral de desborde y sus comunidades. Se lee el pronóstico del modelo
// (data/modelo_rubio/latest.json: ahora, 24, 36, 72 h y pico) y cada río queda en: «sobre el umbral», «cerca» (a 0.50 m o menos) o «sin condición».
// Con «cerca» o «sobre el umbral» se abren sus comunidades; los sitios afectados en el FF11 siguen como referencia de un evento pasado.
const CAT='../data/catalogos/localidades_sierra_umbral.json',MOD='../data/modelo_rubio/latest.json',CERCA=0.5;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async u=>{try{const r=await fetch(u+'?v='+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
const osm=(la,lo)=>`<a href="https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=15/${la}/${lo}" target="_blank" rel="noopener">ver</a>`;
let ocupado=false;
function maxPron(e){const v=[e?.h24?.nivel_m,e?.h36?.nivel_m,e?.h72?.nivel_m,parseFloat(String(e?.pico||''))].map(Number).filter(Number.isFinite);return v.length?Math.max(...v):null}
async function poner(){
 const root=document.getElementById('zonas-root');if(!root||ocupado||document.getElementById('locSierraUmbral')||!root.querySelector('section'))return;ocupado=true;
 try{const [C,M]=await Promise.all([get(CAT),get(MOD)]);if(!C||!M||document.getElementById('locSierraUmbral'))return;
  const est=n=>(M.estaciones||[]).find(x=>String(x.estacion||'').split('·').pop().includes(n));
  const R=C.rios.map(r=>{const p=maxPron(est(r.estacion));const d=p==null?null:p-r.umbral;
   return {...r,p,d,estado:d==null?'sd':d>=0.10?'sobre':d>=0?'toca':d>=-CERCA?'cerca':'no'}});
  const ord={sobre:0,toca:1,cerca:2,no:3,sd:4};R.sort((a,b)=>ord[a.estado]-ord[b.estado]);
  const col={sobre:'#b91c1c',toca:'#c2410c',cerca:'#b45309',no:'#2f6f4e',sd:'#6b7280'},txt={sobre:'sobre el umbral',toca:'apenas toca el umbral',cerca:'cerca del umbral',no:'sin condición',sd:'sin pronóstico'};
  const act=R.filter(r=>r.estado!=='no'&&r.estado!=='sd');
  const s=document.createElement('section');s.className='panel wide';s.id='locSierraUmbral';
  const fila=r=>{const abierto=r.estado!=='no'&&r.estado!=='sd';
   const dif=r.d==null?'':r.d>=0?` · ${r.d.toFixed(2)} m arriba`:` · a ${(-r.d).toFixed(2)} m`;
   return `<details${abierto?' open':''} style="border-top:1px solid #e5e7eb;padding:6px 0"><summary style="cursor:pointer"><b>${esc(r.rio)}</b> · <span style="color:${col[r.estado]};font-weight:600">${txt[r.estado]}</span>`+
    ` <span class="muted">· pronóstico máximo ${r.p!=null?r.p.toFixed(2)+' m':'s/d'}${dif} del umbral ${r.umbral.toFixed(2)} m${r.provisional?' (provisional)':''} · NAMO ${r.namo.toFixed(2)} m</span></summary>`+
    `<p class="muted" style="margin:4px 0">${esc(r.que)}.${r.estado==='toca'?' <b>Lo rebasa por menos de 10 cm, dentro del error del pronóstico: vigilar, sin dar por hecho el desborde.</b>':''}</p>`+
    `<div class="table-wrap"><table style="min-width:0;width:100%"><thead><tr><th>Comunidad</th><th>Municipio</th><th>Habitantes</th><th>Mapa</th></tr></thead><tbody>`+
    r.loc.map(x=>`<tr><td>${esc(x.n)}</td><td>${esc(x.mun)}</td><td>${(x.pob||0).toLocaleString('es-MX')}</td><td>${osm(x.lat,x.lon)}</td></tr>`).join('')+`</tbody></table></div>`+
    (r.ff11?.length?`<p style="margin:6px 0 2px"><b>Sitios afectados en el Frente Frío 11</b> <span class="muted">(referencia de un evento pasado)</span>: `+r.ff11.map(x=>`${esc(x.n)} (${osm(x.lat,x.lon)})`).join(' · ')+`</p>`:'')+`</details>`};
  s.innerHTML=`<h2>Comunidades de la Sierra y afluentes por río</h2>`+
   `<p>${act.length?`<b>${act.length} río${act.length>1?'s':''} sobre o cerca de su umbral de desborde</b> en el pronóstico del modelo: `+act.map(r=>esc(r.rio)).join(', ')+'.':'Ningún río de la Sierra ni de los afluentes llega a su umbral en el pronóstico.'} `+
   `<span class="muted">En la Sierra la creciente sube y baja en horas y el satélite no alcanza a verla: aquí cuenta el nivel pronosticado de cada río contra el nivel en que empieza a salirse.</span></p>`+
   R.map(fila).join('')+`<p class="muted" style="font-size:.85rem">${esc(C.fuentes)}</p>`;
  root.appendChild(s)}finally{ocupado=false}}
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('content');if(c)new MutationObserver(()=>{if(document.getElementById('zonas-root')&&!document.getElementById('locSierraUmbral'))poner()}).observe(c,{childList:true,subtree:true})});
})();
