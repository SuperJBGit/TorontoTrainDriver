import * as THREE from 'three'

// One static, unshared batch of small platform details. It receives PCF
// shadows but never casts them. Keep the surviving triangles in source order.
export function unionDetail(mesh){
 const geometry=mesh.geometry,{index}=geometry
 if(mesh.castShadow||geometry.groups.length||!index)return
 const source=index.array.slice(),xyz=geometry.attributes.position
 const clip=new THREE.Matrix4(),frustum=new THREE.Frustum(),p=new THREE.Vector3()
 const blocks=[]
 for(let i=0;i<source.length;i+=128*3){
  const ids=source.subarray(i,i+128*3),box=new THREE.Box3()
  for(let j=0;j<ids.length;j++)box.expandByPoint(p.fromBufferAttribute(xyz,ids[j]))
  blocks.push({ids,box:box.expandByScalar(.035),keep:true})
 }
 index.setUsage(THREE.DynamicDrawUsage)
 mesh.onBeforeRender=function(renderer,scene,camera){
  const active=camera.isPerspectiveCamera&&!camera.isArrayCamera&&!mesh.material.wireframe
    &&!mesh.castShadow&&renderer.shadowMap.type!==THREE.VSMShadowMap
  if(active){
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
   frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
  }
  let changed=false
  for(const b of blocks){
   const keep=!active||frustum.intersectsBox(b.box)
   if(b.keep!==keep){b.keep=keep;changed=true}
  }
  if(!changed)return
  let end=0
  for(const b of blocks)if(b.keep){
   index.array.set(b.ids,end)
   end+=b.ids.length
  }
  geometry.setDrawRange(0,end)
  if(end){
   index.clearUpdateRanges()
   index.addUpdateRange(0,end)
   index.needsUpdate=true
  }
 }
}
