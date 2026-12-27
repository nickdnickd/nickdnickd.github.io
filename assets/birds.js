// Fly between measured text baselines and branch tips, in document coordinates.
const aviary = document.querySelector('.aviary')
const scene = document.querySelector('.hill-country a')
const pause = document.querySelector('#play')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const canHover = matchMedia('(hover:hover)')
const flock = Array.from(document.querySelectorAll('.songbird'), (el,i) => ({
  el, i, x:0, y:0, direction:1, destination:null, flight:null, next:0,
  started:false, kind:null, visible:false, landed:false
}))
const clamp = n => Math.min(1, Math.max(0,n))
const mix = (a,b,f) => a+(b-a)*f
let paused, last=0, idleStart=0, clock=0, frame=0, timer=0, scrollTimer=0, resizeTimer=0
let dirty=true, birdSize=0, slots=[], slotMap=new Map(), lastSize={w:0,h:0}
const perches = Array.from(document.querySelectorAll(
  '.intro .label, .bio, section>h2, .intro-work, dt, .entry, .poster, footer'
))
const occupiedEls = Array.from(document.querySelectorAll(
  'header, .intro, figcaption, h2, .project, .original, dt, dd, .intro-work, .entry, footer'
))
const branches = [...scene.querySelectorAll('[data-roost]'), ...document.querySelectorAll('.live-oak [data-roost]')]

function layout(){
  const origin=aviary.getBoundingClientRect()
  const w=origin.width, h=origin.height
  birdSize=parseFloat(getComputedStyle(flock[0].el).width)
  const nextSlots=[]
  const nextMap=new Map()
  // A few open spaces in the margins change with line wrapping, so check
  // the actual text rectangles before offering a branch to a bird.
  const occupied=[]
  const range=document.createRange()
  for(const el of occupiedEls){
    range.selectNodeContents(el)
    for(const r of range.getClientRects()){
      if(r.width && r.height){
        occupied.push({
          top:r.top-origin.top,
          bottom:r.bottom-origin.top,
          left:r.left-origin.left,
          right:r.right-origin.left
        })
      }
    }
  }
  function add(node,x,y,kind){
    if(x<birdSize*.55 || x>w-birdSize*.55 || y<birdSize*.74 || y>h-6) return
    const slot={node,x,y,kind}
    nextSlots.push(slot)
    nextMap.set(node,slot)
  }
  for(const el of perches) {
    const r=el.getBoundingClientRect()
    if(!r.width && !r.height) continue
    const label=el.matches('.label')
    const rule=el.matches('.entry,.poster,footer')
    const paragraph=el.matches('.bio,.intro-work')
    const style=getComputedStyle(el)
    const top=(parseFloat(style.lineHeight)-parseFloat(style.fontSize)*.72)/2
    let left=(r.left-origin.left)+(paragraph ? Math.min(142,r.width*.39) : label ? 76 : 37)
    if(rule) left=(r.right-origin.left)-Math.min(r.width*.28,108)
    // The article list has thin separators. Land on their blank right side.
    if(el.matches('.entry') && r.width<440) left=(r.right-origin.left)-42
    add(el,left,(r.top-origin.top)+(rule?0:top),rule?'rule':paragraph?'paragraph':'heading')
  }
  for (const el of branches){
    const tip=el.getBoundingClientRect()
    if(!tip.width && !tip.height) continue
    const px=tip.left-origin.left+tip.width/2, py=tip.top-origin.top+tip.height/2
    // The tree becomes a backdrop behind the writing. Don't perch on top of copy.
    if(occupied.some(r=>r.top<py+4 && r.bottom>py-birdSize*.72 &&
        r.left<px+birdSize*.5 && r.right>px-birdSize*.5)) continue
    add(el,px,py,'oak')
  }
  slots=nextSlots
  slotMap=nextMap
  lastSize={w:innerWidth,h:aviary.offsetHeight}
}

function viewport(){
  return {top:scrollY,bottom:scrollY+innerHeight,left:scrollX,right:scrollX+innerWidth}
}
function inView(s,view){
  return s.x>=view.left+birdSize*.55 && s.x<=view.right-birdSize*.55 &&
    s.y>=view.top+birdSize*.74 && s.y<=view.bottom-6
}

function choose(b, first, view) {
  // Prioritize real branches and text; use project edges and dividers between them.
  const available=slots.filter(s=>inView(s,view) && s.node!==b.destination && !flock.some(other=>{
    const dest=slotMap.get(other.destination)
    return other!==b && dest && Math.hypot(dest.x-s.x,dest.y-s.y)<birdSize*1.65
  }))
  const priority=first ? ['oak','heading','paragraph'][b.i] :
    b.kind==='oak' ? 'heading' : b.kind==='heading' ? 'paragraph' : 'oak'
  const preferred=available.filter(s=>s.kind===priority)
  if(first && preferred.length) return preferred[0]
  const pool=preferred.length ? preferred : available
  return pool[Math.floor(Math.random()*pool.length)]
}

function setVisible(b,show){
  if(b.visible===show) return
  b.visible=show
  b.el.style.visibility=show?'visible':'hidden'
}
function setLanded(b,isLanded){
  if(b.landed===isLanded) return
  b.landed=isLanded
  b.el.classList.toggle('landed',isLanded)
  b.el.style.willChange=isLanded?'auto':'transform'
}
function draw(b){
  const flip=b.direction
  const size=birdSize/104
  const pitch=b.flight ? b.pitch : 0
  // Match the local SVG origin to the feet when perched and the chest in flight.
  b.el.style.transform='translate3d('+b.x+'px,'+b.y+'px,0) scale('+flip+',1) rotate('+pitch+'rad) translate3d('+(-48*size)+'px,'+(-70*size)+'px,0)'
  setVisible(b,true)
  setLanded(b,!b.flight)
}

function land(b,target){
  b.x=target.x; b.y=target.y
  b.kind=target.kind; b.destination=target.node; b.flight=null
  b.next=clock+7+Math.random()*7
  b.direction=target.x>innerWidth*.55+scrollX?-1:1
}

function advanceIdle(){
  if(!idleStart) return
  clock+=Math.max(0,(performance.now()-idleStart)/1000)
  idleStart=0
}
function stopLoop(){
  if(frame){ cancelAnimationFrame(frame); frame=0 }
  if(timer){ clearTimeout(timer); timer=0 }
  if(scrollTimer){ clearTimeout(scrollTimer); scrollTimer=0 }
  last=0
  idleStart=0
}
function scheduleNext(){
  if(timer){ clearTimeout(timer); timer=0 }
  if(paused || document.hidden) return
  let wait=Infinity
  for(const b of flock){
    if(b.flight || !b.started) continue
    const remaining=b.next-clock
    wait=Math.min(wait,remaining>0?remaining:.5)
  }
  if(!Number.isFinite(wait)) return
  idleStart=performance.now()
  timer=setTimeout(()=>{
    timer=0
    if(paused || document.hidden) return
    advanceIdle()
    if(!frame) frame=requestAnimationFrame(tick)
  },Math.ceil(wait*1000))
}
function wake(){
  if(paused || document.hidden) return
  if(timer){ clearTimeout(timer); timer=0 }
  advanceIdle()
  if(!frame) frame=requestAnimationFrame(tick)
}

function update(b,view){
  let target=slotMap.get(b.destination)
  if(paused){
    if(!target) target=choose(b,true,view)
    if(!target) return setVisible(b,false)
    land(b,target)
    return draw(b)
  }
  if(!b.started){
    target=choose(b,true,view)
    if(!target) return
    b.started=true
    land(b,target)
    b.next=clock+[6,2,10][b.i]
    return draw(b)
  }
  if(!b.flight && (!target || clock>=b.next) && !flock.some(o=>o.flight)){
    const stay=target && (b.el.matches(':focus-visible,:active') || (canHover.matches && b.el.matches(':hover')))
    if(!stay){
      const next=choose(b,false,view)
      if(next){
        target=next
        b.destination=next.node
        const distance=Math.hypot(next.x-b.x,next.y-b.y)
        const minY=view.top+Math.max(24,birdSize*.55)
        const midY=(b.y+next.y)/2
        const arc=Math.min(140,distance*.28,Math.max(0,midY-birdSize*.22-minY))
        b.flight={start:clock,x:b.x,y:b.y,duration:1.15+Math.min(2,distance/350),arc}
        b.direction=next.x>=b.x?1:-1
      }
    }
  }
  if(!target){
    b.flight=null
    b.el.style.willChange='auto'
    return setVisible(b,false)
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
    b.y=mix(flight.y,target.y,glide)-lift*flight.arc-birdSize*.22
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
  if(timer){ clearTimeout(timer); timer=0 }
  if(!paused && last) clock+=Math.min(.08,(now-last)/1000)
  last=now
  if(dirty) layout()
  const view=viewport()
  for(const b of flock){
    if(dirty || b.flight || !b.started || clock>=b.next || !slotMap.has(b.destination)) update(b,view)
  }
  dirty=false
  if(paused || document.hidden){
    last=0
    idleStart=0
    return
  }
  if(flock.some(b=>b.flight)){
    frame=requestAnimationFrame(tick)
  }else{
    last=0
    scheduleNext()
  }
}
function refresh(){
  dirty=true
  stopLoop()
  if(!frame) frame=requestAnimationFrame(tick)
}
function scheduleLayout(){
  if(resizeTimer) clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{
    resizeTimer=0
    const w=innerWidth, h=aviary.offsetHeight
    if(!dirty && w===lastSize.w && h===lastSize.h) return
    dirty=true
    if(paused) return refresh()
    wake()
  },120)
}
function onScroll(){
  if(paused || document.hidden) return
  if(scrollTimer) clearTimeout(scrollTimer)
  scrollTimer=setTimeout(()=>{
    scrollTimer=0
    if(paused || document.hidden || flock.some(b=>b.flight)) return
    advanceIdle()
    const view=viewport()
    let needsWake=false
    for(const b of flock){
      const dest=slotMap.get(b.destination)
      if(!b.started || !dest || !inView(dest,view)){
        b.next=Math.min(b.next,clock)
        needsWake=true
      }
    }
    if(needsWake) wake()
    else scheduleNext()
  },250)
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
addEventListener('scroll',onScroll,{passive:true})
addEventListener('resize',scheduleLayout)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) stopLoop()
  else if(!paused) wake()
})
new ResizeObserver(scheduleLayout).observe(document.body)
document.fonts?.ready.then(scheduleLayout)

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
