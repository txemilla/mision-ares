/* ARES · Terminal 05 · esquema exclusivamente funcional del ciclo Brayton.
 * Sin consultas, controles, magnitudes ni parámetros constructivos.
 * Los circuitos térmicos externos se muestran como destinos de calor, no
 * como un diseño hidráulico definitivo. */
(function(){
  'use strict';
  const C={text:'#a2e8ad',dim:'#78b987',gas:'#83d993',primary:'#78b987',shaft:'#568461',heat:'#80ba89',bg:'#06100a',border:'#70b77d'};
  function draw(ctx){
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

    // Primario: circuito independiente; el fluido no cruza al gas Brayton.
    txt('CIRCUITO PRIMARIO',187,155,16);
    route([[168,225],[240,225]],C.primary,[7,4]);arrow(234,225,1,0,C.primary);
    route([[240,275],[168,275]],C.primary,[7,4]);arrow(173,275,-1,0,C.primary);
    box(38,203,130,104,['REACTOR','NUCLEAR'],19);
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
    arrow(318,241,0,-1);
    route([[292,210],[292,300]],C.dim,[2,4],1);
    route([[274,250],[310,250]],C.heat,[2,4],1.2);arrow(310,250,1,0,C.heat);
    txt('INTERCAMBIADOR',292,178,15);
    txt('TÉRMICO',292,195,14);

    // Gas de trabajo Brayton: aporte → turbina → lado caliente del recuperador.
    route([[345,225],[420,225],[420,174],[500,174]]);arrow(488,174,1,0);
    route([[600,174],[750,174],[750,280]]);arrow(750,272,0,1);
    txt('GAS CALIENTE',427,160,14);
    txt('ESCAPE DE TURBINA',675,160,14);

    // Alternador y eje común conceptual: el tramo interrumpido en el cruce
    // con el conducto NO representa una unión con el gas.
    route([[550,130],[550,148]],C.shaft,[4,3],2);
    route([[550,200],[550,233]],C.shaft,[4,3],2);
    route([[550,247],[550,423]],C.shaft,[4,3],2);
    txt('EJE MECÁNICO',562,385,13,'left',C.dim);
    box(500,148,100,52,['TURBINA'],17);
    box(500,93,100,37,['ALTERNADOR'],13);
    route([[600,111],[895,111]],C.text,[8,3,2,3],1.6);arrow(895,111,1,0,C.text);
    txt('SALIDA ELÉCTRICA',745,101,14);

    // Recuperador interno en contracorriente: el gas de escape cede calor
    // al gas comprimido sin mezclarse con él.
    route([[680,280],[680,240],[440,240],[440,275],[345,275]]);
    arrow(456,240,-1,0);arrow(355,275,-1,0);
    box(642,280,158,90,[]);
    route([[680,370],[680,280]]);arrow(680,290,0,-1);
    route([[750,280],[750,370]]);arrow(750,360,0,1);
    route([[715,286],[715,364]],C.dim,[2,4],1);
    route([[742,325],[688,325]],C.heat,[2,4],1.2);arrow(688,325,-1,0,C.heat);
    txt('RECUPERADOR',810,316,15,'left');
    txt('INTERNO',810,334,14,'left');
    txt('GAS PRECALENTADO',635,226,14,'center',C.dim);

    // Tras el recuperador se extrae calor útil y se enfría el gas restante.
    route([[750,370],[750,410]]);arrow(750,402,0,1);
    box(690,410,125,50,['RECUPERACIÓN','CALOR'],14);
    route([[750,460],[750,485]]);arrow(750,479,0,1);
    box(690,485,125,50,['ENFRIADOR'],16);
    route([[815,435],[845,435]],C.heat,[2,4],1.5);arrow(845,435,1,0,C.heat);
    txt('CALOR ÚTIL',892,430,14);txt('NAVE',892,448,14);
    route([[815,510],[845,510]],C.heat,[2,4],1.5);arrow(845,510,1,0,C.heat);
    txt('RECHAZO',892,503,14);txt('RADIADORES',892,521,13);

    // Retorno del gas enfriado al compresor y del comprimido al recuperador.
    route([[750,535],[750,550],[550,550],[550,492]]);arrow(550,500,0,-1);
    txt('GAS ENFRIADO',646,568,14,'center',C.dim);
    box(500,423,100,69,['COMPRESOR'],14);
    route([[600,458],[680,458],[680,370]]);arrow(680,379,0,-1);
    txt('GAS',647,475,12);txt('COMPRIMIDO',647,491,12);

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
    ctx.restore();
  }
  window.AresReactor={draw};
})();
