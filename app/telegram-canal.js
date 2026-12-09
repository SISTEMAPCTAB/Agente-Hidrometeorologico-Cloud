/* 9-dic-2026 (Gilberto): dar a conocer el canal de alertas de Telegram desde el portal.
   - Aviso bajo la franja de estado (se puede cerrar; recuerda el cierre en este navegador).
   - Liga fija al final del menú lateral. */
(function(){
 const URL_CANAL='https://t.me/+Q0RxPQyRQ0BjNzEx';
 const CLAVE='aviso_telegram_cerrado_v1';
 const css=document.createElement('style');css.textContent=`
 .tg-aviso{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 14px;border:1px solid #b9d7ea;border-radius:12px;background:#eef7fc;color:#173a66;font-size:14px;line-height:1.35}
 .tg-aviso b{color:#0b4aa8}.tg-aviso .tg-txt{flex:1 1 260px}.tg-aviso small{display:block;color:#5e646a;font-size:12px;margin-top:2px}
 .tg-btn{display:inline-block;padding:7px 14px;border-radius:9px;background:#229ED9;color:#fff!important;font-weight:700;text-decoration:none;white-space:nowrap}
 .tg-x{background:none;border:0;font-size:18px;line-height:1;color:#5e646a;cursor:pointer;padding:2px 6px}
 .tg-menu{display:block;margin:14px 12px 4px;padding:9px 12px;border-radius:10px;background:#229ED9;color:#fff!important;font-weight:600;text-decoration:none;text-align:center;font-size:14px}`;
 document.head.appendChild(css);
 function aviso(){
  let cerrado=false;try{cerrado=localStorage.getItem(CLAVE)==='1'}catch(e){}
  if(cerrado||document.querySelector('.tg-aviso'))return;
  const ref=document.getElementById('statusStrip')||document.getElementById('content');if(!ref)return;
  const d=document.createElement('div');d.className='tg-aviso';d.setAttribute('translate','no');
  d.innerHTML=`<span style="font-size:20px">📲</span><span class="tg-txt"><b>Alertas en Telegram:</b> lluvia intensa, ríos cerca del NAMO o subiendo rápido y oleaje como el del Frente Frío No. 2, con el mapa de isoyetas y niveles cada mañana.<small>Información de apoyo del Modelo Hidrológico AMH-TAB; no sustituye los avisos oficiales de CONAGUA, SMN ni Protección Civil (IPCET).</small></span><a class="tg-btn" href="${URL_CANAL}" target="_blank" rel="noopener">Unirse al canal</a><button class="tg-x" type="button" aria-label="Cerrar aviso">×</button>`;
  d.querySelector('.tg-x').onclick=()=>{d.remove();try{localStorage.setItem(CLAVE,'1')}catch(e){}};
  ref.insertAdjacentElement(ref.id==='statusStrip'?'afterend':'beforebegin',d);
 }
 function menu(){
  const s=document.getElementById('sidebar');if(!s||s.querySelector('.tg-menu'))return;
  const a=document.createElement('a');a.className='tg-menu';a.href=URL_CANAL;a.target='_blank';a.rel='noopener';a.textContent='📲 Alertas en Telegram';
  (document.getElementById('nav')||s).insertAdjacentElement('afterend',a);
 }
 function poner(){aviso();menu()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
})();
