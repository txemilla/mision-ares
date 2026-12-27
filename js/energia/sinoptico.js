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
  function unit(ctx,x,y,w,h,title,sub,fs=17) {
    ctx.fillStyle=C.bg; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=C.wire; ctx.lineWidth=1.4; ctx.strokeRect(x,y,w,h);
    label(ctx,title,x+w/2,y+h/2-3,fs,'center');
    label(ctx,sub,x+w/2,y+h/2+15,14,'center',C.dim);
  }
  function line(ctx,points,dash=[]) {
    ctx.save(); ctx.strokeStyle=C.wire; ctx.lineWidth=1.7; ctx.setLineDash(dash);
    path(ctx,points); ctx.restore();
  }
  function arrow(ctx,x,y,dir) {
    line(ctx,[[x+dir*6,y-4],[x,y],[x+dir*6,y+4]]);
  }
  function junction(ctx,x,y) {
    ctx.fillStyle=C.wire; ctx.beginPath(); ctx.arc(x,y,2.4,0,Math.PI*2); ctx.fill();
  }
  function render(active=0,mode='page',names=['GENERAL','REACTOR','REDES','CARGAS','BATERÍAS','PEM','TÉRMICO','GRÁFICAS','DIAG.']) {
    const canvas=document.getElementById('energySynoptic');
    if (!canvas || canvas.hidden) return;
    const ctx=canvas.getContext('2d'); if(!ctx)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const t=window.AresTelemetria, d=t?.data, b=d?.balance, r=b?.reactor_info, state=b?.state||d?.energia?.estado;
    const fmt=(v,unit='kW')=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:1})+' '+unit:'— '+unit;
    const titles=['SINÓPTICO GENERAL','REACTOR / BRAYTON','DISTRIBUCIÓN ELÉCTRICA','CONSUMIDORES','BATERÍAS','PILAS PEM','GESTIÓN TÉRMICA','GRÁFICAS','DIAGNÓSTICO'];
    function nav(){names.forEach((n,i)=>{const x=24+i*101.3;if(i===active){ctx.fillStyle=C.text;ctx.fillRect(x,610,100,26);}label(ctx,n,x+50,628,15,'center',i===active?'#030805':C.text);});}
    label(ctx,'TERMINAL 05 // '+titles[active],24,36,20);
    ctx.strokeStyle=C.detail; ctx.lineWidth=1;
    path(ctx,[[24,52],[936,52]]);
    label(ctx,active===1?'CICLO BRAYTON CERRADO':active===2?'DISTRIBUCIÓN A / B / E':active===3?'INVENTARIO DE CARGAS':active===4?'ALMACENAMIENTO ELÉCTRICO':active===5?'GENERACIÓN ELECTROQUÍMICA':active===6?'RECUPERACIÓN Y DISIPACIÓN':'DISTRIBUCIÓN ELÉCTRICA',24,86,17,'left',C.dim);
    label(ctx,t?.status||'SIN CONEXIÓN',936,86,15,'right',C.dim);
    if(mode!=='page'||active!==0){
      if(mode==='menu'){titles.forEach((n,i)=>label(ctx,(i===active?'› ':'  ')+n,60,130+i*48,22));}
      else if(mode==='help'){['ANTERIOR / SIGUIENTE: cambiar pantalla','MENÚ: mostrar u ocultar índice','AYUDA: mostrar u ocultar instrucciones','IDENTIFICADOR DE NAVE: conectar / actualizar','VOLVER: cerrar terminal y detener consultas','Las lecturas no avanzan la simulación.'].forEach((n,i)=>label(ctx,n,40,150+i*48,20));}
      else if(active===1 && window.AresReactor) window.AresReactor.draw(ctx);
      else if(active===2 && window.AresRedes) window.AresRedes.draw(ctx);
      else if(active===3 && window.AresCargas) window.AresCargas.draw(ctx);
      else if(active===4 && window.AresBaterias) window.AresBaterias.draw(ctx);
      else if(active===5 && window.AresPEM) window.AresPEM.draw(ctx);
      else if(active===6 && window.AresTermico) window.AresTermico.draw(ctx);
      else label(ctx,'PANTALLA PENDIENTE DE DESARROLLO',480,310,22,'center',C.dim);
      nav();return;
    }

    // Silueta validada, reducida uniformemente para alojar las toberas.
    dibujarARES(ctx,32,151,.575);

    // Conexiones funcionales (sin asignar rutas físicas ni indicar actividad).
    // Las tres redes son alternativas de alimentación de las cargas.
    for (const [y,name,limit,dash] of [[283,'RED A','60 kW',[]],[315,'RED B','60 kW',[]],[347,'RED E','25 kW',[5,4]]]) {
      line(ctx,[[312,y],[558,y]],dash);
      arrow(ctx,312,y,1);
      label(ctx,name+'  /  '+(b?fmt(b.network?.[name.slice(-1)])+' / '+limit:limit),435,y-6,16,'center',C.text);
    }
    // RN → Brayton: transferencia térmica indirecta, no conexión eléctrica.
    line(ctx,[[766,264],[755,264]],[3,3]); arrow(ctx,755,264,1);
    // Generación eléctrica y respaldo hacia el bloque de distribución.
    line(ctx,[[714,288],[714,309],[660,309]]); arrow(ctx,660,309,1);
    line(ctx,[[714,340],[714,331],[660,331]]); arrow(ctx,660,331,1);
    line(ctx,[[714,340],[710,334]]); line(ctx,[[714,340],[718,334]]);
    line(ctx,[[806,340],[806,331],[714,331]]); junction(ctx,714,331);

    unit(ctx,174,265,138,100,'CARGAS','C01–C21',19);
    unit(ctx,558,265,102,100,'DISTRIB.','A / B / E',17);
    unit(ctx,672,239,83,49,'BRAYTON',b?fmt(b.gen):'90 kW e',15);
    unit(ctx,766,239,80,49,'RN',b?fmt(b.thermal):'300 kW t',19);
    unit(ctx,672,340,83,40,'BATERÍAS',b?fmt(Array.isArray(state?.banks)&&state.banks.every(Number.isFinite)?state.banks.reduce((a,v)=>a+v,0):null,'kWh'):'2×60 kWh',15);
    unit(ctx,766,340,80,40,'PEM',b?fmt(b.fuel):'2×10 kW',18);

    label(ctx,'400 V CA · 3~ · 50 Hz (A/B)',435,380,15,'center',C.dim);

    // Balance térmico funcional separado: no es el circuito de distribución eléctrica.
    ctx.strokeStyle=C.detail; path(ctx,[[24,477],[936,477]]);
    label(ctx,'CALOR RESIDUAL DE CONVERSIÓN',24,500,16);
    label(ctx,'RECUPERADO: '+fmt(b?.recovered)+' (máx. 65)',24,527,17);
    label(ctx,'RECHAZO DIRECTO: '+fmt(r?.rechazo_directo_kw),512,527,17);
    ctx.strokeStyle=C.detail; path(ctx,[[24,545],[936,545]]);
    label(ctx,'GENERACIÓN',24,570,15,'left',C.dim);
    label(ctx,'DEMANDA',344,570,15,'left',C.dim);
    label(ctx,'DÉFICIT',664,570,15,'left',C.dim);
    label(ctx,fmt(b?.gen),24,598,22);
    label(ctx,fmt(b?.demand),344,598,22);
    label(ctx,fmt(b?.deficit),664,598,22);
    nav();
  }
  window.AresSinoptico={render,dibujarARES};
})();
