(()=>{
'use strict';
// Apartado "Lluvia pronosticada por cuenca" (29-nov-2026, Gilberto): 
// Sólo lectura de data/modelo_rubio/latest.json (lluvia_acumulada): lluvia media de cada cuenca que usa el modelo,
// pronosticada 96 h (ECMWF IFS / WeatherNext 2 vía Earth Engine) y observada (cortes SIH). No toca el modelo.
const SRC='../data/modelo_rubio/latest.json';
const ID='smn-ens-panel';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const active=()=>document.querySelector('#nav button.active')?.dataset.section||'resumen';
const TZ='America/Mexico_City';
const fecha=v=>{const d=new Date(v);return Number.isFinite(+d)?d.toLocaleString('es-MX',{timeZone:TZ,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'s/d'};
const num=v=>Number.isFinite(Number(v))?Number(v).toFixed(0):'—';
// 1-dic-2026 (Gilberto): misma columna que el modelo (V105/V106k): % de la mediana con color, % del máximo y lectura.
const cargaHtml=r=>{
 if(r.pct_mediana==null)return '<span class="muted">sin referencia histórica en el modelo</span>';
 const p=r.pct_mediana,c=(r.maximo_mm&&r.total_mm>=r.maximo_mm)?'#9b1c1c':p>=100?'#c2410c':p>=50?'#a16207':'#15803d';
 const lec=String(r.lectura||'').split(' · ')[0];
 return '<b style="color:'+c+'">'+num(p)+' % de la mediana</b>'+(r.pct_maximo!=null?' <span class="muted">· '+num(r.pct_maximo)+' % del máximo</span>':'')+(lec?'<br><span style="color:'+c+'">'+esc(lec)+'</span>':'');
};
const chip=mm=>{const v=Number(mm);const [t,b,c]=!(v>=0)?['s/d','#edf0f2','#5e646a']:v>=75?['Muy cargada','#fde2e2','#9a1f1f']:v>=50?['Cargada','#ffe6cc','#9a4a00']:v>=25?['Moderada','#fff4b8','#6f5b00']:v>=5?['Ligera','#e3eeff','#174a7a']:['Escasa','#f5f5f5','#6d7176'];
 return '<span class="rain-intensity" style="background:'+b+';color:'+c+'">'+t+'</span>'};
let data=null,loadedAt=0,busy=false;

// 6-dic-2026 (Gilberto): misma tabla por cuenca y por día que había con el ensamble, ahora con la lluvia pública (ECMWF IFS / WeatherNext 2)
// que exporta el modelo (V111gi, lluvia_diaria). Ya no repite lo observado ni la carga de la cuenca, que están en "Pronóstico del modelo".
const CAT=[[250,'Extraordinarias','#eee6ff','#5b2a86'],[150,'Torrenciales','#fde2e2','#9a1f1f'],[75,'Intensas','#ffe6cc','#9a4a00'],[50,'Muy fuertes','#fff4b8','#6f5b00'],[25,'Fuertes','#e3eeff','#174a7a'],[5,'Chubascos','#edf0f2','#4d5358'],[0.1,'Aisladas','#f5f5f5','#6d7276']];
const chipD=mm=>{const v=Number(mm);if(!(v>=0))return 's/d';const c=CAT.find(x=>v>=x[0]);return c?'<span class="rain-intensity" style="background:'+c[2]+';color:'+c[3]+'">'+c[1]+'</span>':'<span class="muted">Sin lluvia</span>'};
const diaTxt=k=>{const d=new Date(k+'T12:00:00Z');return d.toLocaleDateString('es-MX',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'})};
function html(d){
 const L=d.lluvia_diaria;
 const ageH=(Date.now()-Date.parse(d.calculado_utc))/3600000,vieja=Number.isFinite(ageH)&&ageH>6;
 const dias=(L.dias||[]).filter(k=>(L.rios||[]).some(r=>(r.dias?.[k]?.horas||0)>=6)).slice(0,5); // sin días con menos de 6 h de pronóstico
 const head='<tr><th>Río · cuenca</th>'+dias.map(k=>'<th>'+esc(diaTxt(k))+'<br><small class="muted">08–08 h</small></th>').join('')+'</tr>';
 const rows=(L.rios||[]).filter(r=>r.dias).map(r=>'<tr><td><b>'+esc(r.rio)+'</b></td>'+dias.map(k=>{const v=r.dias[k];if(!v)return '<td>s/d</td>';
   return '<td>'+chipD(v.mm)+'<br><b>'+num(v.mm)+' mm</b>'+(v.horas<24?'<br><small class="muted">'+v.horas+' h del día</small>':'')+'</td>'}).join('')+'</tr>').join('');
 return '<h2>Lluvia pronosticada por cuenca · día por día</h2>'+
  '<div class="maturity-row"><span class="badge '+(vieja?'warn':'ok')+'">Corrida del modelo '+esc(fecha(d.calculado_utc))+'</span>'+(vieja?'<span class="badge warn">Más de 6 h</span>':'')+'</div>'+
  '<p>Lluvia <b>media</b> de cada cuenca que entra al modelo hidrológico, repartida por día hidrológico (08:00 a 08:00), con la escala de 24 h del SMN aplicada al promedio.</p>'+
  '<div class="table-wrap"><table><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></div>'+
  '<div class="section-note">Fuente: pronóstico ECMWF IFS y WeatherNext 2 (Google) vía Earth Engine, procesado por el Modelo Hidrológico AMH-TAB. Promedio por cuenca, no el punto más lluvioso; la categoría oficial de lluvia es la del pronóstico del SMN.</div>';
}

async function render(){
 if(busy||active()!=='pronostico')return;
 const content=document.getElementById('content');if(!content)return;
 const target=[...content.querySelectorAll('section.panel,div.panel')].find(p=>{const t=norm(p.querySelector('h2')?.textContent);return t.includes('smn')&&t.includes('96 h')&&!t.includes('360')&&p.id!==ID});
 if(!target)return;
 const existing=document.getElementById(ID);
 if(existing&&Date.now()-loadedAt<5*60*1000&&existing.previousElementSibling===target)return;
 busy=true;
 try{
  if(!data||Date.now()-loadedAt>=5*60*1000){
   const r=await fetch(SRC+'?v='+Date.now(),{cache:'no-store'});
   data=r.ok?await r.json():null;loadedAt=Date.now();
  }
  if(!data||!Array.isArray(data.lluvia_diaria?.rios)||!data.lluvia_diaria.rios.some(r=>r.dias)){document.getElementById(ID)?.remove();return}
  let panel=document.getElementById(ID);
  if(!panel){panel=document.createElement('section');panel.id=ID;panel.className='panel wide'}
  panel.innerHTML=html(data);
  if(target.nextElementSibling!==panel)target.after(panel);
 }catch(_){/* sin panel si la fuente falla */}
 finally{busy=false}
}

document.addEventListener('DOMContentLoaded',()=>{
 setTimeout(render,1200);
 document.getElementById('nav')?.addEventListener('click',()=>setTimeout(render,900));
 const c=document.getElementById('content')||document.body;
 new MutationObserver(()=>{if(active()==='pronostico'&&!document.getElementById(ID))setTimeout(render,300)}).observe(c,{childList:true,subtree:true});
 // 16-dic-2026: cada 5 min sólo se vuelve a pintar si el pronóstico cambió (antes se repintaba siempre).
 setInterval(async()=>{if(active()!=='pronostico'||!document.getElementById(ID))return;try{const r=await fetch(SRC+'?v='+Date.now(),{cache:'no-store'});const n=r.ok?await r.json():null;if(n&&JSON.stringify(n.lluvia_diaria)!==JSON.stringify(data?.lluvia_diaria)){data=n;loadedAt=Date.now();document.getElementById(ID)?.remove();render()}}catch(_){}} ,5*60*1000);
});
})();
