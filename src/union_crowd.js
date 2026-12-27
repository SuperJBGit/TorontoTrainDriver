import * as THREE from 'three'

// Static instances only. Pack the camera-visible passengers first, in their
// original order. The remaining passengers still cast shadows onto the deck.
function partition(mesh){
 const n=mesh.count,flags=new Uint8Array(n),matrix=mesh.instanceMatrix,color=mesh.instanceColor
 const original=matrix.array.slice(),paint=color.array.slice(),M=new THREE.Matrix4()
 matrix.setUsage(THREE.DynamicDrawUsage)
 color.setUsage(THREE.DynamicDrawUsage)
 flags.fill(1)
 const bounds=Array.from({length:n},(_,i)=>{
  mesh.getMatrixAt(i,M)
  const b=mesh.geometry.boundingSphere.clone()
  // Extra room for the winter coat and the full animated sway.
  b.radius+=.2
  return b.applyMatrix4(M)
 })
 const before=mesh.onBeforeRender,after=mesh.onAfterRender
 let view=null,keep=n
 mesh.onBeforeRender=function(r,scene,camera,...rest){
  before.call(this,r,scene,camera,...rest)
  this.count=camera===view?keep:n
 }
 mesh.onAfterRender=function(...args){this.count=n;after.apply(this,args)}
 return (camera,frustum)=>{
  view=camera
  if(!camera||!mesh.visible)return
  let changed=false,visible=0
  for(let i=0;i<n;i++){
   const show=+frustum.intersectsSphere(bounds[i])
   visible+=show
   if(show!==flags[i]){flags[i]=show;changed=true}
  }
  if(!changed)return
  keep=visible
  let front=0,back=visible
  for(let i=0;i<n;i++){
   const j=flags[i]?front++:back++
   for(let k=0;k<16;k++)matrix.array[16*j+k]=original[16*i+k]
   for(let k=0;k<3;k++)color.array[3*j+k]=paint[3*i+k]
  }
  matrix.needsUpdate=color.needsUpdate=true
 }
}

// Three visits this LOD before uploading the instance attributes. Use its
// current camera for turns, cab changes and jumps, with no frame of lag.
export function unionCrowd(lod,group){
 const update=lod.update,frustum=new THREE.Frustum(),clip=new THREE.Matrix4()
 const parts=group.children.map(partition)
 lod.update=function(camera){
  update.call(this,camera)
  const active=group.visible&&camera.isPerspectiveCamera&&!camera.isArrayCamera
  if(active){
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld)
   frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
  }
  for(const part of parts)part(active?camera:null,frustum)
 }
}
