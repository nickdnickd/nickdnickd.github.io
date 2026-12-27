import * as T from './three/build/three.module.min.js'

// Two distant stone shelves slide beneath the fixed sunset at different speeds.
function horizon(parent,part,depth,color,light){
 const c=document.createElement('canvas')
 c.width=2048;c.height=384
 const p=c.getContext('2d')
 for(let i=0;i<30;i++){
  const x=i*72-58,w=24+87*Math.sin(i*12+depth)**2,y=50+225*Math.cos(i*4+depth)**2
  p.fillStyle=color
  p.beginPath()
  p.moveTo(x-90,384);p.lineTo(x-12,y+83);p.lineTo(x,y)
  p.lineTo(x+w*.7,y-3);p.lineTo(x+w,y+20);p.lineTo(x+w+8,y+112)
  p.lineTo(x+w+98,384);p.fill()
  p.fillStyle=light
  for(let j=0;j<5;j++)p.fillRect(x+6*j,y+8+j*3,2,40+j*17)
 }
 const layer=part(parent,new T.PlaneGeometry(64,12),0xffffff,0,0,-depth,1,1,1,true)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping
 layer.material.map=tex;layer.material.transparent=true;layer.material.depthWrite=false
 return (x,y,speed)=>{
  layer.position.set(x,y,-depth)
  tex.offset.x=x*speed/64
 }
}

export function desert(parent,part,group,ornithopter,crystals,seekers,seekerAt,reduced){
 const far=horizon(parent,part,14,'#c2683966','#ffc78255')
 const near=horizon(parent,part,10,'#83322788','#ec9c5655')
 const {craft,beat}=ornithopter(parent,part,group)
 craft.scale.setScalar(.23)
 const ball=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry()
 // The seekers face the oncoming rider. Paired swept fins bracket a lit red eye.
 const drones=seekers.map(()=>{
  const drone=group(parent)
  const casing=0x261d29
  part(drone,ball,casing,0,0,0,.7,.33,.36,true)
  part(drone,box,0xe43626,.39,0,.16,.12,.55,.32,true)
  part(drone,ball,0xff2b12,.5,0,.32,.21,.21,.1,true)
  part(drone,ball,0xfff2bb,.57,0,.43,.085,.09,.05,true)
  part(drone,box,casing,.77,0,0,.5,.046,.07,true)
  const fins=[]
  for(const side of [-1,1]){
   const fin=group(drone)
   fin.position.set(-.1,side*.14,0)
   part(fin,box,casing,-.33,0,0,.84,.15,.18,true)
   part(fin,box,0xf23818,-.68,0,.1,.19,.15,.18,true)
   fins.push(fin)
  }
  const glow=part(drone,new T.TorusGeometry(.89,.033,5,32),0xff3812,0,0,-.3,1,1,1,true)
  glow.material.transparent=true
  return {drone,fins,glow}
 })
 const footprints=Array.from({length:12},()=>{
  const print=part(parent,ball,0x723320,0,0,2,.12,.05,.02,true)
  print.visible=false
  return print
 })
 let count=0,previous=Infinity
 const gems=crystals.map(()=>{
  const g=group(parent)
  part(g,new T.OctahedronGeometry(),0xffab12,0,0,0,.32,.57,.32).material.emissive.setHex(0xda5600)
  part(g,new T.TorusGeometry(.66,.045,5,26),0xfff0a0,0,0,0,1,1,1,true)
  part(g,new T.TorusGeometry(.75,.025,5,26),0x793a1a,0,0,0,1,1,1,true)
  return g
 })
 const haze=part(parent,new T.PlaneGeometry(100,80),0xffbd69,0,0,13,1,1,1,true)
 haze.material.transparent=true;haze.material.depthWrite=false
 const streaks=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(240*6),3)
 streaks.setAttribute('position',pos)
 const wind=new T.LineSegments(streaks,new T.LineBasicMaterial({color:0xffefb3,transparent:true,depthWrite:false}))
 wind.frustumCulled=false;parent.add(wind)
 return (camera,t,dir,runner,crossing,storm,collected,ready)=>{
  const cx=camera.position.x
  far(cx,-2.85,.11);near(cx,-4.95,.32)
  const motion=reduced?0:t
  craft.position.set(cx+17-(motion*2.4+12)%36,3.55+.32*Math.sin(motion),-7)
  craft.rotation.y=Math.PI
  beat(motion)
  const u=runner.u
  gems.forEach((g,i)=>{
   const c=crystals[i]
   g.visible=crossing&&!collected.has(i)
   g.position.set(dir*c.u,c.y,3)
   g.children[0].rotation.y=motion*3
  })
  if(ready||!crossing||Math.abs(previous-u)>3){
   for(const mark of footprints)mark.visible=false
   previous=u
  }else if(runner.grounded&&Math.abs(previous-u)>.58){
   const mark=footprints[count++%footprints.length]
   mark.position.set(dir*u,runner.y-.07,2)
   mark.index=runner.index;mark.visible=true;previous=u
  }
  for(const mark of footprints)if(runner.cracks.has(mark.index))mark.visible=false
  drones.forEach(({drone,fins,glow},i)=>{
   const pos=seekerAt(seekers[i],runner.elapsed)
   drone.visible=crossing
   drone.position.set(dir*pos.u,pos.y,4)
   drone.scale.x=dir
   const tilt=.55+.15*Math.sin(19*motion+i)
   fins[0].rotation.z=tilt;fins[1].rotation.z=-tilt
   glow.material.opacity=.65+.22*Math.sin(6*motion)
  })
  haze.position.x=cx
  haze.material.color.setHex(runner.hit?0xfd3720:0xffbd69)
  haze.material.opacity=runner.hit ? .21 : .38*storm
  wind.position.x=cx
  wind.material.opacity=.32+.34*storm
  streaks.setDrawRange(0,2*Math.floor(38+202*storm))
  for(let i=0;i<streaks.drawRange.count/2;i++){
   const x=(i*13.734+motion*(5+i%7+storm*19))%52-26,y=i*7.119%28-14
   pos.setXYZ(2*i,x,y,14)
   pos.setXYZ(2*i+1,x+.05+i%4*.065+storm*.73,y+.025,14)
  }
  pos.needsUpdate=true
 }
}

export function caravan(parent,part,group){
 const convoy=group(parent),rocks=group(parent),gate=group(parent),box=new T.BoxGeometry()
 for(const i of [-1,0,1]){
  const harvester=group(convoy)
  harvester.position.set(i*3.1,i*.52,0)
  for(const side of [-1,1]){
   part(harvester,box,0x32292b,side*.87,0,0,.6,3,.56)
   for(let j=-3;j<=3;j++)part(harvester,box,0x796250,side*.87,j*.4,.34,.6,.15,.15)
  }
  part(harvester,box,0xb35724,0,0,.54,1.54,2.5,.65)
  part(harvester,box,0x272333,0,-.68,.92,1.4,.44,.27)
  for(let j=0;j<4;j++)part(harvester,box,0xe9b35d,0,.24+j*.29,.96,1.21,.11,.13)
  part(harvester,box,0xffdb7a,0,-1.25,.95,1.52,.14,.16,true)
 }
 const stone=new T.DodecahedronGeometry()
 for(let i=-3;i<=3;i++){
  const b=part(rocks,stone,i%2?0x754331:0x573539,i*.68,Math.cos(i*4)*.56,0,1.04,1.48,.95)
  b.rotation.z=i*2
 }
 // Dark rock walls frame the opening of the sietch at the end of the basin.
 for(const side of [-1,1]){
  for(let i=0;i<10;i++){
   const b=part(gate,stone,i%2?0x874f36:0x583338,side*(6.2+2.5*i),Math.cos(i*5)*1.6,0,3,3.3,1.5)
   b.rotation.z=i*1.8
  }
  part(gate,box,0x342435,side*3.8,0,1,1,4,1.5)
  part(gate,box,0xb46937,side*3.35,0,2,.09,4,.2,true)
  for(let k=0;k<3;k++){
   part(gate,box,0x59302d,side*(4.7+k*.62),1.9+k*.5,2,.57,3,.48)
   part(gate,box,0xffbf68,side*(4.7+k*.62),1.1+k*.5,2.4,.1,1.2,.1,true)
  }
  for(let i=-1;i<=1;i++)part(gate,box,0xffc769,side*3.8,i*1.1,2,.64,.18,.1,true)
 }
 part(gate,box,0x352831,0,1.75,0,7,1.8,.3)
 part(gate,box,0x794131,0,2.65,1,7.3,.16,.26)
 for(const side of [-1,1]){
  part(gate,box,0xc27948,side*1.96,1.8,1,2.4,.067,.2,true)
  part(gate,box,0x542528,side*2.58,3.56,1,.72,1.62,.4)
 }
 part(gate,box,0xf6b767,0,1.8,1,.83,.83,.35,true).rotation.z=Math.PI/4
 part(gate,box,0x452634,0,1.8,1.23,.49,.49,.1,true).rotation.z=Math.PI/4
 for(let i=-3;i<=3;i++)part(gate,box,0xffc769,i,.85,1,.47,.12,.1,true)
 return {convoy,rocks,gate}
}
