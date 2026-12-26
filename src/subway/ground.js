// What the ground of Lines 5 and 6 is made of, close up: the concrete slab under the track, tar and grass.
// Light draws the plain colours; Balanced adds joints, blotches and tufts; High also grain, cracks and stains by the joints.
import {BufferAttribute} from 'three'
import {grass,stones} from './light.js'

export const GRASS=1,TAR=2,SLAB=4   // a slab's number runs from 4 to 5 along each piece: the joints lie at both ends
/** one number a corner of a street mesh (street.js `mesh`), from the tag and colour of its triangles; the rest stay 0 */
export function kinds(M){
 const k=new Float32Array(M.p.length/3),far=(a,b)=>Math.hypot(M.p[a*3]-M.p[b*3],M.p[a*3+1]-M.p[b*3+1],M.p[a*3+2]-M.p[b*3+2])
 for(let t=0;t<M.tag.length;t++){
  const tag=M.tag[t],i=M.i.slice(t*3,t*3+3),r=M.c[i[0]*3],g=M.c[i[0]*3+1],b=M.c[i[0]*3+2]
  const green=g>r*1.12&&g>b*1.6
  if(tag==='slab'&&green)for(const n of i)k[n]=GRASS      // Line 5's green track
  else if(tag==='slab'){
   // pieces are longer along the line than across it
   const o=i[0],quad=M.tag[t+1]===tag&&M.i[t*3+3]===o&&i[1]===o+1&&i[2]===o+2&&M.i[t*3+5]===o+3
   if(!quad)continue
   const across=far(o,o+1)<far(o+1,o+2),run=across?[0,0,1,1]:[0,1,1,0]
   for(let n=0;n<4;n++)k[o+n]=SLAB+run[n]
   t++
  }else if(tag==='road'&&r<.1)for(const n of i)k[n]=TAR
  else if((tag==='ground'||tag==='far')&&green)for(const n of i)k[n]=GRASS
 }
 return k
}
export const detail=()=>grass.value>0
export const attribute=M=>new BufferAttribute(kinds(M),1)
const CODE=`#include <color_fragment>
 if(vKind>.5){vec2 g=vOn.xz;
  float p=texture2D(uStones,g*.0031).r-.5,t=texture2D(uStones,g.yx*.021+.3).r-.5,q=texture2D(uStones,g*.0009+.6).r-.5,k=1.;
  if(vKind<1.5){k+=p*.42+t*.55;diffuseColor.rgb*=mix(vec3(1.),vec3(1.32,1.08,.78),clamp(q*1.6+t*.7,0.,1.));
   if(uGrass>1.)k+=(texture2D(uStones,vec2(g.x*.8+g.y*.6,(g.y*.8-g.x*.6)*.6)*.12).r-.5)*.6;}
  else if(vKind<2.5){k+=p*.2+t*.2-.13*smoothstep(.16,.2,q);
   if(uGrass>1.){float c=abs(texture2D(uStones,g*.0023+.2).r-.5),w=fwidth(c);
    k+=(texture2D(uStones,g*.13).r-.5)*.42-.4*(1.-smoothstep(0.,w*1.4+.003,c))*clamp(.012/w,0.,1.)*smoothstep(.02,.1,-q);}}
  else{float l=vKind-4.,j=min(l,1.-l),w=fwidth(l),near=clamp(.02/w,0.,1.);
   k+=p*.2+t*.15-.42*(1.-smoothstep(w*.5,w*1.5+.0015,j))*near;
   if(uGrass>1.)k+=(texture2D(uStones,g*.13).r-.5)*.26-.22*exp(-j*22.)*clamp(.5+p*2.+t,0.,1.);}
  diffuseColor.rgb*=k;}`
/** gives the street's own material the finish of its surfaces */
export function surface(mat){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(s,r)=>{
  before.call(mat,s,r);s.uniforms.uStones={value:stones};s.uniforms.uGrass=grass
  s.vertexShader='attribute float kind;varying float vKind;varying vec3 vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=kind;vOn=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying float vKind;varying vec3 vOn;uniform float uGrass;uniform sampler2D uStones;\n'+s.fragmentShader.replace('#include <color_fragment>',CODE)
 }
 mat.customProgramCacheKey=()=>key+'ground';return mat
}
