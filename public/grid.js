/* ROM living aurora background — animated, release-color aware, no pointer tracking. */
(()=>{'use strict';
 const canvas=document.getElementById('romGridCanvas');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,dpr=1,last='',rgb=[139,255,114],current=[139,255,114],previous=0;
 function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
 function color(){const raw=getComputedStyle(document.body).getPropertyValue('--rom-grid-color').trim();if(raw===last)return;last=raw;const m=/^#([a-f\d]{6})$/i.exec(raw);rgb=m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[139,255,114]}
 function tone(mix=0){return current.map(v=>Math.round(v+(255-v)*mix)).join(',')}
 function glow(x,y,r,alpha,bright=0){const g=ctx.createRadialGradient(x,y,0,x,y,r);const c=tone(bright);g.addColorStop(0,`rgba(${c},${alpha})`);g.addColorStop(.35,`rgba(${c},${alpha*.54})`);g.addColorStop(.7,`rgba(${c},${alpha*.17})`);g.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
 function ribbon(t,index){const phase=t*(index%2?-.74:1)+(index*2.15),base=h*(.28+index*.19),amp=h*(.10+index*.022),thick=Math.max(95,h*.20);ctx.save();ctx.globalCompositeOperation='screen';for(let layer=4;layer>=0;layer--){const width=thick*(.48+layer*.34);const alpha=(.035+(4-layer)*.013)*(index===1?.88:1);ctx.beginPath();for(let x=-80;x<=w+90;x+=15){const y=base+Math.sin(x/w*7.0+phase)*amp+Math.sin(x/w*3.1-phase*.75)*amp*.54+Math.cos(phase*.7+index)*h*.07;if(x===-80)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.lineWidth=width;ctx.strokeStyle=`rgba(${tone(layer===0?.34:.08)},${alpha})`;ctx.shadowColor=`rgba(${tone(.18)},.4)`;ctx.shadowBlur=layer===0?38:14;ctx.stroke()}ctx.restore()}
 function render(t){requestAnimationFrame(render);if(t-previous<33)return;previous=t;if(document.hidden||!document.body.classList.contains('romGridActive'))return;color();for(let i=0;i<3;i++)current[i]+=(rgb[i]-current[i])*.055;ctx.clearRect(0,0,w,h);const time=reduced.matches?0:t*.00032;const scale=Math.max(w,h);
 glow(w*(.18+.21*Math.sin(time*.83)),h*(.27+.19*Math.cos(time*.7)),scale*.65,.22,.07);
 glow(w*(.79+.16*Math.sin(time*.62+1.6)),h*(.68+.21*Math.sin(time*.93)),scale*.68,.18,.18);
 glow(w*(.51+.23*Math.cos(time*.55+2)),h*(.90+.13*Math.sin(time*.77)),scale*.55,.11,.08);
 for(let i=0;i<3;i++)ribbon(time,i);
 // A subtle drifting shimmer adds motion even when the broad aurora is near its turning point.
 if(!reduced.matches){ctx.save();ctx.globalCompositeOperation='screen';const x=w*(.5+.45*Math.sin(time*.48));const g=ctx.createLinearGradient(x-180,0,x+180,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,`rgba(${tone(.35)},.027)`);g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-180,0,360,h);ctx.restore()}
 }
 addEventListener('resize',resize,{passive:true});resize();requestAnimationFrame(render);
})();
