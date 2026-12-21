/* Orden y encabezado de la portada para el público (29-nov-2026, Gilberto).
 * 1) Títulos de grupo en el menú: Ahora · Pronóstico · Ríos por cuenca · Lluvia y estaciones · Más información (el orden está en SECTIONS de app.js).
 * 2) Las tres tarjetas técnicas (Gmail, cada 30 min) se cambian por una línea "Datos actualizados"; se quedan sólo en el modelo con contraseña. */
(()=>{'use strict';
// 20-dic-2026 (Gilberto): sin grupo «Lluvia y estaciones» (Lluvia observada va en «Ahora»); los ríos empiezan en Coatzacoalcos–Tonalá.
const GRUPOS={mapa:'Ahora',modelo:'Pronóstico',tonala:'Ríos por cuenca',guia:'Más información'};
function grupos(){const nav=document.getElementById('nav');if(!nav||nav.querySelector('.nav-grupo'))return!!nav?.querySelector('.nav-grupo');
 let ok=false;for(const [id,t] of Object.entries(GRUPOS)){const b=nav.querySelector('button[data-section="'+id+'"]');if(!b)continue;const h=document.createElement('div');h.className='nav-grupo';h.textContent=t;b.before(h);ok=true}return ok}
function linea(){const strip=document.getElementById('statusStrip');if(!strip)return;const cards=strip.querySelectorAll('.status-card');
 const niv=cards[0]?.querySelector('b')?.textContent?.trim(),wl=cards[1]?.querySelector('b')?.textContent?.trim();
 let el=document.getElementById('lineaDatos');if(!el){el=document.createElement('div');el.id='lineaDatos';el.className='linea-datos';strip.after(el)}
 const txt='Datos actualizados: <b>niveles '+(niv&&niv!=='s/d'?niv:'s/d')+'</b> (CONAGUA, se actualizan de 6:00 a 18:00) · <b>lluvia y temperatura '+(wl&&wl!=='s/d'?wl:'s/d')+'</b> (estaciones automáticas, cada 30 min)';
 if(el._t!==txt){el.innerHTML=txt;el._t=txt}}
const st=document.createElement('style');st.textContent='#statusStrip{display:none!important}.linea-datos{margin:8px 18px 0;padding:7px 12px;border-radius:10px;background:#f4f7fb;color:#3b4a5e;font-size:.86rem;line-height:1.35}.linea-datos b{color:#173a66}.nav-grupo{margin:14px 12px 4px;font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.6);font-weight:700}.nav-grupo:first-child{margin-top:4px}';
document.head.appendChild(st);
const t=setInterval(()=>{if(grupos())clearInterval(t)},300);
setInterval(linea,3000);document.addEventListener('DOMContentLoaded',()=>setTimeout(linea,1500));
})();
