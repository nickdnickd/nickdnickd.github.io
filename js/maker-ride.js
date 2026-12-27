// Arrival times refer to the instant a hazard crosses the worm's nose.
export const duration=30
export const route=[
 {at:3.6,kind:'patrol',width:3.5},
 {at:7.4,kind:'rock',width:3},
 {at:11,kind:'convoy',width:5},
 {at:14.6,kind:'sweep',width:3.5},
 {at:18.4,kind:'rock',width:3.5},
 {at:22,kind:'convoy',width:5},
 {at:26,kind:'sweep',width:4}
]
export const diveTime=1.5,cooldown=4.4
export function laneCenter(event,target,remaining){
 const side=target>0?1:-1
 const drift=event.kind==='sweep'?5:event.kind==='convoy'?2:0
 return target-side*drift*Math.min(1,Math.max(0,remaining/1.4))
}
export function passage(event,distance,diving){
 if(distance<event.width){
  if(event.kind==='rock'||!diving)return {points:0,label:event.kind==='rock'?'Rock strike':'Hit'}
  return {points:180,label:'Dived clear'}
 }
 return distance<event.width+1.5?{points:250,label:'Close call'}:{points:100,label:'Clear'}
}
