/* ARES · Terminal 05 · balance de generación RN-300 / BR-90.
 * Solo lectura. La vista termodinámica detallada queda reservada
 * para js/reactor/terminal06.js. Sin nuevas peticiones ni cálculos del motor. */
(function(){
  'use strict';
  const C={text:'#a2e8ad',dim:'#78b987',wire:'#70b77d',bg:'#06100a'};
  function draw(ctx,mark=()=>{}){
    const t=window.AresTelemetria,d=t?.data;
    const ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
    const online=Boolean(t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship);
    const balance=online?d.balance:null;
    const f=balance?.fisica;
    const blocked=f?.estado==='BLOQUEADO';
    const b=blocked?null:balance;
    const physical=blocked?null:f;
    const p=online?d.parametros:null;
    const info=b?.reactor_info;
    const estados={ENSAYO_NORMAL:'NORMAL',ENSAYO_PARADA:'PARADA',ENSAYO_REPOSO:'REPOSO',
      ENSAYO_RECUPERACION:'RECUPERACIÓN',BLOQUEADO:'BLOQUEADO'};
    const reactor=b?.state?.reactor??(online?d.energia?.estado?.reactor:null);
    const estado=estados[f?.estado]??(!online?'SIN LECTURA':
      reactor===true?'ACTIVO':reactor===false?'DETENIDO':'NO DISPONIBLE');
    const fmt=(v,n=1)=>Number.isFinite(v)?v.toLocaleString('es-ES',{
      useGrouping:false,minimumFractionDigits:n,maximumFractionDigits:n}):'—';
    const kw=v=>fmt(v)+' kW';
    const eta=physical?.BR90?.rendimiento??info?.rendimiento_electrico;
    const porcentaje=Number.isFinite(eta)?fmt(100*eta,2)+' %':'— %';
    // El balance es de conversión: rechazo directo no es evacuación real global.
    const termica=physical?.RN300?.transferencia_kw??b?.thermal;
    const electrica=physical?.BR90?.electricidad_kw??b?.gen;
    const residual=physical?.BR90?.residual_kw??b?.waste;
    const recuperado=physical?.RN300?.calor_util_kw??b?.recovered;
    const noRecuperado=physical?.RN300?.rechazo_directo_kw??info?.rechazo_directo_kw;
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    function txt(s,x,y,size=17,align='center',color=C.text){
      ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
    }
    function line(points,dash=[]){
      ctx.save();ctx.strokeStyle=C.wire;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
    }
    function arrow(x,y,dx,dy){line([[x-dx*8-dy*5,y-dy*8+dx*5],[x,y],[x-dx*8+dy*5,y-dy*8-dx*5]]);}
    function box(x,y,w,h){
      ctx.fillStyle=C.bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=C.wire;ctx.lineWidth=1.4;ctx.strokeRect(x,y,w,h);
    }
    txt((ship||'ARES')+' · ESTADO RN/BR: '+estado,38,127,18,'left');
    line([[38,145],[920,145]]);
    // Cadena energética: transferencia térmica indirecta, no conexión eléctrica RN-BR.
    box(38,183,190,104);txt('RN-300',133,212,22);txt('REACTOR NUCLEAR',133,238,15);txt('Máx. '+kw(p?.REACTOR_PT_MAX),133,266,16,'center',C.dim);
    line([[228,235],[398,235]],[6,4]);arrow(398,235,1,0);mark(396,235,1,0,termica);
    txt('TRANSFERENCIA',313,212,14);txt(kw(termica),313,263,20);
    box(398,183,190,104);txt('BR-90',493,212,22);txt('CICLO BRAYTON',493,238,15);txt('η '+porcentaje,493,266,19);
    line([[588,235],[724,235]]);arrow(724,235,1,0);mark(722,235,1,0,electrica);txt('ELECTRICIDAD',656,212,14);
    box(724,183,196,104);txt('GENERACIÓN',822,208,16);txt(kw(electrica),822,238,25);txt('Disp. '+kw(info?.potencia_disponible_kw),822,266,15,'center',C.dim);
    // El calor residual de conversión alimenta la recuperación y el rechazo.
    line([[493,287],[493,327]],[6,4]);arrow(493,327,0,1);mark(493,325,0,1,residual);
    box(365,327,256,80);txt('CALOR RESIDUAL BR-90',493,352,17);txt(kw(residual),493,385,25);
    line([[493,407],[493,430],[245,430],[245,460]],[6,4]);arrow(245,460,0,1);mark(245,458,0,1,recuperado);
    line([[493,430],[715,430],[715,460]],[6,4]);arrow(715,460,0,1);mark(715,458,0,1,noRecuperado);
    box(75,460,340,95);txt('CALOR ÚTIL PARA LA NAVE',245,486,17);txt(kw(recuperado),245,518,25);txt('Máx. '+kw(p?.COGENERACION_MAX),245,541,14,'center',C.dim);
    box(545,460,340,95);txt('CALOR NO RECUPERADO',715,486,17);txt(kw(noRecuperado),715,518,25);txt('No equivale al calor evacuado',715,541,13,'center',C.dim);
    txt('Auxiliar '+kw(physical?.RN300?.extraccion_auxiliar_kw)+' · Evac. virtual '+kw(physical?.RN300?.evacuado_kw)+' · E banco '+fmt(physical?.RN300?.energia_termica_total_MJ)+' MJ',38,570,14,'left');
    line([[38,578],[920,578]]);
    txt('CONVERSIÓN NOMINAL: '+kw(p?.REACTOR_PE_MAX)+' e  /  η '+(Number.isFinite(p?.REACTOR_RENDIMIENTO)?fmt(100*p.REACTOR_RENDIMIENTO,2)+' %':'— %')+'  ·  RECHAZO GLOBAL POR VALIDAR',38,595,13,'left',C.dim);
    ctx.restore();
  }
  window.AresReactor={draw};
})();
