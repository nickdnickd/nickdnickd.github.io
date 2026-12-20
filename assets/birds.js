// Fly between measured text baselines and branch tips, in viewport coordinates.
const scene = document.querySelector('.hill-country a')
const pause = document.querySelector('#play')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const flock = Array.from(document.querySelectorAll('.songbird'), (el,i) => ({
  el, i, x:0, y:0, direction:1, destination:null, flight:null, next:0
}))
const clamp = n => Math.min(1, Math.max(0,n))
const mix = (a,b,f) => a+(b-a)*f
let paused, last=0, clock=0, frame, dirty=true, birdSize, slots=[]
const perches = Array.from(document.querySelectorAll(
  '.intro .label, .bio, section>h2, .intro-work, dt, .entry, .poster, footer'
))
const branches = [...scene.querySelectorAll('[data-roost]'), ...document.querySelectorAll('.live-oak [data-roost]')]

function layout(){
  birdSize=parseFloat(getComputedStyle(flock[0].el).width)

  slots=[]
  function add(node,x,y,kind){
    if(x<birdSize*.55 || x>innerWidth-birdSize*.55 || y<birdSize*.74 || y>innerHeight-6) return
    slots.push({node,x,y,kind})
  }
  for(const el of perches) {
    const r=el.getBoundingClientRect()
    if(r.bottom<0 || r.top>innerHeight) continue
    const label=el.matches('.label')
    const rule=el.matches('.entry,.poster,footer')
    const paragraph=el.matches('.bio,.intro-work')
    const style=getComputedStyle(el)
    const top=(parseFloat(style.lineHeight)-parseFloat(style.fontSize)*.72)/2
    let left=r.left+(paragraph ? Math.min(142,r.width*.39) : label ? 76 : 37)
    if(rule) left=r.right-Math.min(r.width*.28,108)
    // The article list has thin separators. Land on their blank right side.
    if(el.matches('.entry') && r.width<440) left=r.right-42
    add(el,left,rule?r.top:r.top+top,rule?'rule':paragraph?'paragraph':'heading')
  }
  // A few open spaces in the margins change with line wrapping, so check
  // the actual text rectangles before offering a branch to a bird.
  const occupied=[]
  {
    const range=document.createRange()
    for(const el of document.querySelectorAll('header, .intro, figcaption, h2, .project, .original, dt, dd, .intro-work, .entry, footer')){
      const rect=el.getBoundingClientRect()
      if(rect.top>innerHeight || rect.bottom<0) continue
      range.selectNodeContents(el)
      occupied.push(...range.getClientRects())
    }
  }
  for (const el of branches){
    const tip=el.getBoundingClientRect()
    const px=tip.left+tip.width/2, py=tip.top+tip.height/2
    // The tree becomes a backdrop behind the writing. Don't perch on top of copy.
    if(occupied.some(r=>r.top<py+4 && r.bottom>py-birdSize*.72 &&
        r.left<px+birdSize*.5 && r.right>px-birdSize*.5)) continue
    add(el,px,py,'oak')
  }
}

function choose(b, first) {
  // Prioritize real branches and text; use project edges and dividers between them.
  const available=slots.filter(s=>s.node!==b.destination && !flock.some(other=>{
    const dest=slots.find(p=>p.node===other.destination)
    return other!==b && dest && Math.hypot(dest.x-s.x,dest.y-s.y)<birdSize*1.65
  }))
  const priority=first ? ['oak','heading','paragraph'][b.i] :
    b.kind==='oak' ? 'heading' : b.kind==='heading' ? 'paragraph' : 'oak'
  const preferred=available.filter(s=>s.kind===priority)
  if(first && preferred.length) return preferred[0]
  const pool=preferred.length ? preferred : available
  return pool[Math.floor(Math.random()*pool.length)]
}

function draw(b){
  const flip=b.direction
  const size=birdSize/104
  const pitch=b.flight ? b.pitch : 0
  // Match the local SVG origin to the feet when perched and the chest in flight.
  b.el.style.transform='translate('+b.x+'px,'+b.y+'px) scale('+flip+',1) rotate('+pitch+'rad) translate('+(-48*size)+'px,'+(-70*size)+'px)'
  b.el.style.visibility='visible'
  b.el.classList.toggle('landed',!b.flight)
}

function land(b,target){
  b.x=target.x; b.y=target.y
  b.kind=target.kind; b.destination=target.node; b.flight=null
  b.next=clock+7+Math.random()*7
  b.direction=target.x>innerWidth*.55?-1:1
}

function update(b){
  let target=slots.find(p=>p.node===b.destination)
  if(paused){
    if(!target) target=choose(b,true)
    if(!target) return b.el.style.visibility='hidden'
    land(b,target)
    return draw(b)
  }
  if(!b.started){
    target=choose(b,true)
    if(!target) return
    b.started=true
    land(b,target)
    b.next=clock+[6,2,10][b.i]
  }
  const stay=b.el.matches(':focus-visible,:active') || (matchMedia('(hover:hover)').matches && b.el.matches(':hover'))
  if(!target || (!stay && !b.flight && clock>=b.next && !flock.some(o=>o.flight))){
    const next=choose(b,false)
    if(next){
      target=next
      b.destination=next.node
      const distance=Math.hypot(next.x-b.x,next.y-b.y)
      b.flight={start:clock,x:b.x,y:b.y,duration:1.15+Math.min(2,distance/350),arc:Math.min(140,distance*.28)}
      b.direction=next.x>=b.x?1:-1
    }
  }
  if(!target){
    b.flight=null
    b.el.style.visibility='hidden'
    return
  }
  if(b.flight){
    const flight=b.flight
    if(b.el.matches(':active')){
      flight.start+=clock-(flight.last??clock)
      flight.last=clock
      return
    }
    flight.last=clock
    const t=clamp((clock-flight.start)/flight.duration)
    const glide=t*t*(3-2*t)
    const lift=Math.sin(Math.PI*t)
    b.x=mix(flight.x,target.x,glide)
    b.y=Math.max(24,mix(flight.y,target.y,glide)-lift*flight.arc-birdSize*.22)
    b.pitch=.34*(t*2-1)+.28*lift*Math.sign(target.y-flight.y)
    if(t>=1) land(b,target)
  }else{
    b.x=target.x
    b.y=target.y
  }
  draw(b)
}

function tick(now){
  frame=0
  if(!paused && last) clock+=Math.min(.08,(now-last)/1000)
  last=now
  if(dirty) layout()
  for(const b of flock){
    if(dirty || b.flight || !b.started || clock>=b.next || !slots.some(s=>s.node===b.destination)) update(b)
  }
  dirty=false
  if(!paused && !document.hidden) frame=requestAnimationFrame(tick)
}
function refresh(){
  dirty=true
  if(!frame) frame=requestAnimationFrame(tick)
}
function setPaused(value){
  paused=value
  document.body.classList.toggle('still',paused)
  scene.closest('figure').classList.toggle('motion-on',!paused)
  pause.textContent=paused?'▶':'Ⅱ'
  pause.title=paused?'Play animation':'Pause animation'
  pause.setAttribute('aria-label',pause.title)
  refresh()
}
pause.hidden=false
pause.onclick=()=>setPaused(!paused)
motion.onchange=()=>setPaused(motion.matches)
setPaused(motion.matches)
addEventListener('scroll',refresh,{passive:true})
addEventListener('resize',refresh)
document.addEventListener('visibilitychange',refresh)
new ResizeObserver(refresh).observe(document.body)

// The thumbnail is a precomputed spectrum of this exact MP3. Only load the
// selected pair, and use the media clock so buffering also stops the needle.
const player=document.querySelector('#field-player')
const clip=player.querySelector('audio')
const listen=player.querySelector('.listen')
const gram=player.querySelector('img')
const needle=player.querySelector('i')
let playFrame, sourceBird
function progress(){
  needle.style.left=(clip.duration ? 100*clip.currentTime/clip.duration : 0)+'%'
  if(!clip.paused) playFrame=requestAnimationFrame(progress)
}
function syncPlayer(){
  cancelAnimationFrame(playFrame)
  listen.textContent=clip.paused?'▶':'Ⅱ'
  listen.setAttribute('aria-label',clip.paused?'Play recording':'Pause recording')
  progress()
}
function playCall(){
  clip.play().catch(error=>{
    if(error.name==='AbortError') return
    player.querySelector('small').textContent='Audio unavailable · retry'
    syncPlayer()
  })
}
for(const {el} of flock) el.onclick=()=>{
  sourceBird=el
  const {species,clip:path}=el.dataset
  player.querySelector('strong').textContent=species
  player.querySelector('small').textContent='Austin, TX · Mar 12, 2026'
  gram.src=path+'.webp'
  gram.alt=species+' spectrogram, 0 to 8 kHz from bottom to top'
  player.hidden=false
  clip.src=path+'.mp3'
  playCall()
}
clip.onplay=clip.onpause=clip.onended=syncPlayer
listen.onclick=()=>clip.paused?playCall():clip.pause()
function dismiss(){
  if(player.hidden) return
  clip.pause()
  if(player.contains(document.activeElement)) sourceBird.focus({preventScroll:true})
  player.hidden=true
}
player.querySelector('.dismiss').onclick=dismiss
addEventListener('keydown',e=>{if(e.key==='Escape') dismiss()})
addEventListener('pagehide',dismiss)
document.addEventListener('visibilitychange',()=>{if(document.hidden) clip.pause()})
