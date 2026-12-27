// A half-space containing the whole view AND every ray from it to the
// directional light. A car wholly outside cannot shadow anything in view.
import {Vector3,Quaternion} from 'three'
const inv=new Quaternion(),local=new Vector3()
export function shadowPlane(cam,sun,out){
 if(!cam.isPerspectiveCamera||cam.view?.enabled||cam.filmOffset||cam.parent&& !cam.parent.isScene)return false
 local.copy(sun).applyQuaternion(inv.copy(cam.quaternion).invert())
 const h=1/cam.projectionMatrix.elements[5],w=1/cam.projectionMatrix.elements[0]
 // In camera space -Z points forward. Tilt up towards the sun, with
 // a small lateral component to keep the separating plane near vertical.
 for(let side=.25;side>=0;side-=.25){
  const a=side*Math.sign(local.x),b=local.y+a*local.x
  const t=local.z<-.002?0:b>0?(local.z+.002)/b:Infinity
  if(t*(h+side*w)>=.999)continue
  out.set(a*t,t,-1).normalize().applyQuaternion(cam.quaternion)
  if(out.dot(sun)>.0001)return true
 }
 return false
}
const cache=new WeakMap()
function shadowParts(car){
 let list=cache.get(car)
 if(!list){
  list=[]
  car.traverse(o=>{if(o.isMesh&&o.castShadow)list.push(o)})
  cache.set(car,list)
 }
 return list
}
// All GO and UP car parts are within 16 m of their origin. Leave another
// 2 m for PCF, normal bias and rounding (380 m / 3072 px on High).
export function trainShadows(){
 const n=new Vector3(),lastSun=new Vector3(),positions=[],hidden=[]
 let used=0,swap=0
 function visit(train){
  for(const car of train.cars){
   if(!car.visible||car.position.dot(n)>=limit)continue
   ;(positions[used]??=new Vector3()).copy(car.position);used++
   for(const o of shadowParts(car))if(o.castShadow){hidden.push(o);o.castShadow=false}
  }
 }
 let limit
 function prepare(cam,sun,light,frame,active,me,beside){
  const shadow=light.shadow
  let refresh=shadow.needsUpdate||frame%2===swap
  const valid=active&&shadowPlane(cam,sun,n)
  const eye=cam.position.dot(n)
  // The map is reused for one frame. A cut or pan can expose an omitted
  // shadow. In that case advance the refresh and restart the two-frame cycle.
  if(!refresh&&used){
   let stale=!valid||!lastSun.equals(sun)
   for(let i=0;!stale&&i<used;i++)stale=positions[i].dot(n)>=eye-18
   if(stale){refresh=true;swap=frame%2}
  }
  if(!refresh)return
  shadow.needsUpdate=true;used=0
  if(!valid)return
  lastSun.copy(sun);limit=eye-19
  visit(me)
  if(beside)for(const r of beside.runs)if(r.c)visit(r.c.t)
 }
 function restore(){
  for(const o of hidden)o.castShadow=true
  hidden.length=0
 }
 return {prepare,restore}
}
