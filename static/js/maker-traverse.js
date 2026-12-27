// Distance along the ridge decreases toward the worm. Mirror only at the scene boundary.
export const hill=u=>1.6-.105*(Math.min(u,3)-1)**2
export const ledges=[
 {edge:63,end:77,top:-.85},
 {edge:44,end:60.55,top:-.15},
 {edge:36,end:41.3,top:.95,brittle:true},
 {edge:17,end:32.6,top:.4,drop:true},
 {edge:8,end:15.4,top:-.92},
 {edge:-1.5,end:5.5,top:hill(5.5)}
]
export const bluffIndex=ledges.length-1
export const crumbleTime=1.25,runSpeed=6.5
export const crystals=[
 {u:52.4,y:ledges[1].top+3.65},
 {u:32.35,y:ledges[2].top+3.8},
 {u:13.35,y:ledges[3].top+3.28}
]
export function stormAt(u){
 return Math.max(0,Math.min(1,(6-Math.abs(u-36))/3))
}

// Each seeker has a distinct line through the course. Their bodies, excluding
// exhaust and antennae, use the same positions for drawing and contact.
export const seekers=[
 {u:52.4,base:ledges[1].top+.95,lift:0,period:2.6},
 {u:24.4,base:ledges[3].top+.92,lift:2.55,period:3.6},
 {u:14.8,base:ledges[3].top+2.68,lift:2.5,period:4.2}
]
export function seekerAt(s,t){
 const phase=t*2*Math.PI/s.period
 const altitude=Math.max(0,Math.min(1,.5-Math.cos(phase)*1.08))
 return {u:s.u+.55*Math.sin(phase),y:s.base+s.lift*altitude+.09*Math.sin(phase*2)}
}

// Look ahead to the crossing, so a descending seeker doesn't cue a run.
export function dodgeCue(r){
 const s=seekers[1],distance=r.u-s.u
 const at=r.elapsed+distance/runSpeed
 const heights=[-.2,0,.2].map(dt=>seekerAt(s,Math.max(r.elapsed,at+dt)).y-ledges[3].top)
 if(Math.min(...heights)>2.2)return 'Run under'
 if(Math.max(...heights)<1.7&&distance>2.1&&distance<4.1)return 'Jump over'
 return distance>4.1?'Watch seeker':'Wait for lift'
}

export function spawn(index=0){
 const {edge,end,top}=ledges[index]
 // Approach a guarded plateau from the clear side on every retry.
 const u=index===0?edge+3.5:Math.max((edge+end)/2,end-2.15)
 return {u,y:top,vy:0,index,grounded:true,grace:0,buffer:0,elapsed:0,hit:0,
  checkpoint:ledges[index].brittle?index-1:index,cracks:new Map()}
}

export function step(r,dt,steer){
 if(r.hit>0){
  r.hit=Math.max(0,r.hit-dt)
  if(!r.hit)return 'retry'
  return
 }
 r.elapsed+=dt
 for(const [i,age] of r.cracks)r.cracks.set(i,age+dt)
 if(r.buffer>0&&(r.grounded||r.grace>0)){
  r.vy=10.8
  r.grounded=false
  r.grace=r.buffer=0
 }
 r.buffer=Math.max(0,r.buffer-dt)
 r.grace=Math.max(0,r.grace-dt)
 r.u=Math.min(ledges[0].end-.5,r.u+steer*runSpeed*dt)
 const floor=ledges.findIndex((l,i)=>r.u>=l.edge&&r.u<=l.end&&(r.cracks.get(i)??0)<crumbleTime)
 if(r.grounded&&floor!==r.index){
  r.grounded=false
  r.grace=.11
 }
 const prev=r.y
 if(!r.grounded){
  r.y+=dt*(r.vy-12*dt)
  r.vy-=24*dt
 }
 for(const seeker of seekers){
  const {u,y}=seekerAt(seeker,r.elapsed)
  if(Math.abs(r.u-u)<.86&&r.y<y+.32&&r.y+1.84>y-.32){
   r.hit=.4
   return 'strike'
  }
 }
 // Only a downward crossing counts, so walls can't pull the rider out of a gap.
 if(!r.grounded&&floor>=0&&prev>=ledges[floor].top&&r.y<=ledges[floor].top){
  r.y=ledges[floor].top
  r.vy=r.grace=0
  r.grounded=true
  r.index=floor
  if(!ledges[floor].brittle)r.checkpoint=floor
  else if(!r.cracks.has(floor))r.cracks.set(floor,0)
  return 'land'
 }
 if(r.y< -7)return 'fall'
}
