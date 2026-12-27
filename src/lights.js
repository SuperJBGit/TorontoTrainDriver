import {Vector3,Vector4,Matrix4} from 'three'

// All coordinates relative to the current line root (identity in main.js).
const poles=new WeakMap(),N=8
const points=Array.from({length:N},()=>new Vector4(0,0,0,0))
const colors=Array.from({length:N},()=>new Vector3())
export const rainLights={uRainPoint:{value:points},uRainColor:{value:colors}}

// One batch per station, made from the two actual fixture offsets per pole.
// Pool corners already have the deck grade. Canopy/shelter fills lack offsets.
export function registerRainPoles(root,pools,ox,oz){
 const {p,a}=pools,xyz=[]
 let radius=0
 for(let i=0,j=0;i<p.length;i+=12,j+=16){
  const dx=a[j+2],dz=a[j+3]
  if(!(dx*dx+dz*dz>.1))continue
  const x=a[j],z=a[j+1],y=(p[i+1]+p[i+4]+p[i+7]+p[i+10])*.25+5.60
  xyz.push(ox+x-dx,y,oz+z-dz,ox+x+dx,y,oz+z+dz)
  radius=Math.max(radius,Math.hypot(x,z)+1)
 }
 if(!xyz.length)return
 if(!poles.has(root))poles.set(root,[])
 poles.get(root).push({ox,oz,radius,xyz})
}

const V=new Vector3(),D=new Vector3(),VP=new Matrix4()
let count=0
function add(cam,r,g,b,strength,reach){
 const d2=V.distanceToSquared(cam.position)
 if(d2>=reach*reach||d2<1||(count===N&&d2>=points[N-1].z**2))return
 V.applyMatrix4(VP)
 if(!(Math.abs(V.x)<=1&&Math.abs(V.y)<=1&&Math.abs(V.z)<=1))return
 const d=Math.sqrt(d2)
 let i=Math.min(count,N-1)
 while(i>0&&points[i-1].z>d){
  points[i].copy(points[i-1]);colors[i].copy(colors[i-1]);i--
 }
 points[i].set(V.x,V.y,d,strength*Math.min(1,(reach-d)/(reach*.4)))
 colors[i].set(r,g,b)
 if(count<N)count++
}

// After camera(), traffic() and lamps(). Caller gates active cab rain.
// Frustum and facing checks only. No depth buffer read or scene traversal.
export function updateRainLights(root,cam,sigs,other,U){
 count=0
 cam.updateMatrixWorld()
 VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const c=other?.c?.cars[0],lamp=c?.userData.lamp
 if(c?.visible&&lamp?.go&&lamp.w.visible&&lamp.w.material.isMeshBasicMaterial&&!lamp.w.material.fog){
  D.set(0,0,1).applyQuaternion(c.quaternion)
  const face=V.subVectors(c.position,cam.position).dot(D)+lamp.go.white[0].p[2]
  if(face>0)for(const q of lamp.go.white){
   V.fromArray(q.p).applyQuaternion(c.quaternion).add(c.position)
   add(cam,1,.614,.386,Math.min(1,face*3/Math.max(1,V.distanceTo(cam.position))),220)
  }
 }
 for(const h of sigs){
  const o=h.o
  if(!o?.visible||!h.L||cam.position.distanceToSquared(o.position)>150**2)continue
  D.set(0,0,1).applyQuaternion(o.quaternion)
  if(V.subVectors(cam.position,o.position).dot(D)<=0)continue
  for(const [lens,glow] of h.L){
   if(!lens.visible||!glow.visible||glow.material.opacity<=0)continue
   const {r,g,b}=lens.material.color
   V.copy(lens.position).applyQuaternion(o.quaternion).add(o.position)
   add(cam,r,g,b,.48*glow.material.opacity,145)
  }
 }
 const batches=poles.get(root)
 if(batches&&U.night.value>.05)for(const {ox,oz,radius,xyz} of batches){
  if((cam.position.x-ox)**2+(cam.position.z-oz)**2>(radius+92)**2)continue
  for(let i=0;i<xyz.length;i+=3){
   V.fromArray(xyz,i)
   add(cam,1,.93,.74,.46*U.night.value,92)
  }
 }
 for(let i=count;i<N;i++)points[i].w=0
 return count
}
