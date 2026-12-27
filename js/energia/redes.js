/* ARES · Terminal 05 · REDES
 * Esquema unifilar funcional y capacidades nominales del sistema energético.
 * No representa estados de conmutación, cableado ni topologías pendientes.
 * Sin consultas, controles, telemetría ni cálculos del motor.
 */
(function () {
  'use strict';
  const C={text:'#a2e8ad',dim:'#78b987',wire:'#70b77d',detail:'#386c44',bg:'#06100a'};
  function draw(ctx) {
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    function txt(s,x,y,size=16,align='center',color=C.text){
      ctx.fillStyle=color;ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillText(s,x,y);
    }
    function route(points,dash=[],width=1.8,color=C.wire){
      ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.stroke();ctx.restore();
    }
    function arrow(x,y,dx=1,dy=0){
      route([[x-7*dx-4*dy,y-7*dy+4*dx],[x,y],[x-7*dx+4*dy,y-7*dy-4*dx]]);
    }
    function frame(x,y,w,h,dash=[]){
      ctx.save();ctx.fillStyle=C.bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=C.wire;ctx.lineWidth=1.4;
      ctx.setLineDash(dash);ctx.strokeRect(x,y,w,h);ctx.restore();
    }
    function source(y,title,sub,extra){
      frame(28,y-41,184,82);
      txt(title,120,y-13,17);
      txt(sub,120,y+8,15);
      txt(extra,120,y+27,13,'center',C.dim);
    }
    function protection(x,y){
      ctx.save();ctx.fillStyle=C.bg;ctx.fillRect(x-12,y-12,24,24);
      ctx.strokeStyle=C.wire;ctx.lineWidth=1.4;ctx.strokeRect(x-12,y-12,24,24);ctx.restore();
      txt('P',x,y+5,15);
    }
    // Las tres fuentes se conectan a través de una interfaz funcional,
    // sin presuponer la tensión de los buses de respaldo ni su inversor.
    txt('FUENTES',120,123,15,'center',C.dim);
    txt('ACOPLAMIENTO',360,123,15,'center',C.dim);
    txt('BARRAS DE RED',602,123,15,'center',C.dim);
    txt('CONMUTACIÓN',848,123,15,'center',C.dim);
    source(187,'ALTERNADOR','BRAYTON · 90 kW','400 V CA · 3~ · 50 Hz');
    source(320,'BATERÍAS','2 × 60 kWh','Carga / descarga');
    source(453,'PILAS PEM','2 × 10 kW','Respaldo prolongado');
    for(const y of [187,320,453]){
      route([[212,y],[280,y]]);
      arrow(270,y);
    }
    arrow(222,320,-1); // posibilidad de carga y descarga, no simultáneas
    txt('CA',246,174,13,'center',C.dim);
    txt('CC',246,307,13,'center',C.dim);
    txt('CC',246,440,13,'center',C.dim);

    frame(280,146,160,348,[5,4]);
    txt('GESTIÓN',360,271,17);txt('DE FUENTES',360,291,17);
    route([[296,308],[424,308]],[],.8,C.detail);
    txt('CONVERSIÓN',360,332,15);
    txt('Y PROTECCIÓN',360,351,15);
    txt('Topología',360,396,13,'center',C.dim);
    txt('por definir',360,413,13,'center',C.dim);

    // A y B son alternativas equivalentes. E solamente para cargas
    // con alimentación de emergencia; no se presupone su tensión.
    frame(770,146,166,348,[5,4]);
    for(const [y,name,limit,sub,dash] of [
      [187,'RED A','60 kW','400 V CA · 3~ · 50 Hz',[]],
      [320,'RED B','60 kW','400 V CA · 3~ · 50 Hz',[]],
      [453,'RED E','25 kW','Tensión por definir',[8,7]]
    ]){
      route([[440,y],[770,y]],dash);
      protection(474,y);
      route([[507,y],[696,y]],dash,4.2);
      arrow(755,y);
      txt(name,507,y-16,19,'left');
      txt(limit,696,y-16,17,'right');
      txt(sub,602,y+24,14,'center',C.dim);
    }
    txt('RUTAS A / B',853,196,16);
    txt('ALTERNATIVAS',853,217,14);
    txt('Una red efectiva',853,286,13);
    txt('por consumidor',853,303,13);
    route([[786,364],[920,364]],[],.8,C.detail);
    txt('RUTA E',853,405,16);
    txt('Solo cargas',853,426,14);
    txt('de emergencia',853,444,14);
    route([[853,494],[853,511]]);arrow(853,509,0,1);
    frame(770,512,166,48);
    txt('CARGAS C01–C21',853,532,15);
    txt('21 consumidores',853,550,13,'center',C.dim);

    // Leyenda funcional: los trazos no indican estados ni mediciones.
    protection(40,533);txt('Protección de red',60,538,14,'left');
    route([[263,533],[305,533]],[8,7]);txt('Ruta de emergencia',316,538,14,'left');
    frame(523,521,24,24,[5,4]);txt('Bloque funcional',557,538,14,'left');
    txt('A / B REDUNDANTES · E EMERGENCIA',28,566,14,'left',C.dim);
    route([[24,582],[936,582]],[],.7,C.dim);
    txt('ESQUEMA UNIFILAR FUNCIONAL · CAPACIDADES NOMINALES',24,600,14,'left',C.dim);
    ctx.restore();
  }
  window.AresRedes={draw};
})();
