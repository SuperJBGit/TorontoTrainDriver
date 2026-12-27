import {collector,contact} from './tube5.js'
import {platformEye} from './platformEye.js'
import * as T from 'three'
import {section,joint,sign,tramMaterial,platformDoors} from './citadis.js'
import {outsideFirst} from './sheen.js'

// Toronto five-module, 4 double doors per side, width 2.65 m.
// https://en.wikipedia.org/wiki/Flexity_Freedom
// https://commons.wikimedia.org/wiki/File:Flexity_Freedom_Eglinton_LRT_Vehicle.jpg
// Module cuts, door centres, cab taper and equipment locations estimated.
// Pitch is per vehicle. Door positions are relative to the coupled midpoint.
export const pitch=30.8,top=.35,edge=1.4
const cuts=[15.4,8.95,2.9,-2.9,-8.95,-15.4]
const centres=[-7.43,-4.43,4.43,7.43]
export const doors=[-1,1].flatMap(k=>centres.map(d=>d+k*pitch/2))
const [white,black,glass,grey,red,lamp,amber]=
 [0xf1f3f2,0x111619,0x243948,0x51595c,0xec3224,0xfffddd,0xffaa24].map(c=>new T.Color(c).toArray())

function cab(m,h,e,inner){
 const end=h
 if(inner)h-=.21
 // Broad black mask, inset lower bumper, high white roof shoulders.
 const rows=[[.16,.27,1],[.41,.08,1.16],[.73,0,1.18],[1.04,.035,1.18],
  [1.18,.075,1.16],[2.55,.666,1.09],[2.96,.86,1.07],[3.38,1.03,1.03]]
 const bands=[grey,white,white,black,glass,black,white]
 const ring=([y,d,w])=>[[-1.315,2.36],[-1.315,d+.81],[-w,d+.14],[-.82,d],
  [.82,d],[w,d+.14],[1.315,d+.81],[1.315,2.36]].map(([x,z])=>[x,y,e*(z===2.36?end-z:h-z)])
 const rings=rows.map(ring)
 for(let i=0;i<bands.length;i++)for(let k=0;k<7;k++){
  const a=rings[i],b=rings[i+1]
  const color=i===4&&k!==3?(k===0||k===6?glass:black):bands[i]
  m.quad(a[k],a[k+1],b[k+1],b[k],color)
 }
 for(const r of [rings[0],rings.at(-1)])for(let i=1;i<7;i++)m.quad(r[i],r[i+1],r[0],r[0],white)
 const box=(x,y,d,w,t,l,c,angle=0)=>m.box(x,y,e*(h-d),w,t,l,c,angle*e)
 box(0,.42,.086,1.98,.12,.09,black)
 box(0,.58,.039,.72,.22,.085,grey)
 box(0,.55,.01,.5,.14,.045,black)
 if(inner)box(0,.53,-.18,.33,.16,.5,grey)
 for(const k of [-1,1]){
  box(k*.979,.9,.055,.425,.265,.052,black,k*.37)
  box(k*.94,.931,.011,.245,.066,.03,inner?grey:e>0?lamp:red,k*.37)
  box(k*1.103,.84,.078,.074,.066,.03,inner?grey:amber,k*.37)
  box(k*1.32,2.39,1.83,.11,.16,.33,black)
  for(let j=0;j<4;j++)box(k*1.319,.58+j*.075,1.74,.012,.032,.55,grey)
 }
 m.quad([-.64,1.2,e*(h-.07)],[-.59,1.2,e*(h-.07)],[.53,1.62,e*(h-.25)],[.48,1.62,e*(h-.25)],black)
}

export function flexity(scene,pos,signal,data){
 const train=new T.Group(),mat=tramMaterial(scene),cars=[]
 train.name='Flexity Freedom';train.visible=false
 for(let n=0;n<data.cars;n++){
  const inner=e=>e>0?n>0:n<data.cars-1
  const layout={cuts,doors:centres,bogie:.02,pantograph:2,collector,
   nose:(m,h,e)=>cab(m,h,e,inner(e))}
  const units=cuts.slice(1).map((_,i)=>section(i,mat,layout))
  for(const unit of units)for(const p of unit.children)if(p.userData.dir){
   const z=p.userData.door+(.5-n)*pitch
   p.userData.index=doors.findIndex(u=>Math.abs(u-z)<.001)
  }
  const joints=cuts.slice(2).map(()=>joint(mat))
  const signs=[]
  for(const e of [1,-1])if(!inner(e))signs.push(sign(e>0?units[0]:units.at(-1),e,(cuts[0]-cuts[1])/2,6201+n,5))
  cars.push({units,joints,signs,axes:cuts.map(()=>new T.Vector3())})
  train.add(...units,...joints)
 }
 scene.add(train);outsideFirst(train)
 signal.addEventListener('abort',()=>{
  scene.remove(train)
  train.traverse(m=>{
   if(!m.isMesh)return
   m.geometry.dispose()
   if(m.material!==mat){m.material.map?.dispose();m.material.dispose()}
  })
  mat.dispose()
 },{once:true})
 const half=data.cars*data.carLength/2
 const viewpoint=platformEye()
 return (camera,t,west,active,opening=0,offset=0,oppositeIndex,route)=>{
  train.visible=false
  if(!active||!route){viewpoint();return false}
  const s=t.s-half
  const st=route.stops[oppositeIndex]??route.stops.find(a=>Math.abs(s-a.s)<76)
  if(!st&&oppositeIndex===undefined){viewpoint();return false}
  const mask=opening?st?.doorMask?.(t.s):0
  const side=st?.side==='right'?1:-1
  train.visible=true
  for(let n=0;n<cars.length;n++){
   const {units,joints,axes,signs}=cars[n]
   const centre=t.s-(n+.5)*data.carLength
   units[2].userData.contact(contact(centre-.72,route.stops[0].index!==0))
   for(let i=0;i<axes.length;i++)axes[i].fromArray(pos(0,0,centre+cuts[i]))
   for(let i=0;i<units.length;i++){
    const g=units[i],front=axes[i],back=axes[i+1]
    g.position.lerpVectors(front,back,.5)
    g.lookAt(front)
    g.scale.z=front.distanceTo(back)/(cuts[i]-cuts[i+1])
    for(const p of g.children){
     const {side:x,dir}=p.userData
     if(!dir)continue
     const allowed=mask===undefined||mask&(1<<p.userData.index)
     const u=x===-side&&allowed?Math.min(1,Math.max(0,opening)):0
     p.position.set(x*.074*Math.min(1,7*u),0,dir*.724*Math.max(0,(u-.12)/.88))
    }
    if(i){
     const joint=joints[i-1]
     joint.position.copy(front)
     joint.quaternion.slerpQuaternions(units[i-1].quaternion,g.quaternion,.5)
    }
   }
   for(const set of signs)set?.(route.stops.at(-1).name)
  }
  if(oppositeIndex!==undefined)return true
  const edge=st.platform==='centre'?Math.min(3.36,(st.gap??7)/2-.35):3.36
  const close=viewpoint(st,t.s-st.s,half+3,t.v,opening)
  camera.position.set(...pos(side*(close?Math.min(edge,2.15):edge),close?2.55:2.02,st.s+(close?.eye??half+3)))
  camera.lookAt(...pos(side*-.4,1.82,close?st.s+close.aim:Math.min(st.s+half-5,t.s-4)))
  camera.rotateY(offset)
  return true
 }
}

flexity.bindPlatforms=platformDoors(doors,pitch)
