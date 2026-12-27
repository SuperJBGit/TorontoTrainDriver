// Reflected lit heads on their own existing light decals only. No scene pass.
import {MB} from './util.js'
// Follow the rain across weather changes, including while a cab is paused.
export const wetAmount={value:0}
export function stepWet(dt,wet){
  const target=wet?1:0
  wetAmount.value+=(target-wetAmount.value)*(1-Math.exp(-Math.max(0,dt)*(wet?3:1.6)))
  if(Math.abs(wetAmount.value-target)<.0005)wetAmount.value=target
}
export class PolePools extends MB {
  constructor(){super(1)}
  geo(){
    // Platform grades are applied to positions after batching the four corners.
    const g=super.geo()
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    return g
  }
}

export function wetPool(m,U,road=false){
  if(new URLSearchParams(globalThis.location?.search).get('wetpools')==='0')return
  const old=m.onBeforeCompile
  m.customProgramCacheKey=()=>road?'street-glint-v1':'station-glint-v3'
  m.onBeforeCompile=function(s,r){
    old.call(this,s,r)
    Object.assign(s.uniforms,{wpQ:U.rich,wpRain:wetAmount,wpSnow:U.snow})
    // For eye E and bulb L relative to a point on the receiver plane, the
    // ideal reflection lies hl/(he+hl) from the bulb toward the eye in plan.
    // Solve in the vertex shader and interpolate the two scaled distances.
    const header='uniform float wpQ,wpRain,wpSnow; varying vec4 vGlint;\n'
    const vary=road?'':'varying vec2 vWetBounds,vWetP;\n'
    s.vertexShader=header+vary+(road?'':'attribute vec3 color;\n')+`attribute vec4 ${road?'wetHead':'aux'};
vec2 wpOffset(vec3 E,vec3 L,vec3 N){
  float he=dot(E,N),hl=dot(L,N);
  if(he<.12||hl<2.||N.y<.96)return vec2(20.);
  vec2 d=E.xz-L.xz;
  float len=length(d);
  vec2 axis=len>.01?d/len:vec2(1.,0.);
  vec2 q=L.xz+(d-2.*he*N.xz)*(hl/(he+hl));
  return vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)))/vec2(2.6+min(12.,len*.28),.40+min(.7,len*.016));
}
`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vGlint=vec4(20.);
${road?'':'vWetBounds=color.rg; vWetP=position.xz;'}
if(wpQ>1.5&&wpRain>.01&&wpSnow<.01){
 ${road?`if(wetHead.w>0.){
   vec3 N=normalize(cross(instanceMatrix[2].xyz,instanceMatrix[0].xyz));
   vec3 P=(instanceMatrix*vec4(position,1.)).xyz;
   vGlint.xy=wpOffset(cameraPosition-P,wetHead.xyz-P,N);
  }`:`if(dot(aux.zw,aux.zw)>.1){
   vec3 N=normalize(normal*sign(normal.y));
   vec3 E=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   vec2 a=aux.xy-position.xz+aux.zw,b=a-2.*aux.zw;
   vGlint.xy=wpOffset(E,vec3(a.x,5.60-dot(a,N.xz)/N.y,a.y),N);
   vGlint.zw=wpOffset(E,vec3(b.x,5.60-dot(b,N.xz)/N.y,b.y),N);
  }`}
}`)
    const grain=road?'':`
float rainHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float rainPatch(vec2 p){
  vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rainHash(b),rainHash(b+vec2(1,0)),f.x),
             mix(rainHash(b+vec2(0,1)),rainHash(b+vec2(1,1)),f.x),f.y);
}
`
    s.fragmentShader=header+vary+grain+s.fragmentShader.replace('#include <color_fragment>',`
if(wpQ>1.5&&wpRain>.01&&wpSnow<.01){
  float edge=1.-smoothstep(.46,.72,abs(2.*vMapUv.${road?'x':'y'}-1.));
  ${road?`float shine=exp2(-dot(vGlint.xy,vGlint.xy));
  diffuseColor.rgb*=1.+.20*wpRain*edge*shine;`:`
  // The specular image falls in the wing of the diffuse pool. Give it
  // its own envelope instead of multiplying two near-zero falloffs.
  vec2 uv=2.*vMapUv-1.;
  // Keep the highlight inside the open platform and fade before the roof edge.
  float gate=(1.-smoothstep(.53,1.,abs(uv.x)))*(1.-smoothstep(.22,.93,abs(uv.y)));
  gate*=smoothstep(0.,.12,min(uv.x+vWetBounds.x,vWetBounds.y-uv.x));
  vec2 a=vGlint.xy,b=vGlint.zw;
  float detail=1.-smoothstep(.04,.33,max(fwidth(vWetP.x),fwidth(vWetP.y)));
  float patches=rainPatch(vWetP*.93)*.65+rainPatch(vWetP*3.1)*.35;
  float damp=mix(.78,.38+.62*smoothstep(.19,.69,patches),detail);
  float shine=exp2(-dot(a*a,vec2(.30,3.6)))+exp2(-dot(b*b,vec2(.30,3.6)));
  float nearHead=exp2(-dot(uv*uv,vec2(3.,2.)));
  float glint=min(1.,shine*.68)*(.78+.4*nearHead)*gate*wpRain*damp;
  diffuseColor.rgb+=vec3(1.04,.79,.43)*glint;
  diffuseColor.a=mix(diffuseColor.a,opacity,min(1.,glint*1.65));`}

}
#include <color_fragment>`)
  }
}
