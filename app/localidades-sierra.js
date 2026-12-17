(()=>{
'use strict';
// 15-dic-2026 (Gilberto: "no está poniendo las localidades de otras zonas como Teapa"). En la Sierra la creciente es rápida y el radar no sirve
// para las zonas; como referencia se usan las localidades afectadas en el Frente Frío 11 (8-11 dic-2026, reportes del IPCET), que se muestran
// cuando el pronóstico del modelo pone al río Teapa a 1 m o menos de su NAMO o al río Pichucalco (San Joaquín) sobre su NAMO (misma lógica del
// aviso de vados). Datos: data/catalogos/localidades_ff11.json y data/modelo_rubio/latest.json. Se agrega al apartado "Zonas susceptibles".
const CAT='../data/catalogos/localidades_ff11.json',MOD='../data/modelo_rubio/latest.json';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async u=>{try{const r=await fetch(u+'?v='+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
let ocupado=false;
function maxPron(e){const v=[e?.h24?.nivel_m,e?.h36?.nivel_m,e?.h72?.nivel_m,parseFloat(String(e?.pico||''))].map(Number).filter(Number.isFinite);return v.length?Math.max(...v):null}
async function poner(){
 const root=document.getElementById('zonas-root');if(!root||ocupado||document.getElementById('locSierraFF11')||!root.querySelector('section'))return;ocupado=true;
 try{const [C,M]=await Promise.all([get(CAT),get(MOD)]);if(!C||!M||document.getElementById('locSierraFF11'))return;
  const est=n=>(M.estaciones||[]).find(x=>String(x.estacion||'').includes(n));
  const rios=[['Teapa','río Teapa',est('Teapa')],['San Joaquín','río Pichucalco (San Joaquín)',est('San Joaqu')]].map(([k,nom,e])=>{const u=C.umbrales[k],p=maxPron(e);return {k,nom,p,u,activo:p!=null&&p>=u.aviso}});
  const act=rios.filter(r=>r.activo),s=document.createElement('section');s.className='panel wide';s.id='locSierraFF11';
  const linea=rios.map(r=>`${esc(r.nom)}: pronóstico máximo ${r.p!=null?r.p.toFixed(2)+' m':'s/d'} (NAMO ${r.u.namo.toFixed(2)} m${r.k==='Teapa'?'; desborda desde ~36.0 m':''})`).join(' · ');
  if(!act.length){s.innerHTML=`<h2>Localidades de la Sierra (referencia del Frente Frío 11)</h2><p class="muted">Sin condición: ${linea}. Se muestran cuando el río Teapa se pronostica en 36.0 m (1.7 m abajo del NAMO) o mános de su NAMO o el río Pichucalco (San Joaquín) lo rebasa.</p>`}
  else{const L=C.localidades.filter(x=>act.some(r=>x.rio===r.nom));
   s.innerHTML=`<h2>Localidades de la Sierra que se afectaron en el Frente Frío 11 · ${act.map(r=>esc(r.nom)).join(' y ')}</h2>`+
    `<p><b>Referencia de un evento pasado, no pronóstico de afectación.</b> ${linea}.</p>`+
    `<div class="table-wrap" style="max-height:420px;overflow:auto"><table><thead><tr><th>Localidad o sitio</th><th>Río</th><th>Reportes</th><th>En el Programa Especial 2026</th><th>Mapa</th></tr></thead><tbody>`+
    L.map(x=>`<tr><td>${esc(x.localidad)}</td><td>${esc(x.rio)}</td><td>${x.reportes}</td><td>${x.en_programa_especial_2026?'sí':'<b>no</b>'}</td><td><a href="https://www.openstreetmap.org/?mlat=${x.lat}&mlon=${x.lon}#map=15/${x.lat}/${x.lon}" target="_blank" rel="noopener">ver</a></td></tr>`).join('')+
    `</tbody></table></div><p class="muted">${esc(C.evento)}. Fuente: ${esc(C.fuente)}. En la Sierra la creciente sube y baja en horas: el agua en el río Teapa entra sobre todo por vados que cruzan la carretera.</p>`}
  root.appendChild(s)}finally{ocupado=false}}
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('content');if(c)new MutationObserver(()=>{if(document.getElementById('zonas-root')&&!document.getElementById('locSierraFF11'))poner()}).observe(c,{childList:true,subtree:true})});
})();
