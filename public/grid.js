/* ROM ambient background — soft, color-aware cinematic gradients; no cursor effects. */
(()=>{'use strict';
 const canvas=document.getElementById('romGridCanvas');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,dpr=1,last='',rgb=[139,255,114],previous=0;
 function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
 function color(){const raw=getComputedStyle(document.body).getPropertyValue('--rom-grid-color').trim();if(raw===last)return;last=raw;const m=/^#([a-f\d]{6})$/i.exec(raw);rgb=m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[139,255,114]}
 function glow(x,y,r,alpha){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${rgb.join(',')},${alpha})`);g.addColorStop(.38,`rgba(${rgb.join(',')},${alpha*.38})`);g.addColorStop(1,`rgba(${rgb.join(',')},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
 function render(t){requestAnimationFrame(render);if(t-previous<40)return;previous=t;ctx.clearRect(0,0,w,h);if(document.hidden||!document.body.classList.contains('romGridActive'))return;color();const time=reduced.matches?0:t*.000095;const scale=Math.max(w,h);
 glow(w*(.18+.09*Math.sin(time)),h*(.25+.12*Math.cos(time*.8)),scale*.68,.16);
 glow(w*(.83+.07*Math.sin(time*.67+2)),h*(.72+.1*Math.sin(time*.9)),scale*.58,.12);
 glow(w*(.5+.11*Math.cos(time*.43)),h*(.95+.07*Math.sin(time*.6)),scale*.5,.065);
 }
 addEventListener('resize',resize,{passive:true});resize();requestAnimationFrame(render);
})();
