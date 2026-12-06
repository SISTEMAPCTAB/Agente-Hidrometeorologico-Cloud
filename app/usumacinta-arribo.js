// Arribo estimado del pico de Boca del Cerro a las localidades ribereñas del bajo Usumacinta (Gilberto, 6-dic-2026).
// Sólo en crecientes: cuando el Modelo Hidrológico AMH-TAB pronostica un pico en Boca del Cerro (campo "pico" distinto de "sin ascenso").
// No da nivel ni gasto aguas abajo: sólo el día aproximado de llegada. Datos: data/usumacinta_arribo/localidades.json (V111gl).
(()=>{
'use strict';
const ID='usum-arribo',NOTA='usum-arribo-nota';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const active=()=>document.querySelector('#nav button.active')?.dataset.section||'';
let M=null,L=null,t0=0;
async function cargar(){if(M&&L&&Date.now()-t0<5*60000)return;t0=Date.now();
 try{M=await (await fetch('../data/modelo_rubio/latest.json?v='+Date.now(),{cache:'no-store'})).json()}catch(e){M=null}
 try{L=L||await (await fetch('../data/usumacinta_arribo/localidades.json?v=20261206',{cache:'no-store'})).json()}catch(e){L=null}}
function pico(){
 const e=(M?.estaciones||[]).find(x=>/boca del cerro/i.test(x.estacion));const p=String(e?.pico||'');if(!e||!p||/sin ascenso/i.test(p))return null;
 const m=p.match(/([\d.]+)\s*m.*?(\d{1,2})\/(\d{1,2}),\s*(\d{1,2}):(\d{2})/);if(!m)return null;
 const c=new Date(M.calculado_utc),y=c.getUTCFullYear();let t=new Date(Date.UTC(y,+m[3]-1,+m[2],+m[4]+6,+m[5]));if(t-c<-200*864e5)t=new Date(Date.UTC(y+1,+m[3]-1,+m[2],+m[4]+6,+m[5]));
 return {nivel:+m[1],t,txt:p};
}
const dia=d=>d.toLocaleDateString('es-MX',{timeZone:'America/Mexico_City',weekday:'short',day:'numeric',month:'short'});
function rango(t,dd,rama){const a=new Date(t.getTime()+Math.max(0,dd-0.5)*864e5),b=new Date(t.getTime()+(dd+(rama==='Palizada'?2:0.5))*864e5);
 const A=dia(a),B=dia(b);return A===B?A:A+' a '+B}
function panelHTML(P){
 const locs=(L?.localidades||[]);const cab=locs.filter(x=>/0001$/.test(x.cvegeo));const otras=locs.filter(x=>!/0001$/.test(x.cvegeo));
 const fila=x=>'<tr><td><b>'+esc(x.nombre)+'</b></td><td>'+esc(x.municipio)+'</td><td>'+(x.pob?Number(x.pob).toLocaleString('es-MX'):'—')+'</td><td>'+esc(rango(P.t,x.arribo_dias,x.rama))+'<br><small class="muted">~'+String(x.arribo_dias).replace('.',',')+' días después de Boca del Cerro</small></td></tr>';
 const tabla=a=>'<div class="table-wrap"><table><thead><tr><th>Localidad</th><th>Municipio</th><th>Población 2020</th><th>Llegada estimada del pico</th></tr></thead><tbody>'+a.map(fila).join('')+'</tbody></table></div>';
 return '<h2>Usumacinta · llegada estimada del pico a las localidades ribereñas</h2>'+
  '<p>El Modelo Hidrológico AMH-TAB pronostica un pico en <b>Boca del Cerro</b>: <b>'+esc(P.txt)+'</b>. Abajo, el día aproximado en que ese pico llegaría a cada localidad a la orilla del río. <b>No es un pronóstico de nivel</b>: aguas abajo de Boca del Cerro el río pierde agua hacia la planicie y el Palizada, y no hay escalas con datos diarios para calcular cuánto subiría en cada lugar.</p>'+
  '<h3 style="margin:10px 0 6px">Cabeceras municipales</h3>'+tabla(cab)+
  '<details style="margin-top:8px"><summary><b>Otras localidades ribereñas ('+otras.length+')</b></summary>'+tabla(otras)+'</details>'+
  '<div class="section-note">Tiempos de traslado: Boca del Cerro → Palizada medido con los niveles del SIH-CONAGUA 2002-2026 (los cambios llegan en ~3 días; los picos, de 2 a 9 días); tramos intermedios (E. Zapata ~1 día, Jonuta ~2, Tres Brazos ~3, Frontera ~3.5) estimados con el modelo de Google y coherentes con lo medido. Localidades: INEGI, Censo 2020, a ≤ 1.5 km del cauce (HydroRIVERS, WWF). En años con la planicie llenándose el pico puede tardar más. Sólo se muestra en crecientes.</div>';
}
async function render(){
 await cargar();const P=pico();
 // asterisco en "Pronóstico del modelo"
 if(active()==='modelo'){
  const tds=[...document.querySelectorAll('#content td')].filter(td=>/boca del cerro/i.test(td.textContent)&&!td.querySelector('.usum-ast'));
  for(const td of tds){if(!P)continue;const a=document.createElement('a');a.href='#';a.className='usum-ast';a.title='Llegada estimada del pico río abajo';a.textContent=' *';a.style.cssText='color:#b45309;font-weight:700;text-decoration:none';
   a.addEventListener('click',e=>{e.preventDefault();document.querySelector('#nav button[data-section="usumacinta"]')?.click()});td.appendChild(a);
   const tb=td.closest('table');if(tb&&!document.getElementById(NOTA)){const n=document.createElement('p');n.id=NOTA;n.className='muted';n.style.fontSize='.88em';n.innerHTML='<b style="color:#b45309">*</b> Creciente en el Usumacinta: <a href="#" id="'+NOTA+'-a">llegada estimada del pico a las localidades ribereñas</a> (apartado Usumacinta).';
    (tb.closest('.table-wrap')||tb).after(n);n.querySelector('a').addEventListener('click',e=>{e.preventDefault();document.querySelector('#nav button[data-section="usumacinta"]')?.click()})}}
 }
 if(active()!=='usumacinta'){return}
 const old=document.getElementById(ID);
 if(!P){old?.remove();return}
 const c=document.getElementById('content');if(!c)return;
 let p=old;if(!p){p=document.createElement('section');p.id=ID;p.className='panel wide'}
 p.innerHTML=panelHTML(P);
 const ref=[...c.querySelectorAll('section.panel,div.panel')].find(x=>/usumacinta/.test(norm(x.querySelector('h2')?.textContent))&&x.id!==ID);
 if(ref){if(ref.nextElementSibling!==p)ref.after(p)}else if(!p.parentNode)c.prepend(p);
}
document.addEventListener('DOMContentLoaded',()=>{setTimeout(render,1500);document.getElementById('nav')?.addEventListener('click',()=>{setTimeout(render,1200);setTimeout(render,3000)});
 const c=document.getElementById('content');if(c)new MutationObserver(()=>{clearTimeout(window.__uaT);window.__uaT=setTimeout(render,400)}).observe(c,{childList:true})});
})();
