/* ARES · Terminal 06 (módulo reservado) · RN-300 / BR-90 · telemetría de solo lectura.
 * ARES-00: datos calculados por Worker v0.4.13. ARES-01: esquema previo.
 * No modifica el motor, no consulta D1 ni simula sensores. */
(function(){
  'use strict';
  const C={text:'#a2e8ad',dim:'#78b987',gas:'#83d993',primary:'#78b987',shaft:'#568461',heat:'#80ba89',bg:'#06100a',border:'#70b77d'};
  function lectura(){
    const t=window.AresTelemetria, d=t?.data;
    // selectedShip es la selección de nave de index.html, no el rótulo del WebP.
    const nave=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
    const docente=nave==='ARES-00';
    const remoto=docente&&t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id==='ARES-00';
    const f=remoto?d.balance?.fisica:null;
    return {docente,remoto,f,r:f?.RN300,b:f?.BR90,p:remoto?d.parametros:null};
  }
  function fmt(v,dec=1){
    return typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('es-ES',{
      useGrouping:false,minimumFractionDigits:dec,maximumFractionDigits:dec
    }):'—';
  }
  function draw(ctx,mark=()=>{}){
    const {docente,remoto,f,r,b,p}=lectura();
    // Realce visual exclusivamente de magnitudes existentes, nunca del
    // esquema conceptual ni de una lectura no autorizada o bloqueada.
    const live=remoto&&f?.estado!=='BLOQUEADO';
    const pulse=(x,y,dx,dy,value)=>{if(live)mark(x,y,dx,dy,value);};
    const gas=b?.estado==='DETENIDO'?null:b?.caudal_masico_kg_s;
    const gasPulse=(x,y,dx,dy)=>pulse(x,y,dx,dy,gas);
    const kw=v=>fmt(v)+' kW';
    const eta=v=>fmt(Number.isFinite(v)?100*v:undefined,2)+' %';
    const estado={ENSAYO_NORMAL:'NORMAL',ENSAYO_PARADA:'PARADA',ENSAYO_REPOSO:'REPOSO',
      ENSAYO_RECUPERACION:'RECUPERACIÓN',BLOQUEADO:'BLOQUEADO'}[f?.estado]||
      (remoto?'MODELO NO DISPONIBLE':'SIN LECTURA');
    ctx.save();
    ctx.lineJoin='round';ctx.lineCap='round';
    function txt(s,x,y,size=16,align='center',color=C.text){
      ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
    }
    function route(points,color=C.gas,dash=[],width=2){
      ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
    }
    function arrow(x,y,dx,dy,color=C.gas){
      const size=7,side=4;
      route([[x-dx*size-dy*side,y-dy*size+dx*side],[x,y],[x-dx*size+dy*side,y-dy*size-dx*side]],color,[],1.8);
    }
    function box(x,y,w,h,lines,size=16){
      ctx.fillStyle=C.bg;ctx.fillRect(x,y,w,h);
      ctx.strokeStyle=C.border;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);
      lines.forEach((s,i)=>txt(s,x+w/2,y+h/2+(i-(lines.length-1)/2)*19+5,size));
    }

    // Durante la parada, el sinóptico muestra la ruta térmica realmente
    // calculada. No dibujar flechas de gas Brayton ni confundir potencias
    // nulas con ausencia de energía almacenada.
    if(docente&&remoto&&b?.estado==='DETENIDO'&&
       ['ENSAYO_PARADA','ENSAYO_REPOSO','ENSAYO_RECUPERACION'].includes(f?.estado)){
      const aux=f.refrigeracion, trans=f.transicion_energetica;
      const activeAux=aux?.auxiliar==='ACTIVA';
      const qAux=r?.extraccion_auxiliar_kw, qOut=r?.evacuado_kw;
      const old=r?.reserva_modelo==='HEREDADA_SIN_RECARGA';
      const mj=v=>fmt(v,2)+' MJ';
      txt('RN-300 · '+estado+(f?.ensayo_largo?.estado_frio_virtual?' · FRÍO VIRTUAL':''),28,105,19,'left');
      txt(trans?.acoplamiento_red==='RECUPERACION_AUTORIZADA'?'BR-90 · CONVERSIÓN SIN ENTREGA':'BR-90 · CONVERSIÓN DESCONECTADA',932,105,15,'right',C.dim);
      txt('Energía referida a '+fmt(r?.referencia_energia_K,1)+' K · coordenadas térmicas equivalentes',28,128,14,'left',C.dim);

      box(28,153,250,146,[
        'RN-300 · NODO CALIENTE',
        'T eq. '+fmt(r?.T_cal_K)+' K',
        'E nodo '+mj(r?.energia_termica_caliente_MJ),
        'Aporte '+kw(r?.aporte_kw),
        'Remanente '+fmt(r?.remanente_kw,3)+' kW'
      ],15);
      box(355,153,250,146,[
        'CIRCUITO AUXILIAR',
        aux?.auxiliar?.replaceAll('_',' ')||'—',
        'Q aux '+kw(qAux),
        'C08 '+kw(aux?.C08_kw),
        'C09 '+kw(aux?.C09_kw)
      ],15);
      box(680,153,250,146,[
        'NODO FRÍO EQ.',
        'T eq. '+fmt(r?.T_fria_K)+' K',
        'E nodo '+mj(r?.energia_termica_fria_MJ),
        'Entrada aux '+kw(qAux)
      ],15);
      const flowing=Number.isFinite(qAux)&&qAux>1e-9;
      const flowColor=flowing?C.text:C.dim;
      route([[278,226],[355,226]],flowColor,flowing?[]:[4,4],2.2);
      route([[605,226],[680,226]],flowColor,flowing?[]:[4,4],2.2);
      if(flowing){arrow(354,226,1,0,flowColor);arrow(679,226,1,0,flowColor);pulse(351,226,1,0,qAux);pulse(676,226,1,0,qAux);}
      txt(flowing?(activeAux?'CALOR':'PASIVO'):'SIN FLUJO',316,215,11);
      txt(flowing?'CALOR':'SIN FLUJO',642,215,11);

      box(28,337,577,100,[]);
      if(trans){
        const memoria=Number.isFinite(trans.memoria_conversion_kw)?kw(trans.memoria_conversion_kw):'N/D';
        txt('BR-90 · ESTADO DE CONVERSIÓN VIRTUAL',44,355,15,'left',C.dim);
        txt('Entrega red '+kw(trans.entrega_red_kw)+' · Memoria BR '+memoria,44,375,14,'left');
        txt('Cap. térmica '+kw(trans.capacidad_termica_virtual_kw)+' · Caudal modelo '+fmt(b.caudal_masico_kg_s,3)+' kg/s',44,394,13,'left');
        const prior=b.gas?.referencia_anterior;
        if(prior){
          txt('Última referencia con circulación (no lectura actual):',44,410,12,'left',C.dim);
          txt('T '+fmt(prior.T_min_K,0)+'–'+fmt(prior.T_max_K,0)+' K · p '+fmt(prior.p_min_kPa,0)+'–'+fmt(prior.p_max_kPa,0)+' kPa',44,426,12,'left',C.dim);
        }else{
          txt('Temperatura, presión y densidad actuales: N/D',44,410,12,'left',C.dim);
          txt(trans.origen_memoria==='NO_REGISTRADA'?'Parada anterior: memoria no registrada; no se reconstruye.':'Sin referencia previa de circulación registrada.',44,426,12,'left',C.dim);
        }
      }else{
        txt('BR-90 · CONVERSIÓN FUERA DE SERVICIO',44,360,16,'left',C.dim);
        txt('P eléctrica '+kw(b.electricidad_kw)+' · caudal del modelo '+fmt(b.caudal_masico_kg_s,3)+' kg/s',44,382,13,'left');
        const prior=b.gas?.referencia_anterior;
        if(prior){
          txt('Última referencia con circulación (no lectura actual):',44,402,12,'left',C.dim);
          txt('T '+fmt(prior.T_min_K,0)+'–'+fmt(prior.T_max_K,0)+' K · p '+fmt(prior.p_min_kPa,0)+'–'+fmt(prior.p_max_kPa,0)+' kPa',44,423,13,'left',C.dim);
        }else{
          txt('Temperatura, presión y densidad actuales: N/D',44,402,14,'left',C.dim);
          txt('No se dispone de una referencia anterior registrada.',44,423,13,'left',C.dim);
        }
      }

      const rejectFlow=Number.isFinite(qOut)&&qOut>1e-9;
      route([[805,299],[805,337]],rejectFlow?C.text:C.dim,rejectFlow?[]:[4,4],2.2);
      if(rejectFlow){arrow(805,336,0,1,C.text);pulse(805,333,0,1,qOut);}
      box(680,337,250,100,['EVACUACIÓN VIRTUAL',kw(qOut),'RECHAZO GLOBAL N/D'],15);

      txt('BALANCE TÉRMICO DEL BANCO VIRTUAL',28,466,17,'left');
      txt('E nodos '+mj(r?.energia_termica_nodos_MJ)+' + reserva '+mj(r?.reserva_MJ)+' = '+mj(r?.energia_termica_total_MJ),28,491,15,'left');
      txt('Saldo total '+kw(r?.saldo_termico_total_kw)+' · Aporte al nodo caliente '+kw(r?.potencia_al_nodo_caliente_kw),28,513,15,'left');
      txt('Tiempo desde parada '+fmt(r?.segundos_desde_parada,0)+' s · Error balance '+fmt(r?.error_balance_intervalo_kJ,4)+' kJ',28,535,14,'left',C.dim);
      if(old){
         ctx.fillStyle=C.text;ctx.fillRect(24,541,912,21);
         txt('RESERVA HEREDADA · NO SE RECONSTRUYE CALOR RESIDUAL PREVIO',28,557,14,'left',C.bg);
       }else txt('RESERVA VIRTUAL · liberación desde la energía almacenada',28,557,14,'left',C.dim);
      txt(trans?'Memoria BR = estado del regulador; no es energía ni giro medido.':'Giro mecánico y dinámica del gas durante la parada: no modelizados.',28,577,13,'left',C.dim);
      route([[24,582],[936,582]],C.dim,[],.7);
      txt('MODELO EDUCATIVO · T EQ. NO ES T DEL NÚCLEO · SIN DIMENSIONAR RADIADORES',24,600,13,'left',C.dim);
      ctx.restore();
      return;
    }

    // Primario: circuito independiente; el fluido no cruza al gas Brayton.
    if(docente){
      txt('RN-300 · '+estado+(f?.ensayo_largo?.estado_frio_virtual?' · FRÍO VIRTUAL':f?.estado==='ENSAYO_RECUPERACION'&&f?.ensayo_largo?.arranque_frio?' · ARRANQUE FRÍO':''),28,105,16,'left');
      txt('T eq. caliente '+fmt(r?.T_cal_K)+' K  /  fría '+fmt(r?.T_fria_K)+' K',28,126,15,'left');
      txt('E nodos '+fmt(r?.energia_termica_nodos_MJ)+' MJ · Reserva '+fmt(r?.reserva_MJ,3)+' MJ',28,145,14,'left');
      txt('CIRCUITO PRIMARIO',123,186,15);
    }else txt('CIRCUITO PRIMARIO',187,155,16);
    route([[168,225],[240,225]],C.primary,[7,4]);arrow(234,225,1,0,C.primary);
    route([[240,275],[168,275]],C.primary,[7,4]);arrow(173,275,-1,0,C.primary);
    box(38,203,130,104,docente?['RN-300','APORTE',kw(r?.aporte_kw)]:['REACTOR','NUCLEAR'],docente?16:19);
    ctx.strokeStyle=C.primary;ctx.lineWidth=1.5;ctx.fillStyle=C.bg;
    ctx.beginPath();ctx.arc(203,275,11,0,Math.PI*2);ctx.fill();ctx.stroke();
    route([[209,269],[198,275],[209,281]],C.primary,[],1.5);
    txt('CIRCULACIÓN',203,324,13);
    txt('DEL PRIMARIO',203,340,13);

    // Intercambiador de aporte: dos pasos separados por una pared térmica.
    box(240,203,105,104,[]);
    route([[240,225],[267,225],[267,275],[240,275]],C.primary,[7,4]);
    arrow(267,259,0,1,C.primary);
    route([[345,275],[318,275],[318,225],[345,225]]);
    arrow(318,241,0,-1);gasPulse(318,241,0,-1);
    route([[292,210],[292,300]],C.dim,[2,4],1);
    route([[274,250],[310,250]],C.heat,[2,4],1.2);arrow(310,250,1,0,C.heat);pulse(310,250,1,0,r?.transferencia_kw);
    txt('INTERCAMBIADOR',292,178,15);
    txt('TÉRMICO',292,195,14);
    if(docente){
      txt('TRANSFERENCIA',360,310,13,'left',C.dim);
      txt(kw(r?.transferencia_kw),360,328,16,'left');
    }

    // Gas de trabajo Brayton: aporte → turbina → lado caliente del recuperador.
    route([[345,225],[420,225],[420,174],[500,174]]);arrow(488,174,1,0);gasPulse(488,174,1,0);
    route([[600,174],[750,174],[750,280]]);arrow(750,272,0,1);gasPulse(750,272,0,1);
    txt('GAS CALIENTE',427,160,14);
    txt('ESCAPE DE TURBINA',675,160,14);

    // Alternador y eje común conceptual: el tramo interrumpido en el cruce
    // con el conducto NO representa una unión con el gas.
    route([[550,130],[550,148]],C.shaft,[4,3],2);
    route([[550,200],[550,233]],C.shaft,[4,3],2);
    route([[550,247],[550,423]],C.shaft,[4,3],2);
    txt('EJE MECÁNICO',562,385,13,'left',C.dim);
    box(500,148,100,52,docente?['TURBINA',kw(b?.turbina_kw)]:['TURBINA'],docente?14:17);
    box(500,93,100,37,['ALTERNADOR'],13);
    route([[600,111],[895,111]],C.text,[8,3,2,3],1.6);arrow(895,111,1,0,C.text);pulse(895,111,1,0,b?.electricidad_kw);
    txt(docente?'SALIDA ELÉCTRICA '+kw(b?.electricidad_kw):'SALIDA ELÉCTRICA',745,101,14);
    if(docente){
      txt('η '+eta(b?.rendimiento),745,131,15);
      txt('Caudal '+fmt(b?.caudal_masico_kg_s,3)+' kg/s',745,146,14);
    }

    // Recuperador interno en contracorriente: el gas de escape cede calor
    // al gas comprimido sin mezclarse con él.
    route([[680,280],[680,240],[440,240],[440,275],[345,275]]);
    arrow(456,240,-1,0);gasPulse(456,240,-1,0);arrow(355,275,-1,0);gasPulse(355,275,-1,0);
    box(642,280,158,90,[]);
    route([[680,370],[680,280]]);arrow(680,290,0,-1);gasPulse(680,290,0,-1);
    route([[750,280],[750,370]]);arrow(750,360,0,1);gasPulse(750,360,0,1);
    route([[715,286],[715,364]],C.dim,[2,4],1);
    route([[742,325],[688,325]],C.heat,[2,4],1.2);arrow(688,325,-1,0,C.heat);pulse(688,325,-1,0,b?.recuperador_interno_kw);
    txt('RECUPERADOR',810,316,15,'left');
    txt('INTERNO',810,334,14,'left');
    if(docente)txt(kw(b?.recuperador_interno_kw),810,354,15,'left');
    txt('GAS PRECALENTADO',635,226,14,'center',C.dim);

    // Tras el recuperador se extrae calor útil y se enfría el gas restante.
    route([[750,370],[750,410]]);arrow(750,408,0,1);gasPulse(750,408,0,1);
    box(690,410,125,50,['RECUPERACIÓN','CALOR'],14);
    route([[750,460],[750,485]]);arrow(750,479,0,1);gasPulse(750,479,0,1);
    box(690,485,125,50,['ENFRIADOR'],16);
    route([[815,435],[845,435]],C.heat,[2,4],1.5);arrow(845,435,1,0,C.heat);pulse(845,435,1,0,r?.calor_util_kw);
    txt('CALOR ÚTIL',892,430,14);txt('NAVE',892,448,14);
    if(docente)txt(kw(r?.calor_util_kw),892,466,15);
    route([[815,510],[845,510]],C.heat,[2,4],1.5);arrow(845,510,1,0,C.heat);pulse(845,510,1,0,b?.enfriador_kw);
    txt(docente?'CALOR DEL':'RECHAZO',892,503,14);txt(docente?'ENFRIADOR*':'RADIADORES',892,521,13);
    if(docente)txt(kw(b?.enfriador_kw),892,539,15);

    // Retorno del gas enfriado al compresor y del comprimido al recuperador.
    route([[750,535],[750,550],[550,550],[550,492]]);arrow(550,500,0,-1);gasPulse(550,500,0,-1);
    txt('GAS ENFRIADO',646,568,14,'center',C.dim);
    box(500,423,100,69,docente?['COMPRESOR',kw(b?.compresor_kw)]:['COMPRESOR'],14);
    route([[600,458],[680,458],[680,370]]);arrow(680,379,0,-1);gasPulse(680,379,0,-1);
    txt('GAS',647,475,12);txt('COMPRIMIDO',647,491,12);

    if(docente){
      // Identificadores de puntos termodinámicos; no simulan sensores.
      const puntos=[[1,625,550],[2,680,402],[3,440,250],[4,470,174],[5,715,174],[6,750,390]];
      for(const [n,x,y] of puntos){
        ctx.fillStyle=C.bg;ctx.strokeStyle=C.gas;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.stroke();
        txt(String(n),x,y+5,14);
      }
      txt('Remanente '+fmt(r?.remanente_kw,3)+' kW · Captura '+kw(r?.captura_reserva_kw),28,360,13,'left');
      txt('Q aux '+kw(r?.extraccion_auxiliar_kw)+' · Evacuación '+kw(r?.evacuado_kw),28,379,13,'left');
      // Tabla compacta de los seis puntos; sólo se usan datos recibidos.
      txt(b?.estado==='DETENIDO'?'BR-90 · SIN CIRCULACIÓN':'BR-90 · ESTADOS DEL GAS (CALCULADOS)',28,404,15,'left');
      const cols=[50,137,239,343,449];
      ['Pt.','T (K)','p abs (kPa)','ρ (kg/m³)','Q (m³/s)'].forEach((v,i)=>txt(v,cols[i],426,13));
      route([[28,432],[480,432]],C.dim,[],.8);
      for(let i=1;i<=6;i++){
        const a=Array.isArray(b?.puntos)?b.puntos.find(x=>x?.punto===i):null;
        const y=449+(i-1)*21;
        if(i%2===0){ctx.fillStyle='rgba(112,183,125,.065)';ctx.fillRect(28,y-16,452,21);}
        [String(i),fmt(a?.T_K),fmt(a?.p_kPa),fmt(a?.densidad_kg_m3,3),fmt(a?.caudal_m3_s,3)].forEach((v,j)=>txt(v,cols[j],y,15));
      }
      route([[24,582],[936,582]],C.dim,[],.7);
      txt('NOMINAL RN '+kw(p?.REACTOR_PT_MAX)+' / BR '+kw(p?.REACTOR_PE_MAX)+' / η '+eta(p?.REACTOR_RENDIMIENTO)+' / Q útil máx. '+kw(p?.COGENERACION_MAX),24,576,12,'left',C.dim);
      txt('MODELO VIRTUAL · T EQ. NO ES T DEL NÚCLEO · *RECHAZO GLOBAL NO VALIDADO',24,600,13,'left',C.dim);
    }else{
      // Leyenda de líneas: ningún estilo representa un estado operativo.
      const items=[
        [28,407,C.primary,[7,4],'Fluido primario'],
        [28,437,C.gas,[],'Gas Brayton'],
        [28,467,C.shaft,[4,3],'Eje mecánico'],
        [28,497,C.heat,[2,4],'Transferencia de calor'],
        [28,527,C.text,[8,3,2,3],'Salida eléctrica']
      ];
      for(const [x,y,col,dash,name] of items){
        route([[x,y],[x+42,y]],col,dash,1.8);txt(name,x+55,y+5,15,'left');
      }
      route([[24,582],[936,582]],C.dim,[],.7);
      txt('CICLO CERRADO RECUPERATIVO · ESQUEMA FUNCIONAL',24,600,14,'left',C.dim);
    }
    ctx.restore();
  }
  window.AresReactorDetalle={draw};
})();
