// Distance along the ridge decreases toward the worm. Mirror only at the scene boundary.
export const hill=u=>1.6-.105*(Math.min(u,3)-1)**2
export const ledges=[
 {edge:32,end:46,top:-2},
 {edge:24.6,end:29.8,top:-.6},
 {edge:16.9,end:21.8,top:.7},
 {edge:8.4,end:13.5,top:-.4},
 {edge:-1.5,end:5.5,top:hill(5.5)}
]
export const bluffIndex=ledges.length-1

export function spawn(index=0){
 const {edge,end,top}=ledges[index]
 const u=index===0?35.5:(edge+end)/2
 return {u,y:top,vy:0,index,grounded:true,grace:0,buffer:0}
}

export function step(r,dt,steer){
 if(r.buffer>0&&(r.grounded||r.grace>0)){
  r.vy=10.8
  r.grounded=false
  r.grace=r.buffer=0
 }
 r.buffer=Math.max(0,r.buffer-dt)
 r.grace=Math.max(0,r.grace-dt)
 r.u=Math.min(ledges[0].end-.5,r.u+steer*6.5*dt)
 const floor=ledges.findIndex(l=>r.u>=l.edge&&r.u<=l.end)
 if(r.grounded){
  if(floor===r.index)return
  r.grounded=false
  r.grace=.11
 }
 const prev=r.y
 r.y+=dt*(r.vy-12*dt)
 r.vy-=24*dt
 // Only a downward crossing counts, so walls can't pull the rider out of a gap.
 if(floor>=0&&prev>=ledges[floor].top&&r.y<=ledges[floor].top){
  r.y=ledges[floor].top
  r.vy=r.grace=0
  r.grounded=true
  r.index=floor
  return 'land'
 }
 if(r.y< -7)return 'fall'
}
