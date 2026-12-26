import {ornithopter,citadel,approach,fly,padX} from './maker-flight.js?v=4'
import {hill, ledges, bluffIndex, spawn, step} from './maker-traverse.js?v=1'
import {outcrops, sunset, atlas, shell, spray, dust, backHeight, hitsMouth} from './maker-art.js?v=6'
import * as T from './three/build/three.module.min.js'
const root=document.querySelector('#maker'), get=q=>root.querySelector(q)
const canvas=get('canvas'), note=get('[role]'), [left,act,right]=root.querySelectorAll('.pad button')
const gl=canvas.getContext('webgl2',{antialias:true})
if(!gl){note.textContent='Enable WebGL 2 to play this edition.';throw Error('WebGL unavailable')}
const renderer=new T.WebGLRenderer({canvas,context:gl})

const scene=new T.Scene(), camera=new T.OrthographicCamera(-16,16,9,-9,.1,100)
camera.position.z=45
scene.add(new T.HemisphereLight(0xffebcd,0xa46465,1.8))
const sun=new T.DirectionalLight(0xffdfac,2.6)
sun.position.set(-8,12,6);scene.add(sun)
function group(parent){
 const g=new T.Group();parent.add(g);return g
}
const ridge=group(scene),map=group(scene),ball=new T.SphereGeometry(1,16,10),box=new T.BoxGeometry()
function part(parent,geo,color,x,y,z,w,h,d,flat=false){
 const obj=new T.Mesh(geo,flat?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true}))
 obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
}
const ink=0x21212b,gold=0xffce63

const backdrop=sunset(),portraitSky=sunset(true)
const edge=-.5
const bluffGroup=group(ridge)
const thump=outcrops(bluffGroup,part,ledges,hill)
const shade=part(bluffGroup,ball,0x461f21,0,0,1,.5,.065,.1,true)
const rider=group(ridge)
const legs=[],arms=[],grips=[]
for(const side of [-1,1]){
 const leg=part(rider,box,ink,side*.14,.38,0,.19,.83,.23)
 legs.push(leg)
 const arm=part(rider,box,ink,side*.27,1.07,.12,.15,.7,.17)
 arms.push(arm)
 grips.push(part(rider,box,0xdab48a,side*.37,.74,.25,.045,.72,.06))
 grips.at(-1).rotation.z=side*.55
}
part(rider,new T.CylinderGeometry(.25,.37,.82,8),0x302627,0,1.05,0,1,1,1)
part(rider,ball,ink,0,1.62,0,.29,.37,.29)
part(rider,box,0xfad299,-.15,1.65,.23,.29,.045,.08,true)
part(rider,box,0xc74418,0,1.38,0,.61,.16,.62)
const scarf=part(rider,new T.PlaneGeometry(2,.19,20,1),0xe44b17,1.19,1.38,0,1,1,1,true)
scarf.material.side=T.DoubleSide
const {worm,band,bend}=shell(ridge)
const sprayGroup=group(ridge),plume=dust(sprayGroup)
const surge=group(worm),sand=spray(surge,1150,0xffc174)
const terrainTex=atlas()
terrainTex.wrapS=terrainTex.wrapT=T.RepeatWrapping
terrainTex.repeat.set(3,3)
const terrain=part(map,new T.PlaneGeometry(108,162),0xffffff,0,0,-5,1,1,1,true)
terrain.material.map=terrainTex
const spine=Array.from({length:46},(_,i)=>{
 const b=band(map,1.37,1.28);b.position.y=-2-.58*i
 return b
})
part(map,ball,0x665145,0,-1.72,0,1.33,.57,1.32).name='nose'
const trail=group(map),wake=spray(trail,460,0xffe5a0)
const pilot=group(map)
part(pilot,box,0xf55722,0,-.7,1.55,.16,1.28,.06,true).rotation.z=.21
part(pilot,ball,ink,0,0,1.4,.36,.49,.3)
for(const i of [-1,1])part(pilot,box,gold,.51*i,-.18,1.4,1,.08,.08).rotation.z=-i*.5
const {craft:plane,beat:flap}=ornithopter(map,part,group)
plane.rotation.order='ZXY'
plane.rotation.set(-Math.PI/2,0,-Math.PI/2)
plane.scale.setScalar(.93)
const palace=group(scene)
palace.visible=false
let drawPalace,flightData,pressing=false,skipClick=false
const hook=group(ridge)
const plate=part(hook,box,0x9b6540,0,0,0,1.15,.19,.35)
part(hook,box,0xff9e4d,0,-.17,0,1.1,.21,.2,true)
const hooks=arms.map((arm,i)=>{
 const hand=new T.Vector3(),side=i?1:-1
 const rig=group(hook)
 const shaft=part(rig,box,0xffefaf,0,0,.35,1,.075,.07,true)
 const tip=group(rig)
 part(tip,new T.TorusGeometry(.18,.061,6,16,Math.PI),gold,0,0,0,1,1,1,true).rotation.z=-Math.PI/2
 part(tip,new T.ConeGeometry(.086,.31,6),0xffefaf,-.12,-.14,0,1,1,1,true).rotation.z=1.25
 return ()=>{
  // Track the moving hand, cast out in an arc, then bite under the plate.
  arm.localToWorld(hand.set(0,-.5,0))
  rig.scale.x=side*dir
  const hx=rig.scale.x*(hand.x-x),hy=hand.y-y
  const reach=.53+1.32*tension-.39*roll
  const height=.36+.55*Math.sin(Math.PI*tension)-.73*tension+.23*roll
  tip.position.set(reach,height,.36)
  shaft.position.set((hx+reach)/2,(hy+height+.18)/2,.35)
  shaft.scale.x=Math.hypot(reach-hx,height+.18-hy)
  shaft.rotation.z=Math.atan2(height+.18-hy,reach-hx)
 }
})
let tension=0,roll=0,pull=1
const shadow=part(map,ball,0x572514,0,0,-3,3,.92,.01,true)
shadow.material.transparent=true;shadow.material.opacity=.42
const lane=group(map)
const strip=part(lane,box,0xff2010,0,0,-2,7,100,.1,true)
strip.material.transparent=true
for(const side of [-1,1]){
 part(lane,box,0xffecd6,3.5*side,0,-1,.064,100,.1,true)
 for(let i=-18;i<=22;i+=2)part(lane,box,0x9f2317,3.24*side,i,-1,.48,.19,.1,true).rotation.z=side*.7
}
const spice=group(map)
const gem=part(spice,new T.OctahedronGeometry(),0xffb300,0,0,0,.74,1,.7)
gem.material.emissive.setHex(0xbc4900)
part(spice,new T.TorusGeometry(1.19,.089,6,40),0xfff6af,0,0,0,1,1,1,true)
part(spice,new T.TorusGeometry(1.32,.035,6,40),0x924216,0,0,0,1,1,1,true)
const signal=get('.signal'),meter=get('progress'),sense=get('.sense'),lead=get('#lead')
const nose=map.getObjectByName('nose')
let runner=spawn(),dir=Math.random()<.5?-1:1
let state='ready',x=dir*runner.u,y=runner.y,head=-18,time=0,vy=0,speed=0,score=0,lives=3,combo=0,wave=0,ac
let charge=0,arrival=0,landing=0,flight=0,clock=0,beat=0
let approachSpeed=4.2
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const held=new Set(), clamp=(v,r)=>T.MathUtils.clamp(v,-r,r)
// Low sweeping notes give the thumper, touchdown and flyovers distinct weight.
function rumble(from,to,length){
 if(!ac||ac.state!=='running')return
 const now=ac.currentTime
 for(const ratio of [1,1.5,2.02]){
  const voice=ac.createOscillator(),gain=ac.createGain()
  voice.type='triangle'
  voice.frequency.setValueAtTime(from*ratio,now)
  voice.frequency.exponentialRampToValueAtTime(to*ratio,now+length)
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(.095,now+length*.12)
  gain.gain.exponentialRampToValueAtTime(.001,now+length)
  voice.connect(gain).connect(ac.destination)
  voice.start(now);voice.stop(now+length)
 }
}
function ping(hz){
 if(!ac||ac.state!=='running')return
 const o=ac.createOscillator(),g=ac.createGain()
 o.frequency.value=hz;g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.24)
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.25)
}
get('#audioMaker').onclick=e=>{
 ac??=new AudioContext()
 if(ac.state==='running'){ac.suspend();e.target.textContent='Sound off'}
 else{ac.resume();e.target.textContent='Sound on'}
}

function text(el,str){if(el.textContent!==str)el.textContent=str}
function phase(s,msg,label){
 get('#practice').hidden=!['ready','lost','won','brief','crash','grounded'].includes(s)
 text(get('#practice'),palace.visible&&s!=='won'?'Back to ridge':'Practice landing ↗')
 signal.classList.remove("safe")
 state=s;text(note,msg);text(act.querySelector('span'),label);text(signal,'')
 ping(s==='lost'?90:370)
}
function warning(){return 1.2+charge*.5}
function patrol(){
 wave++
 arrival=time+3.9-Math.min(.5,wave*.06)
 lane.position.x=clamp(x+Math.random()*4-2,12)
 plane.visible=shadow.visible=lane.visible=false
}
// Collect between passes, before the next warning window.
let pair=false
function drop(){
 pair=true
 spice.visible=true
 spice.position.set(clamp(x+(Math.abs(x)>8?-Math.sign(x):Math.random()<.5?-1:1)*5.2,13),10,2)
}
function bar(name,max){
 sense.hidden=false
 text(sense.firstElementChild,name)
 meter.max=max;meter.value=0;meter.setAttribute('aria-label',name)
}
function trailHint(){
 return 'Run '+(dir===1?'left':'right')+' and jump the gaps to the red flag.'
}
function placeRunner(){
 x=dir*runner.u;y=runner.y
}
function approachHint(){
 return 'Thumper active. Move to the '+(dir===1?'left':'right')+' edge.'
}
function summon(){
 head=-18;beat=0
 approachSpeed=4+Math.random()*1.4
 phase('ridge',approachHint(),'Jump')
}
function traverse(dt,steer){
 const result=step(runner,dt,dir*steer)
 if(result==='fall'){
  runner=spawn(runner.index)
  held.clear()
  text(note,'Back on the rocks. '+trailHint())
  rumble(94,34,.3)
 }
 placeRunner()
 if(result==='land'){
  if(runner.index===bluffIndex)return summon()
  text(note,trailHint())
  ping(285+runner.index*55)
 }
}
function action(){
 root.focus({preventScroll:true})
 if(state==='brief'||state==='crash')return launch()
 if(state==='grounded'){enter();return phase('flying','Pulse Lift to slow descent. Brake sideways.','Lift')}
 if(['ready','lost','won'].includes(state)){
  const retry=state==='lost'&&ridge.visible
  if(!retry&&state!=='ready')dir=Math.random()<.5?-1:1
  palace.visible=false;pressing=false;roll=tension=0
  enter()
  time=score=speed=combo=wave=flight=charge=0;lives=3
  map.visible=false;sense.hidden=true;ridge.visible=true
  if(retry){
   x=dir*3.5;y=hill(3.5)
   return summon()
  }
  runner=spawn();placeRunner()
  phase('traverse',trailHint(),'Jump')
 }else if(state==='traverse'){
  runner.buffer=.13
 }else if(state==='ridge'){
  if(dir*x>edge)return
  vy=10.55;phase('air','Clear the teeth. Land anywhere on the back.','Flying')
 }else if(state==='ride')phase('paused','Ride paused','Resume')
 else if(state==='paused')phase('ride','Dodge red. Collect gold.','Pause')
}
function chase(){
 ridge.visible=false;map.visible=true;bar('SPICE',3)
 x=0;spine.forEach(o=>{o.position.x=o.rotation.z=0})
 phase('ride','Get clear of red. Gold spice extends your warning.','Pause')
 patrol();drop();ride(0,0)
}
function ride(dt,steer){
 time+=dt
 speed+=(steer*11-speed)*(1-Math.exp(-7*dt));x=clamp(x+speed*dt,14)
 spine[0].position.x=x
 for(let i=1;i<spine.length;i++){
  const o=spine[i],dx=spine[i-1].position.x-o.position.x
  o.position.x+=dx*(1-Math.exp(-19*dt))
  o.rotation.z=-Math.atan2(dx,.78)
 }
 nose.position.x=trail.position.x=x;trail.position.y=-2
 nose.rotation.z=spine[0].rotation.z=spine[1].rotation.z
 pilot.position.set(spine[2].position.x,-3.26,.29)
 pilot.rotation.z=spine[2].rotation.z
 terrainTex.offset.y=time*.17
 wake(time,true)
 const remaining=arrival-time
 if(spice.visible){
  spice.position.y-=dt*12.5;gem.rotation.y=time*4
  if(Math.hypot(x-spice.position.x,-2-spice.position.y)<1.85){
   spice.visible=pair
   if(pair){pair=false;spice.position.y=3.8}
   score+=150;charge=Math.min(3,charge+1);ping(790)
   text(note,'Spice +150  /  '+warning().toFixed(1)+'s warning')
  }
 }
 if(remaining>0&&remaining<=warning()){
  if(!lane.visible)ping(152)
  lane.visible=true
  text(signal,(wave%2?'HARKONNEN':'SARDAUKAR')+'  '+remaining.toFixed(1)+'s')
  strip.material.opacity=.32+.12*Math.sin(time*13)
 }
 if(!plane.visible&&remaining<=.95)rumble(188,49,1.25)
 plane.visible=shadow.visible=remaining<=.95
 plane.position.set(lane.position.x,0,4)
 shadow.position.x=plane.position.x+.6
 flap(time)
 if(lane.visible&&remaining<=0){
  lane.visible=false;text(signal,'')
  const distance=Math.abs(x-lane.position.x)
  charge=Math.max(0,charge-1)
  if(distance<3.5){
   combo=0;lives--;ping(94);text(note,'Hit! Grip weakened.')
   if(!lives)return phase('lost','You lost your grip.','Retry')
  }else{
   const bonus=distance<5?250:100
   score+=bonus*++combo;ping(450)
   text(note,(bonus===250?'Close call':'Clear')+' × '+combo+'  +'+bonus*combo)
  }
  drop()
 }
 if(remaining<-.72)patrol()
 if(time>=30)briefing()
}

function briefing(){
 enter()
 pressing=false
 if(!drawPalace)drawPalace=citadel(palace,part,group)
 map.visible=ridge.visible=false;palace.visible=true
 flightData=approach()
 bar('LIFT',7)
 phase('brief','Steer to the gold ledge. Pulse Lift to land softly.','Fly')
 text(signal,'The Emperor’s Keep')
}
function launch(){
 enter()
 pressing=false
 flightData=approach()
 phase('flying','Pulse Lift to slow descent. Brake sideways.','Lift')
}
function flightStep(dt,steer){
 const result=fly(flightData,dt,steer,pressing)
 if(!result)return
 pressing=false
 if(result==='landed'){
  const bonus=1000+Math.round(500*(1-Math.abs(flightData.x-padX)/1.05))
  score+=bonus;phase('won','Imperial landing +'+bonus+'  /  '+score+' total','Replay')
  text(signal,'Touchdown')
 }else{
  phase('crash',result,'Retry')
  text(signal,'Approach failed');rumble(117,31,.7)
 }
}
function drawFlight(){
 frame(9,9)
 camera.position.set(0,-.45,45);camera.zoom=1
 const f=flightData
 drawPalace(f,pressing&&f.reserve>0,state==='won',camera.right,camera.top)
 meter.value=f.reserve
 text(lead,'Wind '+(f.wind<0?'◀ ':'▶ ')+Math.abs(f.wind).toFixed(1))
 if(state==='flying'){
  const down=Math.max(0,-f.vy)
  text(signal,'↓ '+down.toFixed(1)+'   '+(f.vx<0?'◀ ':'▶ ')+Math.abs(f.vx).toFixed(1))
  signal.classList.toggle('safe',down<=1.1&&Math.abs(f.vx)<=.78)
  text(note,f.reserve<=0?'Lift exhausted':f.height>3?'Pulse Lift. Keep both speeds green for touchdown.':
   Math.abs(f.x-padX)>1.05?'Center both skids on the gold ledge.':
   down>1.1?'Too fast! Hold Lift.':Math.abs(f.vx)>.78?'Brake '+(f.vx>0?'left.':'right.'):'Aligned. Ease down.')
 }
}
function latch(dt,steer){
 landing+=dt
 x+=dir*approachSpeed*dt
 // Slide off the diving neck onto the shoulder as the hooks go out.
 x-=dir*Math.min(6*dt,Math.max(0,5.7-(head-dir*x)))
 if(state==='land'){
  tension=T.MathUtils.smoothstep(landing,.08,.68)
  if(landing>=.9){
   phase('pull','Hooks set. Hold '+(pull<0?'left':'right')+' or Rotate.','Rotate')
   text(signal,pull<0?'◀ Roll left':'Roll right ▶')
   rumble(168,54,.45)
  }
 }else if(state==='pull'){
  roll=T.MathUtils.clamp(roll+dt*(pressing||steer===pull?1.42:steer?-.93:0),0,1)
  if(roll===1){
   score+=500
   phase('secure','Plate open. The Maker rolls you clear.','Latched')
   text(signal,'Latched  +500')
   rumble(108,46,.86)
   landing=0
  }
 }else if(landing>.75){
  pressing=false;chase();return
 }
 if(landing>4.5)return phase('lost','The worm dove. Hold Rotate to finish the roll.','Retry')
 y=backHeight(head,head-dir*x)-1.75*(1-roll)*tension
 meter.value=tension+roll
 text(lead,state==='secure'?'Latched':state==='land'?'Hooking':(4.5-landing).toFixed(1)+'s')
}

const surface=new T.Shape()
surface.moveTo(-60,-48)
for(let i=-60;i<=60;i+=.25)surface.lineTo(i,-7.4+.31*Math.sin(i*.75)+.17*Math.sin(i*1.34))
surface.lineTo(60,-48)
part(ridge,new T.ShapeGeometry(surface),0xd98948,0,0,8,1,1,1,true)
for(let k=0;k<4;k++){
 const dune=new T.Shape()
 dune.moveTo(-60,-48)
 for(let i=-60;i<=60;i+=.2)dune.lineTo(i,-8.5-2.25*k+.86*Math.cos(i*.29+k*4)+.32*Math.sin(i*.64+k))
 dune.lineTo(60,-48)
 part(ridge,new T.ShapeGeometry(dune),[0xbc6535,0x9e482b,0x713221,0x482021][k],0,0,9+k,1,1,1,true)
}

function leap(dt,steer){
 if(['land','pull','secure'].includes(state)){
  head+=approachSpeed*dt
  latch(dt,steer);return
 }
 if(state==='air'){
  if(!reduced&&Math.abs(vy)<3)dt*=.65
  // Resolve the moving teeth and back even at low frame rates.
  const steps=Math.ceil(dt*240)
  for(let i=0;i<steps&&state==='air';i++)airborne(dt/steps,steer)
  return
 }
 head+=approachSpeed*dt
 if(state==='ridge'){
  x=dir*T.MathUtils.clamp(dir*(x+steer*dt*4),-1.45,ledges[bluffIndex].end-.1)
  y=hill(x*dir)
  const gap=dir*x-head
  if(head>beat-18){
   rumble(102,37,.65);beat+=Math.max(1.15,-head*.22)
  }
  text(note,dir*x>edge?approachHint():'Jump as the mouth rises. Clear the teeth.')
  if(hitsMouth(head,dir*x,y))phase('lost','Caught by the crest. Jump sooner.','Retry')
  else if(gap<1)phase('lost','The worm passed. Jump sooner.','Retry')
 }
}
function airborne(dt,steer){
  head+=approachSpeed*dt
  x+=dt*(steer*1.35-dir*4.4)
  y+=dt*(vy-8*dt);vy-=dt*16;flight+=dt
  const behind=head-dir*x
  if(hitsMouth(head,dir*x,y)){
   phase('lost',vy>0?'Caught on the rise. Jump sooner.':'Into the mouth! Jump a little later.','Retry')
   return
  }
  if(y< -7)return phase('lost','Short of the worm. Wait for the breach.','Retry')
  if(behind<0)return
  const top=backHeight(head,behind)
  if(y<=top){
   y=top
   landing=0
   pull=-dir;bar('GRIP',2)
   phase('land','On the back. Setting both hooks…','Hooking')
   text(signal,'Hooks out')
   rumble(138,32,1.3)
  }
}
function frame(halfWidth,minHeight){
 const h=Math.max(minHeight,halfWidth/aspect)
 camera.top=h;camera.bottom=-h
 camera.left=-h*aspect;camera.right=h*aspect
}
function sky(){
 const narrow=aspect<1.2
 const skyMap=narrow?portraitSky:backdrop
 const crop=Math.min(1,aspect*9/16)
 skyMap.repeat.set(crop,Math.min(1,16/9/aspect))
 skyMap.offset.set((1-crop)*.5,(1-skyMap.repeat.y)*.38)
 scene.background=skyMap
}
function drawChase(){
 frame(10.5,8.6)
 const follow=Math.max(0,16-camera.right)
 camera.position.set(x*follow/14,(camera.top-9)*.19,45)
 camera.zoom=1
 // Use the entire visible sky for the incoming flight, even on tall displays.
 const approach=Math.max(13,(camera.top+camera.position.y+3)/.95)
 plane.position.y=-2+(arrival-time)*approach
 shadow.position.y=plane.position.y-.6
}
function drawRidge(steer){
 sky()
 const narrow=1-T.MathUtils.smoothstep(aspect,.6,1.65)
 // Leave room ahead of the rider for the breach on a fast portrait approach.
 const crossing=state==='ready'||state==='traverse'
 const path=crossing?1:state==='ridge'?T.MathUtils.smoothstep(dir*x,0,3):0
 frame(8.5+1.8*narrow*(1-path),9.8-2.5*path)

 const jumping=state==='air'||(crossing&&!runner.grounded)
 const walking=!jumping&&(state==='ridge'||state==='traverse')&&steer
 bluffGroup.scale.x=worm.scale.x=dir
 rider.scale.x=crossing&&steer?-steer:dir
 thump(reduced||crossing?0:clock)
 shade.visible=(crossing&&runner.grounded)||state==='ridge'
 shade.position.set(dir*x,y,1)
 worm.visible=sprayGroup.visible=!crossing
 if(!crossing){
  worm.position.set(dir*head,0,0)
  bend(head,roll)
  surge.position.y=backHeight(head,0)-3.9
  sand(clock,false)
  plume(clock,head,dir,x,state==='land'?landing*1.3:-1,y)
 }
 hook.visible=['land','pull','secure'].includes(state)
 hook.position.set(x,y,6.65)
 plate.rotation.z=dir*roll*.38
 const crouch=hook.visible?(1-roll)*.72:0
 rider.position.set(x,y,6)
 rider.scale.y=1-.4*crouch
 rider.rotation.z=rider.scale.x*(hook.visible?.24*roll:jumping?.35:walking?.16:.045)
 for(let i=0;i<2;i++){
  const side=i?1:-1
  legs[i].rotation.z=side*(jumping?.77:walking?.65*Math.sin(clock*16):.16)
  arms[i].rotation.z=side*(hook.visible?.32+tension*.91-roll*.6:jumping?1.82:walking?.57*Math.cos(clock*16):.27)
  grips[i].visible=!hook.visible
  if(hook.visible)hooks[i]()
 }
 const fabric=scarf.geometry.attributes.position
 for(let i=0;i<fabric.count;i++){
  const f=(i%21)/20
  fabric.setY(i,(i<21?.095:-.095)+f*(.21*Math.sin(clock*8-f*7)-.14))
 }
 fabric.needsUpdate=true
 const focus=reduced?0:T.MathUtils.smoothstep(flight,0,1.5)
 const shake=reduced||state!=='ridge'?0:.075*T.MathUtils.smoothstep(head,-12,-2)*Math.sin(clock*53)
 const lookAhead=dir*(2+4.2*narrow)
 const start=x*narrow-lookAhead*(1-focus)
 const center=T.MathUtils.lerp(start,x-dir*narrow,focus)
 camera.position.set(T.MathUtils.lerp(center,x-dir*3.8,path),shake+focus*(Math.max(0,y)*.94-1.9+(reduced?0:crouch*.32*Math.sin(landing*32))),45)
 camera.zoom=1+focus*(.48-.08*narrow)
 if(!reduced&&hook.visible)camera.zoom+=.67*T.MathUtils.smoothstep(state==='secure'?1:landing,0,.65)
}
const wideButton=get('#wideMaker')
const viewport=document.querySelector('meta[name=viewport]')
const initialViewport=viewport?.content
function setWide(active){
 root.classList.toggle('wide',active)
 document.documentElement.classList.toggle('maker-playing',active)
 if(viewport)viewport.content=initialViewport+(active?', viewport-fit=cover':'')
 wideButton.setAttribute('aria-pressed',String(active))
 text(wideButton,active?'Exit':'Full screen')
 held.clear()
 root.focus({preventScroll:true})
 if(!active)pause()
}
function enter(){
 if(root.classList.contains('wide'))return
 setWide(true)
 // Keep the viewport-filling layout if the browser declines native fullscreen.
 if(document.fullscreenEnabled)root.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
}
function exit(){
 if(document.fullscreenElement===root)document.exitFullscreen()
 else setWide(false)
}
wideButton.onclick=()=>root.classList.contains('wide')?exit():enter()
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&root.classList.contains('wide'))setWide(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&root.classList.contains('wide')&&!document.fullscreenElement)exit()
})
let aspect=16/9
new ResizeObserver(([entry])=>{
 const {width,height}=entry.contentRect
 if(!width||!height)return
 aspect=width/height
 const scale=Math.min(devicePixelRatio,2,Math.sqrt(2400000/(width*height)))
 renderer.setSize(Math.round(width*scale),Math.round(height*scale),false)
 lastState=null
}).observe(canvas)
for(const [button,key] of [[left,-1],[right,1]]){
 button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);held.add(key)}
 button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>held.delete(key)
 button.oncontextmenu=e=>e.preventDefault()
}
function continuous(){return ['land','pull','flying'].includes(state)}
function release(){pressing=false}
act.onpointerdown=e=>{
 if(state==='traverse'||state==='ridge'){
  e.preventDefault();skipClick=true;action();return
 }
 if(!continuous()){skipClick=false;return}
 e.preventDefault()
 act.setPointerCapture(e.pointerId)
 pressing=true;skipClick=true
}
act.onpointerup=act.onpointercancel=act.onlostpointercapture=release
act.oncontextmenu=e=>e.preventDefault()
act.onclick=e=>{
 if(skipClick&&e.detail){skipClick=false;return}
 action()
}
get('#practice').onclick=()=>{
 score=0
 if(palace.visible&&state!=='won'){
  palace.visible=false;ridge.visible=true;sense.hidden=true
  flight=roll=tension=0
  runner=spawn();placeRunner()
  phase('ready',trailHint(),'Start')
 }else briefing()
}
root.onkeydown=e=>{
 if(e.code==='Space'&&(e.target===get('#audioMaker')||e.target===wideButton||e.target===get('#practice')))return
 if(!['ArrowLeft','ArrowRight','Space'].includes(e.code))return
 e.preventDefault()
 if(e.code==='Space'&&!e.repeat){if(continuous())pressing=true;else action()}
 else if(e.code!=='Space')held.add(e.code==='ArrowLeft'?-1:1)
}
window.addEventListener('keyup',e=>{
 if(e.code==='Space')release()
 if(e.code==='ArrowLeft')held.delete(-1)
 if(e.code==='ArrowRight')held.delete(1)
})
function pause(){
 held.clear();release()
 if(state==='ride')action()
 if(state==='flying')phase('grounded','Flight paused','Resume')
}
window.addEventListener('blur',pause)
map.visible=false
note.textContent=trailHint()
let last=performance.now(),lastState
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
 const steer=Number(held.has(1))-Number(held.has(-1))
 if(['paused','won','lost','grounded','crash','brief'].includes(state)&&state===lastState)return
 if(state==='traverse')traverse(dt,steer)
 else if(state==='ride')ride(dt,steer)
 else if(state==='flying')flightStep(dt,steer)
 else if(['ridge','air','land','pull','secure'].includes(state))leap(dt,steer)
 if(palace.visible)drawFlight()
 else if(map.visible){
  drawChase()
  if(meter.value!==charge)meter.value=charge
  text(lead,warning().toFixed(1)+'s warning')
 }else{
  if(state!=='lost'&&(state!=='ready'||!reduced))clock+=dt
  drawRidge(steer)
 }
 camera.updateProjectionMatrix()
 text(get('b'),palace.visible?'03 / PAD':map.visible?'♥'.repeat(lives)+' '+Math.max(0,Math.ceil(30-time))+'s':
  state==='ready'||state==='traverse'?'GAPS '+runner.index+'/'+bluffIndex:'01 / RIDGE')
 text(get('output'),String(score).padStart(5,'0'))
 lastState=state
 renderer.render(scene,camera)
})
