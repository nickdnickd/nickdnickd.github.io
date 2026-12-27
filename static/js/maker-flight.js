import * as T from './three/build/three.module.min.js'

// The hull points along +X. The same craft is seen in plan and in profile.
export function ornithopter(parent,part,group){
 const craft=group(parent), hull=group(craft)
 const graphite=0x30343a,metal=0x746755,brass=0xe4a457
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8)
 const hinges=[]
 function strut(parent,a,b,r,color){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const rod=part(parent,box,color,0,0,0,r,r,start.distanceTo(end))
  rod.position.lerpVectors(start,end,.5)
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end.sub(start).normalize())
 }
 const body=part(hull,new T.CylinderGeometry(.43,.25,1.8,8),graphite,-.1,0,0,1,1,1)
 body.rotation.z=-Math.PI/2
 part(hull,ball,0x17212a,.68,-.02,0,.82,.44,.48)
 part(hull,ball,0x52a6ac,.88,.11,0,.54,.38,.43)
 part(hull,box,metal,.67,.09,0,.08,.81,.87).rotation.z=.28
 part(hull,box,graphite,1.02,.36,0,.64,.07,.11).rotation.z=-.36
 part(hull,box,brass,1.43,0,0,.16,.09,.12,true)
 part(hull,box,metal,-1.67,.08,0,1.9,.16,.22).rotation.z=-.13
 const shape=new T.Shape()
 shape.moveTo(0,0);shape.lineTo(2.6,-.07);shape.lineTo(3.35,-.17)
 shape.lineTo(3.05,-.34);shape.lineTo(1.7,-.42);shape.lineTo(.45,-.22);shape.closePath()
 const blade=new T.ExtrudeGeometry(shape,{depth:.034,bevelEnabled:false})
 blade.rotateX(Math.PI/2);blade.rotateY(-Math.PI/2)
 for(const side of [-1,1]){
  const half=group(hull);half.scale.z=side
  part(half,box,graphite,-2.28,.32,.36,.5,.08,1.04).rotation.x=-.45
  part(half,box,metal,-2.39,.48,.73,.29,.54,.08).rotation.z=.45
  part(half,ball,metal,-.52,.02,.44,.71,.25,.2)
  for(let j=0;j<4;j++)part(half,box,graphite,-.91+.13*j,.05,.62,.06,.23,.04)
  strut(half,[-.57,-.15,.27],[-.8,-.67,.46],.078,metal)
  strut(half,[.62,-.2,.27],[.72,-.67,.46],.078,metal)
  part(half,box,graphite,0,-.68,.46,1.92,.09,.11)
  for(let j=0;j<3;j++){
   const pivot=group(half)
   pivot.position.set(.35-j*.46,.31,.41)
   part(pivot,ball,brass,0,0,0,.13,.13,.16)
   const wing=part(pivot,blade,j%2?0x495361:0x293039,0,0,0,1,1,1)
   wing.material.side=T.DoubleSide
   strut(pivot,[0,.025,0],[-.14,.025,3.26],.038,metal)
   part(pivot,box,brass,-.23,.024,2.94,.24,.04,.078,true)
   hinges.push({pivot,j})
  }
 }
 function beat(time,power=1,fold=0){
  for(const {pivot,j} of hinges){
   const phase=time*29-j*.97
   pivot.rotation.order='YXZ'
   pivot.rotation.y=.31-j*.35-fold*1.25
   pivot.rotation.x=-.14-Math.sin(phase)*power*.59
   pivot.rotation.z=Math.cos(phase)*power*.27
  }
 }
 return {craft,beat}
}

// Units are relative to the pad. Height is measured from the skids.
export const padX=2.52, padY=-3.25, wallX=6.25
const halfPad=2.92
export const precision=1.05
export const aligned=x=>Math.abs(x-padX)<=halfPad-1.14
export const gentle=f=>f.vy>=-1.1&&Math.abs(f.vx)<=.78
export function approach(){
 return {x:-5.3,height:7.6,vx:.47,vy:-.6,wind:0,time:0,reserve:7,phase:Math.random()*6.28}
}
export function fly(f,dt,steer,lift){
 f.time+=dt
 f.wind=.68*Math.sin(f.phase+f.time*1.5)+.37*Math.cos(f.time*3)
 const thrust=lift&&f.reserve>0
 if(thrust)f.reserve=Math.max(0,f.reserve-dt)
 f.vx+=(steer*4.2+f.wind-f.vx*1.36)*dt
 f.vy+=((thrust?3.9:-2.65)-f.vy*.85)*dt
 f.x+=dt*f.vx
 f.height+=dt*f.vy
 if(f.x+1.52>=wallX)return 'Wall strike. Brake earlier with Left.'
 if(f.x< -7.35||f.height>10)return 'Outside the courtyard. Use shorter bursts.'
 if(f.height>0)return
 f.height=0
 if(!aligned(f.x))return 'Missed the ledge. Center both skids.'
 if(f.vy< -1.1)return 'Hard landing. Pulse Lift to slow the drop.'
 if(Math.abs(f.vx)>.78)return 'Too much drift. Brake against your motion.'
 return 'landed'
}

// Draw the far walls in perspective. The playable ledge stays in world space.
// Repaint on rotation so the well of the courtyard stays visible in portrait.
function courtyard(aspect){
 const c=document.createElement('canvas')
 c.width=Math.min(2304,Math.round(1600*aspect))
 c.height=Math.min(2048,Math.round(2304/aspect))
 const p=c.getContext('2d'),h=1200,w=h*aspect
 p.scale(c.width/w,c.height/h)
 let seed=487
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function gradient(x,y,u,v,...colors){
  const g=p.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
 }
 function poly(color,...points){
  p.fillStyle=color;p.beginPath()
  for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1])
  p.closePath();p.fill()
 }
 function rect(color,x,y,width,height){
  p.fillStyle=color;p.fillRect(x,y,width,height)
 }
 const center=w*.46, span=Math.min(w*.24,485),floor=aspect<1?905:962
 const west=center-span,east=center+span
 const sun=center-span*.32,skyline=aspect<1?332:289
 rect(gradient(0,0,0,450,'#643f4c','#f79c52','#ffdf99'),0,0,w,h)
 const light=p.createRadialGradient(sun,skyline-53,44,sun,skyline-53,410)
 light.addColorStop(0,'#ffffd7');light.addColorStop(.17,'#ffde86dc');light.addColorStop(1,'#ffae4800')
 rect(light,0,0,w,730)
 p.fillStyle='#ffffd8';p.beginPath();p.arc(sun,skyline-53,50,0,Math.PI*2);p.fill()
 for(let i=0;i<90;i++)rect('#ffeaba22',random()*w,random()*390,random()*310,random()*2)
 // A single stepped curtain wall, crossed by narrow galleries and deep pylons.
 const stone=gradient(0,skyline,0,floor,'#dc8747','#aa5340','#453440','#25293a')
 rect(stone,west,skyline,span*2,floor-skyline)
 function gallery(x,y,width,spacing){
  rect('#24152388',x,y,width,spacing*1.45)
  rect('#ffd387aa',x,y,width,1.8)
  for(let i=0;i+spacing<width;i+=spacing){
   rect('#28202aaf',x+i,y+2,spacing*.52,spacing)
   if(random()>.62)rect('#ffcc77',x+i+1,y+3,1.6,2.8)
  }
 }
 for(let j=0;j<3;j++)gallery(west,skyline+15+j*184,span*2,6)
 const bay=span/5
 for(let i=-5;i<=5;i++){
  const x=center+bay*i, top=skyline-(Math.abs(i)===4?100:19)
  const r=bay*.28
  poly('#592a2980',x+r,top+12,x+bay,top+125,x+bay,floor,x+r,floor)
  poly(stone,x-r,top,x+r,top,x+1.48*r,floor,x-r*1.48,floor)
  poly('#401f2c83',x+.33*r,top,x+r,top,x+1.48*r,floor,x+.42*r,floor)
  rect('#ffcf8d88',x-r,top,1.7,floor-top)
  rect('#ffcc7a',x-r,top,r*2,2)
  rect('#50243377',x-r*.48,top+22,r*.35,183)
 }
 // Axial gate with nested battered jambs, large enough to dwarf the galleries.
 for(let i=0;i<5;i++){
  const r=span*(.35-.043*i),top=skyline+124+i*27
  poly(['#6c3430','#d48347','#8a4937','#e7a460','#302134'][i],center-r*.8,top,center+r*.8,top,center+r,floor,center-r,floor)
 }
 rect('#ffc78588',center-1,skyline+234,2,floor-skyline-234)
 // Side walls close in above the viewer and converge toward the floor.
 for(const side of [-1,1]){
  p.save();p.translate(center+side*span,0);p.scale(side,1)
  const run=w*.32, pitch=aspect<1?2.3:1.12
  const ramp=gradient(0,0,run,0,side<0?'#ba6442':'#924333','#5d3540','#1e1b2a')
  poly(ramp,0,skyline-56,run,skyline-56-run*pitch,run,1320,0,floor)
  for(let i=0;i<9;i++){
   const d=run*(Math.pow(1.35,i)-1)/13.9
   const width=(run*.017+3)*Math.pow(1.35,i)
   const top=skyline-56-d*pitch,base=floor+380*d/run
   poly('#1a132477',d,top,d+width,top-width*pitch,d+width*.79,base,d,base)
   poly('#ffc27866',d,top,d+width*.24,top-width*pitch*.24,d+width*.19,base,d,base)
   for(let j=0;j<3;j++){
    const y=skyline+30+j*160-d*(1-j*.36)*pitch
    for(let k=0;k<5;k++){
     const offset=k*width*.21
     rect(random()>.6?'#ffc479':'#361d2a',d+offset,y-offset*(1-j*.36)*pitch,width*.08,4+d*.018)
    }
   }
   if(i===2||i===5){
    const y=top+89,b=width*.77,length=148+i*29
    poly('#6e1721',d,y,d+b,y-b*.5,d+b,y+length,d+b*.5,y+length-22,d,y+length)
    poly('#fcb456',d+b*.17,y+42,d+b*.5,y+24,d+b*.84,y+42,d+b*.5,y+102)
   }
  }
  p.restore()
 }
 // A small cloister garden and reflecting channel, far below the ledge.
 rect(gradient(0,floor,0,h,'#977252','#2a3434'),0,floor,w,h-floor)
 for(let i=0;i<6;i++){
  const y=floor+Math.pow(i,1.6)*11,r=span+(y-floor)*1.65
  rect('#d69c61',center-r,y,r*2,1.6)
  for(let side of [-1,1])for(let j=0;j<35;j++){
   const x=center+side*r*(.15+random()*.84)
   const size=2+random()*6+i*1.7
   rect('#362636',x,y-size,1.8,size)
   p.fillStyle=random()>.5?'#143838':'#254844'
   p.beginPath();p.ellipse(x,y-size,size*.36,size,0,0,Math.PI*2);p.fill()
  }
 }
 poly('#71a295',center-7,floor,center+7,floor,center+span*.38,h,center-span*.38,h)
 rect(gradient(0,270,0,1120,'#ffbf7800','#ffc58b46','#b2afbd77','#14182bc4'),0,270,w,930)
 // Fine stone weathering.
 for(let i=0;i<5600;i++)rect('#ffdbb617',random()*w,random()*h,.7,3+random()*36)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function citadel(parent,part,group){
 const {craft,beat}=ornithopter(parent,part,group)
 const box=new T.BoxGeometry(),steel=0x38303c,stone=0x814839,gold=0xffc061
 function block(x,y,w,h,color,z=-2,lit=false){
  return part(parent,box,color,x,y,z,w,h,.45,lit)
 }
 const sky=part(parent,new T.PlaneGeometry(),0xffffff,0,-.45,-18,1,1,1,true)
 let lastAspect=0
 block(wallX+16,0,32,80,steel)
 // The near wall is a continuous cliff of stone. Narrow gold reveals catch the light.
 for(let i=0;i<8;i++){
  const x=wallX+i*3.25
  block(x+1.3,0,2.6,80,stone,-1.6)
  block(x+.15,0,.3,80,0xbc764b,-1.1)
  block(x+.035,0,.07,80,gold,-.75,true)
  block(x+.46,0,.09,80,steel,-1.1)
  block(x+2.35,0,.46,80,0x562e2a,-1.1)
  for(let j=-3;j<=3;j++){
   block(x+1.38,j*6,1.32,3.65,0x382232,-1)
   block(x+1.38,j*6,.09,3.42,0xffac60,-.6,true)
  }
 }
 for(let i=0;i<4;i++){
  const w=2.14-i*.32,h=3.26-i*.34
  block(wallX+w/2,padY+h/2,w,h,[0x371e1f,0xb27644,0x603231,0x130f18][i],-.26+i*.26)
 }
 block(wallX+.9,padY+1.03,.055,1.95,gold,.8,true)
 const lip=padX-halfPad
 block((lip+wallX)/2,padY-.23,wallX-lip,.46,steel,0)
 block(padX,padY-.05,halfPad*2,.10,gold,.5,true)
 const target=block(padX,padY-.17,precision*2,.11,0xfff0ba,.55,true)
 block(padX+.75,padY-1.62,5.5,.36,stone,0).rotation.z=-.51
 block(padX+1.62,padY-1.92,3.92,.44,steel,-.42).rotation.z=-.89
 block(wallX+.4,padY-2.2,.8,4.4,0x442625,.56)
 for(let i=0;i<12;i++)block(lip+.25+i*.48,padY-.23,.16,.18,0xef7335,.51,true).rotation.z=-.4
 for(const side of [-1,1]){
  const x=padX+side*(halfPad-.04)
  block(x,padY+.15,.06,.36,steel,0)
  block(x,padY+.37,.16,.12,gold,.4,true)
 }
 const shadow=block(padX,padY+.02,2,.08,0x0b111d,.9,true)
 const marker=block(padX,padY+.17,.65,.065,0x77ffdf,.8,true)
 const flag=group(parent);flag.position.set(wallX-.22,padY+3.3,-.6)
 block(wallX-.22,padY+3.3,.48,.1,steel,-.8)
 for(let i=0;i<5;i++)part(flag,box,i%2?0xf56526:0xffdf8a,-.19-i*.28,0,0,.28,.32-.034*i,.15,true)
 function draw(f,lifting,landed,halfWidth,halfHeight){
  const aspect=halfWidth/halfHeight
  if(Math.abs(aspect-lastAspect)>.04){
   sky.material.map?.dispose()
   sky.material.map=courtyard(aspect)
   sky.material.needsUpdate=true
   lastAspect=aspect
  }
  sky.scale.set(halfWidth*2.08,halfHeight*2.08,1)
  sky.position.set((f.x+5.3)*-.028,-.45+(7.6-f.height)*.047,-18)
  craft.position.set(f.x,padY+.73+f.height,5)
  craft.rotation.z=landed?0:-f.vx*.078
  craft.rotation.y=-.21
  beat(f.time,landed?0:lifting?1:.6,landed?.85:.08)
  shadow.visible=aligned(f.x)
  target.material.color.setHex(Math.abs(f.x-padX)<=precision?0x77ffdf:0xfff0ba)
  shadow.position.x=f.x
  marker.material.color.setHex(shadow.visible?0x69ffce:0xfff3bc)
  flag.rotation.z=.42+f.wind*.44
 }
 return draw
}
