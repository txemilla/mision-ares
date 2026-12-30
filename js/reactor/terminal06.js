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
    const pulse=(x,y,dx,dy,value)=>{if(live&&!staticCircuit)mark(x,y,dx,dy,value);};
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
      ctx.save();ctx.strokeStyle=staticCircuit?'#456b4e':color;ctx.lineWidth=width;ctx.setLineDash(staticCircuit?[4,4]:dash);ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
    }
    function arrow(x,y,dx,dy,color=C.gas){
      if(staticCircuit)return;
      const size=7,side=4;
      route([[x-dx*size-dy*side,y-dy*size+dx*side],[x,y],[x-dx*size+dy*side,y-dy*size-dx*side]],color,[],1.8);
    }
    function box(x,y,w,h,lines,size=16){
      ctx.fillStyle=C.bg;ctx.fillRect(x,y,w,h);
      ctx.strokeStyle=staticCircuit?C.dim:C.border;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);
      lines.forEach((s,i)=>txt(s,x+w/2,y+h/2+(i-(lines.length-1)/2)*(lines.length>2?14:19)+5,size));
    }

    // La topología general permanece visible aun sin conversión.
    // Los conductos del BR detenido son referencias estáticas, no flujos.
    const stopped=docente&&remoto&&b?.estado==='DETENIDO';
    let staticCircuit=stopped;
    const trans=f?.transicion_energetica;
    const ensayo=trans?.ensayo_disponibilidad;
    const trialActive=ensayo?.estado==='ACTIVO';
    const rotor=trans?.rotor_docente;

    // Primario: circuito independiente; el fluido no cruza al gas Brayton.
    if(docente){
      txt('RN-300 · '+estado+(f?.ensayo_largo?.estado_frio_virtual?' · FRÍO VIRTUAL':f?.estado==='ENSAYO_RECUPERACION'&&f?.ensayo_largo?.arranque_frio?' · ARRANQUE FRÍO':''),28,105,16,'left');
      txt('T eq. caliente '+fmt(r?.T_cal_K)+' K  /  fría '+fmt(r?.T_fria_K)+' K',28,126,15,'left');
      txt('E nodos '+fmt(r?.energia_termica_nodos_MJ)+' MJ · Reserva '+fmt(r?.reserva_MJ,3)+' MJ',28,145,14,'left');
      const lab=window.AresTelemetria?.data?.aula_energia;
      if(lab?.version==='AULA-ENERGIA-0.1'&&lab.escenarios?.[0]){
        txt('AULA INDEPENDIENTE · Turno '+lab.turno+' · M '+fmt(lab.escenarios[0].inventario?.M,2)+' FE',28,160,12,'left');
        txt('No es giro BR · Ver terminal 05 / GRÁFICAS',28,173,11,'left',C.dim);
      }else if(rotor){
        txt('ROTOR DOCENTE · Giro '+fmt(rotor.giro_relativo_pct)+' % · E '+fmt(rotor.energia_cinetica_ue,2)+' UE',28,160,12,'left');
        txt('Disipada '+fmt(rotor.energia_disipada_ue,2)+' UE'+(rotor.estado==='FINALIZADO'?' · FIN':''),28,173,11,'left',C.dim);
      }
      txt('CIRCUITO PRIMARIO',123,186,15);
    }else txt('CIRCUITO PRIMARIO',187,155,16);
    route([[168,225],[240,225]],C.primary,[7,4]);arrow(234,225,1,0,C.primary);
    route([[240,275],[168,275]],C.primary,[7,4]);arrow(173,275,-1,0,C.primary);
    box(38,203,130,104,docente?['RN-300','APORTE',kw(r?.aporte_kw)]:['REACTOR','NUCLEAR'],docente?16:19);
    ctx.strokeStyle=C.primary;ctx.lineWidth=1.5;ctx.fillStyle=C.bg;
    ctx.beginPath();ctx.arc(203,275,11,0,Math.PI*2);ctx.fill();ctx.stroke();
    route([[209,269],[198,275],[209,281]],C.primary,[],1.5);
    txt(stopped?'PRIMARIO':'CIRCULACIÓN',203,324,13);
    txt(stopped?'FLUJO N/D':'DEL PRIMARIO',203,340,13);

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
      txt(ensayo?'TRANSF. BR':'TRANSFERENCIA',360,310,13,'left',C.dim);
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
    box(500,148,100,52,docente?(stopped?['TURBINA','DINÁMICA N/D']:['TURBINA',kw(b?.turbina_kw)]):['TURBINA'],docente?(stopped?12:14):17);
    box(500,93,100,37,['ALTERNADOR'],13);
    if(!ensayo){route([[600,111],[895,111]],C.text,[8,3,2,3],1.6);arrow(895,111,1,0,C.text);pulse(895,111,1,0,b?.electricidad_kw);}
    txt(ensayo?'APORTE VIRTUAL '+kw(ensayo.potencia_kw):docente?(stopped?'ENTREGA RED '+kw(trans?.entrega_red_kw??b?.electricidad_kw):'SALIDA ELÉCTRICA '+kw(b?.electricidad_kw)):'SALIDA ELÉCTRICA',745,101,14);
    if(ensayo)txt('Disp. '+fmt(ensayo.disponibilidad_relativa_pct)+' % · '+kw(ensayo.disponibilidad_kw),745,117,13);
    if(docente){
      txt(stopped?(trialActive?'BR-90 · TRANSITORIO ELÉCTRICO':ensayo?'BR-90 · ELÉCTRICO FINALIZADO':'BR-90 · SIN CONVERSIÓN'):'η '+eta(b?.rendimiento),745,131,ensayo?14:15);
      txt(stopped?'Caudal N/D · no modelizado':'Caudal '+fmt(b?.caudal_masico_kg_s,3)+' kg/s',745,146,14);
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
    box(500,423,100,69,docente?(stopped?['COMPRESOR','DINÁMICA N/D']:['COMPRESOR',kw(b?.compresor_kw)]):['COMPRESOR'],stopped?12:14);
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
      if(stopped){
        staticCircuit=false;
        const aux=f?.refrigeracion, q=r?.extraccion_auxiliar_kw, out=r?.evacuado_kw;
        const active=v=>Number.isFinite(v)&&v>1e-9;
        function thermalLink(x,y,x2,y2,dx,dy,v){
          route([[x,y],[x2,y2]],active(v)?C.text:C.dim,active(v)?[]:[4,4],1.7);
          if(active(v)){arrow(x2,y2,dx,dy,C.text);pulse(x2,y2,dx,dy,v);}
        }
        txt('CIRCUITO AUXILIAR · '+(aux?.auxiliar?.replaceAll('_',' ')||'N/D'),28,360,14,'left');
        box(28,370,116,54,['NODO CALIENTE',fmt(r?.energia_termica_caliente_MJ,1)+' MJ'],12);
        box(193,370,106,54,['EXTRACCIÓN',kw(q)],12);
        box(348,370,132,54,['NODO FRÍO EQ.',fmt(r?.energia_termica_fria_MJ,1)+' MJ'],12);
        thermalLink(144,397,193,397,1,0,q);
        thermalLink(299,397,348,397,1,0,q);
        thermalLink(414,424,414,441,0,1,out);
        txt('C08 '+kw(aux?.C08_kw)+' · C09 '+kw(aux?.C09_kw),28,454,12,'left');
        txt('EVAC. '+kw(out),414,454,12);
        txt('BALANCE TÉRMICO · '+fmt(r?.energia_termica_total_MJ,2)+' MJ',28,477,14,'left');
        txt('Saldo '+kw(r?.saldo_termico_total_kw)+' · Remanente '+fmt(r?.remanente_kw,3)+' kW',28,495,12,'left');
        txt('Al nodo caliente '+kw(r?.potencia_al_nodo_caliente_kw)+' · '+fmt(r?.segundos_desde_parada,0)+' s',28,513,12,'left');
        txt('Error balance '+fmt(r?.error_balance_intervalo_kJ,4)+' kJ · Ref. '+fmt(r?.referencia_energia_K)+' K',28,530,12,'left');
        const mem=Number.isFinite(trans?.memoria_conversion_kw)?kw(trans.memoria_conversion_kw):'N/D';
        txt(ensayo?'Conversión virtual: Q '+kw(ensayo.entrada_termica_kw)+' · Rech. '+kw(ensayo.rechazo_termico_kw):'Memoria BR '+mem+' · Cap. térmica '+kw(trans?.capacidad_termica_virtual_kw??r?.extraccion_disponible_kw),28,548,12,'left');
        const prior=b?.gas?.referencia_anterior;
        txt(ensayo?'PEM '+kw(ensayo.pem_kw)+' · Baterías '+kw(ensayo.baterias_kw):prior?'Ref. previa gas: '+fmt(prior.T_min_K,0)+'–'+fmt(prior.T_max_K,0)+' K / '+fmt(prior.p_min_kPa,0)+'–'+fmt(prior.p_max_kPa,0)+' kPa':'T, p y densidad del gas actuales: N/D',28,565,12,'left',C.dim);
        txt(ensayo?'Demanda '+kw(ensayo.demanda_kw)+' · Déficit '+kw(ensayo.deficit_kw):r?.reserva_modelo==='HEREDADA_SIN_RECARGA'?'RESERVA HEREDADA · NO RECONSTRUIDA':'Gas actual: T, p, densidad N/D',28,578,11,'left',C.dim);
      }else{
      txt('Remanente '+fmt(r?.remanente_kw,3)+' kW · Captura '+kw(r?.captura_reserva_kw),28,360,13,'left');
      txt('Q aux '+kw(r?.extraccion_auxiliar_kw)+' · Evacuación '+kw(r?.evacuado_kw),28,379,13,'left');
      // Tabla compacta de los seis puntos; sólo se usan datos recibidos.
      txt('BR-90 · ESTADOS DEL GAS (CALCULADOS)',28,404,15,'left');
      const cols=[50,137,239,343,449];
      ['Pt.','T (K)','p abs (kPa)','ρ (kg/m³)','Q (m³/s)'].forEach((v,i)=>txt(v,cols[i],426,13));
      route([[28,432],[480,432]],C.dim,[],.8);
      for(let i=1;i<=6;i++){
        const a=Array.isArray(b?.puntos)?b.puntos.find(x=>x?.punto===i):null;
        const y=449+(i-1)*21;
        if(i%2===0){ctx.fillStyle='rgba(112,183,125,.065)';ctx.fillRect(28,y-16,452,21);}
        [String(i),fmt(a?.T_K),fmt(a?.p_kPa),fmt(a?.densidad_kg_m3,3),fmt(a?.caudal_m3_s,3)].forEach((v,j)=>txt(v,cols[j],y,15));
      }
      }
      route([[24,582],[936,582]],C.dim,[],.7);
      if(!stopped)txt('NOMINAL RN '+kw(p?.REACTOR_PT_MAX)+' / BR '+kw(p?.REACTOR_PE_MAX)+' / η '+eta(p?.REACTOR_RENDIMIENTO)+' / Q útil máx. '+kw(p?.COGENERACION_MAX),24,576,12,'left',C.dim);
      txt(rotor?(stopped?'T EQ. NO ES T DEL NÚCLEO · ROTOR AISLADO · UE FICTICIA · GIRO Y GAS FÍSICOS N/D':'T EQ. NO ES T DEL NÚCLEO · ROTOR AISLADO · UE FICTICIA · GIRO FÍSICO N/D'):stopped?(ensayo?'T EQ. NO ES T DEL NÚCLEO · GIRO Y GAS FÍSICOS N/D · '+(f?.ORC10?'ORC SUSPENDIDO':'ORC SIN MODELO'):'T EQ. NO ES T DEL NÚCLEO · MEMORIA BR: REGULADOR, NO ENERGÍA NI GIRO MEDIDO · RECHAZO GLOBAL N/D'):'MODELO VIRTUAL · T EQ. NO ES T DEL NÚCLEO · *RECHAZO GLOBAL NO VALIDADO',24,600,stopped?12:13,'left',C.dim);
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
