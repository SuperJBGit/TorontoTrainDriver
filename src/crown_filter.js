// Cluster complete crowns for conservative camera culling without additional
// draws. The low woodland surface and its skirts always remain in the mesh.
import {Box3,Vector3,DynamicDrawUsage} from 'three'
const box=new Box3(),p=new Vector3()
export function crownFilter(mesh,starts,centers){
 if(starts.length<64)return
 const g=mesh.geometry,index=g.index,xyz=g.attributes.position,h=g.attributes.rise
 const bins=new Map(),base=starts[0]
 for(let i=0;i<starts.length;i++){
  const key=Math.floor(centers[3*i]/640)+8*Math.floor(centers[3*i+1]/640)
  if(!bins.has(key))bins.set(key,{bounds:new Box3(),count:0,shown:true})
  const b=bins.get(key),end=starts[i+1]??index.count
  b.count+=end-starts[i]
  for(let j=starts[i];j<end;j++){
   const n=index.array[j]
   b.bounds.expandByPoint(p.fromBufferAttribute(xyz,n))
   // Include the fully lowered position from the far-distance shader.
   p.y-=h.getX(n)+2
   b.bounds.expandByPoint(p)
  }
 }
 const groups=[...bins.values()],order=new index.array.constructor(index.count-base)
 let w=0
 for(const b of groups){b.start=w;b.bounds.expandByScalar(.25);w+=b.count;b.next=b.start}
 for(let i=0;i<starts.length;i++){
  const key=Math.floor(centers[3*i]/640)+8*Math.floor(centers[3*i+1]/640)
  const b=bins.get(key),end=starts[i+1]??index.count
  order.set(index.array.subarray(starts[i],end),b.next)
  b.next+=end-starts[i]
 }
 index.setUsage(DynamicDrawUsage)
 mesh.clipCrowns=(clip,origin)=>{
  let dirty=false
  for(const b of groups){
   const shown=clip.intersectsBox(box.copy(b.bounds).translate(origin))
   if(shown!==b.shown){b.shown=shown;dirty=true}
  }
  if(!dirty)return
  let dest=base
  for(const b of groups)if(b.shown){
   index.array.set(order.subarray(b.start,b.start+b.count),dest)
   dest+=b.count
  }
  g.setDrawRange(0,dest)
  if(dest>base){
   index.clearUpdateRanges()
   index.addUpdateRange(base,dest-base)
   index.needsUpdate=true
  }
 }
}
