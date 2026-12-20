import * as T from '../js/echo-three/build/three.module.min.js'
import {create,islands,dirs} from './world.mjs'
import * as music from './music.mjs?v=jade2'
const $=s=>document.querySelector(s),board=$('#board'),hint=$('#hint')
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
board.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,100)
camera.position.set(0,13,9);camera.lookAt(0,0,0)
const light=new T.DirectionalLight(0xffe1bc,2.2)
light.position.set(-4,8,4);scene.add(light,new T.HemisphereLight(0xdfeaff,0x7765dc,1.7))
const cube=new T.BoxGeometry(),materials=new Map()
function mesh(parent,geo,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.8}))
 const o=new T.Mesh(geo,materials.get(color));o.position.set(x,y,z);parent.add(o);return o
}
function box(parent,c,x,y,z,w,h,d){
 const o=mesh(parent,cube,c,x,y,z);o.scale.set(w,h,d);return o
}
const group=parent=>{const o=new T.Group();parent.add(o);return o}
const stars=new T.BufferGeometry(),xyz=[]
for(let i=0;i<1600;i++)xyz.push(Math.random()*46-23,-6-Math.random()*3,Math.random()*40-20)
stars.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
scene.add(new T.Points(stars,new T.PointsMaterial({color:0xc8dfff,size:.028})))
const planet=group(scene)
mesh(planet,new T.IcosahedronGeometry(.77,1),0xbe6273,0,0,0)
const ring=mesh(planet,new T.TorusGeometry(1.14,.045,6,48),0xffcd92,0,0,0)
ring.rotation.x=.4;planet.rotation.z=.38
const palette=[0xffb553,0x62ffe0,0xee8aff],dark=0x152036,green=0x6cffe1
const world=group(scene),actors=[],knobs=[],dots=[],tiles=[]
const x=p=>p%7-3,z=p=>Math.floor(p/7)-3
let level=0,game,gate,state,time=0,held=null,timer=0,off=false,started=false,transition=0,notice=0
function actor(i){
 const a=group(world),color=palette[i]
 // Tiny touring astronauts with contrasting helmets and instrument packs.
 box(a,dark,0,.33,-.16,.51,.4,.25)
 box(a,color,0,.34,0,.43,.35,.34)
 box(a,color,0,.71,0,.62,.51,.51)
 box(a,0x111833,0,.71,.19,.55,.31,.19)
 for(const side of [-1,1]){
  box(a,dark,.14*side,.12,.02,.18,.2,.26)
  box(a,color,.28*side,.33,0,.12,.22,.2)
  box(a,0xe9ffff,.115*side,.72,.29,.052,.105,.02)
 }
 if(i===1)box(a,color,0,1,-.08,.08,.24,.22).rotation.x=-.5
 if(i===2)box(a,color,0,.98,0,.38,.13,.15)
 return a
}
function speaker(xp,zp){
 box(world,dark,xp,.45,zp,.59,.98,.54)
 for(const y of [.3,.7]){
  box(world,0x55618b,xp,y,zp+.28,.36,.32,.06)
  box(world,0x131c36,xp,y,zp+.32,.23,.22,.05)
 }
}
function load(n){
 level=n;game=create(n);state=game.state();transition=0;held=null
 world.clear();actors.length=knobs.length=dots.length=tiles.length=0
 $('#chapter').textContent='CINDER   /   0'+(n+1)+'  OF  04'
 $('#title').textContent=game.room.name
 for(const [p,c] of [...game.map].entries()){
  if(c==='.')continue
  const a=x(p),b=z(p)
  box(world,0x202846,a,-.39,b,.985,.65,.985)
  const top=box(world,c==='E'?0x498787:(a+b)%2?0x415578:0x394c70,a,-.09,b,.97,.18,.97)
  top.userData.p=p;tiles.push(top)
  if(!game.map[p+7]||game.map[p+7]==='.')box(world,0x7192bd,a,-.27,b+.495,.57,.05,.02)
  if(c==='A'){
   box(world,0x251934,a,.017,b,.9,.06,.9)
   const pad=box(world,0xf56489,a,.052,b,.8,.055,.8)
   box(world,0x542849,a,.084,b,.56,.02,.56)
   box(world,0xffedc4,a,.102,b,.25,.02,.25).rotation.y=.785
   knobs.push({pad,p})
  }
 }
 gate=group(world)
 for(const s of [-1,1]){
  speaker(s*.72,-3)
  box(gate,0xff6383,s*.37,.45,-3,.09,.94,.1)
 }
 for(const y of [.26,.6])box(gate,0xff6587,0,y,-3,.82,.095,.095)
 for(let i=0;i<game.pads.length;i++)actors.push(actor(i))
 for(let i=0;i<(actors.length-1)*4;i++)dots.push(box(world,palette[1+Math.floor(i/4)],0,.13,0,.14,.04,.14))
 sync(true)
}
function sync(snap=false){
 const old=state;state=game.state()
 actors.forEach((a,i)=>{
  const p=state.band[i];a.visible=p!==undefined
  if(a.visible&&(snap||old.band[i]===undefined))a.position.set(x(p),0,z(p))
 })
 dots.forEach((d,i)=>{
  const p=state.path.at(-2-i);d.visible=p!==undefined
  if(d.visible)d.position.set(x(p)+.12*(i%2),.14,z(p))
 })
 for(const {pad,p} of knobs){
  const lit=state.band.includes(p)
  pad.material=materials.get(lit||state.won?green:0xf56489)
  if(lit&&!old.band.includes(p))music.cue(game.pads.indexOf(p))
 }
 if(state.won&&!old.won)music.cue(0,true)
 const members=state.band.filter(p=>p!==undefined).length
 music.mix(level===3&&state.won?(state.finished?4:3):members-1)
 hint.textContent=state.won?'The speakers are live. Walk between them.':game.room.hint
 if(state.finished){
  held=null
  if(level===3){
   $('#title').textContent='Survive This City'
   hint.textContent='P. on bass. You on guitar. For a few bars, everybody’s here.'
   $('#chapter').textContent='CINDER   /   FULL BAND'
   $('#echo [data-action=reset]').textContent='Replay'
   music.cue(0,true)
  }else{transition=time+.65;hint.textContent='Next island…'}
 }
 $('#echo [data-action=undo]').disabled=!state.steps
}
function move(dir){
 if(transition)return
 if(dir==='reset'){
  if(state.finished)music.replay()
  load(state.finished?0:level)
  $('#echo [data-action=reset]').textContent='Reset'
  return
 }
 if(state.finished)return
 if(game.step(dir))sync()
 else if(dir!=='undo'){notice=time+.6;held=null}
}
const sound=$('#sound')
let attempt=0
function showSound(){
 const playing=!off&&music.running()
 sound.textContent=playing?'♪ Mute':'♪ Play sound'
 started=playing
}
function unlock(){
 if(off||(started&&music.running()))return
 const id=++attempt
 music.enable(showSound).then(showSound).catch(()=>{
  if(id===attempt&&!off&&!music.running())sound.textContent='♪ Retry'
 })
}
sound.onclick=()=>{
 if(!off&&music.running()){off=true;music.mute();showSound()}
 else{off=false;unlock();showSound()}
}
// Touch activation can arrive only on release. Retry suspended sessions there.
board.addEventListener('pointerup',unlock)
$('#controls').addEventListener('pointerup',unlock)
document.addEventListener('visibilitychange',showSound)
const keyMap={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',w:'up',a:'left',s:'down',d:'right',' ':'wait',z:'undo',r:'reset'}
function press(dir){
 unlock();held=dir in dirs&&dir!=='wait'?dir:null;timer=time+.32;move(dir)
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const d=keyMap[e.key.toLowerCase()]
 if(!d)return
 e.preventDefault();if(!e.repeat)press(d)
})
window.addEventListener('keyup',e=>{if(held===keyMap[e.key.toLowerCase()])held=null})
window.addEventListener('blur',()=>held=null)
document.querySelectorAll('#echo [data-action]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.action)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>held=null
 b.onclick=e=>{if(!e.detail)press(b.dataset.action)}
})
const ray=new T.Raycaster()
renderer.domElement.onpointerdown=e=>{
 unlock()
 const r=board.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 const p=ray.intersectObjects(tiles)[0]?.object.userData.p
 if(p===undefined)return
 const a=state.band[0],dx=x(p)-x(a),dz=z(p)-z(a)
 move(dx===0&&dz===0?'wait':Math.abs(dx)>Math.abs(dz)?dx>0?'right':'left':dz>0?'down':'up')
}
function resize(){
 const w=board.clientWidth,h=board.clientHeight
 if(!w||!h)return
 const size=Math.max(8.6,7.85*h/w)
 camera.top=size/2;camera.bottom=-size/2;camera.right=size*w/h/2;camera.left=-camera.right
 camera.updateProjectionMatrix();renderer.setSize(w,h,false)
 planet.position.set(camera.right*.69,-4,-(size*.39+2.25)/.82)
}
materials.set(green,new T.MeshStandardMaterial({color:green}))
new ResizeObserver(resize).observe(board);resize();load(0)
let previous=performance.now()
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,(now-previous)/1000);previous=now;time+=dt
 if(transition&&time>=transition)load(level+1)
 if(held&&time>=timer){move(held);timer=time+.19}
 planet.rotation.y=time*.08
 gate.position.y+=((state.won?-1.45:0)-gate.position.y)*dt*12
 gate.visible=gate.position.y> -1.25
 actors.forEach((a,i)=>{
  if(!a.visible)return
  const p=state.band[i],k=Math.min(1,dt*19)
  const dx=x(p)-a.position.x,dz=z(p)-a.position.z
  a.position.x+=dx*k;a.position.z+=dz*k
  a.position.y=.19+.042*Math.sin(time*4+i)+Math.min(.18,Math.hypot(dx,dz)*.3)
  a.rotation.z=notice>time&&!i?.1*Math.sin(time*45):0
 })
 renderer.render(scene,camera)
})
