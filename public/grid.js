/* ROM dark aurora: restrained, slow, lightweight, release-color aware. */
(()=>{'use strict';
 const canvas=document.getElementById('romGridCanvas');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,scale=1,lastColor='',target=[139,255,114],current=[139,255,114],lastFrame=0;
 function resize(){w=innerWidth;h=innerHeight;scale=Math.min(devicePixelRatio||1,1.15);canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);ctx.setTransform(scale,0,0,scale,0,0)}
 function updateColor(){const raw=getComputedStyle(document.body).getPropertyValue('--rom-grid-color').trim();if(raw===lastColor)return;lastColor=raw;const m=/^#([a-f\d]{6})$/i.exec(raw);target=m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[139,255,114]}
 function rgb(){return current.map(v=>Math.round(v)).join(',')}
 function glow(x,y,r,alpha){const g=ctx.createRadialGradient(x,y,0,x,y,r);const c=rgb();g.addColorStop(0,`rgba(${c},${alpha})`);g.addColorStop(.42,`rgba(${c},${alpha*.32})`);g.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
 function wave(t,index){const center=h*(index===0?.34:.76),amplitude=h*(index===0?.105:.085),period=index===0?5.0:4.2,phase=t*(index===0?1:-.7)+index*2.7;
  const top=[],bottom=[],step=28,thickness=h*(index===0?.19:.16);
  for(let x=-step;x<=w+step;x+=step){const y=center+Math.sin(x/Math.max(w,1)*period+phase)*amplitude+Math.sin(x/Math.max(w,1)*2.1-phase*.57)*amplitude*.38;top.push([x,y-thickness*.5]);bottom.push([x,y+thickness*.5])}
  ctx.beginPath();top.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));bottom.reverse().forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();
  const grad=ctx.createLinearGradient(0,center-thickness,0,center+thickness);const c=rgb();grad.addColorStop(0,`rgba(${c},0)`);grad.addColorStop(.42,`rgba(${c},${index===0?.052:.037})`);grad.addColorStop(.55,`rgba(${c},${index===0?.062:.046})`);grad.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=grad;ctx.fill()}
 function draw(ms){requestAnimationFrame(draw);if(ms-lastFrame<50)return;lastFrame=ms;
  if(document.hidden||!document.body.classList.contains('romGridActive')){ctx.clearRect(0,0,w,h);return}
  updateColor();for(let i=0;i<3;i++)current[i]+=(target[i]-current[i])*.075;
  ctx.clearRect(0,0,w,h);const t=reduced.matches?0:ms*.000095;const r=Math.max(w,h);
  glow(w*(.12+.09*Math.sin(t*.7)),h*(.29+.08*Math.cos(t*.8)),r*.48,.085);
  glow(w*(.89+.08*Math.sin(t*.61+1.5)),h*(.77+.08*Math.sin(t*.67)),r*.45,.072);
  wave(t,0);wave(t,1);
 }
 addEventListener('resize',resize,{passive:true});resize();requestAnimationFrame(draw);
})();
