/* ARES · Terminal 05 — sinóptico funcional. No calcula ni consulta el motor.
 * La posición de los equipos y las toberas visibles es esquemática. */
(function () {
  'use strict';
  const C = { hull:'#75c985', detail:'#386c44', wire:'#70b77d',
              text:'#a2e8ad', dim:'#78b987', bg:'#06100a' };
  const outline = [[96,453],[116,427],[183,380],[385,329],[640,287],[704,284],[1113,284],[1281,179],[1470,179],[1512,315],[1551,328],[1554,566],[1512,587],[1470,726],[1281,726],[1113,619],[704,619],[640,613],[385,576],[183,529],[116,480]];

  function path(ctx, points, close=false) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if (close) ctx.closePath();
    ctx.stroke();
  }
  function dibujarARES(ctx,x,y,escala) {
    ctx.save();
    ctx.translate(x,y); ctx.scale(escala,escala); ctx.translate(-96,-179);
    ctx.strokeStyle=C.hull; ctx.lineWidth=2.2/escala; ctx.lineJoin='round';
    path(ctx,outline,true);
    // Dos campanas visibles en la proyección; no define el número real de motores.
    for (const cy of [389,505]) {
      path(ctx,[[1553,cy-26],[1583,cy-26],[1645,cy-47],[1645,cy+47],[1583,cy+26],[1553,cy+26]],true);
      ctx.strokeStyle=C.detail; ctx.lineWidth=1.2/escala;
      path(ctx,[[1583,cy-26],[1583,cy+26]]);
      path(ctx,[[1638,cy-45],[1638,cy+45]]);
      ctx.strokeStyle=C.hull; ctx.lineWidth=2.2/escala;
    }
    ctx.strokeStyle=C.detail; ctx.lineWidth=1.2/escala;
    for (const points of [[[183,380],[183,529]],[[1113,284],[1180,290],[1512,315]],[[1113,619],[1180,614],[1512,587]],[[1180,290],[1180,614]]]) path(ctx,points);
    ctx.restore();
  }

  function label(ctx, text,x,y,size=17,align='left',color=C.text) {
    ctx.font=size+'px monospace'; ctx.textAlign=align; ctx.fillStyle=color;
    ctx.fillText(text,x,y);
  }
  function unit(ctx,x,y,w,h,title,sub,fs=17,subFs=14) {
    ctx.fillStyle=C.bg; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=C.wire; ctx.lineWidth=1.4; ctx.strokeRect(x,y,w,h);
    label(ctx,title,x+w/2,y+h/2-3,fs,'center');
    label(ctx,sub,x+w/2,y+h/2+15,subFs,'center',C.dim);
  }
  function line(ctx,points,dash=[]) {
    ctx.save(); ctx.strokeStyle=C.wire; ctx.lineWidth=1.7; ctx.setLineDash(dash);
    path(ctx,points); ctx.restore();
  }
  // Las flechas base siempre permanecen visibles. Solo el realce de las
  // transferencias medidas se dibuja en una capa pequeña, animada por CSS.
  const flowActive=v=>Number.isFinite(v)&&v>1e-6;
  function arrowShape(ctx,x,y,dx,dy,color,width,length=6,half=4) {
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';
    path(ctx,[[x-dx*length-dy*half,y-dy*length+dx*half],[x,y],[x-dx*length+dy*half,y-dy*length-dx*half]]);
    ctx.restore();
  }
  function arrow(ctx,pulses,x,y,dx,dy,active) {
    arrowShape(ctx,x,y,dx,dy,active?C.wire:C.dim,1.4);
    if(active)pulses.push([x,y,dx,dy]);
  }
  function updateFlowLayer(pulses,id='energyFlowPulse') {
    const layer=document.getElementById(id);
    if(!layer)return;
    const c=layer.getContext('2d');if(!c){layer.hidden=true;return;}
    if(!pulses.length){layer.hidden=true;return;}
    // Recorte mínimo de la región activa; coordenadas del lienzo base 960 × 640.
    const x0=Math.max(0,Math.floor(Math.min(...pulses.map(p=>p[0]))-12));
    const y0=Math.max(0,Math.floor(Math.min(...pulses.map(p=>p[1]))-12));
    const x1=Math.min(960,Math.ceil(Math.max(...pulses.map(p=>p[0]))+12));
    const y1=Math.min(640,Math.ceil(Math.max(...pulses.map(p=>p[1]))+12));
    const w=x1-x0,h=y1-y0;
    if(layer.width!==w)layer.width=w;
    if(layer.height!==h)layer.height=h;
    layer.style.left=(6+88*x0/960)+'%';layer.style.top=(9+72*y0/640)+'%';
    layer.style.width=(88*w/960)+'%';layer.style.height=(72*h/640)+'%';
    c.clearRect(0,0,w,h);
    c.save();c.translate(-x0,-y0);
    for(const [x,y,dx,dy,length=6,half=4] of pulses)
      arrowShape(c,x,y,dx,dy,C.text,2.7,length,half);
    c.restore();
    layer.hidden=false;
  }
  // No hay temporizador JS ni llamadas al motor. La pestaña oculta no anima.
  document.addEventListener('visibilitychange',()=>{
    for(const id of ['energyFlowPulse','reactorFlowPulse'])
      document.getElementById(id)?.classList.toggle('flow-suspended',document.hidden);
  });
  function junction(ctx,x,y) {
    ctx.fillStyle=C.wire; ctx.beginPath(); ctx.arc(x,y,2.4,0,Math.PI*2); ctx.fill();
  }
  // Sólo observaciones reales de la lectura del Worker, agrupadas por ensayo.
  // El índice de inicio distingue dos paradas en una misma misión.
  const tableSize=5;
  function trialSamples(){
    const t=window.AresTelemetria,d=t?.data;
    if(!t?.authorized||t.status!=='LECTURA REMOTA'||d?.nave?.id!==(typeof selectedShip==='string'?selectedShip:d?.nave?.id)||!d?.balance||d.balance.fisica?.estado==='BLOQUEADO')return null;
    const trial=d.balance?.fisica?.transicion_energetica?.ensayo_disponibilidad;
    if(!trial)return null;
    const inicio=d.energia?.estado?.rn300?.parada_ensayo?.inicio_h??d.balance?.state?.rn300?.parada_ensayo?.inicio_h;
    if(!Number.isFinite(inicio))return [];
    return (t.samples||[]).filter(a=>a.ensayo?.inicio===inicio&&Number.isFinite(a.ensayo.t)&&a.ensayo.t>=0).map(a=>a.ensayo).sort((a,b)=>a.t-b.t);
  }
  function trialPageCount(){const rows=trialSamples();return rows===null?0:Math.max(1,Math.ceil(rows.length/tableSize));}
  function drawTrial(ctx,rows){
    const series=[['disp','Disponibilidad',0],['gen','Conversión',1],['pem','PEM',2],['bat','Baterías',3],['demand','Demanda',4],['deficit','Déficit',5]];
    const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:1,useGrouping:false}):'N/D';
    function marker(x,y,i){
      // Símbolos de tamaños distintos para puntos coincidentes. Sin líneas entre datos.
      ctx.beginPath();
      if(i===0){ctx.rect(x-8,y-8,16,16);ctx.stroke();}
      else if(i===1){ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();}
      else if(i===2){ctx.moveTo(x,y-7);ctx.lineTo(x+7,y);ctx.lineTo(x,y+7);ctx.lineTo(x-7,y);ctx.closePath();ctx.stroke();}
      else if(i===3){ctx.moveTo(x-5,y-5);ctx.lineTo(x+5,y+5);ctx.moveTo(x+5,y-5);ctx.lineTo(x-5,y+5);ctx.stroke();}
      else if(i===4){ctx.moveTo(x-10,y);ctx.lineTo(x+10,y);ctx.moveTo(x,y-10);ctx.lineTo(x,y+10);ctx.stroke();}
      else {ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
    }
    const x0=90,y0=335,w=805,h=169;
    const max=Math.max(1,...rows.flatMap(a=>series.map(([k])=>a[k]).filter(v=>Number.isFinite(v)&&v>=0)));
    const maxt=Math.max(1,...rows.map(a=>a.t));
    label(ctx,'TRANSITORIO ELÉCTRICO · MUESTRAS OBSERVADAS',40,125,17);
    label(ctx,'kW',40,148,13,'left',C.dim);
    for(let i=0;i<=4;i++){const y=y0-i*h/4;line(ctx,[[x0,y],[x0+w,y]],[3,4]);label(ctx,fmt(max*i/4),76,y+4,13,'right');}
    ctx.save();ctx.strokeStyle=C.text;ctx.fillStyle=C.text;ctx.lineWidth=1.3;
    for(const a of rows)for(const [k,,i] of series)if(Number.isFinite(a[k])&&a[k]>=0)marker(x0+a.t/maxt*w,y0-a[k]/max*h,i);
    if(!rows.length)label(ctx,'SIN MUESTRAS DEL TRANSITORIO',480,250,18,'center');
    for(let i=0;i<=4;i++)label(ctx,fmt(maxt*i/4)+' s',x0+w*i/4,358,13,i===0?'left':i===4?'right':'center',C.dim);
    for(let i=0;i<series.length;i++){const x=[55,245,395,505,650,795][i];marker(x,380,i);label(ctx,series[i][1],x+15,385,13);}
    ctx.restore();
    const pages=Math.max(1,Math.ceil(rows.length/tableSize)),page=Math.min(pages-1,window.AresNavegacion?.page||0);
    const end=rows.length-page*tableSize, visible=rows.slice(Math.max(0,end-tableSize),end);
    const columns=[58,185,305,425,545,665,785,902];
    label(ctx,'TABLA DE MEDIDAS · POTENCIAS EN kW',40,409,14);
    label(ctx,'PÁG. '+(page+1)+'/'+pages,920,409,14,'right',C.dim);
    ['t (s)','Disp. (%)','Disp. kW','Conversión','PEM','Baterías','Demanda','Déficit'].forEach((v,i)=>label(ctx,v,columns[i],430,14,'center',C.dim));
    for(let i=0;i<visible.length;i++){
      const a=visible[i],y=454+i*24;
      if(i%2===1){ctx.fillStyle='#0b1b10';ctx.fillRect(24,y-17,912,24);}
      [a.t,a.pct,a.disp,a.gen,a.pem,a.bat,a.demand,a.deficit].forEach((v,j)=>label(ctx,fmt(v),columns[j],y,15,'center'));
    }
    label(ctx,'SIN INTERPOLAR · '+rows.length+(rows.length===1?' MUESTRA':' MUESTRAS')+' · MEMORIA LOCAL',40,580,14);
    if(pages>1)label(ctx,window.AresNavegacion?.internal?'FLECHAS: PÁGINAS · ÍNDICE: SALIR':'ÍNDICE: ENTRAR EN TABLA',920,580,13,'right',C.dim);
  }
  // Sustituye únicamente la página TÉRMICO de ARES-00 con la versión 1.0.
  // Los valores provienen del Worker; no se estima ni integra nada en el navegador.
  function drawTermico30(ctx,a) {
    const fmt=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d}):'N/D';
    if(a?.estado!=='ACTIVO'){
      label(ctx,'BALANCE TÉRMICO GLOBAL · DATOS NO DISPONIBLES',40,153,19);
      return;
    }
    const warn='#e7b970',earth=a.entorno_actual==='TIERRA';
    const color=a.aviso?warn:C.text;
    label(ctx,'ENTORNO: '+a.entorno_actual,32,124,19);
    label(ctx,a.estado_termico==='ACUMULANDO'?'CALOR EN ACUMULACIÓN':a.estado_termico==='DISIPANDO_RESERVA'?'RETIRANDO CALOR ACUMULADO':'EQUILIBRADO',928,124,16,'right',color);
    label(ctx,earth?'DISIPACIÓN TERRESTRE EXTERNA · RADIADORES EN REPOSO':
      a.entorno_actual==='MARTE'?'CICLO MARCIANO · ÍNDICE DE DÍA '+fmt(a.indice_dia*100,0)+' %':'DISIPACIÓN EXTERIOR · 8 MÓDULOS',32,153,16,'left',C.dim);
    const columns=[32,428,584,752,928];
    ['CIRCUITO','ENTRADA kW','SALIDA kW','SALDO kW','RESERVA kWh'].forEach((x,i)=>label(ctx,x,columns[i],192,15,i?'right':'left',C.dim));
    ctx.strokeStyle=C.detail;path(ctx,[[24,204],[936,204]]);
    const names=[['alta','ALTA · CONVERSIÓN'],['media','MEDIA · CALOR ÚTIL / PEM'],['baja','BAJA · CARGAS / BATERÍAS']];
    names.forEach(([key,name],i)=>{
      const c=a.circuitos?.[key],y=237+42*i;
      if(i%2===0){ctx.fillStyle=C.bg;ctx.fillRect(24,y-25,912,38);}
      label(ctx,name,32,y,16,'left',c?.estado==='AVISO'?warn:C.text);
      [c?.entrada_kw,c?.evacuacion_kw,c?.saldo_kw,c?.almacen_kWh].forEach((v,j)=>label(ctx,fmt(v,j===3?2:1),columns[j+1],y,18,'right',c?.estado==='AVISO'?warn:C.text));
    });
    ctx.strokeStyle=C.detail;path(ctx,[[24,332],[936,332]]);
    label(ctx,'8 RADIADORES DORSALES',32,357,16);
    label(ctx,earth?'0 / 8 EN SERVICIO':'CAPACIDAD DISP. '+fmt(a.capacidad_disponible_kw)+' kW',928,357,16,'right',C.dim);
    for(let i=0;i<8;i++){
      const r=a.radiadores?.[i], x=32+i*113;
      const active=r?.en_servicio===true;
      ctx.fillStyle=active?C.bg:'#0a100b';ctx.fillRect(x,371,103,63);
      ctx.strokeStyle=active?C.wire:C.detail;ctx.strokeRect(x,371,103,63);
      label(ctx,'RAD '+String(i+1).padStart(2,'0'),x+51.5,392,15,'center',active?C.text:C.dim);
      label(ctx,active?fmt(r.evacuacion_virtual_kw)+' kW':'REPOSO',x+51.5,420,15,'center',active?C.text:C.dim);
    }
    ctx.strokeStyle=C.detail;path(ctx,[[24,453],[936,453]]);
    const totals=[['ENTRADA',fmt(a.entrada_total_kw)+' kW'],['EVACUACIÓN',fmt(a.evacuacion_kw)+' kW'],
      ['CALOR ACUMULADO',fmt(a.almacen_kWh,2)+' kWh'],['CIRCULACIÓN C09',fmt(a.circulacion_virtual?.fraccion*100,0)+' %']];
    totals.forEach(([name,v],i)=>{const x=32+i*228;label(ctx,name,x,477,14,'left',C.dim);label(ctx,v,x,507,22,'left',i===2?color:C.text);});
    label(ctx,'BALANCE: '+(Number.isFinite(a.balance_global_kw?.error_kw)?fmt(a.balance_global_kw.error_kw,6)+' kW':'N/D'),32,548,15);
    label(ctx,'MODELO ENERGÉTICO ARES 1.0 · LECTURA SIN AVANCE',32,579,14,'left',C.dim);
  }
  function render(active=0,mode='page',names=['GENERAL','REACTOR','REDES','CARGAS','BATERÍAS','PEM','TÉRMICO','GRÁFICAS','DIAG.']) {
    const canvas=document.getElementById('energySynoptic');
    window.AresAlarmas?.render();
    if (!canvas || canvas.hidden) {updateFlowLayer([]);return;}
    const ctx=canvas.getContext('2d'); if(!ctx)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const t=window.AresTelemetria, d=t?.data, b=t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===(typeof selectedShip==='string'?selectedShip:d?.nave?.id)&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null, r=b?.reactor_info, state=b?d?.energia?.estado??b.state:null;
    const fmt=(v,unit='kW')=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:1})+' '+unit:'— '+unit;
    const titles=['SINÓPTICO GENERAL','REACTOR / BRAYTON','DISTRIBUCIÓN ELÉCTRICA','CONSUMIDORES','BATERÍAS','PILAS PEM','GESTIÓN TÉRMICA','GRÁFICAS','DIAGNÓSTICO'];
    function nav(){names.forEach((n,i)=>{const x=24+i*101.3;if(i===active){ctx.fillStyle=C.text;ctx.fillRect(x,610,100,26);}label(ctx,n,x+50,628,15,'center',i===active?'#030805':C.text);});}
    label(ctx,'TERMINAL 05 // '+titles[active],24,36,20);
    ctx.strokeStyle=C.detail; ctx.lineWidth=1;
    path(ctx,[[24,52],[936,52]]);
    label(ctx,active===1?(b?.fisica?.transicion_energetica?.ensayo_disponibilidad?'TRANSITORIO ELÉCTRICO':'CICLO BRAYTON CERRADO'):active===2?'DISTRIBUCIÓN A / B / E':active===3?'INVENTARIO DE CARGAS · POTENCIA / '+(b?.disponibilidad?.ventana_s??'—')+' s':active===4?'ALMACENAMIENTO ELÉCTRICO':active===5?'GENERACIÓN ELECTROQUÍMICA':active===6?'RECUPERACIÓN Y DISIPACIÓN':'DISTRIBUCIÓN ELÉCTRICA',24,86,17,'left',C.dim);
    label(ctx,t?.status||'SIN CONEXIÓN',936,86,15,'right',C.dim);
    const pulses=[];
    const mark=(x,y,dx,dy,value)=>{if(b&&flowActive(value))pulses.push([x,y,dx,dy,8,5]);};
    if(mode!=='page'||active!==0){
      if(mode==='menu'){titles.forEach((n,i)=>label(ctx,(i===active?'› ':'  ')+n,60,130+i*48,22));}
      else if(mode==='help'){['ANTERIOR / SIGUIENTE: cambiar pantalla','MENÚ: mostrar u ocultar índice','AYUDA: mostrar u ocultar instrucciones','IDENTIFICADOR DE NAVE: conectar / actualizar','VOLVER: cerrar terminal y detener consultas','Las lecturas no avanzan la simulación.'].forEach((n,i)=>label(ctx,n,40,150+i*48,20));}
      else if(active===1 && window.AresReactor) window.AresReactor.draw(ctx,mark);
      else if(active===2 && window.AresRedes) window.AresRedes.draw(ctx,mark);
      else if(active===3 && window.AresCargas) window.AresCargas.draw(ctx);
      else if(active===4 && window.AresBaterias) window.AresBaterias.draw(ctx,mark);
      else if(active===5 && window.AresPEM) window.AresPEM.draw(ctx,mark);
      else if(active===6 && d?.nave?.id==='ARES-00' && b?.fisica?.termico_global?.acoplamiento?.version==='TER-ACOPLADO-1.0')
        drawTermico30(ctx,b.fisica.termico_global.acoplamiento);
      else if(active===6 && window.AresTermico) window.AresTermico.draw(ctx,mark);
      else if(active===7){
        const samples=(window.AresTelemetria?.samples||[]).filter(a=>[a.h,a.gen,a.demand,a.served].every(Number.isFinite));
        const rows=trialSamples();
        if(rows!==null)drawTrial(ctx,rows);
        else if(!b||!samples.length){label(ctx,'POTENCIA ELÉCTRICA · MUESTRAS DE ESTA SESIÓN',40,130,17);label(ctx,'SIN MUESTRAS DISPONIBLES',480,310,20,'center');}
        else {
          label(ctx,'POTENCIA ELÉCTRICA · MUESTRAS DE ESTA SESIÓN',40,130,17);
          const x0=90,y0=490,w=800,h=300,first=samples[0].h,last=samples.at(-1).h,max=Math.max(1,...samples.flatMap(a=>[a.gen,a.served,a.demand]));
          for(let i=0;i<=4;i++){const y=y0-i*h/4;line(ctx,[[x0,y],[x0+w,y]],[3,4]);label(ctx,fmt(max*i/4),80,y+5,13,'right');}
          // Símbolos concéntricos si coinciden: + demanda, círculo suministro,
          // punto generación. Nunca unir muestras ni inferir intervalos.
          const point=(key,a)=>[x0+(last===first?w/2:(a.h-first)/(last-first)*w),y0-a[key]/max*h];
          ctx.save();ctx.strokeStyle=C.text;ctx.fillStyle=C.text;ctx.lineWidth=1.5;
          for(const a of samples){const [x,y]=point('demand',a);ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}
          for(const a of samples){const [x,y]=point('served',a);ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();}
          for(const a of samples){const [x,y]=point('gen',a);ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
          ctx.restore();
          if(first===last)label(ctx,first.toFixed(2)+' h',x0+w/2,515,14,'center');
          else{label(ctx,first.toFixed(2)+' h',x0,515,14);label(ctx,last.toFixed(2)+' h',890,515,14,'right');}
          label(ctx,'+ Demanda    ○ Suministro    • Generación total',40,550,15);
          label(ctx,'PUNTOS OBSERVADOS · SIN INTERPOLAR · '+samples.length+' muestras',40,580,14);
        }
      } else if(active===8){
        const archive=state?.rn300?.recuperacion_estrategica?.incidencia_previa;
        const incidence=b?(d?.energia?.incidencia_suministro??archive):null;
        const recorded=incidence?.balance;
        const historyText=b?(state?.interrupcion_reloj?.motivo??(d?.energia?.reloj_interrumpido?'INCIDENCIA ACTIVA':archive?'INCIDENCIA PREVIA ARCHIVADA':'SIN REGISTRO')):null;
        const rows=[['Perfil',b?.profile==='R'?'RECUPERACIÓN VIRTUAL':b?.profile],['Estado RN/BR',b?.fisica?.estado??(state?.reactor===true?'ACTIVO':state?.reactor===false?'DETENIDO':null)],['Déficit eléctrico calculado',fmt(b?.deficit)],['Protecciones',b?Object.entries(state?.tripped||{}).filter(x=>x[1]).map(x=>x[0]).join(', ')||'NINGUNA':null],['Circuito auxiliar',b?.fisica?.refrigeracion?.auxiliar],['Incidencia del reloj',historyText],['Déficit en la incidencia',recorded?fmt(recorded.deficit_kw)+(recorded.tipo==='INTERVALO_INTEGRADO'?' · INTERVALO':' · DISPONIBILIDAD'):incidence?'N/D · REGISTRO ANTERIOR':b?'SIN MEDICIÓN REGISTRADA':null]];
        rows.forEach(([k,v],i)=>{label(ctx,k,40,132+i*39,17);label(ctx,v??'N/D',920,132+i*39,16,'right');});
        label(ctx,'POTENCIA SOSTENIBLE: '+(b?.disponibilidad?.ventana_s??'N/D')+' s · LECTURA SIN AVANCE',40,405,14,'left',C.dim);
        const alarms=Array.isArray(d?.energia?.alarmas)&&b?d.energia.alarmas:[];
        if(alarms.length)label(ctx,alarms.map(a=>a.texto).join(' · ').slice(0,98),40,428,14);
        label(ctx,'ÚLTIMOS EVENTOS REGISTRADOS',40,465,16);(b?state?.history||[]:[]).slice(-3).forEach((a,i)=>label(ctx,(a.time?.toFixed(2)??'—')+' h · '+String(a.text).slice(0,100),40,494+i*35,14));
      }
      nav();updateFlowLayer(pulses);return;
    }

    // gen ya reúne BR-90 + ORC-10. No sumar el ORC por segunda vez.
    // Una nave sin ORC publicado conserva el cálculo anterior; una lectura
    // ORC presente pero incompleta no se sustituye por una diferencia inferida.
    const orc=b?.fisica?.ORC10;
    const ensayo=b?.fisica?.transicion_energetica?.ensayo_disponibilidad;
    const numeric=v=>Number.isFinite(v)&&v>=0;
    const brKW=ensayo?ensayo.potencia_kw:b?(numeric(b.fisica?.BR90?.electricidad_kw)?b.fisica.BR90.electricidad_kw:
      (!b.fisica&&!orc&&numeric(b.gen)?b.gen:null)):null;
    const orcKW=b&&orc&&numeric(orc.electricidad_neta_kw)?orc.electricidad_neta_kw:null;
    const splitOK=b&&numeric(b.gen)&&numeric(brKW)&&(!orc||numeric(orcKW))&&
      Math.abs(b.gen-brKW-(orcKW??0))<=1e-6;
    const totalGen=b&&numeric(b.gen)&&numeric(b.fuel)?b.gen+b.fuel:null;
    const orcText=!b?'N/D':orc?(numeric(orcKW)?fmt(orcKW):'N/D'):
      (splitOK?(b.fisica?'INACTIVO':'SIN MODELO'):'N/D');

    // Las lecturas se redondean por separado; indicar si la suma visible difiere.
    const tenth=v=>Math.round(v*10);
    if(splitOK&&numeric(totalGen)&&tenth(brKW)+tenth(orcKW??0)+tenth(b.fuel)!==tenth(totalGen))
      label(ctx,'POTENCIAS REDONDEADAS A 0,1 kW',936,113,13,'right',C.dim);

    label(ctx,'FLECHA INTENSA: TRANSFERENCIA ACTIVA',24,113,13,'left',C.dim);

    // Silueta validada, reducida uniformemente para alojar las toberas.
    dibujarARES(ctx,32,151,.575);

    // Las flechas indican flujo medido, nunca estado inferido por la silueta.
    for (const [y,name,limit,dash] of [[283,'RED A','60 kW',[]],[315,'RED B','60 kW',[]],[347,'RED E','25 kW',[5,4]]]) {
      const key=name.slice(-1),kw=b?.network?.[key],active=flowActive(kw);
      const disconnected=state?.net?.[key]===false||state?.tripped?.[key]===true;
      line(ctx,[[312,y],[558,y]],active?[]:disconnected?[5,4]:dash);
      arrow(ctx,pulses,316,y,-1,0,active);
      label(ctx,name+'  /  '+(b?fmt(kw)+' / '+limit:limit),435,y-6,16,'center',C.text);
    }
    // RN → BR y BR → ORC: transferencias térmicas, no eléctricas.
    const heatBR=ensayo?ensayo.entrada_termica_kw:b?.fisica?b.fisica.RN300?.transferencia_kw:b?.thermal;
    line(ctx,[[766,264],[755,264]],[3,3]);
    arrow(ctx,pulses,756,264,-1,0,flowActive(heatBR));
    line(ctx,[[755,279],[760,279],[760,297],[766,297]],[3,3]);
    arrow(ctx,pulses,765,297,1,0,flowActive(orc?.aporte_externo_kw));

    // Salidas eléctricas independientes BR, ORC y su tramo común.
    line(ctx,[[714,288],[714,309],[660,309]]);
    arrow(ctx,pulses,714,302,0,1,Boolean(splitOK)&&flowActive(brKW));
    line(ctx,[[766,317],[734,317],[734,309],[714,309]]);
    arrow(ctx,pulses,742,317,-1,0,Boolean(splitOK)&&flowActive(orcKW));
    arrow(ctx,pulses,664,309,-1,0,flowActive(b?.gen));
    junction(ctx,714,309);

    // Respaldo: el tramo común invierte la dirección durante la carga.
    // Una batería en reposo conserva su enlace, sin flecha direccional falsa.
    line(ctx,[[714,340],[714,331],[660,331]]);
    line(ctx,[[806,340],[806,331],[714,331]]);
    junction(ctx,714,331);
    const charging=flowActive(b?.charge),discharging=flowActive(b?.discharge);
    if(charging&&!discharging)arrow(ctx,pulses,714,339,0,1,true);
    else if(discharging&&!charging)arrow(ctx,pulses,714,332,0,-1,true);
    arrow(ctx,pulses,806,332,0,-1,flowActive(b?.fuel));
    const backup=b&&[b.fuel,b.charge,b.discharge].every(numeric)?b.fuel+b.discharge-b.charge:null;
    if(flowActive(backup))arrow(ctx,pulses,664,331,-1,0,true);
    else if(Number.isFinite(backup)&&backup < -1e-6)arrow(ctx,pulses,682,331,1,0,true);

    unit(ctx,174,265,138,100,'CARGAS',b?.profile==='R'?'C01–C22':'C01–C21',19);
    unit(ctx,558,265,102,100,'DISTRIB.','A / B / E',17);
    unit(ctx,672,239,83,49,ensayo?'VIRTUAL':'BRAYTON',b?fmt(brKW):'90 kW e',15);
    unit(ctx,766,239,80,49,'RN',b?fmt(b.fisica?.RN300?.aporte_kw??b.thermal):'300 kW t',19);
    unit(ctx,766,290,80,40,'ORC-10',orcText,15,12);
    unit(ctx,672,340,83,40,'BATERÍAS',b?fmt(Array.isArray(state?.banks)&&state.banks.every(Number.isFinite)?state.banks.reduce((a,v)=>a+v,0):null,'kWh'):'SIN DATOS',15);
    unit(ctx,766,340,80,40,'PEM',b?fmt(b.fuel):'2×10 kW',18);

    label(ctx,'400 V CA · 3~ · 50 Hz (A/B)',435,380,15,'center',C.dim);

    // Balance térmico funcional separado: no es el circuito de distribución eléctrica.
    ctx.strokeStyle=C.detail; path(ctx,[[24,477],[936,477]]);
    label(ctx,ensayo?'CONVERSIÓN · DISP. '+fmt(ensayo.disponibilidad_relativa_pct,'%')+' · '+fmt(ensayo.tiempo_s,'s'):'CALOR RESIDUAL DE CONVERSIÓN',24,500,16);
    label(ctx,'RECUPERADO: '+fmt(b?.recovered)+' (máx. 65)',24,527,17);
    label(ctx,'RECHAZO DIRECTO: '+fmt(r?.rechazo_directo_kw),512,527,17);
    ctx.strokeStyle=C.detail; path(ctx,[[24,545],[936,545]]);
    const summary=[[b&&!splitOK?'GEN. TOTAL / REVISAR':'GEN. TOTAL',totalGen],['SUMINISTRO',b?.served],['DEMANDA',b?.demand],['DÉFICIT',b?.deficit]];
    summary.forEach(([name,v],i)=>{const x=24+i*232;label(ctx,name,x,570,15,'left',C.dim);label(ctx,fmt(v),x,598,22);});
    nav();
    updateFlowLayer(pulses);
  }
  window.AresSinoptico={render,dibujarARES,updateFlowLayer,trialPageCount};
})();
