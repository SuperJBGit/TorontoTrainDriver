// Shared by GO and outdoor subway views. ?wind=0 leaves the original vertex
// program in place for paired timings. No material or geometry is added.
import {Vector4} from 'three'
export const windEnabled=new URLSearchParams(globalThis.location?.search).get('wind')!=='0'
const breeze={value:new Vector4()},train={value:new Vector4()}
const rate=Math.PI*2/40
// Use simulation time so a pause or repeated capture cannot move the leaves.
// The phase uses whole harmonics, so wrapping at 40 s is continuous.
export function updateWind(time,quality,weather,speed,nose){
  breeze.value.set((time%40)*rate,weather===1?1.65:weather===2?1.4:1,quality===0?86:quality===1?126:158,quality===0?0:quality===1?88:112)
  const x=nose.x??nose[0],y=nose.y??nose[1],z=nose.z??nose[2]
  train.value.set(x,y,z,Math.min(1,Math.max(0,(speed-1)/25)))
}
// Only leaf-tagged near crowns and dedicated plant meshes opt in. The depth
// pass keeps its original stationary silhouettes. No screen-space noise.
export function sway(shader,kind){
  if(!windEnabled||!kind)return ''
  shader.uniforms.uBreeze=breeze
  shader.uniforms.uWindTrain=train
  shader.vertexShader='uniform vec4 uBreeze,uWindTrain;\n'+shader.vertexShader
  const tree=kind==='leaf',blade=kind==='grass'||kind==='stalk'
  return `
    float windRange=uBreeze.${tree?'z':'w'};
    if(D<windRange && transformed.y>0.0${tree?' && leaf>0.5':''}){
      vec3 root=(modelMatrix*instanceMatrix[3]).xyz;
      float phase=dot(root.xz,vec2(.213,.137));
      float wave=sin(phase-9.*uBreeze.x)+.32*sin(phase*2.71-19.*uBreeze.x+position.y*.37);
      vec3 delta=root-uWindTrain.xyz;
      float wake=uWindTrain.w*(1.-smoothstep(9.,324.,dot(delta,delta)));
      vec2 drift=vec2(.8,.6)*wave*uBreeze.y;
      if(wake>0.)drift+=delta.xz*(1.65*wake*inversesqrt(1.+dot(delta.xz,delta.xz)));
      // Undo random instance yaw. This is a displacement in model space;
      // the existing instance scale supplies the size of the tree or tuft.
      vec2 axis=normalize(instanceMatrix[0].xz);
      vec2 localWind=vec2(dot(axis,drift),dot(vec2(-axis.y,axis.x),drift));
      float flex=${tree?'min(transformed.y,8.)*.013':blade?'min(transformed.y,1.3)*.105':'min(transformed.y,6.)*.032'};
      transformed.xz+=localWind*flex*(1.-smoothstep(windRange*.58,windRange,D));
    }
  `
}
