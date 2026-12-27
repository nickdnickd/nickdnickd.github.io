import * as T from './three/build/three.module.min.js'

const tau=Math.PI*2
let seed=292
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const p=c.getContext('2d')
 draw(p)
 const pixels=p.getImageData(0,0,w,h)
 for(let i=0;i<pixels.data.length;i+=4){
  const v=(rand()-.5)*12
  for(let j=0;j<3;j++)pixels.data[i+j]+=v
 }
 p.putImageData(pixels,0,0)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}
function fill(p,colors,h){
 const g=p.createLinearGradient(0,0,0,h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 p.fillStyle=g;p.fillRect(0,0,p.canvas.width,h)
}
export function sunset(portrait=false){
 return paint(1600,900,p=>{
  fill(p,['#394550','#e68249','#ffdf96','#db9250','#a34125'],900)
  const sx=portrait?884:1190
  const glow=p.createRadialGradient(sx,233,85,sx,233,560)
  glow.addColorStop(0,'#fff1b6');glow.addColorStop(.23,'#ffd270aa');glow.addColorStop(1,'#ffa95100')
  p.fillStyle=glow;p.fillRect(0,0,1600,900)
  p.fillStyle='#fff6d0';p.beginPath();p.arc(sx,233,91,0,tau);p.fill()
  for(let i=0;i<120;i++){
   p.fillStyle='rgba(255,227,178,'+rand()*.12+')'
   p.fillRect(rand()*1600,100+rand()*290,rand()*530,rand()*3)
  }
  for(let k=0;k<3;k++){
   p.fillStyle=['#d89361','#c0764d','#a95636'][k]
   p.beginPath();p.moveTo(0,900)
   for(let x=0;x<=1600;x+=4){
    const a=x*.008+k*8
    const y=417+k*59-110*Math.min(.86,Math.max(0,Math.cos(a)+.15*Math.sin(a*6))**4)-rand()*6
    p.lineTo(x,y)
   }
   p.lineTo(1600,900);p.fill()
  }
  for(let k=0;k<7;k++){
   const y=438+65*k
   const g=p.createLinearGradient(0,y-65,0,y+100)
   g.addColorStop(0,'#ffcd76');g.addColorStop(.42,'#e48a43');g.addColorStop(1,'#963d28')
   p.fillStyle=g;p.beginPath();p.moveTo(0,900)
   for(let x=0;x<=1600;x+=4)p.lineTo(x,y+46*Math.sin(x*.006+k*4)+13*Math.cos(x*.014+k))
   p.lineTo(1600,900);p.fill()
  }
 })
}
export function atlas(){
 return paint(1024,1536,p=>{
  fill(p,['#db9156','#eaa658','#db9156'],1536)
  for(let i=0;i<110;i++){
   const x=rand()*1024,y=rand()*1536,s=.25+rand()*1.2
   for(const offset of [-1536,0,1536]){
    p.save();p.translate(x,y+offset);p.rotate(-.55+randAngle(i));p.scale(s,s)
    p.beginPath();p.moveTo(-110,27);p.quadraticCurveTo(-7,-72,110,35);p.quadraticCurveTo(2,-12,-110,27)
    p.fillStyle='#a448223b';p.fill();p.strokeStyle='#ffdb8e70';p.lineWidth=2;p.stroke()
    p.restore()
   }
  }
  function randAngle(i){return Math.sin(i)*.35}
  for(let i=0;i<30;i++){
   const x=rand()*1024,y=90+rand()*1350
   for(let k=0;k<6;k++){
    const r=rand()*26+4,u=x+rand()*45,v=y+rand()*45
    p.beginPath();p.moveTo(u-r,v);p.lineTo(u+r,v-r);p.lineTo(u+2*r,v+r);p.lineTo(u,v+r)
    p.fillStyle='#833b25aa';p.fill()
    p.beginPath();p.moveTo(u-r,v);p.lineTo(u,v-r);p.lineTo(u+r,v-r);p.lineTo(u,v+r)
    p.fillStyle='#80432e';p.fill();p.strokeStyle='#f4bc71';p.stroke()
   }
  }
 })
}
export function hide(){
 return paint(1024,256,p=>{
  fill(p,['#251d1c','#79594a','#a88464','#82634f','#473026','#201917'],256)
  for(let i=0;i<5000;i++){
   p.fillStyle=rand()<.5?'#1c15153a':'#ffc78f26'
   p.fillRect(rand()*1024,rand()*256,1+rand()*6,rand()*56)
  }
  for(let x=0;x<1024;x+=32){
   p.strokeStyle='#241c19aa';p.lineWidth=2;p.beginPath();p.moveTo(x,0);p.lineTo(x+rand()*11,92);p.lineTo(x-3,256);p.stroke()
  }
 })
}
export function shell(scene){
 const tube=new T.CylinderGeometry(1,.94,1,48,1,true)
 const armor=new T.MeshStandardMaterial({map:hide(),roughness:.94,side:T.DoubleSide})
 function band(parent,r,length){
  const b=new T.Mesh(tube,armor)
  b.scale.set(r,length,r)
  parent.add(b)
  return b
 }
 const worm=new T.Group();scene.add(worm)
 // Adjacent plates share the same rim, including when the neck is pitched.
 const sides=48,plates=24,rows=plates*2
 const skin=new T.CylinderGeometry(1,1,1,sides,rows,true)
 const surface=skin.attributes.position
 surface.setUsage(T.DynamicDrawUsage)
 const hideMap=armor.map.clone()
 hideMap.wrapS=hideMap.wrapT=T.RepeatWrapping
 hideMap.repeat.y=plates
 hideMap.needsUpdate=true
 const body=new T.Mesh(skin,new T.MeshStandardMaterial({map:hideMap,roughness:.94,side:T.DoubleSide}))
 body.frustumCulled=false
 worm.add(body)
 const jaw=new T.Group(),lip=new T.Group()
 worm.add(jaw);jaw.add(lip);lip.rotation.y=.82
 const maw=new T.Mesh(new T.CircleGeometry(3.89,72),new T.MeshBasicMaterial({color:0x110d12}))
 lip.add(maw)
 for(let i=0;i<4;i++){
  const rim=new T.Mesh(new T.TorusGeometry(3.74-i*.13,.21,10,80),armor)
  rim.position.z=.1+i*.13;lip.add(rim)
 }
 const teeth=new T.InstancedMesh(new T.ConeGeometry(.038,1,4),new T.MeshStandardMaterial({color:0xe6c296}),540)
 const t=new T.Object3D()
 for(let i=0;i<540;i++){
  const a=i*2.39996,r=3.48-rand()*.6
  t.scale.y=.48+rand()*1.2
  t.position.set(Math.cos(a)*(r-t.scale.y/2),Math.sin(a)*(r-t.scale.y/2),.23+rand()*.34)
  t.rotation.z=a+Math.PI/2+rand()*.09
  t.updateMatrix();teeth.setMatrixAt(i,t.matrix)
 }
 lip.add(teeth)
 function bend(head,roll){
  jaw.position.set(.45,backHeight(head,0)-3.9,4.72)
  jaw.rotation.z=jawPitch(head)
  lip.rotation.z=-roll*1.05
  hideMap.offset.x=-roll*1.05/tau
  let angle=jaw.rotation.z
  for(let row=0;row<=rows;row++){
   const d=row*1.07/2
   const slope=backHeight(head,d-.5)-backHeight(head,d+.5)
   // Follow the bend perpendicular to the spine, easing back to upright
   // at the hookable plates. Limit curvature so the inside never folds.
   const neck=1-T.MathUtils.smoothstep(d,2,5.25)
   const pitch=Math.atan(slope)*neck
   if(row)angle+=T.MathUtils.clamp(pitch-angle,-.105,.105)
   const cx=.45*neck-d,cy=backHeight(head,d)-3.9
   const radius=3.9+neck*.14-(row%2)*.075
   const dx=-Math.sin(angle)*radius,dy=Math.cos(angle)*radius
   for(let j=0;j<=sides;j++){
    const a=tau*j/sides
    surface.setXYZ(row*(sides+1)+j,cx+dx*Math.cos(a),cy+dy*Math.cos(a),radius*Math.sin(a))
   }
  }
  surface.needsUpdate=true
  skin.computeVertexNormals()
 }
 return {worm,band,bend}
}

// The crest travels down the body. Only the nose dives while the rider hooks in.
export function backHeight(head,distance){
 const wave=head-.55*distance
 const rise=T.MathUtils.smoothstep(wave,-15,-7)
 const crest=Math.exp(-(((wave+4.8)/4.35)**2)-distance*.135)
 const dive=T.MathUtils.smoothstep(head-.96*distance,-3.8,3.8)
 return -1.3-7.3*(1-rise)+4.65*crest-7.5*dive*(1-T.MathUtils.smoothstep(distance,0,6.5))
}
function jawPitch(head){
 return .6*Math.tanh((-4.8-head)/2.2)
}
// Test the rider's feet against the same tilted ellipse as the visible rim.
export function hitsMouth(head,forward,y){
 const angle=jawPitch(head),dx=forward-head-.45,dy=y-backHeight(head,0)+3.9
 const u=dx*Math.cos(angle)+dy*Math.sin(angle)
 const v=dy*Math.cos(angle)-dx*Math.sin(angle)
 return (u/2.88)**2+(v/4.04)**2<=1
}
export function spray(parent,n,color){
 const geo=new T.BufferGeometry()
 const p=new T.BufferAttribute(new Float32Array(n*3),3)
 geo.setAttribute('position',p)
 const mat=new T.PointsMaterial({color,size:2.1,transparent:true,opacity:.72,depthWrite:false})
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;parent.add(cloud)
 return (time,ride)=>{
  for(let i=0;i<n;i++){
   const f=(i*.618+time*(.6+i%7*.08))%1
   if(ride)p.setXYZ(i,(i%2?1:-1)*(1+f*(1+i%13*.16))+Math.sin(i*27)*.21,.2-f*12,1.1+Math.sin(i)*.4)
   else p.setXYZ(i,3.6-f*(5+i%29*.66),-2+4*f*(1-f)*(1+i%23*.29),i%5?-.3:5.6)
  }
  p.needsUpdate=true
 }
}

// One shared soft sprite texture for sand thrown up by the breach and the landing.
export function dust(parent){
 const texture=paint(128,128,p=>{
  const gradient=p.createRadialGradient(64,64,0,64,64,63)
  gradient.addColorStop(0,'#fff4ca')
  gradient.addColorStop(.42,'#ffc47388')
  gradient.addColorStop(1,'#ffbe6400')
  p.fillStyle=gradient;p.fillRect(0,0,128,128)
 })
 const clouds=Array.from({length:38},()=>{
  const puff=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}))
  parent.add(puff)
  return puff
 })
 return (clock,head,dir,rider,impact,feet)=>{
  clouds.forEach((puff,i)=>{
   const burst=i>=26
   const age=burst?impact:(clock*.87+i*.618)%1
   puff.visible=age>=0&&age<1
   if(!puff.visible)return
   const spread=age*(1+Math.sin(i*7)*.4)
   if(burst){
    puff.position.set(rider+Math.cos(i*17)*spread*5,feet+age*(i%5)*.56,6.7)
   }else{
    puff.position.set(dir*(head+2.9-spread*13),-7.1+spread*(3+i%6),i%3?-.45:6.3)
   }
   const size=(burst?1.2:3.8)*(1+spread)
   puff.scale.set(size*1.4,size,1)
   puff.material.opacity=burst?.7*(1-age):.46*Math.sin(Math.PI*age)
  })
 }
}

// Build the rock faces in the same local coordinates as the walkable surfaces.
export function outcrops(parent,part,ledges,hill,crumbleTime){
 const rocks=[]
 const box=new T.BoxGeometry()
 for(const [i,{edge,end,top}] of ledges.entries()){
  const rock=new T.Group()
  parent.add(rock);rocks.push(rock)
  const summit=i===ledges.length-1
  const height=u=>summit?hill(u):top
  const width=end-edge
  const face=(points,color,z)=>{
   const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
   part(rock,new T.ShapeGeometry(shape),color,0,0,z,1,1,1,true)
  }
  const lip=Array.from({length:41},(_,j)=>{
   const u=edge+width*j/40
   return [u,height(u)]
  })
  const left=edge+.25,right=end-.27,cut=.27+.12*Math.sin(i*4)
  face([...lip,[end,top-.48],[right,top-.82],[end-.06,top-2.3],[right-.48,top-3],
   [end+.4,-9],[edge-.6,-9],[left+.28,top-3.4],[edge,top-2.8],[left,top-1.1],[edge,top-.58]],0x532727,-2)
  face([[left,top-.4],[left+width*cut,top-.5],[left+width*(cut-.1),top-2.45],
   [left+.48,top-3.4],[edge-.4,-8],[left+.28,top-3.4],[edge,top-2.8],[left,top-1.1]],0x91402a,-1.9)
  face([[right,top-.35],[end-.06,top-2.3],[right-.48,top-3],[end+.4,-9],
   [end-width*.38,-9],[end-width*.31,top-3.1]],0x391f25,-1.9)
  for(let k=0;k<5;k++){
   const y=top-1.28-k*1.19+.14*Math.sin(i+3*k),tilt=.42*Math.cos(i*2+k*.45)
   face([[left+.28,y],[right-.5,y+tilt],[right-.55,y+tilt-.15],[left+.28,y-.11-.14*(k%2)]],0x6c3025,-1.8)
  }
  face([...lip,...lip.slice().reverse().map(([u,y],j)=>[u,y-.52-.13*Math.sin(j*.47+i)])],0xa44a29,-1.6)
  face([...lip,...lip.slice().reverse().map(([u,y])=>[u,y-.16])],0xffc66b,-1.5)
  for(let j=0;j<5;j++){
   const x=left+.55+(width-1.6)*j/5
   const y=top-1.5-1.2*Math.cos(i*4+j)**2
   face([[x,y],[x+.17,y+.12],[x+.25,y-.15],[x-.12,y-.5]],0x42202a,-1.65)
  }
  if(ledges[i].brittle){
   for(const f of [.34,.53,.77]){
    const x=edge+width*f
    face([[x,top],[x-.26,top-.64],[x+.13,top-.97],[x-.45,top-2.2],
     [x+.37,top-.89],[x-.07,top-.58],[x+.18,top]],0x261621,-1.3)
   }
  }
  if(ledges[i].drop){
   for(const y of [top-.32,top-.69]){
    const x=edge+.87
    face([[x-.34,y],[x,y-.28],[x+.34,y],[x+.34,y-.19],[x,y-.47],[x-.34,y-.19]],0x96ffe0,-1.4)
   }
  }else if(!summit){
   // A pair of ochre chevrons marks each takeoff.
   for(const dx of [.46,.93]){
    const x=edge+dx
    face([[x,top-.78],[x+.31,top-.5],[x+.5,top-.5],[x+.21,top-.78],
     [x+.5,top-1.06],[x+.31,top-1.06]],0xffd588,-1.4)
   }
  }
 }
 const post=new T.Group()
 parent.add(post)
 post.position.set(4.85,hill(4.85),0)
 part(post,box,0x352330,0,1.52,0,.09,3.1,.1,true)
 const flag=new T.Shape()
 flag.moveTo(0,3);flag.lineTo(1.65,2.7);flag.lineTo(0,2.26)
 part(post,new T.ShapeGeometry(flag),0xbc3519,0,0,0,1,1,1,true)
 part(post,box,0xffe397,0,3.09,0,.16,.15,.15,true)
 part(post,box,0x30232a,0,.37,0,.52,.74,.4,true)
 part(post,box,0xfc9d46,0,.48,.22,.54,.12,.04,true)
 const piston=part(post,box,0x352330,0,1,0,.7,.25,.44,true)
 return (t,cracks,reduced)=>{
  piston.position.y=.91+.48*Math.sin(t*Math.PI)
  rocks.forEach((rock,i)=>{
   if(!ledges[i].brittle)return
   const age=cracks.get(i)||0,fall=Math.max(0,age-crumbleTime)
   rock.visible=fall<(reduced ? .001 : .6)
   rock.position.set(reduced?0:.06*age*Math.sin(72*age),-32*fall*fall,0)
  })
 }
}
