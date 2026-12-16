const $=s=>document.querySelector(s)
const main=$('main'), intro=$('#intro'), board=$('#board'), tray=$('#tray')
const mark=$('.mark'), walk=$('.walk')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const legs=Array.from(walk.querySelectorAll('.leg'),leg=>({
 leg, direction:leg.matches('.rear-far,.front-near')?1:-1
}))
function draw(phase=0){
 for(const {leg,direction} of legs){
  leg.style.transform='rotate('+direction*phase*23+'deg)'
 }
 walk.firstElementChild.style.transform='translateY('+(-Math.abs(phase)*3)+'%)'
}
const pause=t=>new Promise(resolve=>setTimeout(resolve,reduced?0:t))
// Keep intro cleanup independent of page animations.
const animations=new Set()
function animate(el,frames,options){
 const animation=el.animate(frames,options)
 animations.add(animation)
 return animation
}
function resetAnimations(){
 for(const animation of animations)animation.cancel()
 animations.clear()
}
const move=(el,frames,duration,delay=0)=>animate(el,frames,{duration:reduced?1:duration,delay:reduced?0:delay,easing:'cubic-bezier(.36,0,.18,1)',fill:'both'})
let generation=0
function enter(){
 generation++
 $('#home').classList.remove('revealing')
 intro.hidden=true
 main.inert=false
 resetAnimations()
 tray.replaceChildren()
 draw()
}
$('#replay').hidden=false
$('#skip').onclick=enter
document.addEventListener('keydown',event=>{
 if(main.inert && event.key==='Escape')enter()
})
$('#replay').onclick=start
// Each shared edge is traversed in opposite directions by its two neighbours.
function edge(x,y,dx,dy,bump){
 const pt=(u,v=0)=>[x+dx*u-Math.sign(dy)*v*bump,y+dy*u+Math.sign(dx)*v*bump].join(' ')
 return bump?'L'+pt(.38)+' C'+pt(.47)+' '+pt(.29,86)+' '+pt(.5,86)+' S'+pt(.53)+' '+pt(.62)+' L'+pt(1):'L'+pt(1)
}
function piece(i){
 const c=i%3,r=+(i>2),x=c*450,y=r*484
 const d='M0 0'+edge(0,0,450,0,r?[1,-1,1][c]:0)+edge(450,0,0,484,c===2?0:(r?-1:1)*(c?-1:1))+edge(450,484,-450,0,r?0:[-1,1,-1][c])+edge(0,484,0,-484,c?(r?1:-1)*(c===1?1:-1):0)+'Z'
 const el=document.createElement(i===5?'button':'div')
 el.className='part free'
 el.style.left=c*100/3+'%'
 el.style.top=r*50+'%'
 el.innerHTML=`<svg viewBox="-100 -100 650 684" preserveAspectRatio="none"><clipPath id="cut${i}"><path d="${d}"/></clipPath>
 <g clip-path="url(#cut${i})"><image href="assets/blue.webp" x="${-x}" y="${-y}" width="1350" height="968" preserveAspectRatio="xMidYMid slice"/>
 <image href="assets/text%20sixpieces.png" x="${-x}" y="${-y}" width="1350" height="968"/>
 <path d="${d}" fill="none" stroke="#ffffff42" stroke-width="3"/></g></svg>`
 tray.append(el)
 return el
}
async function start(){
 const id=++generation
 resetAnimations()
 $('#home').classList.remove('revealing')
 window.scrollTo({top:0,behavior:'instant'})
 main.inert=true
 intro.hidden=false
 tray.replaceChildren()
 const parts=Array.from({length:6},(_,i)=>piece(i))
 parts[5].disabled=true
 // Measure the free space in puzzle-piece units on each side.
 const side=Math.max(0,(innerWidth/board.offsetWidth-1)*1.5-1.49)
 const end=Math.max(0,innerHeight/board.offsetHeight-2.25)
 const positions=matchMedia('(max-aspect-ratio:1/1)').matches?
 [[.03,-1.24-end*.36,-16],[.92,-1.26-end*.79,13],[2.02,-1.24-end*.16,-10],
  [-.02,2.19+end*.21,15],[.86,2.22+end*.73,-16],[1.99,2.45+end*.29,9]]:
 [[-1.22-side*.45,-.55-end*.56,-17],[3.2+side*.26,-.57-end*.61,15],[3.19+side*.9,.38,-13],
  [-1.26-side*.95,.39,12],[-1.2-side*.34,1.46+end*.57,-16],[3.32+side*.57,1.56+end*.22,9]]
 const translate=(i,fraction,lift,angle)=>{
  const [x,y]=positions[i]
  const dx=100*(x-i%3)*fraction
  const dy=100*(y-Math.floor(i/3))*fraction-lift
  return 'translate('+dx+'%,'+dy+'%) rotate('+angle+'deg)'
 }
 const offsets=positions.map((pos,i)=>translate(i,1,0,pos[2]))
 move(board,[{opacity:0,transform:'translateY(-115vh) rotate(6deg)'},{opacity:1,transform:'translateY(2%) rotate(-2deg)',offset:.78},{transform:'rotate(-1.84deg)'}],780,220)
 parts.forEach((p,i)=>{
 // Later arrivals sit on top until picked up.
 p.style.zIndex=[1,3,5,2,4,6][i]
 const t=offsets[i]
 move(p,[{opacity:0,transform:'translateY(-145vh) '+t+' rotate(45deg)'},{opacity:1,transform:t+' translateY(4%)',offset:.76},{transform:t+' translateY(-3%)',offset:.89},{transform:t}],800,[900,1360,1890,1170,1650,2110][i])
 })
 await pause(3080)
 for(const i of [4,2,3,1,0]){
 if(id!==generation)return
 const p=parts[i]
 p.style.zIndex=10
 const angle=positions[i][2]
 const a=move(p,[
  {transform:offsets[i]},
  {transform:translate(i,.56,26,angle*.55),offset:.44},
  {transform:translate(i,.04,5,-angle*.12),offset:.83},
  {transform:'none'}
 ],890)
 a.onfinish=()=>{p.classList.remove('free');p.style.zIndex=0}
 await pause(510)
 }
 await pause(390)
 if(id!==generation)return
 const p=parts[5]
 p.getAnimations().forEach(a=>a.cancel())
 p.style.transform=offsets[5]
 p.disabled=false
 p.classList.add('ready')
 p.style.zIndex=7
 p.setAttribute('aria-label','Drag the last piece into place or press Enter')
 drawHint(p)
 let origin,frame
 function paintDrag(){
  frame=0
  const {dx,dy}=origin
  p.style.transform='rotate(1.84deg) translate3d('+dx+'px,'+dy+'px,0) rotate(-1.84deg) '+offsets[5]+' rotate('+(-positions[5][2])+'deg)'
 }
 p.onpointerdown=e=>{
  if(origin||p.disabled||!e.isPrimary||e.button!==0)return
  e.preventDefault()
  p.getAnimations().forEach(a=>a.cancel())
  p.setPointerCapture(e.pointerId)
  origin={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}
  p.classList.add('dragging')
  p.querySelector('.hint').hidden=true
 }
 p.onpointermove=e=>{
  if(!origin||origin.id!==e.pointerId)return
  origin.dx=e.clientX-origin.x
  origin.dy=e.clientY-origin.y
  if(!frame)frame=requestAnimationFrame(paintDrag)
 }
 function release(e){
  if(!origin||origin.id!==e.pointerId)return
  cancelAnimationFrame(frame)
  frame=0
  if(e.type==='pointerup'){
   origin.dx=e.clientX-origin.x
   origin.dy=e.clientY-origin.y
   paintDrag()
  }
  origin=null
  p.classList.remove('dragging')
  if(id!==generation)return
  const b=board.getBoundingClientRect(),s=p.getBoundingClientRect()
  const ok=Math.hypot(s.x+s.width/2-b.x-b.width*.83,s.y+s.height/2-b.y-b.height*.73)<s.width*.52
  if(e.type==='pointerup'&&ok)finish(p,id)
 else{
 const from=p.style.transform
 p.style.transform=offsets[5]
 move(p,[{transform:from},{transform:offsets[5]}],360)
 $('.hint').hidden=false
 }
 }
 p.onpointerup=p.onpointercancel=p.onlostpointercapture=release
 p.onclick=e=>{if(!origin&&!p.disabled&&e.detail===0)finish(p,id)}
}
async function finish(p,id){
 p.disabled=true
 p.querySelector('.hint').remove()
 move(p,[{transform:p.style.transform},{transform:'none'}],255)
 await pause(260)
 if(id!==generation)return
 p.classList.remove('free')
 // Reveal the actual hero through the four corners of the puzzle.
 const home=$('#home')
 const box=home.getBoundingClientRect()
 const b=board.getBoundingClientRect()
 const angle=-1.84*Math.PI/180
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
  const x=u*board.offsetWidth/2, y=v*board.offsetHeight/2
  return (b.left+b.width/2-box.left+x*Math.cos(angle)-y*Math.sin(angle))+'px '+
         (b.top+b.height/2-box.top+x*Math.sin(angle)+y*Math.cos(angle))+'px'
 })
 home.classList.add('revealing')
 move(home,[{clipPath:'polygon('+corners.join(',')+')'},
            {clipPath:'polygon(0% 0%,100% 0%,100% 100%,0% 100%)'}],860)
 const scale=board.offsetWidth/mark.offsetWidth
 move(mark,[{transform:'rotate(-1.84deg) scale('+scale+')'},{transform:'none'}],900)
 for(const img of mark.querySelectorAll('img')){
  move(img,[{transform:'none'},{transform:getComputedStyle(img).transform}],850,690)
 }
 for(const el of document.querySelectorAll('header,#home footer')){
  move(el,[{opacity:0},{opacity:1}],780,2700)
 }
 const stride=animate(walk,[{transform:'translateX(calc(50vw + 55%))'},{transform:'translateX(0)'}],
  {duration:2100,delay:1450,fill:'both',easing:'cubic-bezier(.32,.35,.68,1)'})
 await pause(880)
 if(id!==generation)return
 intro.hidden=true
 home.classList.remove('revealing')
 function tick(){
 if(id!==generation)return
 const elapsed=stride.currentTime-1450
 if(elapsed<0){requestAnimationFrame(tick);return}
 if(elapsed>=2100||reduced){enter();return}
 const phase=Math.sin(elapsed/64)*Math.min(1,(2100-elapsed)/350)
 draw(phase)
 requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
if(location.hash || reduced)enter()
else start()

matchMedia("(max-aspect-ratio:1/1)").addEventListener("change",()=>{if(!intro.hidden)start()})


// Every path follows the pen from first contact to lift-off.
function drawHint(piece){
 const lines=[
  // now
  'M4 17Q9 10 5 26Q18 4 15 20T23 19',
  'M29 15C21 11 17 30 25 26C33 22 31 11 27 16Q25 21 35 17',
  'M36 14Q30 38 43 16Q41 35 51 19Q54 11 50 15Q49 20 56 17',
  // it’s
  'M67 15Q59 34 72 22','M69 9l.7 -1',
  'M80 6Q65 38 83 21','M71 15L86 13','M90 6l-3 6',
  'M101 15C99 10 89 18 95 20S98 29 89 25',
  // your
  'M117 14Q109 36 126 15C121 35 112 42 111 35Q110 31 131 21',
  'M140 15C132 10 125 30 135 26C142 23 143 12 138 16Q136 21 146 17',
  'M147 15Q140 36 156 15Q150 34 163 21',
  'M165 15L162 26Q168 10 174 16',
  // turn!
  'M193 6Q178 37 196 21','M184 15L199 13',
  'M201 14Q193 37 210 15Q205 34 217 21',
  'M219 15L216 26Q222 10 228 16',
  'M233 15L230 26Q246 4 241 20Q239 31 251 21',
  'M262 4L256 20','M254 26l.8 -.7'
 ]
 const hint=document.createElement('span')
 hint.className='hint'
 hint.setAttribute('aria-hidden','true')
 hint.innerHTML='<svg viewBox="0 0 268 40"></svg><svg class="arrow" viewBox="0 0 78 60"></svg>'
 piece.append(hint)
 let delay=0
 function trace(svg,d,duration){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',d)
  svg.append(path)
  if(reduced)return
  const length=path.getTotalLength()+4
  path.style.strokeDasharray=length+' '+length
  duration=duration||Math.max(35,length*2.1)
  animate(path,[{strokeDashoffset:length},{strokeDashoffset:0}],
   {duration,delay,fill:'both',easing:'ease-in-out'})
  delay+=duration+9
 }
 for(const d of lines)trace(hint.firstChild,d)
 delay+=95
 trace(hint.lastChild,'M5 4C42 3 71 20 39 54',390)
 trace(hint.lastChild,'M34 36Q35 47 39 55L57 46',170)
}
