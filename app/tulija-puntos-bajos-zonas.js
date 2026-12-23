/* 22-dic-2026 (Gilberto: «lo de puntos bajos que quedó en el situacional era más para el mapa de Zonas susceptibles»): capa «Puntos bajos del río
 * Tulijá» (V111kj del Modelo Hidrológico AMH-TAB) en el mapa de Zonas susceptibles; se quitó del Mapa situacional.
 * Tramos de 200 m entre Salto de Agua y Tepetitán coloreados por el gasto con el que se desbordan, según el levantamiento topográfico y el HEC-RAS
 * en condiciones naturales de INED, Especialista en Soluciones Hidráulicas (M. A. Eloy Aróstico Galán), sep-2023. Apagada por omisión. */
(()=>{'use strict';
 const CL=[[1900,'#d7191c','Primero','~13.5 m'],[2100,'#f28c00','Después','~14.0 m'],[2500,'#f2c500','Creciente grande','~14.6 m'],[1e9,'#7a8a99','Más de 2,500 m³/s','']];
 const clase=q=>CL.find(c=>q<=c[0]);
 let GEO=null,capa=null;
 async function pintar(on){const M=window.ZONAS_MAP;if(!M||!window.L)return;if(capa){M.removeLayer(capa);capa=null}if(!on)return;
  if(!GEO){try{GEO=await fetch('datos/referencias/tulija-capacidad.geojson?v=1').then(r=>r.ok?r.json():null)}catch(e){}}if(!GEO)return;
  capa=L.geoJSON(GEO,{style:f=>({color:clase(f.properties.q_desborde_m3s)[1],weight:7,opacity:.95,lineCap:'butt'}),
   onEachFeature:(f,l)=>{const p=f.properties,c=clase(p.q_desborde_m3s);
    l.bindTooltip('<b>Río Tulijá · km '+p.km+'</b><br>Se desborda (margen '+p.margen+') con ~'+p.q_desborde_m3s.toLocaleString('es-MX')+' m³/s'+
     (c[3]?' · Salto de Agua '+c[3]:'')+(p.nota?'<br><i>'+p.nota+'</i>':'')+'<br><small>Levantamiento y HEC-RAS 2023: INED (M. A. Eloy Aróstico Galán)</small>',{sticky:true})}}).addTo(M)}
 function columna(){const cols=document.querySelector('#zonasRef .zon-cols');if(!cols||document.getElementById('chkTulijaZon'))return;
  const d=document.createElement('div');
  d.innerHTML='<b>Río Tulijá</b> <span class="muted">· INED, 2023</span><label><input type="checkbox" id="chkTulijaZon"> <i style="background:#d7191c"></i>Puntos bajos (dónde se sale primero del cauce)</label>'+
   '<div id="tulZonLey" style="display:none;font-size:.85em;margin:2px 0 0 22px">'+CL.map(x=>'<div><i style="display:inline-block;width:16px;height:5px;background:'+x[1]+';margin-right:5px;vertical-align:middle"></i>'+x[2]+(x[3]?' · Salto de Agua '+x[3]:'')+'</div>').join('')+
   '<div class="muted">Entre Salto de Agua y Tepetitán; nivel en la escala de Salto de Agua.</div></div>';
  cols.appendChild(d);
  d.querySelector('#chkTulijaZon').addEventListener('change',e=>{document.getElementById('tulZonLey').style.display=e.target.checked?'':'none';pintar(e.target.checked)})}
 setInterval(()=>{try{if(window.ZONAS_MAP&&document.getElementById('zonasRef'))columna()}catch(e){}},1500);
 window.addEventListener('zonas-root',()=>{capa=null});
})();
