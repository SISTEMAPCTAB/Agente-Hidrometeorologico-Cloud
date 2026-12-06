// "Acerca del modelo" (Gilberto, 6-dic-2026) y nota al pie en todos los apartados: iniciativa ciudadana, no oficial.
(()=>{
'use strict';
window.ACERCA_MODELO_HTML='<section class="panel wide"><h2>Modelo Hidrológico AMH-TAB</h2>'+
'<p>El Modelo Hidrológico AMH-TAB constituye una iniciativa ciudadana de carácter científico y tecnológico, orientada al conocimiento del ciclo hidrológico, al análisis de la dinámica de las cuencas hidrográficas y a la generación de pronósticos sobre el comportamiento de los sistemas fluviales. Integra el monitoreo hidrometeorológico, la modelación regional y la percepción remota, con apoyo de herramientas de inteligencia artificial, sobre la base de principios físicos e hidrológicos y de las características geográficas, topográficas e hidráulicas de la región.</p>'+
'<p>El modelo opera mediante procesos automatizados de recolección, integración, procesamiento y análisis de información proveniente de fuentes hidrometeorológicas nacionales e internacionales, estaciones de monitoreo, productos satelitales y modelos de pronóstico meteorológico. Esta información se actualiza periódicamente de manera automática, conforme a la disponibilidad de las fuentes, y se complementa con registros de eventos pasados que sirven como referencia para la calibración, evaluación y mejora de las simulaciones.</p>'+
'<p>Su capacidad de modelación permite analizar las interacciones entre la precipitación, los escurrimientos, los niveles fluviales y la propagación de avenidas, identificar tendencias y generar escenarios sobre la posible evolución de las condiciones hidrológicas, tanto en periodos de lluvias y crecientes como de estiaje.</p>'+
'<p>La plataforma busca contribuir a la investigación científica, la gestión integral de los recursos hídricos, la comprensión de los fenómenos hidrometeorológicos extremos, la planeación territorial, la prevención de riesgos y el fortalecimiento de los sistemas de alerta temprana.</p>'+
'<p>Como iniciativa ciudadana, promueve la democratización del conocimiento, el acceso público a la información especializada y la colaboración entre investigadores, instituciones académicas, especialistas, autoridades y sociedad en general.</p>'+
'<div class="section-note"><b>El Modelo Hidrológico AMH-TAB no sustituye ni pretende suplir las atribuciones, responsabilidades o funciones de las autoridades competentes.</b> Sus análisis, estimaciones y pronósticos tienen un carácter informativo, científico y complementario, por lo que no constituyen avisos, alertas ni pronósticos oficiales.</div>'+
'<p>Su vocación es contribuir, desde la participación ciudadana, la ciencia y la innovación tecnológica, a una mejor comprensión del comportamiento del agua y a la generación de conocimiento que favorezca el desarrollo sostenible, la conservación del medio ambiente y el bienestar de la sociedad.</p></section>';
const NOTA='nota-acerca-modelo';
function pie(){
 const c=document.getElementById('content');if(!c||document.getElementById(NOTA))return;
 const p=document.createElement('p');p.id=NOTA;p.className='muted';p.style.cssText='margin:18px 4px 6px;font-size:.85em;text-align:center';
 p.innerHTML='Iniciativa ciudadana con fines informativos y científicos; no sustituye los avisos ni pronósticos oficiales. <a href="#" id="'+NOTA+'-a">Acerca del modelo</a>';
 c.appendChild(p);
 p.querySelector('a').addEventListener('click',e=>{e.preventDefault();document.querySelector('#nav button[data-section="acerca"]')?.click()});
}
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('content');if(!c)return;pie();new MutationObserver(()=>pie()).observe(c,{childList:true})});
})();
