import {trackbed} from './infrastructure.js'
import {stops} from './service.js'
import {stairOpening} from './shepAccess.js'
// Platform edge door study, Line 4 Stations table, ceiling heights in metres.
// https://www.toronto.ca/legdocs/mmis/2025/ttc/bgrd/backgroundfile-256301.pdf#page=130
// Apply the listed height to the platform finish. Keep the higher structural
// slab and the services over the two tracks at their previous rail datum.
export const design=[
 {name:'Sheppard-Yonge',ceiling:3.71,wall:'#93877b',slats:0xc6c1b2,deck:0x6a655d,post:0xa49c90},
 {name:'Bayview',ceiling:3.50,wall:'#88786d',slats:0xb5aca1,deck:0x645948,post:0x888580},
 {name:'Bessarion',ceiling:3.69,wall:'#918e84',slats:0xe6e6df,deck:0x68645b,post:0xbd1325},
 {name:'Leslie',ceiling:3.33,wall:'#665950',slats:0xddd3b6,deck:0x51483b,post:0x84857c},
 {name:'Don Mills',ceiling:3.50,wall:'#ac9783',slats:0xc9b293,deck:0x695a49,post:0x25252a}
]
export const platform=1.06
export function roof(i,s,side,box,quad,sign,materials,labels,quality=1){
 const {ceiling,deck,slats}=design[i]
 const h=ceiling+platform,structure=platform+4
 // Exposed structural slab over the running tracks, separate suspended
 // slats and lighting over the passenger zone.
 // Split the slab and finish at upward stairs, including flights
 // crossing a four-metre mesh seam. The shaft above is an estimate.
 const gap=stairOpening(i,s),left=4.5,right=6.66
 function solid(z,len,draw){
  const a=z-len/2,b=z+len/2
  if(!gap||gap[0]>=b||gap[1]<=a){draw(z,len);return}
  if(gap[0]>a+.001)draw((gap[0]+a)/2,gap[0]-a)
  if(gap[1]<b-.001)draw((gap[1]+b)/2,b-gap[1])
 }
 function slab(a,b,z,len){box(side*(a+b)/2,structure+.46,z,b-a,.42,len,deck,deck)}
 if(!gap)slab(-3.35,12.75,s,4)
 else{
  slab(-3.35,left,s,4)
  slab(right,12.75,s,4)
  solid(s,4,(z,l)=>slab(left,right,z,l))
  const low=Math.max(gap[0],s-2),high=Math.min(gap[1],s+2)
  const mid=(low+high)/2,cap=7.6
  box(side*5.58,cap,mid,2.16,.1,high-low,0x393632)
  for(const x of [left-.035,right+.035])
   box(side*x,(cap+h)/2,mid,.07,cap-h,high-low,0x716e68)
  for(const [j,end] of gap.entries())if(end>=s-2&&end<s+2)
   box(side*5.58,(cap+h)/2,end+(j?.035:-.035),2.16,cap-h,.07,0x716e68)
 }
 for(const x of (i?[0,10.24]:[0,-10.24])){
  box(side*x,structure+.14,s-1.94,5.4,.22,.1,0x45433d)
  for(const d of [-.28,0,.28])box(side*(x+d),structure+.08,s,.072,.09,4,0x3c3d3e)
 }
 for(const x of [2.24,7.96]){
  // Edge bulkhead joins the dropped finish to the track slab.
  const rise=structure+.25-h
  box(side*x,h+rise/2,s,.37,rise,4,0x574f48,0x756e65)
  box(side*x,h-.16,s,.39,.36,4,0x867f77,0xaca89e)
  box(side*x,h-.36,s,.235,.056,3.91,0xfffdf3,0xfffff4)
  box(side*(x+.33),h+.025,s,.17,.09,4,0x282929)
 }
 // Light draws only the visible underside. Balanced extrudes each
 // piece. High adds edge returns and a light-catching folded lip.
 function finish(x,y,z,w,depth,len){
  // Keep solid pieces at the service channels, access openings and
  // station ends. Interior strips only show the underside and folds.
  const u=Math.abs(x)
  if(i===4&&quality&&(u<3.41||u>6.79||gap||Math.abs(s-stops[4].s)>70))
   box(x,y+depth/2,z,w,depth,len,slats,slats)
  else{
   const a=x-w/2,b=x+w/2,c=z-len/2,d=z+len/2
   quad([a,y,c],[a,y,d],[b,y,d],[b,y,c],slats)
   if(i===4&&quality)for(const edge of [a,b])
    quad([edge,y,c],[edge,y+depth,c],[edge,y+depth,d],[edge,y,d],0x85817b)
  }
  if(quality===2){
   const edge=x-side*w/2,lip=edge+side*.012
   quad([edge,y,z-len/2],[lip,y-.004,z-len/2],[lip,y-.004,z+len/2],[edge,y,z+len/2],i===4?0xe8e6de:0xe5ded0)
  }
 }
 // Don Mills has narrow longitudinal aluminium panels and open service
 // channels inside the two light strips. Pitch and recess depth estimated
 // from File:Don_Mills_TTC_Subway_station,_April_8_2026.jpg on Commons.
 if(i===4){
  const back=(a,b,z,len)=>box(side*(a+b)/2,h+.105,z,b-a,.03,len,0x3d3933)
  back(2.49,left,s,4)
  back(right,7.71,s,4)
  solid(s,4,(z,l)=>back(left,right,z,l))
  for(const x of [2.695,7.505]){
   // Recessed trays. Keep their cross members above the finished datum.
   if(quality){
    for(const dz of [-1.5,-.5,.5,1.5])
     box(side*x,h+.028,s+dz,.408,.031,.038,0x77746c)
    if(quality===2)for(const dx of [-.093,.093])
     box(side*(x+dx),h+.065,s,.031,.032,4,0x918e86)
   }
  }
  // Forty 130 mm positions. Three per edge are reserved for services.
  // Stop the panel ends at the stair walls even across a four-metre seam.
  for(let j=3;j<37;j++){
   const x=2.5+(j+.5)*.13
   const render=(z,len)=>finish(side*x,h,z,.111,.056,len)
   if(x+.0555>left&&x-.0555<right)solid(s,4,render)
   else render(s,4)
  }
 }else if(i===3){
  // Leslie Station Platform 2, November 2021 (Commons). The ribs run
  // across the platform and stop at a smooth longitudinal centre strip.
  // Estimated 125 mm pitch and 500 mm strip. Retain the raised centre.
  const crown=h+.218
  solid(s,4,(z,len)=>{
   box(side*5.1,crown+.03,z,.5,.06,len,0xaaa393,0xafa999)
   for(const x of [4.85,5.35])box(side*x,crown+.009,z,.023,.057,len,0x5f594f)
  })
  for(const [edge,inner,cut] of [[2.54,4.85,left],[7.66,5.35,right]]){
   const point=(x,z,rise)=>[side*x,h+.218*(x-edge)/(inner-edge)+rise,z]
   function panel(z,len,rise,color){
    function span(x,y,mid,length){
     const a=mid-length/2,b=mid+length/2
     quad(point(x,a,rise),point(x,b,rise),point(y,b,rise),point(y,a,rise),color)
     if(!quality||color!==slats)return
     for(const u of [a,b])
      quad(point(x,u,0),point(x,u,.048),point(y,u,.048),point(y,u,0),0x433d36)
     if(quality===2){
      const lip=Math.min(.011,length)
      quad(point(x,a,-.002),point(x,a+lip,-.002),point(y,a+lip,-.002),point(y,a,-.002),0xe5ded0)
     }
    }
    // Where a flight interrupts a rib, the edge portion still spans
    // the platform alongside the opening.
    if(gap&&z+len/2>gap[0]&&z-len/2<gap[1]){
     span(edge,cut,z,len)
     solid(z,len,(mid,length)=>span(cut,inner,mid,length))
    }else span(edge,inner,z,len)
   }
   panel(s,4,.048,0x433d36)
   for(let j=0;j<32;j++)panel(s-2+(j+.5)*.125,.101,0,slats)
  }
 }else{
  // Bessarion Station Platform, November 2021 (Commons). Short banks of
  // slats bridge the exposed services above each light row. Estimated pitch.
  if(i===2)for(const x of [2.977,7.267]){
   // No top caps inside the slab. The tray runs through each slice seam.
   const under=(u,y,z,w,l,c)=>{
    const a=side*u-w/2,b=a+w,p=z-l/2,q=z+l/2
    quad([a,y,p],[a,y,q],[b,y,q],[b,y,p],c)
   }
   under(x,h+.23,s,.88,4,0x423f3b)
   under(x-.08,h+.12,s,.21,4,0x797978)
   if(quality){
    for(const dx of [-.185,.025]){
     const u=side*(x+dx),a=h+.12,b=h+.21
     quad([u,a,s-2],[u,b,s-2],[u,b,s+2],[u,a,s+2],0x595755)
    }
    for(const z of [s-1.90,s-.86,s+.10,s+1.14])
     under(x,h+.10,z,.88,.036,0x9a9994)
    if(quality===2)for(const dx of [.12,.22])
     box(side*(x+dx),h+.173,s,.049,.05,4,0xb2afa8)
   }
  }
  // Bayview, April 2026. Continuous recessed services beside the lights.
  // Estimate five slat widths per side. Leave two slats at each edge
  // so the waiting-area hanger still meets the ceiling.
  if(i===1)for(const j of [2,40]){
   const a=side*(2.58+j*.11-.043),b=a+side*.55
   const strip=(x,y,u,v,c)=>quad([x,y,s-2],[x,y,s+2],[u,v,s+2],[u,v,s-2],c)
   strip(a,h+.21,b,h+.21,0x282623)
   for(const x of [a,b])strip(x,h,x,h+.21,0x554e48)
   for(const [offset,w,c] of [[.06,.066,0x706860],[.16,.12,0x46413f],[.36,.085,0x8d8274]]){
    const x=a+side*offset,u=x+side*w
    strip(x,h+.10,u,h+.10,c)
    if(quality===2)for(const e of [x,u])strip(e,h+.10,e,h+.10+w*.6,0x383532)
   }
   for(const z of [s-1.5,s-.5,s+.5,s+1.5]){
    const front=z-.023,back=z+.023,y=h+.055
    quad([a,y,front],[b,y,front],[b,y,back],[a,y,back],0x91887c)
    if(quality)for(const p of [front,back])
     quad([a,y,p],[b,y,p],[b,h+.10,p],[a,h+.10,p],0x655e56)
   }
  }
  for(let j=0;j<47;j++){
   const x=2.58+j*.11
   if(i===1&&((j>=2&&j<7)||(j>=40&&j<45)))continue
   const vent=i===1&&s%16===0&&j>10&&j<14
   const y=h
   const slat=(z,l)=>{
    const a=z-l/2,b=z+l/2,edge=side*(x+.043),next=side*(x+.067),yn=h
    // Join adjacent undersides with an opaque shadow gap so columns
    // above the passenger ceiling never show between the slats.
    quad([edge,y,a],[edge,y,b],[next,yn,b],[next,yn,a],0x433d36)
    if(vent){
     const u=side*(x-.043)
     quad([u,y,a],[u,y,b],[edge,y,b],[edge,y,a],0x2d2924)
     return
    }
    finish(side*x,y,z,.086,.096,l)
    if(!quality)return
    // Both returns face the gap. Pale sides would hide it at grazing angles.
    for(const u of [edge,side*(x-.043)])
     quad([u,y-.005,a],[u,y+.096,a],[u,y+.096,b],[u,y-.005,b],0x433d36)
    if(quality===2&&i!==2)box(side*(x+.048),y-.005,z,.016,.009,l,0x514b42)
   }
   if(i===2&&(j<8||j>=39)){
    // Keep the waiting-area board hanger inside a bank of slats.
    slat(s-1.38,.56)
    slat(s+.62,.56)
   }else if(x>left&&x<right)solid(s,4,slat)
   else slat(s,4)
  }
 }
 // Line 4 uses a continuous black fascia with a magenta top edge,
 // hung on the platform side rather than affixed to the track wall.
 for(const [x,dir] of (i?[[1.83,-1],[8.35,1]]:[[1.83,-1]])){
  box(side*x,h-.87,s,.115,.49,4,0x242325,0x17181a)
  box(side*x,h-.595,s,.124,.064,4,0xe73090)
  const mount=structure+.25,top=h-.563
  box(side*x,(mount+top)/2,s,.04,mount-top,.04,0x838481)
  if(s%12===0){
   for(const a of [-1,1])sign(labels[i],side*(x+a*.065),h-.865,s,3.89,side*a*Math.PI/2,.477)
  }
 }
 if(i===0){
  // Closed centre platform under a broad concrete beam. The passenger
  // side still uses the separate platform on the right.
  box(-5.12,.33,s,6.75,1.44,4,0x998c7a,0x625648)
  box(-5.19,4.42,s,6.61,.34,4,0x99968e,0x776f61)
  box(-2.21,4.09,s,.38,.37,4,0x7d7772)
  box(-5.4,4.221,s,.2,.065,3.9,0xfbead5)
  // Sheppard_Yonge_Platform_02.jpg (Commons). Sightline through the
  // closed centre columns to the opposing track and yellow platform edge.
  // Match the Yonge chamber centreline. Far platform depth estimated.
  const track=-10.24
  slab(-15.6,-3.35,s,4)
  box(track,-.49,s,3.49,.2,4,0x393733)
  trackbed(s,true,box,track,true)
  box(-13.7425,.33,s,3.515,1.44,4,0x9b9487,0x564f48)
  box(-12.225,1.061,s,.48,.022,4,0xeaba47,0xb18e42)
  box(-15.6,2.46,s,.2,5.7,4,0x514b46,0x48443c)
  sign(materials.walls[i],-15.487,2.66,s,4.01,Math.PI/2,3.21)
  box(-13.75,h+.04,s,3.5,.08,4,0xb6afa1,0x908c83)
  box(-12.39,h-.08,s,.22,.16,3.94,0xf8f5df)
  box(-12.39,(h+5.31)/2,s,.34,5.31-h,4,0x726e65)
  if(!(s%8))box(-14.9,2.91,s,.76,3.72,.7,0x756f67)
  // The beam over the closed edge carries the same station name as
  // the occupied side, flush to its face rather than on a hanger.
  box(-1.84,4.09,s,.092,.49,4,0x201f20)
  box(-1.84,4.367,s,.092,.064,4,0xd82580)
  if(s%12===0)sign(labels[i],-1.79,4.09,s,3.89,Math.PI/2,.477)
  // Close each platform end around the two running tracks.
  if(s-4<=-76||s+4>=76){
   const z=s+Math.sign(s)*1.94
   box(-14.24,2.46,z,2.72,5.7,.12,0x5b554c)
   box(-10.54,5.11,z,4.68,.4,.12,0x615d56)
  }
  if(!(s%8)){
   box(-4.14,2.71,s,.71,3.35,.73,0x8d847b,0x726f6c)
   box(-4.14,3.98,s,.96,.59,1.01,0x756e68,0x64605e)
   box(-3.768,2.41,s,.07,1.71,.63,0xa5a298,0xd7d4c7)
  }
 }
 for(const x of (i?[-2.72,12.13]:[8.46])){
  const f=x<0?1:-1
  const turn=side*f*Math.PI/2
  box(side*x,2.49,s,.2,5.6,4,0x706a63,0x736b61)
  // Vary the panels without changing the wall mesh or sign locations.
  const cell=(Math.imul(Math.round(s/4),0x9e3779b1)>>>30)/4
  sign(materials.walls[i],side*(x+f*.115),2.63,s,4.01,turn,5.25,false,i?[cell,cell+.25]:undefined)
  if(i===1||i===2){
   // The Bayview and Bessarion platform photographs show a concrete
   // haunch over the track wall. Its depth and shuttering pitch are
   // estimates. Continue into the wall behind the textured face.
   const edge=(t,z)=>[side*(x+f*(.10+.54*t)),structure+.25-.62*(1-t),z]
   const face=(a,b,z,w,c)=>quad(edge(a,z),edge(a,z+w),edge(b,z+w),edge(b,z),c)
   const tint=i===1?0x857565:0x999487
   face(0,.09,s-2,4,i===1?0x504537:0x5f5a51)
   if(!quality)face(.09,1,s-2,4,tint)
   else{
    for(const z of [s-2,s]){
     face(.09,1,z,.023,0x554d42)
     face(.09,1,z+.023,1.977,tint)
    }
   }
  }
  box(side*x,3.04,s,.26,.177,4,0x6d0e39,0x5d0b31)
  box(side*x,3.065,s,.264,.071,4,0xa02858)
  if(s%12===0)sign(materials.wallName[i],side*(x+f*.16),2.36,s,2.07,turn,.36)
  if(!(s%20)&&s%12)sign(materials.posters[i],side*(x+f*.16),1.87,s,1.04,turn,1.43)
 }
}