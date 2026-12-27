const key=s=>s.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[–—]/g,'-')
export function chooseStart(names,dir,from){
 dir=Number(dir)===1?1:0
 const last=names.length-1,raw=String(from??'').trim()
 const i=/^\d+$/.test(raw)?Number(raw)-1:names.findIndex(n=>key(n)===key(raw))
 if(!raw||i<0||i>last)return {dir,from:0}
 if(i===0)dir=0
 else if(i===last)dir=1
 return {dir,from:dir?last-i:i}
}
// Use an address once, so a return to this line remembers a newer selection.
const visited=new Set(),session=new Map()
function remember(code,name,dir){
 const saved={name,dir}
 session.set(code,saved)
 try{localStorage.setItem('train-start-'+code,JSON.stringify(saved))}catch{}
}
export function initialStart(code,names,query=new URLSearchParams(location.search)){
 const requested=query.get('line')||'up',first=!visited.has(code)
 visited.add(code)
 if(first&&requested===code&&(query.has('from')||query.has('dir'))){
  const ride=chooseStart(names,query.get('dir'),query.get('from'))
  remember(code,names[ride.dir?names.length-1-ride.from:ride.from],ride.dir)
  return ride
 }
 let saved=session.get(code)
 if(!saved)try{saved=JSON.parse(localStorage.getItem('train-start-'+code))}catch{}
 return chooseStart(names,saved?.dir,saved?.name)
}
// The strip stays in map order. Only the selected ride follows the travel direction.
export function stationPicker({code,routes,list,directions,stats,action,initial,change}){
 const names=routes[0].map(q=>q.name),last=names.length-1
 let {dir,from}=initial??initialStart(code,names)
 let current=dir?last-from:from,typed='',when=0
 const search=names.map(key)
 function jump(letter){
  const now=performance.now()
  typed=(now-when<800?typed:'')+key(letter)
  when=now
  const find=prefix=>{
   for(let k=1;k<=names.length;k++){
    const j=(current+k)%names.length
    if(search[j].startsWith(prefix))return j
   }
  }
  if(typed.length>1&&search[current].startsWith(typed))return current
  const match=find(typed)
  if(match!==undefined)return match
  typed=key(letter)
  return find(typed)
 }
 const buttons=names.map((name,i)=>{
  const b=document.createElement('button'),n=document.createElement('small'),label=document.createElement('strong')
  n.textContent=String(i+1).padStart(2,'0')
  label.textContent=name
  b.append(n,label,document.createElement('span'))
  b.onclick=()=>select(i,dir)
  b.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
   const next=/^[\p{L}\d]$/u.test(e.key)?jump(e.key):{ArrowUp:i-1,ArrowDown:i+1,Home:0,End:last,PageDown:i+4,PageUp:i-4}[e.key]
   if(next===undefined)return
   if(e.key.length>1)typed=''
   e.preventDefault()
   const j=Math.max(0,Math.min(last,next))
   select(j,dir)
   buttons[j].focus({preventScroll:true})
  }
  return b
 })
 list.style.setProperty('--count',names.length)
 list.replaceChildren(...buttons.map(b=>{const li=document.createElement('li');li.append(b);return li}))
 const ends=[...directions.children]
 ends.forEach((b,d)=>{
  b.textContent=routes[d].at(-1).name
  b.onclick=()=>select(current,d)
 })
 function reveal(){
  const b=buttons[current],r=b.getBoundingClientRect(),a=list.getBoundingClientRect()
  list.scrollTop+=r.top-a.top-(a.height-r.height)/2
 }
 function select(i,d){
  if(i===current&&d===dir){reveal();return}
  current=i
  dir=i===0?0:i===last?1:d
  from=dir?last-i:i
  remember(code,names[i],dir)
  update()
  change({dir,from})
 }
 function update(){
  const route=routes[dir],a=route[from],b=route[last]
  ends.forEach((btn,d)=>{
   btn.disabled=current===(d?0:last)
   btn.setAttribute('aria-pressed',String(dir===d))
  })
  buttons.forEach((btn,i)=>{
   const j=dir?last-i:i
   btn.tabIndex=i===current?0:-1
   btn.setAttribute('aria-pressed',String(i===current))
   btn.lastChild.textContent=i===current?'Start':j<from?'':((route[j].s-a.s)/1000).toFixed(1)+' km'
  })
  stats.textContent=[((b.s-a.s)/1000).toFixed(1)+' km',a.t!=null?Math.round((b.t-a.t)/60)+' min':null,(last-from+1)+' stops'].filter(Boolean).join(' · ')
  action.textContent='Drive from '+a.name+' toward '+b.name
  reveal()
 }
 update()
 requestAnimationFrame(reveal)
 return {get dir(){return dir},get from(){return from},reveal,update}
}
