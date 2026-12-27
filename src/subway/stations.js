import {design,platform} from './architecture.js'
import * as T from 'three'
// Independent drawings based on station materials and photographs listed in DESIGN.md.
// No photographs, scans of the art, logos or advertisements are embedded.
export function finishes(sheppard=false,quality=2){
 function surface(draw,w=1024,h=1024){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }
 const lettering=surface(c=>{
  c.fillStyle='#737778';c.fillRect(0,0,1024,1024)
  const rows=14,cols=10
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const w=1024/cols,h=1024/rows,x=col*w,y=row*h
   c.fillStyle='#faf8ef';c.fillRect(x+1,y+1,w-2,h-2)
    // Vary type and slant without reproducing the collected handwriting.
    c.save();c.translate(x+w/2,y+h/2);c.rotate(.07*Math.sin(row*17+col))
    c.fillStyle=['#242628','#454950','#393636'][(row+col)%3]
    c.textAlign='center';c.font=(col%3?'italic ':'')+(15+(row%3))+'px '+['Georgia','cursive','serif'][(row+col)%3]
    c.fillText('Sheppard',0,-13,90);c.font='bold 18px Georgia';c.fillStyle='#8d281b';c.fillText('&',0,6);c.fillStyle='#262326'
    c.font='italic 17px cursive';c.fillText('Leslie',0,25);c.restore()
  }
  const fade=c.createLinearGradient(0,0,0,1024)
  fade.addColorStop(0,'#080b1440');fade.addColorStop(.3,'#080b1400');fade.addColorStop(1,'#11172190')
  c.fillStyle=fade;c.fillRect(0,0,1024,1024)
 })
 const walls=design.map(({wall},i)=>surface(c=>{
  if(sheppard&&i)return formWall(c,i,quality)
  c.fillStyle=wall;c.fillRect(0,0,1024,1024)
  let rand=52+i
  function noise(){rand=(rand*16807)%2147483647;return rand/2147483647}
  for(let j=0;j<18000;j++){
   c.fillStyle=noise()>.6?'#faf8d813':'#18100d18'
   c.fillRect(noise()*1024,noise()*1024,noise()*7,noise()*10)
  }
  for(let j=0;j<90;j++){
   c.fillStyle='#2d231a0b';c.fillRect(noise()*1024,0,noise()*8,1024)
  }
  for(let n=0;n<4;n++){
   c.fillStyle='#29232071';c.fillRect(n*256,0,2.4,1024)
   for(const y of [55,258,442,684,936])for(const x of [28,229]){
    c.beginPath();c.arc(n*256+x,y,4,0,Math.PI*2);c.fill()
   }
  }
  const g=c.createLinearGradient(0,0,0,1024)
  g.addColorStop(0,'#160d0877');g.addColorStop(.34,'#fff6df26')
  g.addColorStop(.64,'#0e0c0a65');g.addColorStop(1,'#050509dc')
  c.fillStyle=g;c.fillRect(0,0,1024,1024)
 }))
 const wallName=design.map(({name})=>surface(c=>{
  c.fillStyle='#9a958d';c.fillRect(0,0,1024,128);c.fillStyle='#181819'
  c.textAlign='center';c.font='82px Arial';c.fillText(name.toUpperCase(),512,98,980)
 },1024,128))
 const posters=design.map(({name},i)=>surface(c=>{
  c.fillStyle='#272726';c.fillRect(0,0,368,512)
  c.fillStyle='#e0dbcb';c.fillRect(10,10,348,492)
  c.fillStyle=['#334b59','#455654','#884735','#667870','#995f3b'][i]
  c.beginPath();c.arc(184,208,135,0,Math.PI*2);c.fill()
  c.fillStyle='#282830';c.font='bold 40px Arial';c.fillText('TORONTO',47,410)
  c.font='22px Arial';c.fillText(name,48,450)
 },368,512))
 const floors=Array.from({length:5},(_,i)=>surface(c=>{
  c.fillStyle='#797b7c';c.fillRect(0,0,1024,1024)
  for(let x=0;x<16;x++)for(let y=0;y<10;y++){
   const v=199+Math.round(6*Math.sin(x*y+13*y+7*x))
   c.fillStyle='rgb('+(v+(i===4?14:0))+','+(v-4)+','+(v-(i===4?31:12))+')';c.fillRect(x*64+1,y*102.4+1,62,100.4)
  }
  for(const x of [92,917]){
   c.fillStyle=['#626767','#3e4952','#7f4142','#69727a','#79665b'][i];c.fillRect(x,0,14,1024)
  }
  if(i===4||i===3){
   c.fillStyle=i===4?'#b78469':'#888179'
   for(let j=0;j<4;j++)c.fillRect(0,256*j,1024,22)
  }
  if(i===2){
   c.fillStyle='#373538'
   for(let j=0;j<5;j++)for(const x of [175,814]){
    c.save();c.translate(x,205*j+60);c.rotate(.785);c.fillRect(-10,-10,20,20);c.restore()
   }
  }
  if(i===1){
   // Offset geometric outlines suggest the station's optical floor effects.
   c.lineWidth=12;c.strokeStyle='#122a3d';c.beginPath()
   for(const [x,y] of [[230,670],[376,510],[236,322],[378,213],[520,402],[376,510],[526,686],[670,555]])c.lineTo(x,y)
   c.stroke();c.strokeStyle='#4386a1';c.strokeRect(238,322,282,364)
  }
  if(i===4){
   c.strokeStyle='#90622d';c.lineWidth=6
   for(let y=0;y<1024;y+=256){
    c.beginPath();c.ellipse(226,y+108,29,59,-.6,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(182,y+19);c.lineTo(265,y+192);c.stroke()
   }
  }
  // Low-contrast highlights under the two lighting rows and column shadow.
  for(const x of [133,883]){
   const light=c.createLinearGradient(x-55,0,x+55,0)
   light.addColorStop(0,'#ffffff00');light.addColorStop(.5,'#fff8e579');light.addColorStop(1,'#ffffff00')
   c.fillStyle=light;c.fillRect(x-55,0,110,1024)
  }
  const shadow=c.createLinearGradient(0,0,1024,0)
  shadow.addColorStop(0,'#ffffff40');shadow.addColorStop(.44,'#18151442');shadow.addColorStop(1,'#ffffff2b')
  c.fillStyle=shadow;c.fillRect(0,0,1024,1024)
 }))
 const edge=surface(c=>{
  c.fillStyle='#ffc738';c.fillRect(0,0,128,1024)
  for(let j=0;j<8;j++){
   c.fillStyle='#8f6f22';c.fillRect(0,j*128,128,2)
   for(let i=0;i<8;i++)for(let k=0;k<8;k++){
    c.fillStyle='#cc8e15';c.fillRect(12+i*14,j*128+10+k*15,8,9)
    c.fillStyle='#ffe28a';c.fillRect(12+i*14,j*128+10+k*15,7,5)
   }
  }
 },128,1024)
 const shared={walls,floors,edge,wallName,posters,lettering}
 if(!sheppard)return shared
 const waiting=surface(c=>{
  c.fillStyle='#101820';c.fillRect(0,0,768,144)
  c.fillStyle='#286094';c.fillRect(0,0,218,144)
  c.fillStyle='#fff';c.font='bold 78px Arial';c.fillText('DWA',11,100,196)
  c.font='bold 49px Arial'
  c.fillText('Designated',246,59);c.fillText('Waiting Area',246,117)
  c.fillStyle='#e7e7dc';c.fillRect(662,25,62,86)
  c.fillStyle='#101820';c.fillRect(674,35,38,25)
  for(let j=0;j<3;j++)for(let k=0;k<3;k++)c.fillRect(675+13*j,70+11*k,8,7)
 },768,144)
 waiting.side=T.FrontSide
 const contact=surface(c=>{
  const g=c.createRadialGradient(64,64,6,64,64,64)
  g.addColorStop(0,'rgba(21,17,15,.65)')
  g.addColorStop(.47,'rgba(21,17,15,.35)')
  g.addColorStop(1,'rgba(21,17,15,0)')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 },128,128)
 contact.transparent=true;contact.depthWrite=false;contact.forceSinglePass=true
 return {...shared,waiting,contact}
}
// Don Mills platform, Commons, April 8 2026. Narrow upright charcoal
// tiles on the columns, with a low dark kick and glossy light streaks.
// Two strips per facet and 18 courses are estimates from the nearest post.
function donColumn(side,s,quad){
 const bottom=platform+.01,foot=platform+.11,top=platform+design[4].ceiling
 for(let n=0;n<24;n++){
  // Split each original flat facet in its own plane, keeping the same
  // clearance and avoiding overlapping grout and tile faces.
  const a=n*Math.PI/12,b=(n+1)*Math.PI/12
  function point(t,y,r){
   return [side*4.25+r*((1-t)*Math.cos(a)+t*Math.cos(b)),y,s+r*((1-t)*Math.sin(a)+t*Math.sin(b))]
  }
  function strip(x,u,y,v,c,r=.61){
   quad(point(x,y,r),point(u,y,r),point(u,v,r),point(x,v,r),c)
  }
  // Baked highlights, like the other columns in this unlit mesh.
  for(const t of [0,.5]){
   const glint=Math.pow(Math.abs(Math.cos((n+t)*Math.PI/12+.7)),18)
   const tone=Math.round(28+8*Math.cos(a*3)+45*glint)
   strip(t,t+.035,foot,5.42,0x716f70)
   strip(t+.035,t+.5,foot,5.42,tone*0x010101+0x020105)
  }
  strip(0,1,bottom,foot,0x262426)
  for(let k=1;k<18;k++){
   const y=foot+(top-foot)*k/18
   strip(0,1,y,y+.007,0x787576,.614)
  }
  strip(0,1,top-.037,top,0x1b191c,.614)
 }
}
// Bessarion Station Platform, November 2021 (Commons). Glossy red
// tile with lit grout on the round columns. Course pitch and reflections
// are estimated. Keep the same 24 facets, outer clearance and quad count.
function bessarionColumn(side,s,quad){
 const foot=platform+.10,top=platform+design[2].ceiling
 for(let n=0;n<24;n++){
  const a=n*Math.PI/12,b=(n+1)*Math.PI/12
  function point(t,y,r){
   return [side*4.25+r*((1-t)*Math.cos(a)+t*Math.cos(b)),y,s+r*((1-t)*Math.sin(a)+t*Math.sin(b))]
  }
  function face(l,r,y,h,c,radius=.59){
   quad(point(l,y,radius),point(r,y,radius),point(r,h,radius),point(l,h,radius),c)
  }
  // The upright joint replaces part of the facet. Only the horizontal
  // joints sit proud, at the original ring radius.
  const shine=Math.pow(Math.abs(Math.cos(a+.65)),6)
  const red=Math.round(175+17*Math.cos(3*a)+21*shine)
  const green=Math.round(19+40*shine),blue=Math.round(39+37*shine)
  face(0,1,platform+.001,foot,0x543539)
  face(0,.04,foot,5.42,0xc8585e)
  face(.04,1,foot,5.42,(red<<16)+(green<<8)+blue)
  for(let j=1;j<21;j++){
   const y=foot+(top-foot)*j/21
   face(0,1,y,y+.007,0xce6267,.594)
  }
 }
}
export function stationDetails(i,side,s,ds,box,quad){
 if(i===2&&Math.abs(ds)<11){
  // The red divider is clear of the passenger edge on both sides.
  box(-5.06,2.85,s,.38,3.59,4,0x951321,0xc71b29)
  for(let j=0;j<12;j++)box(-4.86,2.91,s-2+j/3,.02,3.46,.015,0x861020)
  for(let j=0;j<10;j++)box(-4.86,1.19+j*.354,s,.02,.014,4,0x831619)
  box(-5.05,4.68,s,.51,.1,4,0x868386)
 }
 if(s%16)return
 if(i===2)return bessarionColumn(side,s,quad)
 if(i===4)return donColumn(side,s,quad)
 if(i!==3){
  const r=.48
  for(let n=0;n<24;n++){
   const p=(j,y)=>[side*4.25+r*Math.cos(j*Math.PI/12),y,s+r*Math.sin(j*Math.PI/12)]
   const v=Math.round(130+48*Math.sin(n*.7)+23*Math.cos(n*1.2))
   quad(p(n,1.07),p(n+1,1.07),p(n+1,5.42),p(n,5.42),i===0?design[i].post:(v<<16)+((v+5)<<8)+v+10)
  }
 }else{
  box(side*4.25,3.16,s,.69,4.4,.72,0x999790,0x7f8584)
  box(side*4.25,1.26,s,.73,.41,.75,0x56585c)
 }
}

// Cast panels opposite the platforms at Bayview, Bessarion, Leslie and
// Don Mills. Estimated colours and formwork spacing from platform photos.
// Four lengths share the existing texture, selected per wall section.
function formWall(c,i,quality){
 let seed=4827+i*167
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const wash=(x,y,w,h,ink)=>{
  const g=c.createLinearGradient(0,y,0,y+h)
  g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x,y,w,h)
 }
 c.fillStyle=['','#60564c','#77756e','#3e352f','#93816f'][i]
 c.fillRect(0,0,1024,1024)
 // The lower face is in shadow. A brighter strip catches platform light.
 wash(0,0,1024,335,'#21181177')
 wash(0,394,1024,230,'#fff0cb24')
 wash(0,1024,1024,-478,'#090708ae')
 for(let x=0;x<1024;x+=128){
  c.fillStyle=rand()<.5?'#140f0a11':'#fff7e60a'
  c.fillRect(x,0,128,1024)
  for(const y of [203,595,962]){
   c.fillStyle='#211b1852';c.fillRect(x,y,128,2)
   c.fillStyle='#fff4df28';c.fillRect(x,y+2,128,1.5)
  }
  c.fillStyle='#231e1bc4';c.fillRect(x,0,1.6,1024)
  c.fillStyle='#efe6cb44';c.fillRect(x+1.6,0,1,1024)
  if(!quality)continue
  // Two broad leaks in eight panels. Feather the sides and taper the
  // streaks below the band, with more mineral deposits at Leslie.
  if(x===128||x===768){
   const mid=x+39+rand()*44
   for(let j=0;j<36;j++){
    const dx=(rand()+rand()-1)*36
    wash(mid+dx,448+rand()*13,4+rand()*8,425+rand()*310,
     i===3?'#f6e6cf14':'#180f0b19')
   }
  }
  // Water marks start at a joint or below the magenta strip at 3.04 m.
  for(let j=0;j<24;j++){
   const along=j<9,dx=x+(along?rand()*9:rand()*122)
   const y=along?[203,450,595][j%3]:j<19?451:rand()*1024
   wash(dx,y,1+rand()*4,22+rand()*312,rand()<.82?'#160e0934':'#eee5cf25')
  }
  for(const y of [135,300,514,678,843])for(const dx of [15,113]){
   c.fillStyle='#e2d8c141';c.fillRect(x+dx-1,y+3,3,2)
   c.fillStyle='#1b1512a8'
   c.beginPath();c.ellipse(x+dx,y,1.45,4,0,0,2*Math.PI);c.fill()
   if(rand()<.36)wash(x+dx-1,y+3,2,12+rand()*66,'#1b171437')
  }
 }
 if(quality)for(let j=0;j<16000;j++){
  c.fillStyle=rand()<.44?'#efedde15':'#130c0926'
  c.fillRect(rand()*1024,rand()*1024,1+rand()*1.1,rand()*6)
 }
}
