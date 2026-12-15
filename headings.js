// Pen paths use a 100 x 100 grid relative to each italic glyph.
if (!reduced && 'IntersectionObserver' in window) {
 const strokes = {
  A:'M0 90L78 12L86 90M20 62H90',
  b:'M70 8L15 87Q100 94 86 40Q57 26 21 70',
  o:'M75 38C16 29 -6 97 43 87S120 35 62 37',
  u:'M33 32Q-15 137 90 34L72 88',
  t:'M90 14L23 76Q16 95 85 78M2 39H100',
  S:'M98 24C91 -9 1 20 48 46S73 104 0 76',
  i:'M78 31L27 91M89 6L80 21',
  x:'M12 35L83 87M95 35L4 89',
  P:'M9 90L46 12C121 -1 109 57 24 55',
  e:'M15 64Q110 56 83 38C20 15 -32 120 87 75',
  c:'M99 45C87 12 0 52 16 81Q38 97 86 76',
  s:'M97 43C88 18 1 43 47 60S41 103 0 78',
  O:'M76 14C18 2 -26 97 41 86S119 5 64 14',
  r:'M32 34L15 85Q62 30 105 37',
  f:'M110 14Q70 -3 40 52L-5 109M9 39H99',
  l:'M91 7L15 90',
  a:'M89 40C42 19 -17 88 22 88Q53 87 90 36L70 91',
  n:'M35 34L9 86Q74 18 88 41L68 91',
  h:'M59 6L10 89Q51 34 87 38L68 92'
 }
 function write(heading) {
  const label=heading.textContent
  const defs=document.createElementNS('http://www.w3.org/2000/svg','svg')
  defs.setAttribute('width',0)
  defs.setAttribute('height',0)
  defs.style.position='absolute'
  heading.before(defs)
  heading.setAttribute('aria-label',label)
  heading.replaceChildren()
  let delay=0
  for(const [i,char] of [...label].entries()){
   if(char===' '){heading.append(' ');delay+=55;continue}
   const id='pen-'+heading.closest('section').id+'-'+i
   defs.insertAdjacentHTML('beforeend',`<mask id="${id}" maskContentUnits="objectBoundingBox" x="-50%" y="-30%" width="200%" height="160%">
    <path transform="scale(.01)" d="${strokes[char]||'M0 50H100'}" stroke="white" stroke-width="52" stroke-linecap="round" fill="none" pathLength="1"/>
   </mask>`)
   const letter=document.createElement('span')
   letter.textContent=char
   letter.style.cssText='display:inline-block;mask:url(#'+id+')'
   heading.append(letter)
   const path=defs.lastElementChild.firstElementChild
   path.style.strokeDasharray='1 1'
   const duration=/[A-Z]/.test(char)?195:142
   path.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration,delay,fill:'both'}).onfinish=()=>{
    letter.style.mask='none'
   }
   delay+=duration*.58
  }
  setTimeout(()=>{heading.textContent=label;defs.remove()},delay+200)
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   observer.unobserve(entry.target)
   write(entry.target)
  }
 },{rootMargin:'0px 0px -10% 0px'})
 document.querySelectorAll('.unreleased h1').forEach(h=>observer.observe(h))
}
