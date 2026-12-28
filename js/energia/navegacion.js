/* Navegación interna reutilizable; no altera sesiones ni telemetría. */
(()=>{
 const terminal=window.AresTerminal, syn=window.AresSinoptico;
 const originalAction=terminal.action, originalRender=syn.render, originalEnter=terminal.enter, originalLeave=terminal.leave;
 const pages={3:2}; let active=0,mode='page',internal=false,page=0;
 function reset(){internal=false;page=0;}
 window.AresNavegacion={get page(){return page;},get internal(){return internal;}};
 syn.render=function(a,m,n){if(a!==active)reset();active=a;mode=m;originalRender.call(syn,a,m,n);
  const c=document.getElementById('energySynoptic');if(!c||c.hidden||m!=='help')return;
  const ctx=c.getContext('2d');ctx.save();ctx.clearRect(24,105,912,480);ctx.font='20px monospace';ctx.fillStyle='#a2e8ad';ctx.textAlign='left';
  ['FLECHAS: '+(internal?'cambiar página interna':'cambiar sección'),'BOTÓN ÍNDICE: entrar / salir de navegación interna','CARGAS: dos páginas · otras secciones sin subpáginas','AYUDA: mostrar u ocultar instrucciones','IDENTIFICADOR: conectar / actualizar','VOLVER: regresar al armario'].forEach((s,i)=>ctx.fillText(s,40,150+i*48));ctx.restore();
 };
 terminal.enter=function(...a){reset();return originalEnter.apply(terminal,a);};
 terminal.leave=function(...a){reset();return originalLeave.apply(terminal,a);};
 terminal.action=function(a){
  if(a==='menu'){if(mode==='help')originalAction.call(terminal,'help');if(pages[active]){internal=!internal;if(!internal)page=0;}terminal.render();return;}
  if(internal&&(a==='prev'||a==='next')){if(mode==='help')originalAction.call(terminal,'help');page=(page+(a==='next'?1:pages[active]-1))%pages[active];terminal.render();return;}
  return originalAction.call(terminal,a);
 };
})();
