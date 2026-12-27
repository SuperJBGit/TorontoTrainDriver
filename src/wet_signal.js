import {Vector3,Vector4,Color,MathUtils} from 'three'

// Use the aspect that lamps() just presented, never infer a second one.
// One elongated reflection on a wet running band, never a second lens.
const visible=new URLSearchParams(globalThis.location?.search).get('wetsignal')!=='0'
export const wetSignal={
  uRailSpot:{value:new Vector4(0,0,0,0)},
  uRailAxis:{value:new Vector4()},
  uRailHue:{value:new Color()}
}
const spot=wetSignal.uRailSpot.value,axis=wetSignal.uRailAxis.value
const lamp=new Vector3(),foot=new Vector3(),tangent=new Vector3(),normal=new Vector3(),image=new Vector3(),delta=new Vector3()
const smooth=MathUtils.smoothstep
export function updateWetSignal(sigs,sim,cam,U,covered){
  spot.w=0
  if(!visible||covered||U.rich.value<1.5||U.wet.value<=.01||U.snow.value>.01)return
  const eye=cam.position
  let best=85,chosen
  for(const g of sigs){
    if(!g.L||g.d.passed||!g.o.visible||!g.o.parent?.visible)continue
    const [c,s]=g.L[0]
    if(!s.visible||!c.visible||!s.material.visible||!c.material.visible)continue
    // The signal group and track are in the same unscaled, world-aligned root.
    delta.subVectors(eye,g.o.position)
    if(delta.lengthSq()>=best*best)continue
    tangent.set(0,0,1).applyQuaternion(g.o.quaternion)
    const distance=delta.length()
    if(delta.dot(tangent)<distance*.8)continue
    best=distance;chosen=g
  }
  if(!chosen)return
  const g=chosen,[c,s]=g.L[0]
  lamp.copy(c.position).applyQuaternion(g.o.quaternion).add(g.o.position)
  const path=sim.path
  let station=g.d.s
  // Refine once at the rail profile beneath the reflection, rather than
  // assuming the slope under the signal holds for the full approach.
  for(let pass=0;pass<2;pass++){
    path.at(station,foot)
    path.at(station+.7,tangent).sub(path.at(station-.7,delta)).normalize()
    const grade=tangent.y/Math.hypot(tangent.x,tangent.z)
    tangent.setY(0).normalize()
    normal.copy(tangent).multiplyScalar(-grade).setY(1).normalize()
    const he=delta.subVectors(eye,foot).dot(normal),hl=delta.subVectors(lamp,foot).dot(normal)
    if(!(he>.2&&hl>.55))return
    image.copy(lamp).addScaledVector(delta.subVectors(eye,lamp).addScaledVector(normal,-2*he),hl/(he+hl))
    station+=delta.subVectors(image,foot).dot(tangent)
    axis.set(tangent.x,tangent.z,grade,1/(1.25+.05*best))
  }
  path.at(station,foot)
  const gap=delta.subVectors(image,foot).length()
  if(gap>=1.8)return
  const fade=smooth(best,5,15)*(1-smooth(best,55,85))*(1-smooth(gap,1.15,1.8))
  image.sub(eye)
  spot.set(image.x,image.y,image.z,fade*.16*U.wet.value*(.3+.7*U.night.value))
  wetSignal.uRailHue.value.copy(s.material.color)
}

export function railGlint(s){
  if(!visible)return
  Object.assign(s.uniforms,wetSignal)
  s.fragmentShader='uniform vec4 uRailSpot,uRailAxis;uniform vec3 uRailHue;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',"#include <emissivemap_fragment>\n"+glint)
}
const glint=[
  'if(uRailSpot.w>0.&&shine>.001&&vRp.z>0.&&abs(vRp.y)<.003){',
  ' vec3 rd=uRailSpot.xyz+vViewPosition*mat3(viewMatrix);',
  ' float along=dot(rd.xz,uRailAxis.xy);',
  ' float across=dot(rd.xz,vec2(-uRailAxis.y,uRailAxis.x));',
  ' vec2 err=vec2(along*uRailAxis.w,across*2.35);',
  ' float level=1.-smoothstep(.12,.30,abs(rd.y-along*uRailAxis.z));',
  ' totalEmissiveRadiance+=uRailHue*(uRailSpot.w*level*shine*exp2(-dot(err,err)));',
  '}'
].join('\n')
