// A shader built when its material first shows holds up the picture, so each material met later in a trip is
// drawn once in the first picture, on an object too small to see. A sample has to be of the same kind as the
// real thing: instanced or not, tinted or not, with or without normals, or the graphics card builds another.
import * as T from 'three'
/** the same shape without normals, as the ground, the walls and the pictures have it */
export function bare(geo){const g=geo.clone();g.deleteAttribute('normal');return g}
export function samples(scene){
 const group=new T.Group();group.visible=false;group.scale.setScalar(1e-7);scene.add(group)
 ;(scene.userData.samples??=[]).push(group)
 /** many: instanced; tint: with a colour each; shade: throws a shadow */
 return (geo,mat,{many=false,tint=false,shade=false}={})=>{
  const m=many?new T.InstancedMesh(geo,mat,1):new T.Mesh(geo,mat)
  if(many)m.setMatrixAt(0,new T.Matrix4());if(tint)m.setColorAt(0,new T.Color(1,1,1))
  m.frustumCulled=false;m.castShadow=shade;group.add(m);return m
 }
}
/** draws the first picture of a trip with the samples in it */
export function first(scene,draw){
 const groups=scene.userData.samples??[],sun=scene.userData.shade?.sun
 for(const g of groups)g.visible=true
 if(sun)sun.shadow.needsUpdate=true
 draw()
 for(const g of groups){g.removeFromParent();for(const m of g.children)if(m.isInstancedMesh)m.dispose()}
 delete scene.userData.samples;if(scene.userData.shade)scene.userData.shade.fresh=true
}
