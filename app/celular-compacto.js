// 30-nov-2026 · celular: el aviso "Portal en construcción" se acorta a una línea (el texto completo queda al tocarlo) y el recuadro
// explicativo de cada sección se abre/cierra tocándolo.
(()=>{'use strict';
function aviso(){const a=document.querySelector('.aviso-construccion');if(!a||a.dataset.cc)return;a.dataset.cc='1';
 const html=a.innerHTML;a.innerHTML='<span class="ac-corto"><b>Portal en construcción.</b> Apoyo técnico; no sustituye avisos oficiales. <u>Más</u></span><span class="ac-largo">'+html+'</span>';
 a.addEventListener('click',()=>{if(innerWidth>760)return;const l=a.querySelector('.ac-largo'),c=a.querySelector('.ac-corto');const ver=l.style.display!=='inline';l.style.display=ver?'inline':'none';c.style.display=ver?'none':'inline'})}
const st=document.createElement('style');st.textContent='@media(min-width:761px){.aviso-construccion .ac-corto{display:none}.aviso-construccion .ac-largo{display:inline!important}}';document.head.appendChild(st);
document.addEventListener('click',e=>{const c=e.target.closest('.ui-context');if(c&&innerWidth<=760)c.classList.toggle('abierto')});
setInterval(aviso,1000);
})();
