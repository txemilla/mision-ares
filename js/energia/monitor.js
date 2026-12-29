/* ARES · Monitor exterior del armario 05.
 * Vista reducida del sinóptico GENERAL, sin solicitudes ni controles.
 */
window.AresMonitorArmario=(()=>{
 'use strict';
 function render(){
   const canvas=document.getElementById('armarioMonitor');
   if(!canvas||canvas.hidden)return;
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const col='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
   const t=window.AresTelemetria;
   const b=t?.authorized&&t.status==='LECTURA REMOTA'&&t.data?.balance?.fisica?.estado!=='BLOQUEADO'?t.data?.balance:null;
   const fmt=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:1}):'—';
   ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,480,336);
   // Se conserva el cristal y su reflejo en el WebP de fondo.
   function label(s,x,y,size=18,align='left',color=col){
     ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
   }
   function line(points,dash=[]){
     ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.5;ctx.setLineDash(dash);ctx.beginPath();
     points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
   }
   function box(x,y,w,h,title,fs=15){
     ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.strokeRect(x,y,w,h);
     label(title,x+w/2,y+h/2+fs*.32,fs,'center');
   }
   function leftArrow(x,y){line([[x+5,y-3],[x,y],[x+5,y+3]]);}
   label('ARES // ENERGÍA',17,31,23);
   label(b?'LECTURA REMOTA':t?.status==='LECTURA ANTERIOR · SIN ENLACE'?'SIN ENLACE':t?.status==='CONECTANDO'?'CONECTANDO':t?.status==='SIN ENLACE'?'SIN ENLACE':'IDENTIFICACIÓN REQUERIDA',17,54,14,'left',dim);
   line([[17,64],[463,64]]);
   // Misma geometría vectorial de la nave que el terminal completo.
   if(window.AresSinoptico?.dibujarARES)window.AresSinoptico.dibujarARES(ctx,14,81,.29);
   // Las tres rutas son alternativas; ninguna línea representa un estado confirmado.
   for(const [y,n,dash] of [[139,'A',[]],[155,'B',[]],[171,'E',[4,3]]]){
     line([[153,y],[246,y]],dash);leftArrow(154,y);label(n,200,y-3,13,'center');
   }
   line([[388,135],[379,135]],[3,3]);leftArrow(379,135);
   line([[327,135],[315,135],[315,145],[310,145]]);leftArrow(310,145);
   line([[327,180],[319,180],[319,165],[310,165]]);leftArrow(310,165);
   line([[388,180],[382,180],[382,197],[319,197],[319,180]]);
   box(77,131,76,48,'CARGAS',15);
   box(246,131,64,48,'DISTR.',15);
   box(327,118,52,30,'BRAY.',15);
   box(388,118,44,30,'RN',16);
   box(327,165,52,30,'BAT.',15);
   box(388,165,44,30,'PEM',15);
   line([[17,249],[463,249]]);
   for(const [x,name,v] of [[17,'SUMINISTRO',b?.served],[168,'DEMANDA',b?.demand],[319,'DÉFICIT',b?.deficit]]){
     label(name,x,272,17,'left',dim);
     label(fmt(v)+' kW',x,301,23);
   }
   ctx.restore();
 }
 return {render};
})();
