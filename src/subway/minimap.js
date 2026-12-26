import {arrow,lineMap} from './lineMap.js'
import {opposing} from './traffic.js'
import {length,points,stops,westX} from './service.js'
const xy=points.map(([a,b])=>[(b+79.381)*80656,(a-43.6445)*111112])
const measure=[0]
for(let i=1;i<xy.length;i++)measure.push(measure.at(-1)+Math.hypot(xy[i][0]-xy[i-1][0],xy[i][1]-xy[i-1][1]))
function at(d){
 const m=Math.max(0,Math.min(1,d/length))*measure.at(-1)
 const j=Math.max(1,measure.findIndex(n=>n>=m))
 return xy[j-1].map((a,k)=>a+(xy[j][k]-a)*(m-measure[j-1])/(measure[j]-measure[j-1]))
}
const stations=stops.map(s=>at(s.s))
// Nearby map only. Offset the second track for legibility and converge
// through the same crossover curve as the train at Sheppard-Yonge.
const separation=s=>-westX(s)*12/10.24
const parallel=[96,121,146,171,196,...measure.map(m=>m*length/measure.at(-1)).filter(s=>s>196)]
 .map(s=>({s,pos:at(s),gap:separation(s)}))
const centre=(s,west)=>Math.max(0,Math.min(length,west?length-s+46.38:s-46.38))
function direction(d,west){
 const a=at(d-14),b=at(d+14)
 return Math.atan2(a[1]-b[1],b[0]-a[0])+(west?Math.PI:0)
}
// On the five-stop overview keep each name fixed as the train moves.
// The long western terminus gets the upper left corner. Leslie fits
// between the two lower leaders, one row above the eastern terminus.
function overview(g,w,h,dots,next){
 const [start,bay,bes,les,don]=dots
 const small=w<150||h<130
 const font=(small?10:11)+'px "Segoe UI",sans-serif'
 // Reserve bold widths even for stops that are not currently highlighted.
 g.font='bold '+font
 const widths=stops.map(stop=>g.measureText(stop.name).width)
 const gap=small?14:17
 const middle=Math.max(44,bes.v-17)
 const lower=Math.min(h-26,Math.max(bay.v+25,les.v+gap+24))
 const levels=[middle-gap,lower,middle,lower-gap,lower]
 const donLeft=Math.min(w-4-widths[4],don.u-widths[4]/2)
 const margins=[[4,w-4],[4,donLeft-5],[start.u+4,bes.u+8],[bay.u+4,don.u-4],[4,w-4]]
 for(const {u,v,i} of dots){
  const name=stops[i].name,width=widths[i],base=levels[i]
  const [left,right]=margins[i]
  const size=Math.min(right-left,width)
  const l=Math.max(left,Math.min(right-size,u-size/2))
  const anchor=Math.max(l+3,Math.min(l+size-3,u))
  g.beginPath();g.moveTo(u,v+(base<v?-6:6));g.lineTo(anchor,base<v?base+4:base-11)
  g.strokeStyle='#738689';g.lineWidth=1;g.stroke()
  g.font=(i===next?'bold ':'')+font
  g.fillStyle=i===next?'#ffcf91':'#e2e9e9'
  g.fillText(name,l,base,size)
 }
}
export function drawMap(button,sim,mode){
 const full=mode===1,west=sim.west
 const label=['Nearby','Line '+(sim.line?.id??'4'),'Map'][mode]+' · M'
 const caption=button.querySelector('span')
 if(caption.textContent!==label)caption.textContent=label
 if(button.dataset.state!==String(mode)){
  button.dataset.state=String(mode)
  button.title=['Show full line','Collapse map','Show nearby stops'][mode]+' (M)'
  button.setAttribute('aria-label',button.title)
 }
 if(mode===2)return
 const c=button.querySelector('canvas'),w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return
 const g=c.getContext('2d'),compact=w<185
 if(c.width!==w*2||c.height!==h*2){c.width=w*2;c.height=h*2}
 if(sim.line)return lineMap(g,w,h,sim,full)
 const d=centre(sim.t.s,west)
 const next=west?stops.length-1-sim.i:sim.i
 const p=at(d),origin=full?at(length/2):p
 // Keep the diagonal overview between the header and footer on short
 // screens. Nearby mode leaves room for the stops either side of Bessarion.
 const k=full?Math.min(w-32,(h-70)*3.4)/length:Math.min(w/2130,(w-32)/1600)
 const X=a=>w/2+(a[0]-origin[0])*k,Y=a=>h/2+(full&&h<130?1:-2)-(a[1]-origin[1])*k
 const x=X(p),y=Y(p)
 g.setTransform(2,0,0,2,0,0)
 g.fillStyle='#1a292d';g.fillRect(0,0,w,h)
 g.lineWidth=1;g.strokeStyle='#26393e';g.lineCap='round';g.lineJoin='round'
 g.beginPath()
 for(let a=12;a<w;a+=34){g.moveTo(a,0);g.lineTo(a,h)}
 for(let b=10;b<h;b+=34){g.moveTo(0,b);g.lineTo(w,b)}
 g.stroke()
 const side=west?1:-1
 const other=full?null:opposing(sim,west?length-sim.t.s:sim.t.s)
 let pass=null
 if(!full){
  g.beginPath()
  for(const q of parallel)g.lineTo(X(q.pos),Y(q.pos)+side*q.gap)
  g.strokeStyle='#6d97aa';g.lineWidth=2.5;g.stroke()
  if(other?.visible){
   const s=centre(other.t.s,other.west),pos=at(s)
   pass={x:X(pos),y:Y(pos)+side*separation(s),angle:direction(s,other.west)}
  }
 }
 // Cut at the actual train centre so even short moves update the map.
 const j=measure.findIndex(n=>n>=d/length*measure.at(-1))
 const track=(before,color)=>{
  g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.moveTo(x,y)
  for(let i=before?j-1:j;i>=0&&i<xy.length;i+=before?-1:1)g.lineTo(X(xy[i]),Y(xy[i]))
  g.stroke()
 }
 track(!west,'#916287');track(west,'#f26ddb')
 const dots=stations.map((a,i)=>({u:X(a),v:Y(a),i}))
 for(const {u,v,i} of dots){
  g.beginPath();g.arc(u,v,i===next?5:3.6,0,Math.PI*2)
  g.fillStyle=i===next?'#ffcc88':'#f5f2ee';g.fill()
  g.strokeStyle='#172124';g.lineWidth=1.4;g.stroke()
 }
 if(full)overview(g,w,h,dots,next)
 else{
  // Reserve a text lane on each side of the route. The next station gets
  // first pick. Check the entire label width against the sloping line.
  const used=[]
  const order=i=>i===next?-2:i===next+(west?1:-1)?-1:Math.abs(i-next)
  for(const {u,v,i} of dots.sort((a,b)=>order(a.i)-order(b.i))){
   if(u<0||u>w)continue
   g.font=(i===next?'bold ':'')+(w<130?10:11)+'px "Segoe UI",sans-serif'
   const text=stops[i].name,b=g.measureText(text).width,l=Math.max(4,Math.min(w-b-4,u-b/2)),r=l+b
   let lo=v,hi=v
   for(const q of xy)if(X(q)>l-9&&X(q)<r+9){lo=Math.min(lo,Y(q));hi=Math.max(hi,Y(q))}
   for(const q of parallel)if(X(q.pos)>l-9&&X(q.pos)<r+9){
    const y2=Y(q.pos)+q.gap*side
    lo=Math.min(lo,y2);hi=Math.max(hi,y2)
   }
   if(pass&&pass.x>l-8&&pass.x<r+8){lo=Math.min(lo,pass.y-3);hi=Math.max(hi,pass.y+3)}
   if(x>l-10&&x<r+10){lo=Math.min(lo,y);hi=Math.max(hi,y)}
   const levels=[lo-14,hi+21]
   if(i%2===0&&i!==stops.length-1)levels.reverse()
   // On a short canvas, tighten the gap to the track before dropping a name.
   if(i===next)levels.push(lo-9,hi+16)
   for(const base of levels){
    if(base<31||base>h-27||used.some(([a,b,t])=>l<b+5&&r>a-5&&Math.abs(t-base)<15))continue
    const anchor=Math.max(l+3,Math.min(r-3,u))
    g.beginPath();g.moveTo(u,v+(base<v?-6:6));g.lineTo(anchor,base<v?base+4:base-12)
    g.strokeStyle='#738689';g.lineWidth=1;g.stroke()
    g.fillStyle=i===next?'#ffcf91':'#e2e9e9'
    g.fillText(text,l,base);used.push([l,r,base]);break
   }
  }
 }
 if(pass)arrow(g,pass.x,pass.y,pass.angle,true)
 arrow(g,x,y,direction(d,west),false)
 g.fillStyle='#d85cc8';g.beginPath();g.arc(14,13,8,0,Math.PI*2);g.fill()
 g.font='bold 11px "Segoe UI",sans-serif';g.fillStyle='#161b24';g.fillText('4',11,17)
 g.fillStyle='#e3eeee';g.font='bold 10px "Segoe UI",sans-serif'
 g.fillText(west?(compact?'WEST':'WESTBOUND'):(compact?'EAST':'EASTBOUND'),28,17)
 g.fillText('N',w-17,18);g.beginPath();g.moveTo(w-13,4);g.lineTo(w-10,8);g.lineTo(w-16,8);g.fill()
 g.textAlign='right'
 g.fillText(full?Math.round(100*(west?length-d:d)/length)+'%':'200 m',w-8,h-8)
 if(!full){
  const end=compact?w-8:w-44
  g.beginPath();g.moveTo(end-200*k,h-5);g.lineTo(end,h-5);g.strokeStyle='#bfd3d4';g.lineWidth=1.5;g.stroke()
 }
 g.textAlign='left'
}
