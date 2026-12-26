// North-up view of Lines 1, 2, 5 and 6 using the shape of each track.
import {lineRoutes,trains} from './traffic.js'
export function arrow(g,x,y,angle,other){
 g.save();g.translate(x,y);g.rotate(angle)
 g.beginPath()
 if(other){
  g.moveTo(7,0);g.lineTo(1,-4);g.lineTo(-7,-4);g.lineTo(-7,4);g.lineTo(1,4)
 }else{
  g.moveTo(10,0);g.lineTo(-7,-6);g.lineTo(-4,0);g.lineTo(-7,6)
 }
 g.closePath();g.lineWidth=2;g.strokeStyle='#101a21';g.stroke()
 g.fillStyle=other?'#80d8ff':'#ffad59';g.fill()
 g.restore()
}
const step=15,shapes=new WeakMap()
// Points every 15 m along a route, made once. Names stay where they were put.
function shape(r){
 let c=shapes.get(r)
 if(!c){
  c={xy:[],sides:[new Map(),new Map()],size:''}
  for(let s=0;s<=r.dist.at(-1);s+=step){const p=r.pos(0,0,s);c.xy.push([p[0],p[2]])}
  shapes.set(r,c)
 }
 return c
}
const heading=(r,s)=>{
 const a=r.pos(0,0,s-14),b=r.pos(0,0,s+14)
 return Math.atan2(b[2]-a[2],b[0]-a[0])
}
// Oncoming trains, at their middle. None at the ends of the line, where the
// world does not draw them either.
function oncoming(sim,r){
 const {line,meet,t}=sim
 if(meet)return meet.runs.filter(o=>o.phase!=='done').map(o=>o.t.s-o.t.k.len/2)
 const own=r.stops,there=lineRoutes(line)[1-Number(sim.west)].stops
 if([own[0],own.at(-1)].some(st=>Math.abs(st.s-t.s)<150))return []
 return trains(sim.time,!sim.west,line).map(o=>o.s-t.k.len/2)
  .filter(s=>s-t.k.len/2>there[0].s+76&&s+t.k.len/2<there.at(-1).s-76)
}
const short=name=>name==='Vaughan Metropolitan Centre'?'Vaughan MC':name
// The break nearest the middle of a long name.
function rows(name){
 let best=null
 for(let i=1;i<name.length-1;i++)if(name[i]===' '||name[i]==='-'){
  const cut=name[i]==='-'?i+1:i,off=Math.abs(cut-name.length/2)
  if(!best||off<best[0])best=[off,name.slice(0,cut),name.slice(cut).trim()]
 }
 return best?[best[1],best[2]]:null
}
const turns=16,reach=[9,16,26,40]
// Where a name goes: 16 directions around its stop, close by first, in one
// row before two. `key` identifies the place, so that it can be kept.
function place(key,u,v,sizes){
 const two=key%2,turn=(key>>1)%turns,far=reach[(key>>1)/turns|0]
 const [b,h]=sizes[two]??[]
 if(!b)return null
 const a=turn*2*Math.PI/turns,x=Math.cos(a),y=Math.sin(a)
 const cx=u+x*(far+b/2*Math.min(1,Math.abs(x)*1.5)),cy=v+y*(far+h/2)
 return {two,far,l:cx-b/2,r:cx+b/2,t:cy-h/2,b:cy+h/2}
}
const keys=[]
for(let d=0;d<reach.length;d++)for(let two=0;two<2;two++)for(const n of [0,8,4,12,2,14,6,10,1,15,7,9,3,13,5,11])
 keys.push((d*turns+n)*2+two)
export function lineMap(g,w,h,sim,full){
 const {line,profile:r}=sim
 if(!r)return
 const start=r.stops[0].s,end=r.stops.at(-1).s
 const s=Math.min(end,Math.max(start,sim.t.s-r.half))
 const here=r.pos(0,0,s),mine=shape(r),back=lineRoutes(line)[1-Number(sim.west)]
 let cx=here[0],cy=here[2],k=Math.min(w,h)/1350
 if(full){
  const [x0,x1,y0,y1]=mine.box??=mine.xy.reduce((m,[a,b])=>[Math.min(m[0],a),Math.max(m[1],a),Math.min(m[2],b),Math.max(m[3],b)],[1/0,-1/0,1/0,-1/0])
  cx=(x0+x1)/2;cy=(y0+y1)/2;k=Math.min((w-36)/(x1-x0),(h-66)/(y1-y0))
 }
 const x=a=>w/2+(a-cx)*k,y=a=>h/2+1+(a-cy)*k
 g.setTransform(2,0,0,2,0,0)
 g.fillStyle='#1a292d';g.fillRect(0,0,w,h)
 g.lineWidth=1;g.strokeStyle='#26393e';g.lineCap='round';g.lineJoin='round'
 g.beginPath()
 for(let a=12;a<w;a+=34){g.moveTo(a,0);g.lineTo(a,h)}
 for(let b=10;b<h;b+=34){g.moveTo(0,b);g.lineTo(w,b)}
 g.stroke()
 g.save();g.beginPath();g.rect(0,23,w,h-43);g.clip()
 // The part of a track inside the map, from point i to point j.
 const seen=[]
 const track=(xy,i,j,colour,width,alpha)=>{
  g.beginPath()
  let drawing=false
  for(;i<=j;i++){
   const a=x(xy[i][0]),b=y(xy[i][1])
   if(a< -90||a>w+90||b< -90||b>h+90){drawing=false;continue}
   if(drawing)g.lineTo(a,b)
   else g.moveTo(a,b)
   drawing=true;seen.push([a,b])
  }
  g.globalAlpha=alpha;g.strokeStyle=colour;g.lineWidth=width;g.stroke();g.globalAlpha=1
 }
 const n=mine.xy.length-1,at=Math.min(n,Math.round(s/step))
 if(!full){
  const other=shape(back).xy
  track(other,0,other.length-1,'#6d97aa',2,1)
 }
 track(mine.xy,0,at,line.colour,full?2.5:4,.45)
 track(mine.xy,at,n,line.colour,full?2.5:4,1)
 const dots=r.stops.map((st,i)=>{const p=r.pos(0,0,st.s);return {u:x(p[0]),v:y(p[2]),i,name:short(st.name)}})
  .filter(d=>d.u>0&&d.u<w&&d.v>23&&d.v<h-20)
 for(const {u,v,i} of dots){
  const next=i===sim.i
  g.beginPath();g.arc(u,v,full?(next?4:w<180?1.1:1.7):next?5:3.6,0,2*Math.PI)
  g.fillStyle=next?'#ffcc88':'#f5f2ee';g.fill()
  if(!full||next){g.strokeStyle='#172124';g.lineWidth=1.4;g.stroke()}
 }
 // The next stop picks its place first, then the one after it, then the rest.
 const size=w+' '+h
 if(mine.size!==size){mine.size=size;for(const m of mine.sides)m.clear()}
 // Stops drift against the driving direction: a new name should still fit later.
 const turn=heading(r,s),dx=full?0:-Math.cos(turn)*w*.4,dy=full?0:-Math.sin(turn)*h*.4
 const inside=p=>p.l>=4&&p.r<=w-4&&p.t>=26&&p.b<=h-23
 const kept=mine.sides[Number(full)],used=[],font=(w<180?10:11)+'px "Segoe UI",sans-serif',row=w<180?12:13
 const order=i=>i===sim.i?-2:i===sim.i+1?-1:Math.abs(i-sim.i)
 const named=full?dots.filter(d=>d.i===sim.i||d.i===0||d.i===r.stops.length-1):dots
 g.textAlign='center'
 for(const d of named.sort((a,b)=>order(a.i)-order(b.i))){
  const {u,v,i,name}=d,split=rows(name)
  // Room for bold letters even while another stop is next.
  g.font='bold '+font
  const sizes=[[g.measureText(name).width,row],split&&[Math.max(...split.map(t=>g.measureText(t).width)),2*row]]
  const free=(p,slack)=>{
   if(!p||!inside(p))return false
   if(used.some(o=>p.l<o.r+6-slack&&p.r>o.l-6+slack&&p.t<o.b+2-slack&&p.b>o.t-2+slack))return false
   const near=(m,[a,b])=>a>p.l-m&&a<p.r+m&&b>p.t-m&&b<p.b+m
   return !seen.some(q=>near(6-slack,q))&&!dots.some(q=>near(7-slack,[q.u,q.v]))
  }
  let key=kept.get(i),p=key===undefined?null:place(key,u,v,sizes)
  if(!free(p,2)){
   const fits=keys.filter(q=>free(place(q,u,v,sizes),0))
   key=fits.find(q=>inside(place(q,u+dx,v+dy,sizes)))??fits[0];p=key===undefined?null:place(key,u,v,sizes)
   if(p)kept.set(i,key)
   else kept.delete(i)
  }
  // No clear place for the next stop: over the track, with a dark edge.
  const over=!p&&i===sim.i
  if(over){
   const at=q=>place(q,u,v,sizes)
   key=[mine.over,...keys].find(q=>{const o=q!==undefined&&at(q);return o&&inside(o)&&!used.some(m=>o.l<m.r&&o.r>m.l&&o.t<m.b&&o.b>m.t)&&!dots.some(a=>a.u>o.l&&a.u<o.r&&a.v>o.t&&a.v<o.b)})
   mine.over=key;if(key!==undefined)p=at(key)
  }
  if(!p)continue
  used.push(p)
  if(p.far>reach[0]){
   const a=Math.max(p.l+3,Math.min(p.r-3,u)),b=Math.max(p.t,Math.min(p.b,v)),q=Math.hypot(a-u,b-v)||1
   g.beginPath();g.moveTo(u+(a-u)*6/q,v+(b-v)*6/q);g.lineTo(a,b);g.strokeStyle='#738689';g.lineWidth=1;g.stroke()
  }
  g.font=(i===sim.i?'bold ':'')+font;g.fillStyle=i===sim.i?'#ffcf91':'#e2e9e9'
  const text=p.two?split:[name]
  if(over){g.strokeStyle='#1a292d';g.lineWidth=4;text.forEach((t,j)=>g.strokeText(t,(p.l+p.r)/2,p.t+row*(j+1)-3))}
  text.forEach((t,j)=>g.fillText(t,(p.l+p.r)/2,p.t+row*(j+1)-3))
 }
 if(!full)for(const o of oncoming(sim,r)){
  const q=back.pos(0,0,o),a=heading(back,o),u=x(q[0])-4*Math.sin(a),v=y(q[2])+4*Math.cos(a)
  if(u>8&&u<w-8&&v>31&&v<h-28)arrow(g,u,v,a,true)
 }
 arrow(g,x(here[0]),y(here[2]),turn,false)
 g.restore()
 g.textAlign='center';g.fillStyle=line.colour;g.beginPath();g.arc(14,13,8,0,Math.PI*2);g.fill()
 g.font='bold 11px "Segoe UI",sans-serif';g.fillStyle='#161b24';g.fillText(line.id,14,17)
 g.textAlign='left';g.fillStyle='#e3eeee'
 g.fillText('→ '+short(r.stops.at(-1).name),28,17,w-52)
 g.font='bold 10px "Segoe UI",sans-serif'
 g.fillText('N',w-17,18);g.beginPath();g.moveTo(w-13,4);g.lineTo(w-10,8);g.lineTo(w-16,8);g.fill()
 g.textAlign='right'
 g.fillText(full?Math.round(100*(s-start)/(end-start))+'%':'200 m',w-8,h-8)
 if(!full){g.beginPath();g.moveTo(w-8-200*k,h-5);g.lineTo(w-8,h-5);g.strokeStyle='#bfd3d4';g.lineWidth=1.5;g.stroke()}
 g.textAlign='left'
}
