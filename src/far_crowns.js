// The camera has already selected its trees using the original tile spheres
// and per-instance subset. Join only equal far geometry, keeping the two
// crown types, two LODs, material, tint, scale and orientation unchanged.
// Near foliage and the light's proxy meshes remain attached to their tiles.
import * as THREE from 'three'

export class FarCrowns {
  constructor(scene){
    this.scene=scene
    this.groups=new Map()
  }
  add(tree,origin){
    if(!tree.count)return
    const shape=tree.geometry
    let g=this.groups.get(shape)
    if(!g){
      g={items:[],size:0,count:0}
      this.groups.set(shape,g)
    }
    const k=g.size++,first=g.count
    g.count+=tree.count
    const row=g.items[k]??={}
    if(row.tree===tree&&row.first===first&&row.count===tree.count&&
       row.version===tree.instanceMatrix.version&&row.tint===tree.instanceColor.version&&
       row.x===origin.x&&row.z===origin.z)return
    row.tree=tree;row.first=first;row.count=tree.count
    row.x=origin.x;row.z=origin.z
    row.version=tree.instanceMatrix.version;row.tint=tree.instanceColor.version
    row.dirty=true
  }
  finish(){
    for(const [shape,g] of this.groups){
      const {items,size,count}=g
      items.length=size
      g.size=g.count=0
      if(!count){
        if(g.mesh)g.mesh.visible=false
        continue
      }
      let m=g.mesh
      const rebuild=!m||m.instanceMatrix.count<count
      if(rebuild){
        if(m){this.scene.remove(m);m.dispose()}
        const capacity=THREE.MathUtils.ceilPowerOfTwo(Math.max(128,count))
        const src=items[0].tree
        m=g.mesh=new THREE.InstancedMesh(shape,src.material,capacity)
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(THREE.DynamicDrawUsage)
        m.frustumCulled=false;m.receiveShadow=src.receiveShadow
        this.scene.add(m)
      }
      // Anchor at the first tile, avoiding continent-scale float translations.
      const {x,z}=items[0],move=m.position.x!==x||m.position.z!==z
      if(rebuild||move){m.position.set(x,0,z);m.updateMatrixWorld(true)}
      m.visible=true;m.count=count
      const A=m.instanceMatrix,C=m.instanceColor
      let dirty=false
      for(const row of items){
        if(!rebuild&&!move&&!row.dirty)continue
        if(!dirty){A.clearUpdateRanges();C.clearUpdateRanges();dirty=true}
        row.dirty=false
        const {tree,first,count}=row
        A.array.set(tree.instanceMatrix.array.subarray(0,16*count),16*first)
        C.array.set(tree.instanceColor.array.subarray(0,3*count),3*first)
        const dx=row.x-x,dz=row.z-z
        for(let i=16*first+12;i<16*(first+count);i+=16){
          A.array[i]+=dx;A.array[i+2]+=dz
        }
        A.addUpdateRange(16*first,16*count);C.addUpdateRange(3*first,3*count)
      }
      if(dirty)A.needsUpdate=C.needsUpdate=true
    }
  }
}
