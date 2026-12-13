// Each recorded step advances the whole band. Walls never consume a beat.
export const islands=[
 {name:'Soundcheck',rows:['...E...','..###..','#######','#A###A#','#######','..#S#..','...#...'],hint:'Light both pads together. Your echo follows four steps behind.'},
 {name:'The short way',rows:['...E...','.#####.','##...##','##A#A##','##.#.##','.##S##.','..###..'],hint:'Four steps behind. Can you take the long way between pads?'},
 {name:'Three-piece',rows:['...E...','###A###','#.#.#.#','#A###A#','#...#.#','###S###','..###..'],hint:'Two echoes now. Four steps apart. Light all three pads together.'},
 {name:'Encore',rows:['...E...','..###..','#A#.#A#','#.#A#.#','#######','.##.##.','..#S#..'],hint:'The middle pad is a beat away. Try standing still for a beat.'}
]
export const dirs={up:-7,down:7,left:-1,right:1,wait:0}
export function create(index){
 const room=islands[index],map=room.rows.join(''),pads=[...map].flatMap((c,i)=>c==='A'?[i]:[])
 const path=[map.indexOf('S')],exit=map.indexOf('E')
 let win=Infinity
 const band=()=>pads.map((_,i)=>path.at(-1-i*4))
 const state=()=>({band:band(),path:path.slice(-9),won:path.length>=win,finished:path.at(-1)===exit,steps:path.length-1})
 function step(dir){
  if(dir==='undo'){if(path.length===1)return false;path.pop();if(path.length<win)win=Infinity;return true}
  const p=path.at(-1),n=p+dirs[dir]
  if(p===exit||!map[n]||map[n]==='.'||Math.abs(p%7-n%7)>1||(n===exit&&path.length<win))return false
  path.push(n)
  if(pads.every(a=>band().includes(a)))win=Math.min(win,path.length)
  return true
 }
 return {room,map,pads,exit,state,step}
}
