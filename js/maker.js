import {desert,caravan} from './maker-desert.js?v=2'
import {desertSound} from './maker-sound.js?v=1'
import {route,duration,diveTime,cooldown,laneCenter,passage} from './maker-ride.js?v=1'
import {ornithopter,citadel,approach,fly,padX,precision,aligned,gentle} from './maker-flight.js?v=5'
import {hill, ledges, bluffIndex, spawn, step, crystals, seekers, seekerAt, dodgeCue, stormAt, crumbleTime} from './maker-traverse.js?v=3'
import {outcrops, sunset, atlas, shell, spray, dust, backHeight, hitsMouth} from './maker-art.js?v=8'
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
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const thump=outcrops(bluffGroup,part,ledges,hill,crumbleTime)
const landscape=desert(ridge,part,group,ornithopter,crystals,seekers,seekerAt,reduced)
const {rocks,convoy,gate}=caravan(map,part,group)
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
const mount=group(map)
const spine=Array.from({length:46},(_,i)=>{
 const b=band(mount,1.37,1.28);b.position.y=-2-.58*i
 return b
})
part(mount,ball,0x665145,0,-1.72,0,1.33,.57,1.32).name='nose'
const trail=group(map),wake=spray(trail,460,0xffe5a0)
const ripple=group(trail)
for(const radius of [.84,1.28]){
 const ring=part(ripple,new T.TorusGeometry(radius,.064,5,36),0xfff3ac,0,0,1,1,1,1,true)
 ring.material.transparent=true
}
const pilot=group(mount)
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
let charge=0,target=0,landing=0,flight=0,clock=0,beat=0
let approachSpeed=4.2,impact=0,dive=0,recharge=0,storm=0,cast=0,sound
let ridgeScore=0,rideScore=0,rideCharge=0
const collected=new Set()
const pauseButton=get('#pauseMaker')
const practice=get('#practice')
const actionLabel=act.querySelector('span')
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
 if(ac?.state==='running'){ac.suspend();e.target.textContent='Sound off';return}
 if(!ac){ac=new AudioContext();sound=desertSound(ac)}
 ac.resume();e.target.textContent='Sound on'
}

function text(el,str){if(el.textContent!==str)el.textContent=str}
function phase(s,msg,label){
 practice.hidden=!['ready','lost','finished','won','brief','crash','grounded'].includes(s)
 text(practice,palace.visible?'Back to desert':'Bonus · The Keep ↗')
 pauseButton.hidden=s!=='ride'
 signal.classList.remove('safe')
 state=s;text(note,msg);text(actionLabel,label);text(signal,'')
 if(['lost','finished','won','brief','grounded','paused','crash','ready'].includes(s))sound?.breeze(0)
 ping(s==='lost'?90:370)
}
function warning(){return 1.5+charge*.4}
function hideHazards(){
 plane.visible=shadow.visible=rocks.visible=convoy.visible=lane.visible=false
}
function patrol(){
 hideHazards()
 target=clamp(x+Math.random()*3-1.5,11)
 if(wave>=route.length){
  spice.visible=false
  text(note,'Follow the lights to the sietch.')
  return
 }
 spice.visible=true
 spice.position.set(clamp(x+(Math.abs(x)>8?-Math.sign(x):Math.random()<.5?-1:1)*5.2,13),10,2)
}
function bar(name,max){
 sense.hidden=false
 text(sense.firstElementChild,name)
 meter.max=max;meter.value=0;meter.setAttribute('aria-label',name)
}
function trailHint(){
 return 'Run '+(dir===1?'left':'right')+'. Jump at the arrows. Avoid red seekers.'
}
function placeRunner(){
 x=dir*runner.u;y=runner.y
}
function approachHint(){
 return 'Thumper active. Move to the '+(dir===1?'left':'right')+' edge.'
}
function atFlag(){
 held.clear();pressing=false;storm=0;flight=0;roll=tension=0
 x=dir*3.5;y=hill(3.5);head=-18
 ridgeScore=score
 phase('flag','Start the thumper when you’re ready.','Thump')
 text(signal,'Call the Maker')
}
function summon(){
 head=-18;beat=impact=0
 approachSpeed=4+Math.random()*1.4
 phase('ridge',approachHint(),'Jump')
}
function traverse(dt,steer){
 const before=runner.grounded
 const result=step(runner,dt,dir*steer)
 if(before&&!runner.grounded)sound?.grit(.19,.15)
 if(result==='strike'){
  held.clear()
  text(signal,'Seeker hit')
  text(note,'Back to the last safe ledge.')
  ping(92);sound?.grit(.28,.38)
  return
 }
 if(runner.hit)return
 if(result==='fall'||result==='retry'){
  runner=spawn(runner.checkpoint)
  held.clear()
  text(note,trailHint())
  rumble(94,34,.3)
 }
 placeRunner()
 const prev=storm
 storm=stormAt(runner.u)
 crystals.forEach((c,i)=>{
  if(!collected.has(i)&&Math.hypot(runner.u-c.u,y+1.2-c.y)<.86){
   collected.add(i);score+=150;ping(846)
   text(note,collected.size<=3?'Spice +150 · Extra warning on the ride':'Spice +150 · Warning full')
  }
 })
 if(result==='land'){
  sound?.grit(.26,.27)
  if(runner.index===bluffIndex)return atFlag()
  if(ledges[runner.index].brittle){
   text(note,'Cracked rock! Keep moving.');rumble(155,39,.56)
  }else{
   text(note,trailHint())
   ping(265+runner.index*12)
  }
 }
 if(storm>0&&prev===0)rumble(114,42,1.4)
 const distance=i=>runner.u-seekers[i].u
 let cue=storm>.22?'Sandstorm':''
 if(ledges[runner.index].brittle&&runner.grounded)cue='Rock breaking'
 else if(runner.index===1&&distance(0)>0){
  text(note,'Jump over the low seeker. Aim for the spice.')
  if(distance(0)<3.95&&runner.grounded)cue='Jump over'
 }else if(runner.index===3&&distance(1)>0){
  text(note,'Run under the seeker when it rises, or jump over it.')
  if(runner.grounded)cue=dodgeCue(runner)
 }else if(runner.index===3&&distance(1)<-1){
  text(note,'Run off the edge to drop safely. Jump for spice only when clear.')
  cue='Drop ahead'
 }
 text(signal,cue)
}
function action(){
 root.focus({preventScroll:true})
 if(['brief','crash','won'].includes(state))return launch()
 if(state==='grounded'){enter();return phase('flying','Pulse Lift to slow descent. Brake sideways.','Lift')}
 if(state==='lost'){
  enter()
  if(map.visible)return chase()
  score=ridgeScore;sense.hidden=true
  return atFlag()
 }
 if(state==='ready'||state==='finished'){
  if(state==='finished')dir=Math.random()<.5?-1:1
  enter()
  held.clear();pressing=false;roll=tension=flight=score=storm=0
  map.visible=false;sense.hidden=true;ridge.visible=true
  collected.clear();runner=spawn();placeRunner()
  phase('traverse',trailHint(),'Jump')
 }else if(state==='traverse'){
  runner.buffer=.13
 }else if(state==='flag')summon()
 else if(state==='ridge'){
  if(dir*x>edge)return
  vy=10.55;phase('air','Clear the teeth. Land anywhere on the back.','Flying')
 }else if(state==='ride'&&recharge<=0){
  dive=diveTime;recharge=cooldown
  rumble(116,29,.88);sound?.grit(.8,.34)
 }else if(state==='paused'){
  enter();phase('ride','Steer clear of red or dive under patrols.','Dive')
 }
}
function chase(){
 held.clear();pressing=false
 ridge.visible=false;map.visible=true;bar('SPICE',3)
 score=rideScore;charge=rideCharge
 x=time=speed=combo=wave=dive=recharge=0;lives=3
 spine.forEach(o=>{o.position.x=o.rotation.z=0})
 phase('ride','Steer clear of red or dive under patrols.','Dive')
 patrol();ride(0,0)
}
function ride(dt,steer){
 time=Math.min(duration,time+dt)
 dive=Math.max(0,dive-dt);recharge=Math.max(0,recharge-dt)
 text(actionLabel,dive>0?'Below':recharge>0?Math.max(.1,recharge).toFixed(1)+'s':'Dive')
 ripple.visible=dive>0
 if(ripple.visible)ripple.children.forEach((ring,i)=>{
  const pulse=reduced?.4:(time*2+i*.5)%1
  ring.scale.set(1+pulse,.65+pulse*.5,1)
  ring.material.opacity=1-pulse*.8
 })
 mount.visible=dive===0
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
 gate.visible=time>=duration-5
 gate.position.set(0,1+(duration-time)*5,0)
 if(spice.visible){
  spice.position.y-=dt*12.5;gem.rotation.y=time*4
  if(!dive&&Math.hypot(x-spice.position.x,-2-spice.position.y)<1.85){
   spice.visible=false
   score+=150;charge=Math.min(3,charge+1);ping(790)
   text(note,'Spice +150  /  '+warning().toFixed(1)+'s warning')
  }
 }
 const event=route[wave]
 if(event){
  const remaining=event.at-time
  if(remaining>0&&remaining<=warning()){
   const {kind,width}=event
   if(!lane.visible){
    ping(152)
    text(note,kind==='rock'?'Steer around rock. It blocks dives.':
     kind==='sweep'?'Moving patrol! Watch the sweep.':kind==='convoy'?'Harvester convoy. Dive or go wide.':'Steer clear or dive just before impact.')
   }
   lane.visible=true
   lane.scale.x=width/3.5
   lane.position.x=laneCenter(event,target,remaining)
   const names={rock:'Bedrock',patrol:'Patrol',convoy:'Harvesters',sweep:target>0?'Sweep ▶':'◀ Sweep'}
   text(signal,names[kind]+'  '+remaining.toFixed(1)+'s')
   signal.classList.toggle('safe',Math.abs(x-target)>=width||(dive>=remaining&&kind!=='rock'))
   strip.material.opacity=.27+(reduced?0:.08*Math.sin(time*13))
   if(remaining<=1.25){
    if(!plane.visible&&!rocks.visible&&!convoy.visible)rumble(188,49,1.25)
    rocks.visible=kind==='rock';convoy.visible=kind==='convoy'
    plane.visible=shadow.visible=!rocks.visible&&!convoy.visible
   }
  }
  if(remaining<=0&&lane.visible){
   const result=passage(event,Math.abs(x-target),dive>0)
   charge=Math.max(0,charge-1)
   lane.visible=false;text(signal,'');signal.classList.remove('safe')
   if(!result.points){
    combo=0;lives--;ping(94);text(note,result.label+'! Grip weakened.')
    if(!lives)return phase('lost','You lost your grip. Retry the ride.','Retry')
   }else{
    const points=result.points*++combo
    score+=points;ping(450)
    text(note,result.label+' × '+combo+'  +'+points)
   }
  }
  if(remaining<-.55){wave++;patrol()}
 }
 if(time===duration){
  mount.visible=true;ripple.visible=false;sense.hidden=true
  score+=lives*250
  phase('finished','Home with '+score+' points · Grip bonus +'+lives*250,'Replay')
  text(signal,'Sietch reached')
  rumble(75,172,1.8)
 }
}
function briefing(){
 enter();score=0;held.clear()
 pressing=false
 if(!drawPalace)drawPalace=citadel(palace,part,group)
 map.visible=ridge.visible=false;palace.visible=true
 flightData=approach()
 bar('LIFT',7)
 phase('brief','Land on gold. Aim for the bright center for extra points.','Fly')
 text(signal,'Messiah · The Keep')
}
function launch(){
 enter();score=0
 pressing=false
 flightData=approach()
 phase('flying','Pulse Lift to slow descent. Brake sideways.','Lift')
}
function flightStep(dt,steer){
 const result=fly(flightData,dt,steer,pressing)
 if(!result)return
 pressing=false
 if(result==='landed'){
  const bullseye=Math.abs(flightData.x-padX)<=precision
  score=bullseye?1500:1000
  phase('won','Keep landing · '+score+' points','Replay')
  text(signal,bullseye?'Precision landing':'Touchdown')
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
  signal.classList.toggle('safe',gentle(f)&&aligned(f.x))
  text(note,f.reserve<=0?'Lift exhausted':f.height>3?'Pulse Lift. Green means aligned and slow enough.':
   !aligned(f.x)?'Center both skids on the gold ledge.':
   down>1.1?'Too fast! Hold Lift.':Math.abs(f.vx)>.78?'Brake '+(f.vx>0?'left.':'right.'):'Aligned. Ease down.')
 }
}
function latch(dt,steer){
 landing+=dt
 x+=dir*approachSpeed*dt
 // Slide off the diving neck onto the shoulder as the hooks go out.
 x-=dir*Math.min(6*dt,Math.max(0,5.7-(head-dir*x)))
 if(state==='land'){
  if(pressing){
   cast=landing
   phase('cast','Keep holding to roll the worm.','Hook')
   text(signal,'Hooks out');sound?.hooks()
  }
 }else if(state==='cast'){
  tension=T.MathUtils.smoothstep(landing-cast,.02,.55)
  if(tension===1){
   phase('pull','Hooks set. Hold '+(pull<0?'left':'right')+' or Rotate.','Rotate')
   text(signal,pull<0?'◀ Roll left':'Roll right ▶')
   rumble(168,54,.45);sound?.hooks()
  }
 }else if(state==='pull'){
  roll=T.MathUtils.clamp(roll+dt*(pressing||steer===pull?1.42:steer?-.93:0),0,1)
  if(roll===1){
   score+=500;rideScore=score;rideCharge=Math.min(3,collected.size)
   phase('secure','Plate open. The Maker rolls you clear.','Latched')
   text(signal,'Latched  +500')
   rumble(108,46,.86)
   landing=0
  }
 }else if(landing>1.55){
  pressing=false;chase();return
 }
 if(landing>5)return phase('lost','The worm dove. Hold Hook through the roll.','Retry')
 y=backHeight(head,head-dir*x)-1.75*(1-roll)*tension
 meter.value=tension+roll
 text(lead,state==='secure'?'Latched':state==='land'?'Hook '+(5-landing).toFixed(1)+'s':(5-landing).toFixed(1)+'s')
}

const surface=new T.Shape()
surface.moveTo(-205,-66)
for(let i=-205;i<=205;i+=.25)surface.lineTo(i,-7.4+.31*Math.sin(i*.75)+.17*Math.sin(i*1.34))
surface.lineTo(205,-66)
part(ridge,new T.ShapeGeometry(surface),0xd98948,0,0,8,1,1,1,true)
for(let k=0;k<4;k++){
 const dune=new T.Shape()
 dune.moveTo(-205,-66)
 for(let i=-205;i<=205;i+=.2)dune.lineTo(i,-8.5-2.25*k+.86*Math.cos(i*.29+k*4)+.32*Math.sin(i*.64+k))
 dune.lineTo(205,-66)
 part(ridge,new T.ShapeGeometry(dune),[0xbc6535,0x9e482b,0x713221,0x482021][k],0,0,9+k,1,1,1,true)
}

function leap(dt,steer){
 if(['land','cast','pull','secure'].includes(state)){
  head+=approachSpeed*dt
  latch(dt,steer);return
 }
 if(state==='air'){
  if(!reduced&&Math.abs(vy)<3.6)dt*=.49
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
   impact=clock;rumble(106,32,.6);beat+=Math.max(1.9,-head*.37)
  }
  if(head>=-8.45&&head-approachSpeed*dt< -8.45){
   rumble(152,25,1.2);sound?.grit(1.6,.54);ping(710)
  }
  const now=dir*x<=edge&&head>=-8.45&&head<=-5.85
  signal.classList.toggle('safe',now)
  text(signal,now?'Jump':head< -8.45?'':'Breach')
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
   phase('land','Hold Hook or Space to set both hooks and roll.','Hook')
   text(signal,'Hold Hook')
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
 const event=route[wave]
 if(event){
  const remaining=event.at-time
  const height=-2+remaining*(camera.top+camera.position.y+4)/1.25
  const center=laneCenter(event,target,remaining)
  plane.position.set(center,height,4);flap(time)
  shadow.position.set(center+.6,height-.6,-3)
  rocks.position.set(center,height,3);rocks.scale.x=event.width/3
  convoy.position.set(center,height,3)
 }
 if(gate.visible)gate.position.x=x*T.MathUtils.smoothstep(time,duration-3,duration)
 const arrival=T.MathUtils.smoothstep(time,duration-4,duration)
 if(!reduced)camera.zoom=1+arrival*.18+.25*(1-T.MathUtils.smoothstep(time,0,1))
 camera.position.x=T.MathUtils.lerp(camera.position.x,x,arrival)
}
function drawRidge(steer){
 sky()
 const narrow=1-T.MathUtils.smoothstep(aspect,.6,1.65)
 // Leave room ahead of the rider for the breach on a fast portrait approach.
 const crossing=['ready','traverse','flag'].includes(state)
 const path=crossing?1:state==='ridge'?T.MathUtils.smoothstep(dir*x,0,3):0
 frame(8.5+1.8*narrow*(1-path),9.8-2.5*path)

 const jumping=state==='air'||(crossing&&!runner.grounded)
 const walking=!jumping&&!runner.hit&&(state==='ridge'||state==='traverse')&&steer
 bluffGroup.scale.x=worm.scale.x=dir
 rider.scale.x=crossing&&steer?-steer:dir
 thump(reduced||crossing?0:Math.min(.5,clock-impact),runner.cracks,reduced)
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
 hook.visible=['cast','pull','secure'].includes(state)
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
 const focus=T.MathUtils.smoothstep(flight,0,1.5)
 const shake=reduced||state!=='ridge'?0:.18*T.MathUtils.smoothstep(head,-15,-5)*Math.sin(clock*53)
 const lookAhead=dir*(2+4.2*narrow)
 const start=x*narrow-lookAhead*(1-focus)
 const center=T.MathUtils.lerp(start,x-dir*narrow,focus)
 camera.position.set(T.MathUtils.lerp(center,x-dir*3.8,path),shake+focus*(Math.max(0,y)*.94-1.9+(reduced?0:crouch*.32*Math.sin(landing*32))),45)
 camera.zoom=reduced?1:1+focus*(.48-.08*narrow)
 if(!reduced&&(hook.visible||state==='land')){
  camera.zoom+=.67*T.MathUtils.smoothstep(state==='secure'?1:landing,0,.65)
  if(state==='secure')camera.zoom-=1.02*T.MathUtils.smoothstep(landing,.2,1.55)
 }
 landscape(camera,clock,dir,runner,crossing,storm,collected,state==='ready')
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
function continuous(){return ['land','cast','pull','flying'].includes(state)}
function release(){pressing=false}
act.onpointerdown=e=>{
 if(state==='traverse'||state==='ridge'||state==='ride'){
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
practice.onclick=()=>{
 if(palace.visible){
  score=0;pressing=false;held.clear();root.focus({preventScroll:true})
  palace.visible=false;ridge.visible=true;sense.hidden=true
  flight=roll=tension=storm=0;collected.clear()
  runner=spawn();placeRunner()
  phase('ready',trailHint(),'Start')
 }else briefing()
}
pauseButton.onclick=()=>{root.focus({preventScroll:true});pause()}
root.onkeydown=e=>{
 if(e.code==='KeyP'&&!e.repeat&&state==='ride')return pause()
 if(e.code==='Space'&&[get('#audioMaker'),wideButton,practice,pauseButton].includes(e.target))return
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
 if(state==='ride')phase('paused','Ride paused','Resume')
 if(state==='flying')phase('grounded','Flight paused','Resume')
}
window.addEventListener('blur',pause)
map.visible=false
note.textContent=trailHint()
let last=performance.now(),lastState
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
 const steer=Number(held.has(1))-Number(held.has(-1))
 if(['paused','finished','won','lost','grounded','crash','brief'].includes(state)&&state===lastState)return
 if(state==='traverse')traverse(dt,steer)
 else if(state==='ride')ride(dt,steer)
 else if(state==='flying')flightStep(dt,steer)
 else if(['ridge','air','land','cast','pull','secure'].includes(state))leap(dt,steer)
 if(sound&&ac.state==='running'){
  const active=['traverse','flag','ridge','air','land','cast','pull','secure','ride','flying'].includes(state)
  sound.breeze(active ? .32+storm*.7+(state==='ride'&&!dive ? .46 : 0) : 0)
 }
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
 const distance=map.visible?time/duration:palace.visible?0:runner.index/bluffIndex
 root.style.setProperty('--distance',String(distance))
 const fade=state==='secure'?T.MathUtils.smoothstep(landing,.65,1.55):state==='ride'?1-T.MathUtils.smoothstep(time,0,.65):0
 canvas.style.opacity=reduced?'1':String(1-fade)
 text(get('b'),palace.visible?'KEEP':state==='finished'?'HOME':map.visible?'♥'.repeat(lives)+' '+Math.max(0,Math.ceil(duration-time))+'s':
  state==='ready'||state==='traverse'?'PASS '+runner.index+'/'+bluffIndex:'RIDGE')
 text(get('output'),String(score).padStart(5,'0'))
 lastState=state
 renderer.render(scene,camera)
})
