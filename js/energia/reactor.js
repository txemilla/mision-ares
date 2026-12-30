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
    const orc=physical?.ORC10;
    const transition=physical?.transicion_energetica;
    const valid=v=>Number.isFinite(v)&&v>=0;
    const close=(a,b)=>Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a),Math.abs(b));
    const orcInput=orc?.aporte_externo_kw, orcPower=orc?.electricidad_neta_kw, orcReject=orc?.rechazo_kw;
    // Separar rechazo directo BR de rechazo del ORC; no duplicar energía.
    const brRejectRaw=orc?.rechazo_directo_br_kw??physical?.RN300?.rechazo_br_kw;
    const brReject=valid(brRejectRaw)?brRejectRaw:
      valid(noRecuperado)&&valid(orcReject)&&noRecuperado+1e-7>=orcReject?Math.max(0,noRecuperado-orcReject):null;
    const splitOK=orc&&[residual,recuperado,orcInput,orcPower,orcReject,brReject,noRecuperado,electrica,b?.gen].every(valid)&&
      close(residual,recuperado+orcInput+brReject)&&close(orcInput,orcPower+orcReject)&&
      close(noRecuperado,brReject+orcReject)&&close(b.gen,electrica+orcPower);
    const disconnected=physical?.BR90?.estado==='DETENIDO'&&['ENSAYO_PARADA','ENSAYO_REPOSO','ENSAYO_RECUPERACION'].includes(f?.estado);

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
    const ensayo=transition?.ensayo_disponibilidad;
    const rotor=transition?.rotor_docente;
    const rn=physical?.RN300;
    const rotorText=rotor?'Giro relativo '+fmt(rotor.giro_relativo_pct)+' % · E cinética '+fmt(rotor.energia_cinetica_ue,2)+' UE':'Giro y energía cinética: N/D · ensayo no registrado';
    if(ensayo){
      const pct=v=>Number.isFinite(v)?fmt(v)+' %':'N/D';
      txt('ARES-00 · TRANSITORIO ELÉCTRICO DOCENTE',38,127,18,'left');
      txt(ensayo.estado,920,127,15,'right',C.dim);
      line([[38,145],[920,145]]);
      txt('Tiempo desde parada '+fmt(ensayo.tiempo_s,0)+' s · Ventana '+fmt(ensayo.duracion_s,0)+' s · Referencia '+kw(ensayo.referencia_kw),38,169,15,'left');
      box(38,190,420,145);
      txt('CONVERSIÓN VIRTUAL · DISPONIBILIDAD',248,217,17);
      txt(kw(ensayo.disponibilidad_kw)+' / '+pct(ensayo.disponibilidad_relativa_pct),248,252,25);
      txt('Pérdida de disponibilidad '+pct(ensayo.perdida_disponibilidad_pct),248,282,16);
      txt('Entrega '+kw(ensayo.potencia_kw)+' / '+pct(ensayo.entrega_relativa_pct),248,313,17);
      box(502,190,418,145);
      txt('BALANCE ELÉCTRICO',711,217,17);
      txt('Demanda '+kw(ensayo.demanda_kw),711,252,20);
      txt('Suministro '+kw(ensayo.suministro_kw),711,282,19);
      txt('Déficit '+kw(ensayo.deficit_kw),711,313,19);
      const data=[['APORTE VIRTUAL',ensayo.potencia_kw],['PEM',ensayo.pem_kw],['BATERÍAS',ensayo.baterias_kw]];
      for(let i=0;i<data.length;i++){
        const [name,value]=data[i],x=38+i*301;
        box(x,350,280,65);txt(name,x+140,372,16);txt(kw(value),x+140,400,22);
      }
      box(38,425,882,66);
      txt('ROTOR DOCENTE AISLADO',52,445,16,'left');
      txt(rotor?rotor.estado.replaceAll('_',' '):'N/D',905,445,14,'right',C.dim);
      txt(rotorText,52,473,16,'left');
      if(rotor)txt('Disipada '+fmt(rotor.energia_disipada_ue,2)+' UE',905,473,16,'right');
      txt('Baterías: '+fmt(ensayo.energia_baterias_kWh,2)+' kWh · E banco térmico '+fmt(rn?.energia_termica_total_MJ,2)+' MJ',38,513,15,'left');
      txt('T eq. caliente '+fmt(rn?.T_cal_K)+' K · fría '+fmt(rn?.T_fria_K)+' K · Remanente '+kw(rn?.remanente_kw),38,535,14,'left');
      txt('Auxiliar '+kw(rn?.extraccion_auxiliar_kw)+' · Evac. virtual '+kw(rn?.evacuado_kw)+' · '+(orc?'ORC SUSPENDIDO':'ORC SIN MODELO'),38,557,14,'left',C.dim);
      line([[38,578],[920,578]]);
      txt('UE: UNIDAD FICTICIA · ROTOR SIN ACOPLAMIENTO · GIRO Y GAS FÍSICOS N/D',38,595,13,'left',C.dim);
      ctx.restore();return;
    }
    txt((ship||'ARES')+' · ESTADO RN/BR: '+estado,38,127,18,'left');
    if(disconnected)txt(transition?.acoplamiento_red==='RECUPERACION_AUTORIZADA'?'CONVERSIÓN SIN ENTREGA':'CONVERSIÓN DESCONECTADA',920,127,14,'right',C.dim);
    line([[38,145],[920,145]]);
    if(transition){
      const virtual=Number.isFinite(transition.memoria_conversion_kw)?kw(transition.memoria_conversion_kw):'N/D';
      txt(rotor?'Rotor docente aislado · '+rotorText:'Memoria virtual BR: '+virtual+' · Cap. térmica virtual: '+kw(transition.capacidad_termica_virtual_kw),38,169,14,'left',C.dim);
    }
    // Cadena energética: transferencia térmica indirecta, no conexión eléctrica RN-BR.
    box(38,183,190,104);txt('RN-300',133,212,22);txt('REACTOR NUCLEAR',133,238,15);txt('Máx. '+kw(p?.REACTOR_PT_MAX),133,266,16,'center',C.dim);
    line([[228,235],[398,235]],[6,4]);arrow(398,235,1,0);mark(396,235,1,0,termica);
    txt('TRANSFERENCIA',313,212,14);txt(kw(termica),313,263,20);
    box(398,183,190,104);txt('BR-90',493,212,22);txt('CICLO BRAYTON',493,238,15);txt('η '+porcentaje,493,266,19);
    line([[588,235],[724,235]]);arrow(724,235,1,0);mark(722,235,1,0,electrica);txt('ELECTRICIDAD',656,212,14);
    box(724,183,196,104);
    if(orc){
      txt('GENERACIÓN BR-90',822,204,15);
      txt(kw(electrica),822,229,23);
      txt('Total BR+ORC '+kw(b?.gen),822,252,13);
      txt('Disp. total '+kw(info?.potencia_disponible_kw),822,272,13,'center',C.dim);
    }else{
      txt('GENERACIÓN',822,208,16);txt(kw(electrica),822,238,25);txt('Disp. '+kw(info?.potencia_disponible_kw),822,266,15,'center',C.dim);
    }
    // El calor residual de conversión alimenta la recuperación y el rechazo.
    line([[493,287],[493,327]],[6,4]);arrow(493,327,0,1);mark(493,325,0,1,residual);
    box(365,327,256,80);txt('CALOR RESIDUAL BR-90',493,352,17);txt(kw(residual),493,385,25);
    if(orc){
      // Reparto del calor residual BR, no topología de radiadores.
      const branches=[[173,recuperado],[480,orcInput],[787,brReject]];
      for(const [x,value] of branches){
        line([[493,407],[493,430],[x,430],[x,460]],[6,4]);
        arrow(x,460,0,1);if(splitOK)mark(x,458,0,1,value);
      }
      box(38,460,270,95);
      txt('CALOR ÚTIL DIRECTO',173,484,16);txt(kw(recuperado),173,515,24);
      txt('Límite común '+kw(p?.COGENERACION_MAX),173,541,13,'center',C.dim);
      box(345,460,270,95);
      txt('ORC-10'+(orc.estado==='SUSPENDIDO_PARADA_RECUPERACION'?' · SUSPENDIDO':''),480,478,15);
      txt('Entrada térmica '+kw(orcInput),480,500,14);
      txt('Electricidad neta '+kw(orcPower),480,521,16);
      txt('Calor rechazado '+kw(orcReject),480,541,14,'center',C.dim);
      box(652,460,268,95);
      txt('RECHAZO DIRECTO BR',786,484,16);txt(kw(brReject),786,515,24);
      txt('BR + ORC: '+kw(noRecuperado),786,541,13,'center',C.dim);
      if(!splitOK)txt('BALANCE POR VERIFICAR',920,420,12,'right',C.dim);
      else if(orc.motivo_suspension==='ACOPLAMIENTO_TRANSITORIO_NO_MODELIZADO')
        txt('ORC: TRANSITORIO NO MODELIZADO',920,420,12,'right',C.dim);
    }else{
      line([[493,407],[493,430],[245,430],[245,460]],[6,4]);arrow(245,460,0,1);mark(245,458,0,1,recuperado);
      line([[493,430],[715,430],[715,460]],[6,4]);arrow(715,460,0,1);mark(715,458,0,1,noRecuperado);
      box(75,460,340,95);txt('CALOR ÚTIL PARA LA NAVE',245,486,17);txt(kw(recuperado),245,518,25);txt('Máx. '+kw(p?.COGENERACION_MAX),245,541,14,'center',C.dim);
      box(545,460,340,95);txt('CALOR NO RECUPERADO',715,486,17);txt(kw(noRecuperado),715,518,25);txt('No equivale al calor evacuado',715,541,13,'center',C.dim);
    }
    txt('Auxiliar '+kw(physical?.RN300?.extraccion_auxiliar_kw)+' · Evac. virtual '+kw(physical?.RN300?.evacuado_kw)+' · E banco '+fmt(physical?.RN300?.energia_termica_total_MJ)+' MJ',38,570,14,'left');
    line([[38,578],[920,578]]);
    if(rotor)txt('ROTOR AISLADO · UE FICTICIA · SIN INFERIR GIRO NI GAS FÍSICOS',38,595,13,'left',C.dim);
    else if(disconnected)txt('GIRO Y DINÁMICA DEL GAS: NO MODELIZADOS · RECHAZO GLOBAL POR VALIDAR',38,595,13,'left',C.dim);
    else txt('CONVERSIÓN NOMINAL: '+kw(p?.REACTOR_PE_MAX)+' e  /  η '+(Number.isFinite(p?.REACTOR_RENDIMIENTO)?fmt(100*p.REACTOR_RENDIMIENTO,2)+' %':'— %')+'  ·  RECHAZO GLOBAL POR VALIDAR',38,595,13,'left',C.dim);
    ctx.restore();
  }
  window.AresReactor={draw};
})();
