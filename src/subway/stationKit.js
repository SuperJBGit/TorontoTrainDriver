import {tubes,tubeTop} from './university.js'
import * as T from 'three'
// What makes a subway station look used: large names, posters, furniture, stairs and its kind of roof.
// Sizes and places are estimates. Lines made from data only; lineScene.js draws one slice at a time.
export const EDGE=1.68,TOP=1.05,NAME_Y=TOP+1.65
const CAP=.35,WIDE=1536,HIGH=128,FONT=96

const light=hex=>{
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b
}
function texture(canvas){
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
// The name as it stands on the wall tile: letters only, in the band's colour. w, h: metres for capitals CAP high.
function wallName(text,trim='#252525',wall='#d8d5c3',sub=''){
 const c=document.createElement('canvas'),font=(text==='MUSEUM'||text==='ST PATRICK'||text==="QUEEN'S PARK" ?'':'bold ')+FONT+'px Arial'
 let ctx=c.getContext('2d');ctx.font=font
 if(text==='ST PATRICK')ctx.letterSpacing='13px'
 if(text==="QUEEN'S PARK")ctx.letterSpacing='10px'
 if(text==='MUSEUM')ctx.letterSpacing='21px'
 // Bay's smaller, widely spaced YORKVILLE fits the same decal. Keep
 // the capital height and texel density of the main name unchanged.
 const title=ctx.measureText(text).width,small='bold 43px Arial',gap=6
 let subWidth=0
 if(sub){
  ctx.letterSpacing="0px";ctx.font=small
  for(const ch of sub)subWidth+=ctx.measureText(ch).width+gap
  subWidth-=gap
 }
 c.width=Math.min(WIDE,Math.ceil(Math.max(title,subWidth))+24)
 c.height=sub?184:HIGH
 ctx=c.getContext('2d');ctx.font=font;ctx.textAlign='center';ctx.textBaseline='alphabetic'
 if(text==='ST PATRICK')ctx.letterSpacing='13px'
 if(text==="QUEEN'S PARK")ctx.letterSpacing='10px'
 const y=(sub?70:HIGH/2)+FONT*.358,max=c.width-16
 // a few bands sit close to their tile in colour: edge those letters so that they can still be read
 const [a,b]=[light(trim),light(wall)].sort((p,q)=>q-p)
 if(text!=='MUSEUM'&&(a+.05)/(b+.05)<2){
  ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle=light(trim)>.22?'#1d1b18':'#f4f2ea'
  ctx.strokeText(text,c.width/2,y,max)
 }
 if(text==='MUSEUM'){
  // Copper letters with a narrow edge.
  ctx.letterSpacing='21px';
  ctx.strokeStyle='#301d12';ctx.lineWidth=3;ctx.strokeText(text,c.width/2,y,max)
  ctx.fillStyle='#f4a241';ctx.fillText(text,c.width/2,y,max)
 }else{ctx.fillStyle=trim;ctx.fillText(text,c.width/2,y,max)}
 if(sub){
  ctx.letterSpacing="0px";ctx.font=small;ctx.textAlign='left'
  let x=(c.width-subWidth)/2
  for(const ch of sub){
   ctx.fillText(ch,x,150)
   x+=ctx.measureText(ch).width+gap
  }
 }
 const h=CAP*c.height/(FONT*.716)
 const mat=new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,color:0xe2e2e2})
 mat.userData={w:h*c.width/c.height,h,name:text}
 return mat
}
import {POSTERS,MAP_ART,MAP_WIDTH,SHEET,paintPosters,cell} from './posterArt.js'
export const AD={w:1.65,h:1.1,y:TOP+1.55},MAP={w:2.2,h:1.1,y:TOP+1.55}
function posterSheet(data){
 const c=document.createElement('canvas');c.width=SHEET;c.height=256
 const g=c.getContext('2d')
 const fill=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const disc=(col,x,y,r)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 paintPosters(g)
 // the map: one line, a dot and a name for every station
 const x=SHEET-MAP_WIDTH,w=MAP_WIDTH,list=data.stops
 fill('#f6f5ef',x,0,w,256);fill(data.colour,x,0,w,30);fill(data.colour,x+24,190,w-48,12)
 g.font='bold 15px Arial';g.textAlign='left'
 list.forEach((st,i)=>{
  const u=x+32+i*(w-90)/(list.length-1)
  disc('#222',u,196,8);disc('#fff',u,196,4)
  g.save();g.translate(u+3,180);g.rotate(-.95);g.fillStyle='#1c1c1c';g.fillText(st.name,0,0,150);g.restore()
 })
 fill('#9a9a94',x+24,226,210,10);fill('#c4c4bd',x+260,226,130,10)
 return new T.MeshBasicMaterial({map:texture(c),color:0xe2e2e2})
}

/** materials for one line: names[i] is the wall name of data.stops[i] */
export function kitMaterials(data,styles){
 const names=data.stops.map(st=>{
  const style=styles[st.look]??{}
  return wallName((style.platformName??st.name).toUpperCase(),style.painted??style.trim,style.wall,style.wallSub)
 })
 return {names,sheet:posterSheet(data)}
}

/** out of doors without a roof of its own over the tracks: a covered hall is drawn as if it were under ground */
export const airy=(st,style)=>!!st.outside&&!style?.hall&&!style?.back
/** where the parts of a station lie: x to the right of the driven track, as lineScene.js draws it */
export function shape(st,style={}){
 const side=st.side==='right'?1:-1,centre=st.platform==='centre'
 const width=centre?Math.max(1,Math.min(14,st.gap-3.36)):st.widths?.[0]??5.9,far=EDGE+width
 const otherWidth=st.widths?.[1]??5.9,otherFar=st.widths?EDGE+otherWidth:7.58
 const two=st.gap>3.35&&st.gap<18
 const a=centre?-2.6:-st.gap-(st.divided?2.6:otherFar),b=centre?st.gap+2.6:far
 const wide=style.over?SHELTER:SCREEN
 // Stand signs and stairs behind the west tactile strip, leaving the view open.
 const yard=st.widths?(width<otherWidth?b:a):null
 const mount=(x,n)=>x===yard?{yard:true,x:side*(x+n*.68)}:{}
 return {side,centre,width,otherWidth,yard,far,two,a,b,height:Number(style.ceiling)||5.6,
  // the walls, with the way each one faces. Out of doors: where name and poster boards stand on posts, along the
  // back of a side platform, or for an island beyond each track, just inside the screen outside.js draws there
  walls:!airy(st,style)?[{x:side*a,n:side,...mount(a,1),hidden:st.divided&&!centre},{x:side*b,n:-side,...mount(b,-1),hidden:st.divided&&centre}]
   :centre?[{x:-side*wide,n:side},{x:side*(st.gap+wide),n:-side}]
   :[{x:side*far,n:-side},...two?[{x:-side*(st.gap+7.58),n:side}]:[]]}
}
// metres from a track to the screen beyond it at an outdoor island station (outside.js's data), and the length of an
// outdoor name board (an estimate): the hanging sign's picture, so that it costs no draw call of its own
const SCREEN=3.6,BOARD=7
// at a station with concrete shelters over its tracks (roof 'glass'), from a track to the shelter's wall (an estimate)
const SHELTER=3

// Names along [from,to] of a wall, about 15 m apart.
function spread(from,to,w){
 const len=to-from
 let n=Math.max(1,Math.round(len/15))
 while(n>1&&len/n<w+.8)n--
 return len<w+.4?[]:[...Array(n).keys()].map(i=>from+len*(i+.5)/n)
}
// what is left of [-71,71] once the spans are taken out
function between(spans){
 let from=-71
 const out=[]
 for(const [a,b] of [...spans].sort((p,q)=>p[0]-q[0])){out.push([from,a]);from=b}
 out.push([from,71])
 return out.filter(([a,b])=>b>a)
}
// Names on one wall, and posters in the gaps between and beside them. map: one gap carries the line map.
function hang(out,wall,free,nameW,seed,map,keep){
 const gaps=[]
 for(const [from,to] of free){
  let end=from
  for(const ds of spread(from,to,nameW)){
   out.names.push({wall,ds,w:nameW})
   gaps.push([end,ds-nameW/2]);end=ds+nameW/2
  }
  gaps.push([end,to])
 }
 const fits=(w)=>gaps.filter(([a,b])=>b-a>=w+.5)
 let chart=null
 if(map){
  const spots=fits(MAP.w),gap=spots.sort((p,q)=>Math.abs(p[0]+p[1])-Math.abs(q[0]+q[1]))[0]
  if(gap){chart=gap;out.frames.push({wall,ds:(gap[0]+gap[1])/2,w:MAP.w,h:MAP.h,y:MAP.y,art:6})}
 }
 // the emergency point takes a gap too, where no bench is in its way
 let help=null
 if(keep){
  for(const gap of fits(.9).filter(g=>g!==chart).sort((p,q)=>Math.abs(p[0]+p[1])-Math.abs(q[0]+q[1]))){
   for(let ds=gap[0]+.6;ds<gap[1]-.6&&!help;ds+=.5)if(keep.every(([a,b])=>ds<a-.5||ds>b+.5))help={gap,ds}
   if(help)break
  }
  if(help)out.stands.push({type:'help',x:wall.x+wall.n*.23,n:wall.n,ds:help.ds,len:.4,dx:.12})
 }
 let n=seed
 for(const gap of fits(AD.w))if(gap!==chart&&gap!==help?.gap)out.frames.push({wall,ds:(gap[0]+gap[1])/2,w:AD.w,h:AD.h,y:AD.y,art:POSTERS[n++%POSTERS.length]})
}
const plans=new WeakMap()
/** everything that stands in station st: ds is metres along the track from its middle */
export function plan(route,st,style,kit){
 const known=plans.get(st)
 if(known&&known.style===style&&known.kit===kit)return known
 const q=shape(st,style),nameW=st.name==='Museum'?5.55:airy(st,style)&&!style.over?BOARD:kit?.names[st.index]?.userData.w??6
 const out={style,kit,q,names:[],frames:[],stands:[],stairs:[]}
 // the platforms: the far edge of each (null: an island, with the columns down its middle) and the way it faces
 const platforms=q.centre?[{back:null,x:q.side*(EDGE+q.width/2),n:-q.side}]
  :[{back:st.widths?q.walls[1].x:q.side*q.far,n:-q.side},...q.two&&!st.divided?[{back:st.widths?q.walls[0].x:-q.side*(st.gap+7.58),n:q.side}]:[]]
 // Two stairs to a platform, about its third points, rising away from the train that comes in. On an island they
 // stand down the middle at the joint of two cars, where nobody waits, and take a column's place.
 const third=(route.half??69)/3
 for(const p of platforms)for(const m of [-1,1]){
  if(p.back===null)out.stairs.push({ds:m*third,len:5,x0:p.x-.8,x1:p.x+.8,back:null})
  else{
   const at=[p.back+p.n*.11,p.back+p.n*1.65].sort((u,v)=>u-v)
   out.stairs.push({ds:m*25.3,len:7,x0:at[0],x1:at[1],back:p.back})
  }
 }
 const pitch=third,spots=freeSpots(route,st,out.stairs.filter(u=>u.back===null).map(u=>[u.ds-u.len/2-(style.tubes?2.2:0),u.ds+u.len/2+(style.tubes?2.2:0)]),style.lean)
 const add=(type,x,n,ds,len,dx)=>out.stands.push({type,x,n,ds,len,dx})
 platforms.forEach((p,i)=>{
  if(p.back===null){
   // an island: everything stands between its columns
   add('map',p.x,p.n,spots(1.2,true),MAP.w+.1,.08)
   add('help',p.x,p.n,spots(.3),.4,.13)
   for(let k=0;k<4;k++){
    const ds=spots(1.25)
    if(ds===null)continue
    add('bench',p.x,p.n,ds-.25,1.8,.54)
    add('bin',p.x,p.n,ds+.95,.46,.23)
   }
   return
  }
  // a side platform: benches along its back, between the doors
  const x=p.back+p.n*.43
  for(const [k,m] of [-2.5,-1.5,-.5,.5,1.5,2.5].entries()){
   add('bench',x,p.n,m*pitch,1.8,.3)
   if(k%2===i%2)add('bin',x,p.n,m*pitch+1.35,.46,.23)
  }
  if(airy(st,style)){
   add('map',p.back+p.n*.45,p.n,0,MAP.w+.1,.08)
   add('help',p.back+p.n*.3,p.n,-2*pitch,.4,.13)
  }
 })
 out.stands=out.stands.filter(q=>q.ds!==null)
 if(style.tubes)for(const u of out.stands){
  // Narrow fittings along the inner face of each tube. The map is
  // two-sided, flush with the partition, without freestanding legs.
  if(u.type==='map'){u.dx=.27;continue}
  if(u.type==='bench')u.dx=.30
  u.x+=u.n*(.41+u.dx)
 }
 q.walls.forEach((wall,i)=>{
  if(wall.hidden)return
  // out of doors the map and the emergency point already stand on the platform
  const own=!airy(st,style)&&!q.centre&&platforms.some(p=>p.back===wall.x)
  const keep=own?out.stands.filter(u=>Math.abs(u.x-wall.x)<1).map(u=>[u.ds-u.len/2,u.ds+u.len/2]):null
  const spans=out.stairs.filter(u=>u.back===wall.x).map(u=>[u.ds-u.len/2-.4,u.ds+u.len/2+.4])
  hang(out,wall,between(spans),nameW,st.index*2+i*3,own,keep)
 })
 // where a wall is glazed there are no posters and every second name only, so that windows are left
 const g=style.glazed,e=route.stops[0].index?-1:1,at=q=>g&&q.ds*e>=g.from&&q.ds*e<=g.to
 if(g){out.frames=out.frames.filter(q=>q.art===MAP_ART||!at(q));const seen=new Map();out.names=out.names.filter(q=>{if(!at(q))return true;const n=(seen.get(q.wall)??0)+1;seen.set(q.wall,n);return n%2===1})}
 if(st.widths)out.frames=out.frames.filter(f=>!f.wall.yard)
 // Keep art walls clear and long bare stretches between poster groups.
 if(style.tubes||st.name==='Union'||st.name==='Museum')out.frames=out.frames.filter(f=>f.art===MAP_ART)
 if(['Rosedale','Osgoode','Summerhill'].includes(st.name)){
  const count=new Map()
  out.frames=out.frames.filter(f=>{
   if(f.art===MAP_ART)return true
   const n=count.get(f.wall)??0
   count.set(f.wall,n+1)
   return n%3===0
  })
 }
 plans.set(st,out)
 return out
}
// Places down the middle of an island for something reaching `reach` either way: off the columns (every 12 m of
// track) and a metre clear of anyone at a door. Doors stand 2.66 and 7.98 m either way from the middle of a car.
function freeSpots(route,st,taken=[],thick=.23){
 const pitch=(route.half??69)/3,used=[]
 const doors=[.5,1.5,2.5].flatMap(m=>[-7.98,-2.66,2.66,7.98].flatMap(d=>[m*pitch+d,-m*pitch-d]))
 // tall: not where a hanging sign (every 32 m) would be seen against it
 return (reach,tall)=>{
  for(const off of [0,-.35,.35,-.8,.8,-1.2,1.2])for(const m of [.5,-.5,1.5,-1.5,2.5,-2.5,0,2,-2]){
   const ds=m*pitch+off,s=st.s+ds
   if(tall&&Math.abs(s-Math.round(s/32)*32)<reach+3.3)continue
   if(Math.abs(s-Math.round(s/12)*12)<reach+thick+.07||used.some(u=>Math.abs(u-ds)<4))continue
   if(doors.some(d=>Math.abs(d-ds)<reach+1.05))continue
   if(taken.some(([a,b])=>ds+reach>a-.6&&ds-reach<b+.6))continue
   used.push(ds)
   return ds
  }
  return null
 }
}
// A quad on a wall is flat and the wall follows the track: how far it must stand off so a curve cannot swallow an end.
function proud(route,x,n,s,w){
 const a=route.pos(x,0,s-w/2),m=route.pos(x,0,s),b=route.pos(x,0,s+w/2),r=route.pos(x+n,0,s)
 const bow=((a[0]+b[0])/2-m[0])*(r[0]-m[0])+((a[2]+b[2])/2-m[2])*(r[2]-m[2])
 return Math.max(0,bow)+Math.abs(bow)*.1
}
/** a hanging board read from both ways along the track: turn 0 faces the train coming up, PI looks back */
export function board(mat,x,y,s,w,box,sign){
 box(x,y,s,w,w/8,.1,0x23262a)
 sign(mat,x,y,s-.06,w,0)
 sign(mat,x,y,s+.06,w,Math.PI)
}
const WOOD=0x9a6b42,DARK=0x2c2f33
const PARTS={
 bench({x,n,dx},at,box){
  // a double seat on an island, back to back; a single one against a wall
  for(const d of dx>.4?[-1,1]:[0]){
   box(x+d*.29,TOP+.45,at,.48,.07,1.8,WOOD)
   for(const z of [-.75,.75])box(x+d*.29,TOP+.21,at+z,.38,.42,.06,DARK)
  }
  box(dx>.4?x:x-n*.26,TOP+.75,at,.07,.42,1.8,WOOD)
 },
 bin({x},at,box){
  box(x,TOP+.44,at,.4,.88,.4,0x747c82,0x5c6368)
  box(x,TOP+.93,at,.46,.1,.46,DARK)
 },
 help({x,n},at,box){
  box(x,TOP+.75,at,.2,1.5,.38,0xc4272b,0xa81f24)
  box(x+n*.105,TOP+1.16,at,.012,.26,.24,0xfcfbf4)
  box(x,TOP+1.56,at,.13,.12,.13,0xbfe4ff)
 }
}
/** does a stair down the middle of an island stand where a column or a hanging sign would? */
export const blocked=(p,ds,room=.35)=>p.stairs.some(u=>u.back===null&&Math.abs(ds-u.ds)<u.len/2+room)
/** is this wall hidden by a stair here? */
export const behind=(p,x,ds)=>p.stairs.some(u=>u.back===x&&Math.abs(ds-u.ds)<u.len/2+2)
// the parts of the rectangle x0..x1, z0..z1 that no stair well takes
function clear(p,base,x0,x1,z0,z1){
 let parts=[[x0,x1,z0,z1]]
 for(const u of p.stairs){
  const a=base+u.ds-u.len/2,b=base+u.ds+u.len/2,next=[]
  for(const [x0,x1,z0,z1] of parts){
   if(u.x1<=x0||u.x0>=x1||b<=z0||a>=z1){next.push([x0,x1,z0,z1]);continue}
   if(z0<a)next.push([x0,x1,z0,a])
   if(z1>b)next.push([x0,x1,b,z1])
   const c=Math.max(z0,a),d=Math.min(z1,b)
   if(x0<u.x0)next.push([x0,u.x0,c,d])
   if(x1>u.x1)next.push([u.x1,x1,c,d])
  }
  parts=next
 }
 return parts
}
/** how high the roof is at x: flat, or an arch that springs from just above the band */
export function roofAt(st,style,x){
 const q=shape(st,style)
 // TTC Platform Edge Door Study, Feasibility Report, AECOM Canada Ltd.,
 // March 2025, Appendix C, Stations Characteristics Charts, Line 1 Stations,
 // PDF p.128, Ceiling Height. Read as 3.14 m at Sheppard West and 2.52 m
 // at Union above the platform edge. Track heights, arch curve and crown
 // are estimates. https://www.toronto.ca/legdocs/mmis/2025/ttc/bgrd/backgroundfile-256301.pdf#page=128
 if(style.tubes)return tubeTop(q,x)
 if(style.centreDrop&&Math.abs(x*q.side-EDGE-q.width/2)<=q.width/2-1.5)return q.height-style.centreDrop
 if(style.platformLid&&x*q.side>=EDGE-1e-6&&x*q.side<=q.far+1e-6)return style.platformLid
 if(style.islandVault){
  const u=Math.min(1,Math.abs(x-q.side*(EDGE+q.width/2))/(q.width/2))
  return q.height+(style.crown-q.height)*Math.sqrt(Math.max(0,1-u*u))
 }
 if(style.roof!=='vault'&&style.roof!=='glass')return q.height
 if(style.skylightLength){
  // Semicircular glass over the island, springing at the TTC edge height.
  const radius=(q.width-.28)/2,d=x-q.side*(EDGE+q.width/2)
  return style.ceiling+Math.sqrt(Math.max(0,radius*radius-d*d))
 }
 const [a,b]=airy(st,style)?[q.side*EDGE,q.side*q.far]:[q.side*q.a,q.side*q.b]
 const u=Math.min(1,Math.abs((x-(a+b)/2)/((b-a)/2)))
 return 3.85+((style.crown??q.height)-3.85)*Math.sqrt(1-u*u)
}
/** the lamp bands a polished platform floor mirrors: where they are, how high, and how well it shines (0 to 1; an estimate from photos) */
export function bands(st,style){
 if(st.outside)return null
 const q=shape(st,style)
 if(style.tubes)return {x:[q.side*1.82,q.side*(q.far-.14)],h:q.height-.014,k:.38}
 if(st.name==='Museum')return {x:[q.side*(EDGE+.72),q.side*(q.far-.7)],h:q.height-.24,k:.58}
 if(style.islandVault){
  const mid=q.side*(EDGE+q.width/2),dx=q.width/2-.14
  return {x:[mid-dx,mid+dx],h:q.height-.018,k:style.polish??.4}
 }
 if(style.platformLid)return {x:[q.side*(EDGE+.72),q.side*(q.far-.7)],h:style.platformLid-.01,k:style.polish??.4}
 return {x:[q.side*(EDGE+.72),q.side*(q.far-.7)],h:style.roof==='raised'?style.edge:q.height-.24,k:style.polish??.4}
}
/** the four metres of roof at s: slab, lamps and whatever its kind hangs under it */
export function ceiling(route,st,p,style,s,box,quad){
 const {side,width,far,a,b,height}=p.q,deck=style.deck??'#a29f95'
 const lid=(x,y,w,h,z,l,col)=>{for(const [x0,x1,z0,z1] of clear(p,st.s,x-w/2,x+w/2,z-l/2,z+l/2))box((x0+x1)/2,y,(z0+z1)/2,x1-x0,h,z1-z0,col)}
 const mid=side*(EDGE+width/2),across=airy(st,style)?width:b-a,centre=airy(st,style)?mid:side*(a+b)/2
 if(style.tubes){tubes(st,p,style,s,box,quad,lid);return}
 if(style.roof==='glass'){skylight(st,p,style,s,box,quad);return}
 if(style.roof==='vault'){
  const n=16,tone=style.slats??deck
  const span=style.islandVault?width:across
  const x=i=>centre-span/2+span*i/n,y=x=>roofAt(st,style,x)
  // Sheppard West. The gold arch spans the island. Flat shoulders close
  // the space over the tracks without lowering the roof over the trains.
  if(style.islandVault)for(const d of [-1,1]){
   // End at the outside face of the beam to avoid overlapping undersides.
   const shoulder=(across-width)/2-.1
   lid(centre+d*(across-shoulder)/2,height+.1,shoulder,.2,s,4,deck)
  }
  // a band of the arch from x0 to x1, a hair lower by `down`
  const strip=(x0,x1,z0,z1,col,down=0)=>{
   for(const [u,v,c,d] of clear(p,st.s,x0,x1,z0,z1))quad([u,y(u)-down,c],[v,y(v)-down,c],[v,y(v)-down,d],[u,y(u)-down,d],col)
  }
  for(let i=0;i<n;i++)strip(x(i),x(i+1),s-2,s+2,i%2?tone:style.ribs??'#b4b1a6')
  for(let i=0;i<n;i++)strip(x(i),x(i+1),s-2,s-1.86,0x4a4c4e,.02)
  // two rows of lamps, or a skylight along the crown outdoors
  if(airy(st,style))strip(centre-.5,centre+.5,s-1.8,s+2,0xe4f1fa,.03)
  else if(style.islandVault)for(const d of [-1,1]){
   // Continuous bright line along each dark edge beam.
   const edge=centre+d*(width/2-.14)
   lid(edge,height+.115,.48,.23,s,4,0x343336)
   lid(edge,height-.009,.22,.018,s,4,0xfff9ec)
  }
  else for(const d of [-.22,.22])strip(centre+across*d-.12,centre+across*d+.12,s-1.9,s+1.9,0xfff9ec,.035)
  return
 }
 // back: a wall along the back of each platform and a flat canopy over each, with the sky over the tracks between them
 // (Rosedale and Davisville, photos of 2023 and 2026 on Wikimedia Commons; sizes are estimates)
 if(style.back){
  // Model only the underside of the thin panels bolted to the slab.
  const soffit=style.tiledPost?(x,y,w,h,z,l,col)=>{
   const v=y-h/2
   for(const [u,r,a,b] of clear(p,st.s,x-w/2,x+w/2,z-l/2,z+l/2))
    quad([u,v,a],[r,v,a],[r,v,b],[u,v,b],col)
  }:lid
  for(const [c,edge,in_,span] of [[mid,side*(EDGE+.12),side,width],[-side*(st.gap+EDGE+p.q.otherWidth/2),-side*(st.gap+EDGE+.12),-side,p.q.otherWidth]]){
   lid(c,height+.16,span+.3,.32,s,4,deck);soffit(c,height-.04,span-.1,.08,s,4,style.slats)
   lid(edge,height+.1,.1,.62,s,4,style.fascia)
   // Davisville, May 2026: a dark return beneath the trackside edge.
   if(st.widths){
    soffit(edge+in_*.34,height-.106,.77,.05,s,4,0x3b302b)
    lid(edge+in_*.93,height-.128,.045,.08,s,4,0x555148)
   }
   lid(edge+in_*.75,height-.13,.3,.14,s,4,0x555555);soffit(edge+in_*.75,height-.217,.2,.04,s,3.78,0xfff9ec)
  }
  return
 }
 // The halls of 2017: a lamp band low along each platform edge (its height, `edge`, is the TTC study's), the ceiling
 // raised over the middle, and a dark slab with cross beams over each track (photos listed in dispatch/briefs/halls.md).
 // run: how far in the sides lean. Widths and the middle's height are estimates.
 if(style.roof==='raised'){
  const E=style.edge,T=E+.8,run=style.run??.12,soffit=style.soffit??'#8f8d86',sides=style.sides??deck
  const strip=(x0,y0,x1,y1,col)=>{const l=Math.min(x0,x1),r=Math.max(x0,x1),y=x=>y0+(y1-y0)*(x-x0)/(x1-x0)
   for(const [u,v,c,d] of clear(p,st.s,l,r,s-2,s+2))quad([u,y(u),c],[v,y(v),c],[v,y(v),d],[u,y(u),d],col)}
  const near=EDGE+1.15,back=far-1.15
  for(const [x,wall,d] of [[EDGE,a,1],[far,b,-1]]){
   lid(side*(x+d*.55),E+.09,1.2,.12,s,4,soffit)
   lid(side*(x+d*.72),E+.005,.19,.05,s,3.78,0xfff9ec)
   lid(side*(x-d*.05),(E+T)/2,.07,T-E,s,4,deck)
   box(side*(x+wall)/2,T+.1,s,Math.abs(x-wall),.2,4,deck)
   box(side*(x+wall)/2,T-.14,s,Math.abs(x-wall),.28,.3,style.cross??'#55534e')
   strip(side*(x+d*1.15),E+.03,side*(x+d*(1.15+run)),height,sides)
  }
  lid(side*(near+back)/2,height+.08,back-near-2*run+.1,.16,s,4,style.slats)
  if(style.seams)for(const z of [-1,1])lid(side*(near+back)/2,height-.004,back-near-2*run,.012,s+z,.03,'#8b8a86')
  if(style.beam)for(const z of [-1,1])lid(side*(near+back)/2,height-.2,back-near-2*run,.4,s+z,.3,style.beam)
  return
 }
 // in a covered hall what hangs under the slab reaches over the tracks too
 const all=style.hall?b-a-.3:width,at=style.hall?side*(a+b)/2:mid
 if(style.column==='between'&&!p.q.centre&&!st.outside&&!st.divided){
  // Jane and Christie: the platform strips light the edges of a dark slab.
  // Keep its visible underside at the surveyed height. The spacing of
  // transverse joints and section of the centre beam are estimates.
  const opposite=-side*(st.gap+EDGE+width/2),axis=-side*st.gap/2
  lid(side*(a+b)/2,height+.2,across,.24,s,4,deck)
  const face=(x,w,h,l,col)=>{
   for(const [u,v,c,d] of clear(p,st.s,x-w/2,x+w/2,s-l/2,s+l/2))
    quad([u,h,c],[v,h,c],[v,h,d],[u,h,d],col)
  }
  face(mid,width,height,4,deck)
  face(opposite,width,height,4,style.slats??deck)
  const lamp=-side*(st.gap+2.4)
  face(lamp,.19,height-.217,3.78,0xfff9ec)
  // Visible edge of the opposite light channel, cut at the stair openings.
  for(const [u,v,c,d] of clear(p,st.s,lamp-.095,lamp+.095,s-2,s+2)){
   const edge=side>0?v:u
   quad([edge,height,c],[edge,height,d],[edge,height-.217,d],[edge,height-.217,c],0x66635f)
  }
  const span=st.gap+2*EDGE
  // Interpolate light across each half instead of drawing bands. The
  // narrow joint occupies part of this surface, never a coplanar decal.
  for(const d of [-1,1]){
   const edge=axis+d*span/2
   for(const [z,l,col] of [[s-2,.054,0x484644],[s-1.946,3.946,0x666460]]){
    const e=z+l
    quad([edge,height,z],[edge,height,e],[axis,height,e],[axis,height,z],col,.144)
   }
  }
  face(axis,.44,height-.11,4,0x373536)
  for(const u of [axis-.22,axis+.22])quad([u,height,s-2],[u,height,s+2],[u,height-.11,s+2],[u,height-.11,s-2],0x474543)
 }else if(st.name==='Museum'&&p.q.centre){
  // An island here. Keep the existing warm slab and spill light from
  // the two platform edges out towards the brown exhibit walls.
  lid(centre,height+.2,across,.24,s,4,deck)
  for(const [edge,wall] of [[EDGE,a],[far,b]]){
   const x=side*edge,y=side*wall
   for(const [z,l,col] of [[s-2,.054,0x473e37],[s-1.946,3.946,0x665b51]]){
    quad([x,height,z],[x,height,z+l],[y,height,z+l],[y,height,z],col,.21)
   }
  }
  lid(mid,height+.04,width,.08,s,4,0xeeeae2)
  for(const side of [-1,1]){
   const u=mid+side*width*.34
   const strip=(w,y,c)=>quad([u-w,y,s-2],[u+w,y,s-2],[u+w,y,s+2],[u-w,y,s+2],c)
   strip(.18,height-.013,0xb9b8ae)
   strip(.095,height-.035,0xfffaf1)
  }
 }else lid(airy(st,style)?mid:side*(a+b)/2,height+.16,across,.32,s,4,deck)
 if(style.platformLid){
  // Union. A separate suspended soffit ends at the platform lip.
  const h=style.platformLid
  lid(mid,(height+h+.04)/2,width,height-h-.04,s,4,deck)
  for(let j=0;j<8;j++)lid(mid,h+.02,width,.04,s-1.75+j*.5,.32,style.slats)
  for(const x of [side*2.4,side*(far-.7)]){
   lid(x,h+.025,.32,.06,s,4,0x555555)
   lid(x,h-.01,.19,.01,s,3.78,0xfff9ec)
  }
  return
 }
 for(const u of [side*2.4,side*(far-.7)]){
  lid(u,height-.1,.32,.2,s,4,0x555555)
  lid(u,height-.217,.19,.04,s,3.78,0xfff9ec)
  // Pioneer Village: a copper-brown strip on the lamps' platform side
  if(style.copper)lid(u+(Math.abs(u)>4?-side:side)*.62,height-.06,.86,.1,s,4,style.copper)
 }
 if(style.roof==='smooth'){
  // flat panels over the platform, with a thin joint every two metres
  lid(mid,height-.04,width-.1,.08,s,4,style.slats)
  if(style.centreDrop){
   // Islington. Keep the measured edge and both lamp rows. Estimate
   // the lower central soffit and clip it to the existing stair openings.
   const h=height-style.centreDrop
   lid(mid,(height+h)/2,width-3,height-h,s,4,style.slats)
   // Offset beyond both the centre piers and the hanging exit signs.
   lid(mid,h-.045,1.12,.09,s+1,.52,0xfff9ec)
  }else for(const z of [-1,1])lid(mid,height-.085,width-.1,.012,s+z,.03,style.joint??'#a5a39b')
 }else if(style.roof==='long'){
  // deep concrete beams along the platform (Lawrence West)
  for(let k=0;k<Math.floor(width/1.5);k++)lid(side*(EDGE+.9+k*1.5),height-.24,.42,.46,s,4,style.beam)
 }else if(style.roof==='strip'){
  lid(mid,height-.03,.5,.06,s,3.6,0xfff9ec)
 }else if(style.roof==='coffer'){
  for(let k=0;k<=Math.floor(all/1.5);k++)lid(at-all/2+.1+k*1.5,height-.14,.18,.28,s,4,'#a9a69b')
  for(const z of [-1,1])lid(at,height-.14,all,.28,s+z,.18,'#a9a69b')
 }else if(style.roof==='beams'){
  // deep beams across the platform, a metre and a third apart (their size is an estimate)
  for(const z of [-1.33,0,1.33])lid(at,height-.11,all-.06,.28,s+z,.34,style.beam??'#bab7ad')
 }else if(style.slats)for(let j=0;j<8;j++)lid(at,height-.046,all,.1,s-1.9+j*.5,.12,style.slats)
}
// Arthur Erickson Architects give a 500 ft platform and 600 ft skylight.
// https://www.arthurerickson.com/government-buildings/yorkdale-transit-station/5
// Continue just the roof at the ends. Keep the platform on its existing grid.
const roofCentre=st=>Math.floor(st.s/4)*4+2
export function roofEnd(route,styles,s,box,quad,kit){
 const st=route.stops.find(t=>{
  const length=styles[t.look]?.skylightLength
  return length&&Math.abs(roofCentre(t)-s)<length/2+2
 })
 if(!st)return
 const style=styles[st.look]
 skylight(st,plan(route,st,style,kit),style,s,box,quad,true)
}
// A barrel-vaulted skylight with steel ribs and glazing
// bars; louvres along its foot (renewcanada.net/saving-a-stunning-skylight). Rib spacing and sizes are estimates.
function skylight(st,p,style,s,box,quad,end=false){
 const {side,width}=p.q,n=14,centre=side*(EDGE+width/2),across=width-.28
 const x=i=>centre-across/2+across*i/n,y=u=>roofAt(st,style,u)
 const glass=!!style.skylightLength
 // Centre the overhang on the actual platform slices, then clip the last bay.
 const mid=roofCentre(st),half=glass?style.skylightLength/2:Infinity
 const lo=Math.max(s-2,mid-half),hi=Math.min(s+2,mid+half)
 const trim=lo>s-2||hi<s+2
 if(glass&&quad.glass)for(let i=0;i<n;i++){
  for(const [a,b,c,d] of clear(p,st.s,x(i),x(i+1),lo,hi))
   quad.glass([a,y(a),c],[b,y(b),c],[b,y(b),d],[a,y(a),d])
 }
 const strip=(x0,x1,z0,z1,col,down=0)=>{
  z0=Math.max(lo,z0);z1=Math.min(hi,z1)
  if(z0>=z1)return
  for(const [u,v,c,d] of clear(p,st.s,x0,x1,z0,z1))quad([u,y(u)-down,c],[v,y(v)-down,c],[v,y(v)-down,d],[u,y(u)-down,d],col)
 }
 // Amber panes at Glencairn
 if(style.pane)for(let i=0;i<n;i++)strip(x(i),x(i+1),s-2,s+2,new T.Color(style.pane).multiplyScalar(.78+.22*Math.sin(Math.PI*(i+.5)/n)).getHex(),-.01)
 // a rib every two metres, darker against the sky
 for(const z of trim&&s>mid?[lo,s,hi-.13]:[lo,s])for(let i=0;i<n;i++)strip(x(i),x(i+1),z,z+.13,0x6f7a80)
 for(const i of [1,3,5,9,11,13])strip(x(i)-.035,x(i)+.035,s-2,s+2,0x8c969b,.005)
 // the ridge beam the columns reach up to
 strip(centre-.16,centre+.16,s-2,s+2,0x9aa2a6,.01)
 // the foot on both sides: the concrete edge of the shelter, then three louvre blades with dark gaps
 for(const d of [-1,1]){
  const u=centre+d*across/2
  for(const [a,b,c,d2] of clear(p,st.s,u-.11,u+.11,lo,hi))box((a+b)/2,3.87,(c+d2)/2,b-a,.24,d2-c,0xbdbab0,0x8f8c83)
  const v=u-d*.05,w=v-d*.012
  for(const [a,b,c,d2] of clear(p,st.s,v-.03,v+.03,lo,hi)){
   const top=glass?style.ceiling:4.47
   quad([v,3.99,c],[v,top,c],[v,top,d2],[v,3.99,d2],0x3f474c)
   for(const h of [4.04,4.19,4.34])quad([w,h,c],[w,h+.08,c],[w,h+.08,d2],[w,h,d2],0xc3cacd)
  }
 }
 // white steel under the glass every eight metres: a beam from foot to foot and a brace to each side (photos; sizes estimated)
 if(!trim&&s%8===4&&clear(p,st.s,centre-across/2,centre+across/2,s-.2,s+.2).length===1){
  box(centre,4.1,s,across,.3,.24,0xe4e5e0,0xc6c8c4)
  for(const d of [-1,1])for(const z of [-1,1])quad([centre,4.24,s],[centre,4.0,s],[centre+d*across/2,4.0,s+z*2],[centre+d*across/2,4.24,s+z*2],0xd6d8d3)
 }
 if(end)return
 // daylight on the platform: the ribs' shadows lie across it
 for(const [a,b,c,d] of clear(p,st.s,centre-width/2+.62,centre+width/2-.62,s-1.1,s-.82))
  quad([a,TOP+.004,c],[b,TOP+.004,c],[b,TOP+.004,d],[a,TOP+.004,d],'#94938c')
}
// Concrete shelters over both tracks beside the skylight, as photos show them (Wikimedia Commons, "Yorkdale TTC Subway
// Station, September 30 2024 (01)" and (02)): ribs run level out from the skylight's foot and bend down in a round
// shoulder to a wall with a row of openings, rounded at the corners. Where a name or a poster hangs the wall is whole.
// All sizes are estimates. Nothing here is lit, so the shade is painted.
const ARCH=[[-1.64,3.99],[.9,4.42],[1.95,4.36],[2.6,4.02],[2.94,3.45],[SHELTER,2.98]],SILL=1.16
const TONE=[0x5d584f,0x656056,0x6f6a5f,0x7b756a,0x857f73],RIB=[0x7f796d,0x857f73,0x8f897c,0x989285,0xa09a8c]
export function shelter(st,p,style,s,box,quad){
 const {side}=p.q,bay=4/3
 if(style.over!=='ribs'){(style.over==='barrel'?barrel:slope)(st,p,style,s,box,quad);return}
 for(const [wall,t] of [[p.q.walls[0],0],[p.q.walls[1],side*st.gap]]){
  const d=-wall.n,X=v=>t+d*v
  // the roof and the shoulder, over the whole four metres
  for(let i=0;i<ARCH.length-1;i++){const [a,b]=[ARCH[i],ARCH[i+1]];quad([X(a[0]),a[1],s-2],[X(b[0]),b[1],s-2],[X(b[0]),b[1],s+2],[X(a[0]),a[1],s+2],TONE[i])}
  // the wall's foot, a hand thicker than the wall, with its ledge
  quad([X(2.8),-.75,s-2],[X(2.8),SILL,s-2],[X(2.8),SILL,s+2],[X(2.8),-.75,s+2],0x79746a)
  quad([X(2.8),SILL,s-2],[X(SHELTER+.1),SILL,s-2],[X(SHELTER+.1),SILL,s+2],[X(2.8),SILL,s+2],0xaaa496)
  // the strip of lamps over the platform's edge
  quad([X(-1.66),3.97,s-2],[X(-1.48),4,s-2],[X(-1.48),4,s+2],[X(-1.66),3.97,s+2],0xfff3d2)
  const x=X(SHELTER)
  for(let k=0;k<3;k++){
   const z0=s-2+k*bay,z1=z0+bay,m=(z0+z1)/2-st.s,flat=(a,b,c,e,col=0x8d877a)=>quad([x,c,a],[x,e,a],[x,e,b],[x,c,b],col)
   const whole=[...p.names,...p.frames].some(q=>q.wall===wall&&Math.abs(q.ds-m)<q.w/2+bay/2)
   if(whole)flat(z0,z1,SILL,2.98)
   else{
    const a=z0+.26,b=z1-.26,lo=1.55,hi=2.9,c=.2
    flat(z0,a,SILL,2.98);flat(b,z1,SILL,2.98);flat(a,b,SILL,lo);flat(a,b,hi,2.98)
    for(const [u,v] of [[a,c],[b,-c]])for(const [y,w] of [[lo,c],[hi,-c]])quad([x,y,u],[x,y+w,u],[x,y+w*.29,u+v*.29],[x,y,u+v],0x8d877a)
   }
   // the rib at the start of the bay: its underside and both its faces, a hand deep
   const g=z0-.13,h=z0+.13,deep=ARCH.map(([u,y],i)=>i===0?[u,y-.02]:i===1?[u,y-.24]:i===2?[u-.08,y-.26]:i===3?[u-.17,y-.2]:i===4?[u-.22,y-.1]:[u-.2,y]).concat([[SHELTER-.2,SILL]])
   const back=[...ARCH,[SHELTER,SILL]]
   // it ends at the shoulder where a name or a poster hangs
   const cut=[...p.names,...p.frames].some(q=>q.wall===wall&&Math.abs(q.ds-(z0-st.s))<q.w/2+.25)
   if(cut)quad([X(deep[4][0]),deep[4][1],g],[X(back[5][0]),back[5][1]+.2,g],[X(back[5][0]),back[5][1]+.2,h],[X(deep[4][0]),deep[4][1],h],RIB[4])
   for(let i=0;i<deep.length-(cut?3:1);i++){
    const [a,b]=[deep[i],deep[i+1]],[e,f]=[back[i],back[i+1]],col=RIB[Math.min(i,4)]
    quad([X(a[0]),a[1],g],[X(b[0]),b[1],g],[X(b[0]),b[1],h],[X(a[0]),a[1],h],col)
    for(const z of [g,h])quad([X(a[0]),a[1],z],[X(b[0]),b[1],z],[X(f[0]),f[1],z],[X(e[0]),e[1],z],TONE[Math.min(i,4)])
   }
  }
 }
}
// both tracks' shelters: X turns metres outward from a track into x
const overTracks=(st,p,draw)=>{for(const [wall,t] of [[p.q.walls[0],0],[p.q.walls[1],p.q.side*st.gap]])draw(v=>t-wall.n*v,wall)}
// Glencairn (Wikimedia Commons, "Glencairn TTC May 2018 03"): a barrel of corrugated metal over each track between dark
// steel ribs, on a low dark wall, with a red-brown band for the name. Sizes are estimates.
const BARREL=[[SHELTER,1.2],[SHELTER+.02,2.32],[SHELTER,3.08],[2.62,3.85],[1.8,4.42],[.6,4.72],[-.7,4.6],[-1.6,4.18]]
function barrel(st,p,style,s,box,quad){
 overTracks(st,p,X=>{
  quad([X(2.8),-.75,s-2],[X(2.8),1.2,s-2],[X(2.8),1.2,s+2],[X(2.8),-.75,s+2],0x35322f)
  quad([X(2.8),1.2,s-2],[X(SHELTER+.1),1.2,s-2],[X(SHELTER+.1),1.2,s+2],[X(2.8),1.2,s+2],0x57534d)
  for(let i=0;i<BARREL.length-1;i++){
   const [a,b]=[BARREL[i],BARREL[i+1]],n=i===1?1:5,shade=.95-.07*i
   for(let k=0;k<n;k++){
    const at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],[u,v]=[at(k/n),at((k+1)/n)]
    const col=new T.Color(i===1?style.band:k%2?'#73695b':'#665c50').multiplyScalar(i===1?1:shade).getHex()
    quad([X(u[0]),u[1],s-2],[X(v[0]),v[1],s-2],[X(v[0]),v[1],s+2],[X(u[0]),u[1],s+2],col)
   }
   // a rib every four metres, where no name or poster can be: they keep to the middle of a bay
   const near=[...p.names,...p.frames].some(q=>Math.abs(q.ds-(s-2-st.s))<q.w/2+.2)
   if(i<2&&near)continue
   const inner=([x,y])=>[x-.2*Math.max(0,Math.min(1,(x+1.6)/2)),y-.2*Math.max(0,Math.min(1,(y-2)/2))*Math.min(1,.4+x+1.6)],[e,f]=[inner(a),inner(b)]
   quad([X(e[0]),e[1],s-2.09],[X(f[0]),f[1],s-2.09],[X(f[0]),f[1],s-1.91],[X(e[0]),e[1],s-1.91],0x2c2b2a)
   for(const z of [s-2.09,s-1.91])quad([X(a[0]),a[1],z],[X(b[0]),b[1],z],[X(f[0]),f[1],z],[X(e[0]),e[1],z],0x232221)
  }
  quad([X(-1.66),4.13,s-2],[X(-1.48),4.16,s-2],[X(-1.48),4.16,s+2],[X(-1.66),4.13,s+2],0xfff3d2)
 })
}
// Lawrence West (Wikimedia Commons, "Lawrence West TTC Station Platform, May 9 2026 (01)"): glass sloping down over each
// track to a dark ribbed wall, and a black strip with a line of lamps over the platform's edge. No panes are drawn: the
// sky stands in for them. Sizes are estimates.
function slope(st,p,style,s,box,quad){
 overTracks(st,p,X=>{
  const y=v=>4.86-(v+1.6)*1.1/(SHELTER+1.6),bar=(v,w,col)=>quad([X(v-w),y(v-w),s-2],[X(v+w),y(v+w),s-2],[X(v+w),y(v+w),s+2],[X(v-w),y(v-w),s+2],col)
  quad([X(2.8),-.75,s-2],[X(2.8),1.16,s-2],[X(2.8),1.16,s+2],[X(2.8),-.75,s+2],0x3c3d3e)
  quad([X(2.8),1.16,s-2],[X(SHELTER+.1),1.16,s-2],[X(SHELTER+.1),1.16,s+2],[X(2.8),1.16,s+2],0x66676a)
  quad([X(SHELTER),1.16,s-2],[X(SHELTER),3.8,s-2],[X(SHELTER),3.8,s+2],[X(SHELTER),1.16,s+2],0x505255)
  for(const z of [-1.5,-.5,.5,1.5]){
   if(![...p.names,...p.frames].some(q=>Math.abs(q.ds-(s+z-st.s))<q.w/2+.15))box(X(SHELTER-.05),2.45,s+z,.1,2.58,.16,0x3f4144)
   quad([X(-1.6),y(-1.6),s+z-.04],[X(SHELTER),y(SHELTER),s+z-.04],[X(SHELTER),y(SHELTER),s+z+.04],[X(-1.6),y(-1.6),s+z+.04],0x565b5e)
  }
  bar(-1.5,.1,0x4c5053);bar(.7,.05,0x565b5e);bar(SHELTER-.08,.08,0x4c5053)
  // the strip: black, and its lamps underneath
  box(X(-1.78),4.34,s,.12,1.04,4,0x17181a);quad([X(-1.84),3.81,s-2],[X(-1.72),3.81,s-2],[X(-1.72),3.81,s+2],[X(-1.84),3.81,s+2],0xfff6de)
 })
}
// "Zones of Immersion" by Stuart Reid, along the edge of Union's old island: glass panels about a metre wide between
// steel rails, over a dark plinth (photos of 2015 to 2026, Wikimedia Commons, listed in dispatch/briefs/unionsplit.md).
// The colours are the photos'; how long each run of them is, and their order, are estimates. The real glass lets some
// light through; here it is solid.
const GLASS={b:['#242880','#1b2068','#30359a','#251f60'],v:['#403285','#4e3f92','#30256b'],r:['#8f151b','#770f14','#a52024'],g:['#1a4d32','#143f29'],y:['#bfa638','#cabb84'],s:['#c9ccc6','#b9bdb8','#d6d8d2','#a9aeac']}
const RUNS='sssyssssgbbbbvbbbbbvvrrrrrrrssysssssssggbbbbbbbbvvssssrrrrysssssbbbbbbbvvvbbssssssgsssyrrrrrrvvbbbbbbbbbsssssssygssbbbbvvvrrrrrsssssssbbbbbbbbbvvggsssssyssssrrrrbbbbbb'
export function glasswall(x,s,ds,height,box,quad){
 box(x,(height+.4)/2-.4,s,.14,height+.4,4,0x17171a)
 for(const n of [-1,1]){
  const X=x+n*.075,flat=(z0,z1,y0,y1,c,o=0)=>quad([X+n*o,y0,z0],[X+n*o,y1,z0],[X+n*o,y1,z1],[X+n*o,y0,z1],c)
  flat(s-2,s+2,-.35,1.12,0x2f3136);flat(s-2,s+2,1.12,1.34,0x9a9c9c);flat(s-2,s+2,3.02,3.24,0x8f9192)
  flat(s-.22,s+.22,3.1,3.15,0xfff6df,.004)
  for(let i=0;i<4;i++){
   const k=Math.round(ds)-2+i,j=((k+80)%RUNS.length+RUNS.length)%RUNS.length,kind=RUNS[j],set=GLASS[kind],m=Math.abs(Math.sin(k*12.9898)*43758.5)%1
   const z0=s-2+i+.012,z1=s-1+i-.012
   flat(z0,z1,1.34,3.02,set[Math.floor(m*set.length)])
   // the sketched ones: dark strokes, a figure standing in every few
   if(kind==='s'){
    for(let n=0;n<3;n++){const c=z0+.12+.26*n+.12*((m*7*(n+1))%1),t=1.9+.9*((m*13*(n+1))%1);flat(c,c+.022+.02*n,1.5-.1*n,t,0x7b7e7c,.004)}
   }
   if(m>.55&&kind!=='g'){
    const c=z0+.3+.3*((m*17)%1),t=2.2+.3*((m*29)%1),ink=kind==='s'?0x5b5d5c:kind==='r'?0x4d0a0e:kind==='y'?0x7d6a24:0x11133d
    // somebody standing: legs, a wider coat, a head
    flat(c+.05,c+.19,1.34,t-.62,ink,.004);flat(c,c+.24,t-.64,t-.06,ink,.004);flat(c+.06,c+.18,t-.03,t+.17,ink,.004)
   }
  }
 }
}
/** a six-sided frame with six spokes, hung on chains from the ceiling: pale bars, dark underneath their edges */
export function star(x,s,top,y,r,box,quad){
 const at=(k,q)=>[x+q*Math.cos(k*Math.PI/3),s+q*Math.sin(k*Math.PI/3)]
 const bar=([ax,az],[bx,bz],w,h,colour)=>{
  const l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l*w,nz=(bx-ax)/l*w
  quad([ax-nx,h,az-nz],[bx-nx,h,bz-nz],[bx+nx,h,bz+nz],[ax+nx,h,az+nz],colour)
 }
 for(let k=0;k<6;k++){
  for(const [w,h,c] of [[.13,y+.02,0x2b2a28],[.085,y,0xc9c8c4]]){bar(at(k,r),at(k+1,r),w,h,c);bar(at(k,.12),at(k,r-.1),w,h,c)}
  const [ax,az]=at(k,r+.12),[bx,bz]=at(k+1,r+.12)
  quad([ax,y,az],[bx,y,bz],[bx,y+.14,bz],[ax,y+.14,az],0x8f8e8a)
 }
 for(const k of [0,2,4]){const [cx,cz]=at(k,r);box(cx,(y+top)/2,cz,.03,top-y,.03,0x1c1b1a)}
}
/** a column from the platform to the roof: square, or ten sided */
export function column(style,x,s,top,post,box,quad,quality=2){
 if(style.column==='round'){
  // sixteen sides, each a shade of its own: nothing here is lit, so the roundness has to be painted
  const ring=(r,y0,y1,tint)=>{
   for(let k=0;k<16;k++){
    const [a,c,b,d]=[k,k+1].flatMap(n=>[x+r*Math.cos(n*Math.PI/8),s+r*Math.sin(n*Math.PI/8)])
    const turn=(k+.5)*Math.PI/8,lit=.8-.3*Math.cos(turn)-.2*Math.sin(turn)
    quad([a,y0,c],[b,y0,d],[b,y1,d],[a,y1,c],new T.Color(tint).multiplyScalar(lit).getHex())
   }
  }
  if(style.lean){
   // bare concrete, thick, each leaning its own way (Pioneer Village); how far and which way is an estimate
   const a=Math.round(s/12)*2.4,dx=.32*Math.cos(a),dz=.6*Math.sin(a),r=style.lean
   for(let k=0;k<16;k++){
    const [c0,s0,c1,s1]=[k,k+1].flatMap(n=>[r*Math.cos(n*Math.PI/8),r*Math.sin(n*Math.PI/8)]),turn=(k+.5)*Math.PI/8
    quad([x+c0,TOP,s+s0],[x+c1,TOP,s+s1],[x+dx+c1,top,s+dz+s1],[x+dx+c0,top,s+dz+s0],new T.Color(post).multiplyScalar(.8-.3*Math.cos(turn)-.2*Math.sin(turn)).getHex())
   }
   return
  }
  ring(.25,TOP,top,post);ring(.29,TOP,TOP+.3,0x5a5e5e)
  return
 }
 const w=style.thick??.38
 box(x,(top+1)/2,s,w,top-1,w,post)
 box(x,1.2,s,w+.08,.3,w+.08,style.thick?0x8d8a82:0x434747)
 if(style.tiledPost&&quality){
  // Davisville platform, May 2026. Narrow joints in golden-brown tile.
  for(const d of [-1,1])for(const across of [true,false]){
   const a=w/2+.003
   const P=(u,y)=>across?[x+d*a,y,s+u]:[x+u,y,s+d*a]
   const band=(l,r,b,t,col)=>quad(P(l,b),P(r,b),P(r,t),P(l,t),col)
   for(let k=1;k<16;k++){
    const h=1.35+(top-1.35)*k/16
    band(-a,a,h,h+.006,0xc29560)
   }
   for(const u of [-w/4,0,w/4])band(u-.003,u+.003,1.35,top,0xb88c52)
  }
 }
 if(style.collar)box(x,top-.09,s,w+.012,.18,w+.012,style.collar)
}
// A flight going up through the ceiling: open steps over side walls in the station's tile, a hand rail, the wall at
// its head and daylight or lamps from the floor above. h: underside of the ceiling; wall, trim: the station's colours.
const RISE=.68,RUN=.31
// shelter: out of doors on a platform without a canopy, where the flight has a small roof of its own
export function stair(u,at,h,wall,trim,deck,box,quad,shelter){
 const from=at-u.len/2,to=at+u.len/2,mid=(u.x0+u.x1)/2,top=h+1.6
 const n=Math.round(u.len/RUN),run=u.len/n,cap=shelter?h-.2:top-.3
 // the steps, as far as the top of the well
 let end=from
 for(let j=0;j<n;j++){
  const y=TOP+(j+1)*run*RISE
  if(y>cap)break
  box(mid,y-.12,from+(j+.5)*run,u.x1-u.x0-.1,.24,run,0xc9cbc3,0x585b57)
  box(mid,y+.008,from+j*run+.04,u.x1-u.x0-.12,.014,.08,0xf0bd3c)
  end=from+(j+1)*run
 }
 const flat=(x,a,b,ya,yb,yc,yd,col)=>quad([x,ya,a],[x,yb,b],[x,yc,b],[x,yd,a],col)
 // the height of the flight at s, and s where it reaches y
 const line=s=>TOP+(s-from)*RISE,reach=y=>from+(y-TOP)/RISE
 const sides=u.back===null?[u.x0,u.x1]:[Math.abs(u.x0-u.back)>Math.abs(u.x1-u.back)?u.x0:u.x1]
 for(const x of sides){
  // tiled to just under the steps, edged in the station's colour; the rail stands a metre above them
  const a=reach(TOP+.24),b=Math.min(end,reach(h+.2))
  if(b>a){
   flat(x,a,b,TOP,TOP,line(b)-.2,TOP,wall)
   flat(x+(x>mid?.008:-.008),a,b,TOP,line(b)-.34,line(b)-.2,TOP+.12,trim)
  }
  const last=Math.min(to,reach(h-.95))
  if(last>from){
   flat(x,from,last,line(from)+.92,line(last)+.92,line(last)+1,line(from)+1,0x2a2d30)
   for(let s=from+.04;s<last;s+=1.24)box(x,line(s)+.47,s,.05,.94,.05,0x55595d)
  }
 }
 // the wall at the head of the flight, seen from both ways, with the band round it
 const head=shelter?h:top
 quad([u.x0,TOP,to],[u.x1,TOP,to],[u.x1,head,to],[u.x0,head,to],wall)
 if(h>3.76)for(const z of [to+.012,to-.012])quad([u.x0,3.205,z],[u.x1,3.205,z],[u.x1,3.755,z],[u.x0,3.755,z],trim)
 if(shelter){
  box(mid,h+.09,(from+to)/2,u.x1-u.x0+.3,.18,u.len+.3,0xb9b7ae,0x77746b)
  for(const x of [u.x0+.06,u.x1-.06])box(x,(TOP+h)/2,from+.08,.08,h-TOP,.08,0x55595d)
  return
 }
 // lit on the inside only: from behind it is a tiled wall
 quad([u.x0+.05,h-.5,to-.03],[u.x1-.05,h-.5,to-.03],[u.x1-.05,top,to-.03],[u.x0+.05,top,to-.03],0xfcfaf0)
 // the well above the ceiling
 quad([u.x0,h,from],[u.x1,h,from],[u.x1,top,from],[u.x0,top,from],deck)
 for(const x of [u.x0,u.x1])flat(x,from,to,h,h,top,top,x===u.back?wall:0xdcd8ca)
 quad([u.x0,top,from],[u.x1,top,from],[u.x1,top,to],[u.x0,top,to],0xfffdf2)
}
/** the parts of the station that belong to the four metre slice at s */
export function furnish(route,st,p,style,s,kit,box,quad,sign,names){
 const here=ds=>st.s+ds>=s-2&&st.s+ds<s+2
 // in front of the joint lines, which stand .129 out from the middle of the wall
 const off=(wall,at,w,d)=>wall.x+wall.n*(d+proud(route,wall.x,wall.n,at,w))
 // outdoor boards stand on two posts: on the platform, or up from the ground beyond a track
 const posts=(x,at,w,top)=>{if(style.over)return;const foot=p.q.centre?-.75:TOP;for(const d of [-1,1])box(x,(foot+top)/2,at+d*(w/2-.25),.09,top-foot,.09,0x3a3d40)}
 for(const {wall,ds,w} of p.names){
  if(!here(ds))continue
  const at=st.s+ds,turn=wall.n*Math.PI/2
  if(airy(st,style)&&!style.over){
   box(off(wall,at,w,.09),NAME_Y,at,.07,w/8+.14,w+.14,0x23262a)
   sign(names[st.index],off(wall,at,w,.136),NAME_Y,at,w,turn)
   posts(off(wall,at,w,.02),at,w,NAME_Y)
  }else if(kit){
   const mat=kit.names[st.index]
   if(wall.yard){
    posts(off(wall,at,w,.02),at,w,NAME_Y)
    box(off(wall,at,w,.07),NAME_Y,at,.08,mat.userData.h+.16,w+.18,0xcdb88f)
   }
   if(style.plate)box(off(wall,at,w,.08),NAME_Y,at,.06,mat.userData.h+.3,w+.4,style.plate)
   sign(mat,off(wall,at,w,.136),NAME_Y,at,w,turn,st.name==='Museum'?1.73:mat.userData.h)
  }
 }
 for(const {wall,ds,w,h,y,art} of p.frames){
  if(!here(ds))continue
  const at=st.s+ds
  if(airy(st,style))posts(off(wall,at,w,.08),at,w,y-h/2)
  box(off(wall,at,w,.135),y,at,.05,h+.12,w+.12,0x2b2e31)
  if(kit)sign(kit.sheet,off(wall,at,w,.165),y,at,w,wall.n*Math.PI/2,h,false,cell(art))
 }
 for(const q of p.stands){
  if(!here(q.ds))continue
  const at=st.s+q.ds
  if(q.type!=='map'){PARTS[q.type](q,at,box);continue}
  if(style.tubes){
   box(q.x,MAP.y,at,.48,MAP.h+.12,MAP.w+.12,0x2b2e31)
   if(kit)for(const n of [-1,1])sign(kit.sheet,q.x+n*.25,MAP.y,at,MAP.w,n*Math.PI/2,MAP.h,false,cell(MAP_ART))
   continue
  }
  for(const d of [-1,1])box(q.x,TOP+.55,at+d*(MAP.w/2-.1),.07,1.1,.07,0x3a3d40)
  box(q.x,MAP.y,at,.06,MAP.h+.12,MAP.w+.12,0x2b2e31)
  if(kit)for(const n of [-1,1])sign(kit.sheet,q.x+n*.035,MAP.y,at,MAP.w,n*Math.PI/2,MAP.h,false,cell(MAP_ART))
 }
}
