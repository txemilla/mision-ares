'use strict';
// Datos de demostración, no estados de una nave ni parámetros aprobados.
const energyMenus = [
 ['Estado general', [['Generación eléctrica','30 kW'],['Demanda simultánea','25 kW'],['Margen antes de pérdidas','5 kW'],['Modo operativo','Sin simulación']], 'Valores ilustrativos de la documentación v0.2.'],
 ['Generación', [['Fuente principal','Reactor de fisión'],['Potencia térmica','100 kW'],['Rendimiento','30 %'],['Potencia eléctrica','30 kW'],['Calor de conversión','70 kW']], 'Potencias y rendimiento provisionales.'],
 ['Distribución', [['Red A','Principal redundante'],['Red B','Principal redundante'],['Red E','Emergencia'],['Límites y rutas','Pendientes']], 'Sin conmutación operativa en esta versión.'],
 ['Consumidores', [['Generación de oxígeno','3 kW'],['Eliminación de CO₂','2 kW'],['Ventilación','1 kW'],['Reciclaje de agua','2 kW'],['Refrigeración del reactor','2 kW'],['Control térmico','2 kW'],['MAIA y ordenadores','2 kW'],['Navegación','1 kW'],['Comunicaciones','2 kW'],['Iluminación','1 kW'],['Laboratorio','3 kW'],['Cocina','2 kW'],['Auxiliares','2 kW'],['Total','25 kW']], 'Inventario provisional. No representa consumos medidos.'],
 ['Baterías', [['Capacidad','Pendiente'],['Estado de carga','Sin datos'],['Potencia máxima','Pendiente']], 'Respaldo inmediato y recargable.'],
 ['Pilas de combustible', [['Reactivos','H₂ y O₂'],['Depósitos','Independientes'],['Potencia nominal','Pendiente'],['Reservas','Pendientes']], 'Respaldo prolongado.'],
 ['Histórico', [['Telemetría','Sin registros']], 'Disponible cuando se conecte el motor de simulación.'],
 ['Incidencias', [['Registro de alarmas','Sin simulación']], 'No se han activado incidencias.']
];
function showEnergyMenu(index){
 const [name,rows,note]=energyMenus[index];
 const panel=document.getElementById('energyPanel');
 const title=document.createElement('h3');title.textContent=name;
 const table=document.createElement('table');table.setAttribute('aria-label',name);
 for(const [label,value] of rows){const tr=table.insertRow();const th=document.createElement('th');th.scope='row';th.style.textAlign='left';th.style.fontWeight='normal';th.textContent=label;tr.append(th);const td=tr.insertCell();td.textContent=value;if(/Pendiente|Sin datos|Sin simulación/.test(value))td.className='pending';}
 const p=document.createElement('p');p.textContent=note;panel.replaceChildren(title,table,p);
 [...document.getElementById('energyNav').children].forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
}
function openEnergy(){const nav=document.getElementById('energyNav');if(!nav.children.length){energyMenus.forEach(([name],i)=>{const b=document.createElement('button');b.type='button';b.className='action';b.textContent=String(i+1).padStart(2,'0')+' · '+name;b.addEventListener('click',()=>showEnergyMenu(i));nav.append(b);});}showEnergyMenu(0);document.getElementById('energyTerminal').showModal();}
