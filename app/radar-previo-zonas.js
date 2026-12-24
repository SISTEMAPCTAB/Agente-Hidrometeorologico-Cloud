/* 23-dic-2026 (Gilberto: «poner en el mapa de zonas susceptibles el agua previa al evento y que antes de un evento mayor se actualice con las imágenes
 * más recientes»). Capa «Agua antes del evento (radar)» del Modelo Hidrológico AMH-TAB (V111kt): agua observada por Copernicus Sentinel-1 en la pasada más
 * reciente en las zonas de regulación del río Pichucalco a Los Bitzales (abierta y bajo vegetación). Llenado = agua entre la mínima de 2026 (0 %) y la
 * máxima de nov-2020 (100 %). Se revisa cada 6 h; el satélite pasa cada 2-3 días (dos órbitas). Desde el 23-dic (Gilberto): primera columna y prendida al cargar; se puede apagar. */
(()=>{'use strict';
 let D=null,capa=null,on=true;   // 23-dic-2026 (Gilberto): prendida desde que carga la página; se puede apagar
 const fec=s=>{try{return new Date(s+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'short'})}catch(e){return s}};
 const col=p=>p==null?'#7a8a99':p>=60?'#b91c1c':p>=40?'#ea580c':p>=20?'#ca8a04':'#2b6cb0';
 async function datos(){try{const r=await fetch('../data/modelo_rubio/llenado_radar.json?v='+Date.now(),{cache:'no-store'});D=r.ok?await r.json():null}catch(e){D=null}return D}
 function pintar(){const M=window.ZONAS_MAP;if(!M||!window.L)return;if(capa){M.removeLayer(capa);capa=null}if(!on||!D)return;
  capa=L.imageOverlay(D.png,D.limites,{opacity:.8,interactive:false}).addTo(M)}
 function resumen(){if(!D)return'';const z=(D.zonas||[]).filter(x=>x.zona_km2>=8&&x.llenado_pct!=null).sort((a,b)=>b.llenado_pct-a.llenado_pct).slice(0,7);
  return z.map(x=>{const d=x.llenado_anterior_pct==null?'':x.llenado_pct-x.llenado_anterior_pct;
   const fl=d===''?'':d>=3?' ↑':d<=-3?' ↓':' =';
   return '<div><b style="color:'+col(x.llenado_pct)+'">'+x.llenado_pct+' %</b>'+fl+' '+x.nombre+'</div>'}).join('')}
 async function columna(){const cols=document.querySelector('#zonasRef .zon-cols');if(!cols||document.getElementById('radarPrevCol'))return;   // 24-dic: se revisa la columna (se crea antes de la descarga); antes salía dos veces
  const d=document.createElement('div');d.id='radarPrevCol';cols.insertBefore(d,cols.firstChild);   // primera columna
  if(!D)await datos();if(!D){d.remove();return}
  d.innerHTML='<b>Agua antes del evento</b> <span class="muted">· radar '+fec(D.imagen)+'</span>'+
   '<label><input type="checkbox" id="chkRadarPrev"'+(on?' checked':'')+'> <i style="background:#e8384f"></i>Agua observada en la última pasada del satélite</label>'+
   '<div style="font-size:.85em;margin:2px 0 0 22px"><div class="muted">Llenado de cada zona (0 % = mínima de 2026, 100 % = noviembre de 2020); flecha = cambio desde la pasada anterior de la misma órbita'+(D.anterior?' ('+fec(D.anterior)+')':'')+':</div>'+resumen()+
   '<div id="radarPrevLey" style="display:'+(on?'':'none')+';margin-top:3px"><i style="display:inline-block;width:12px;height:12px;background:#e8384f;vertical-align:-1px"></i> agua nueva &nbsp; <i style="display:inline-block;width:12px;height:12px;background:#1f4e9c;vertical-align:-1px"></i> agua permanente</div>'+
   '<div class="muted">Copernicus Sentinel-1 (ESA): ve el agua abierta y la que está bajo la vegetación. Se actualiza sola con cada pasada nueva (cada 2-3 días); no es tiempo real.</div></div>';
  d.querySelector('#chkRadarPrev').addEventListener('change',e=>{on=e.target.checked;document.getElementById('radarPrevLey').style.display=on?'':'none';pintar()});
  pintar()}
 setInterval(()=>{try{if(window.ZONAS_MAP&&document.getElementById('zonasRef'))columna()}catch(e){}},1500);
 setInterval(async()=>{await datos();if(on)pintar()},3*3600e3);
 window.addEventListener('zonas-root',()=>{capa=null});
})();
