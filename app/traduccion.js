/* 6-dic-2026 (Gilberto): ayuda para leer la portada en inglés con el traductor del navegador.
   1) Los nombres de estaciones, ríos y lugares se marcan translate="no" para que no se traduzcan ("Boca del Cerro" no es "Mouth of the Hill").
   2) Aviso corto "English" con instrucciones. No cambia datos ni cálculos. */
(function(){
 const N=['Boca del Cerro','Salto de Agua','Pueblo Nuevo','San Joaquín','El Muelle','El Porvenir','Porvenir','San Pedro','San José del Carmen','Agua Dulce',
  'El Tigre','El Macayo','La Majahua','La Pigua','Los Zapotes','Los Bitzales','Tres Brazos','Tres Bocas','Peñitas','Malpaso','Angostura','Gaviotas','González',
  'Samaria','Carrizal','Mezcalapa','Grijalva','Usumacinta','Tulijá','Puxcatán','Macuspana','Tapijulapa','Oxolotán','Teapa','Puyacatengo','Pichucalco',
  'Viejo Mezcalapa','La Sierra','Río de la Sierra','Tacotalpa','Amatán','Chilapa','Lacantún','La Pasión','Chixoy','Palizada','Candelaria','Tonalá','Chontalpa',
  'Platanar','Villahermosa','Tenosique','Balancán','Emiliano Zapata','Jonuta','Centla','Frontera','Huimanguillo','Cárdenas','Jalapa','Nacajuca','Reforma',
  'Chiltepec','Sabanilla','El Censo','Pantanos de Centla','Modelo Hidrológico AMH-TAB','AMH-TAB','NAMO','NAME'];
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const R=new RegExp('(^|[^\\p{L}])('+N.sort((a,b)=>b.length-a.length).map(esc).join('|')+')(?![\\p{L}])','gu');
 const SKIP=/^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|svg|SVG)$/;
 function marcar(raiz){
  const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentNode;if(!p||SKIP.test(p.nodeName)||p.closest&&(p.closest('[translate="no"]')||p.closest('svg')))return NodeFilter.FILTER_REJECT;R.lastIndex=0;return R.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  const L=[];while(w.nextNode())L.push(w.currentNode);
  for(const n of L){const t=n.nodeValue,f=document.createDocumentFragment();let i=0;R.lastIndex=0;let m;
   while((m=R.exec(t))){const a=m.index+m[1].length;if(a>i)f.appendChild(document.createTextNode(t.slice(i,a)));const s=document.createElement('span');s.setAttribute('translate','no');s.textContent=m[2];f.appendChild(s);i=a+m[2].length}
   if(i<t.length)f.appendChild(document.createTextNode(t.slice(i)));n.parentNode.replaceChild(f,n)}
 }
 let pend=false;const cola=()=>{if(pend)return;pend=true;setTimeout(()=>{pend=false;try{marcar(document.body)}catch(e){}},400)};
 new MutationObserver(cola).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
 function aviso(){if(document.getElementById('avisoIngles'))return;const pie=document.querySelector('.sidebar-foot')||document.body;const d=document.createElement('div');d.id='avisoIngles';d.setAttribute('translate','no');
  d.style.cssText='font-size:.82em;margin-top:6px;opacity:.9';d.innerHTML='<details><summary style="cursor:pointer">English 🌐</summary><div style="margin-top:4px;line-height:1.4">Use your browser\'s <b>Translate</b> option:<br>• Chrome/Edge: right-click → “Translate to English”<br>• Android Chrome: menu ⋮ → Translate<br>• Safari (iPhone/Mac): “aA” or address-bar menu → Translate<br>Station and river names stay in Spanish. Experimental forecast, not an official warning.</div></details>';pie.appendChild(d)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{aviso();cola()});else{aviso();cola()}
})();
