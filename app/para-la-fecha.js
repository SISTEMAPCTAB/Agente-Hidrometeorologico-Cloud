/* «Para la fecha» (V111kf, 21-dic-2026, pedido de Gilberto; idea tomada de SONICS, SENAMHI).
 * En «Datos hidrometeorológicos» → «Resumen de niveles» agrega una columna que compara el nivel actual con lo que el río
 * suele tener en esa fecha: percentiles 10/25/50/75/90 del nivel diario SIH-CONAGUA (msnm) de ese día ±7 días de todos los años.
 * Datos: ../data/catalogos/niveles_para_la_fecha.json (lo genera calibracion_sierra/para_la_fecha_v111kf.py del modelo).
 * Sólo presentación: no cambia datos, pronóstico ni avisos. Para quitarlo, borrar el <script> de index.html. */
(()=>{'use strict';
let CAT=null,pidiendo=false;
const REG={'Samaria':'río regulado por la presa Peñitas','González':'río regulado por la presa Peñitas'};
const CL=[['bajo para la fecha','#5d6d7e','#eef1f4'],['abajo de lo normal','#2c6e9b','#e8f1f8'],['normal para la fecha','#2e7d32','#e9f5ea'],['arriba de lo normal','#9a6b00','#fbf3dc'],['alto para la fecha','#b34700','#fdebdd']];
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function cargar(){if(CAT||pidiendo)return;pidiendo=true;fetch('../data/catalogos/niveles_para_la_fecha.json?t='+Date.now().toString().slice(0,-5)).then(r=>r.ok?r.json():null).then(j=>{CAT=j;pinta()}).catch(()=>{}).finally(()=>{pidiendo=false})}
function fecha(txt){const m=String(txt||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?new Date(+m[3],+m[2]-1,+m[1]):new Date()}
function doy(d){const a=new Date(d.getFullYear(),0,1);return Math.min(365,Math.floor((d-a)/864e5)+1)}
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function clase(v,p){return v<p[0]?0:v<p[1]?1:v<=p[3]?2:v<=p[4]?3:4}
function pinta(){
 if(!CAT)return;
 const tabla=[...document.querySelectorAll('#content table')].find(t=>[...t.querySelectorAll('th')].some(th=>th.textContent.trim()==='Dist. NAMO'));
 if(!tabla||tabla.dataset.paraFecha==='1')return;
 const ths=[...tabla.querySelectorAll('thead th')],iN=ths.findIndex(th=>th.textContent.trim()==='Dist. NAMO');
 if(iN<0)return;
 const nh=document.createElement('th');nh.textContent='Para la fecha';nh.title='Comparación con el nivel que el río suele tener en esta fecha (SIH-CONAGUA)';ths[iN].after(nh);
 for(const tr of tabla.querySelectorAll('tbody tr')){
  const td=[...tr.children],est=td[1]?.textContent.trim(),v=parseFloat((td[2]?.textContent||'').replace(',','.'));
  const c=document.createElement('td');td[iN]?.after(c);
  const e=CAT.estaciones?.[est];if(!e||!Number.isFinite(v)){c.textContent='—';continue}
  const d=fecha(td[td.length-1]?.textContent),p=e.p?.[doy(d)-1];if(!p){c.textContent='—';continue}
  const k=clase(v,p),[t,col,bg]=CL[k];
  const tip='Para el '+d.getDate()+'-'+MES[d.getMonth()]+': normal entre '+p[1].toFixed(2)+' y '+p[3].toFixed(2)+' m (mediana '+p[2].toFixed(2)+' m; 8 de cada 10 años entre '+p[0].toFixed(2)+' y '+p[4].toFixed(2)+' m). SIH-CONAGUA, '+e.periodo.slice(0,4)+'–'+e.periodo.slice(13,17)+'.'+(REG[est]?' Ojo: '+REG[est]+'.':'');
  c.innerHTML='<span class="plf" style="color:'+col+';background:'+bg+'" title="'+esc(tip)+'">'+t+'</span>';
 }
 tabla.dataset.paraFecha='1';
 if(!document.getElementById('notaParaFecha')){const n=document.createElement('p');n.id='notaParaFecha';n.className='muted';n.style.cssText='font-size:.8rem;margin:6px 0 0';
  n.textContent='Para la fecha: compara el nivel con el de los mismos días (±7) de todos los años del SIH-CONAGUA. «Normal» = la mitad central de los años; «alto» o «bajo» = 1 de cada 10 años. No es un aviso: el riesgo se lee con la distancia al NAMO. En Samaria y González depende de la operación de la presa Peñitas.';
  (tabla.closest('.table-wrap')||tabla).after(n)}
}
const st=document.createElement('style');st.textContent='.plf{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.78rem;font-weight:600;white-space:nowrap;cursor:help}';document.head.appendChild(st);
function vigila(){const c=document.getElementById('content');if(!c)return setTimeout(vigila,300);
 new MutationObserver(()=>{if(document.getElementById('pageTitle')?.textContent?.trim()==='Datos hidrometeorológicos'){cargar();setTimeout(pinta,0)}}).observe(c,{childList:true,subtree:true});cargar();setTimeout(pinta,500)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',vigila);else vigila();
})();
