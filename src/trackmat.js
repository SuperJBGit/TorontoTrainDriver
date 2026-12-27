// Ballast bed, ties, rail feet and fastenings. The bed shader paints the ties the 3D ones stand on, with the same
// function and the same numbers, so there is nothing to see where the 3D ties stop.
import * as THREE from 'three';import{MB,rnd,canvasTex}from'./util.js';import{U,stoneTex,trackBeam}from'./materials.js';
/** tie pitch and size (m); TOP = 3D tie top under the rail top, the bed top is at -.2 */
export const PITCH=.6,FIRST=.3,TIEW=.26,TIEL=2.6,TOP=-.176;
// tiling value noise: r, g, b are separate fields
const nz=canvasTex(256,256,(g,w,h)=>{const d=g.createImageData(w,h),F=[0,1,2].map(c=>[8,16,32,64].map((n,o)=>{const R=rnd(31+c*7+o),v=Array.from({length:n*n},R);return[n,v]}));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;for(let c=0;c<3;c++){let s=0,W=0,a=1;for(const[n,v]of F[c]){const X=x*n/w,Y=y*n/h,I=X|0,J=Y|0;let p=X-I,q=Y-J;p*=p*(3-2*p);q*=q*(3-2*q);
        const A=v[J*n+I],B=v[J*n+(I+1)%n],C=v[(J+1)%n*n+I],D=v[(J+1)%n*n+(I+1)%n];s+=a*((A+(B-A)*p)*(1-q)+(C+(D-C)*p)*q);W+=a;a*=.55}d.data[i+c]=Math.max(0,Math.min(255,((s/W-.5)*1.7+.5)*255))}d.data[i+3]=255}g.putImageData(d,0,0)},{repeat:true});
nz.colorSpace=THREE.NoColorSpace;
const COMMON=`uniform sampler2D uStone,uNz;uniform float uSn,uW;
float hT(float n){return fract(sin(n*12.9898)*43758.5453);}
// lat across the track, s along it (both metres), k = tie number, seen = 0 once ties are too small to tell apart
vec3 tieCol(float lat,float s,float k,float wood,float dirt,float seen){
  float v=mix(.5,hT(k),seen),rail=smoothstep(.42,.06,abs(abs(lat)-.76)),gr=texture2D(uStone,vec2(lat*1.3,s*1.3)+.21).g;
  vec3 c=vec3(.38,.355,.31)*(.86+.28*v);c=mix(c,vec3(.19,.12,.07),rail*(.45+.3*dirt));
  if(wood>.5){c=vec3(.105,.074,.050)*(.7+.6*v);c*=.75+.5*texture2D(uNz,vec2(lat*.09,s*2.3+k*.37)).g;c=mix(c,vec3(.10,.050,.028),rail*.45);}
  c*=(.9+gr*.6)*(1.-.28*smoothstep(.5,.05,abs(lat))*(.4+dirt));return c;}
vec3 weather(vec3 c,float lat,float n){c*=1.-.32*uW;
  return mix(c,vec3(.72,.75,.80)*(.86+n*.28),uSn*mix(.86,.34+.3*smoothstep(.45,.7,n),smoothstep(1.2,.55,abs(lat))));}`;
const uni=s=>{trackBeam(s);Object.assign(s.uniforms,{uStone:{value:stoneTex},uNz:{value:nz},uSn:U.snow,uW:U.wet})};

/** bed: attribute bd = (metres across, metres along, 0 no ties / 1 concrete / 2 wood, dirt 0..1) */
export const bedMat=new THREE.MeshLambertMaterial({color:0xffffff});
bedMat.onBeforeCompile=s=>{uni(s);s.uniforms.uBedDetail=U.rich;
  s.vertexShader='attribute vec4 bd;varying vec4 vBd;varying vec2 vWp,vBedWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBd=bd;vWp=position.xz;vBedWorld=position.xz+modelMatrix[3].xz;');
  s.fragmentShader=COMMON+`
varying vec4 vBd;varying vec2 vWp,vBedWorld;uniform float uBedDetail;
float pulse(float u,float d,float w){float a=u-w*.5+d*.5,b=u+w*.5+d*.5;return((floor(b)*d+min(fract(b),d))-(floor(a)*d+min(fract(a),d)))/w;}
`+s.fragmentShader.replace('#include <map_fragment>',`{
  float lat=vBd.x,al=vBd.y,on=step(.5,vBd.z),wood=step(1.5,vBd.z),dirt=vBd.w,al2=abs(lat);
  // world-mapped stones: beds that overlap at turnouts and between tracks show the very same pixels
  vec3 st=texture2D(uStone,vWp*.4).rgb,n=texture2D(uNz,vWp*.02).rgb,m=texture2D(uNz,vWp*.08+.37).rgb;
  // One slow mineral tint across adjoining tiles, crossings and turnout meshes.
  float earth=texture2D(uNz,vBedWorld*.0027+.41).b-.5;
  if(uBedDetail>.5){
    // Break the 2.5 m stone repeat. Use one trilinear read, without
    // repeating the 16x anisotropic filter at grazing incidence.
    // 500 m tiles span exactly 116 and 87 rotated repeats. Keep fine
    // UVs tile-local to preserve millimetre precision far from Union.
    vec2 uv=mat2(.8,.6,-.6,.8)*vWp*.29+.23;
    float lod=log2(max(1.,max(length(dFdx(uv)),length(dFdy(uv)))*512.));
    st=mix(st,textureLod(uStone,uv,lod).rgb,.23+.35*n.g);
  }
  vec3 c=st*(.78+.3*n.r+.18*m.g)*(1.+earth*vec3(.41,.29,.18));
  float rail=smoothstep(.62,.05,abs(al2-.76))*(.55+.9*m.r);
  c=mix(c,c*vec3(1.22,.80,.55),clamp(rail*(.8+.4*dirt),0.,1.));
  c*=1.-.45*smoothstep(.55,.05,al2)*smoothstep(.3,.8,n.g)*on;
  float l=dot(c,vec3(.3,.55,.15));
  c=mix(c,l*vec3(.92,.74,.55),dirt*(.35+.5*smoothstep(.35,.7,n.b)));
  c=mix(c,vec3(.075,.105,.028)*(.6+st.g*3.),smoothstep(.55,.95,dirt)*smoothstep(.60,.78,m.b*.55+n.g*.45)*smoothstep(.1,.3,st.g+m.r*.2)*.85);
  float u=(al-${FIRST})/${PITCH},w=max(fwidth(u),1e-3),lw=max(fwidth(lat),1e-4),side=clamp((${TIEL/2}-al2)/lw+.5,0.,1.)*on;
  float cov=pulse(u,${(TIEW/PITCH).toFixed(4)},w)*side,ao=pulse(u,${((TIEW+.13)/PITCH).toFixed(4)},w)*side;
  c*=1.-.45*max(ao-cov,0.);
  if(cov>.001)c=mix(c,tieCol(lat,al,floor(u+.5),wood,dirt,1.-smoothstep(.35,1.,w)),cov);
  diffuseColor.rgb=weather(c,lat,m.r);}`)};

/** 3D ties, top at y=0; instanced attribute aT = (tie number, wood, dirt). They sink flush with the bed with distance, so none pops */
export const tieMat=new THREE.MeshLambertMaterial({color:0xffffff});
tieMat.onBeforeCompile=s=>{uni(s);
  s.vertexShader='attribute vec3 aT;varying vec3 vT;varying vec2 vL;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vT=aT;vL=vec2(-position.x,${FIRST}+aT.x*${PITCH}+position.z);
if(position.y>-.001)transformed.y-=${(TOP+.1985).toFixed(4)}*smoothstep(28.,52.,distance(cameraPosition.xz,instanceMatrix[3].xz));`);
  s.fragmentShader=COMMON+'\nvarying vec3 vT;varying vec2 vL;\n'+s.fragmentShader.replace('#include <map_fragment>',`diffuseColor.rgb=weather(tieCol(vL.x,vL.y,vT.x,vT.y,vT.z,1.),vL.x,texture2D(uNz,vL*.3).r);`)};
export function tieGeo(){const g=new THREE.BoxGeometry(TIEL,.1,TIEW);g.translate(0,-.05,0);const I=[...g.index.array];I.splice(18,6);g.setIndex(I);g.clearGroups();return g}   // no underside

/** plates and spring clips for both rails of one tie (same matrix as the tie) */
export function clipGeo(){const m=new MB(),plate=[.15,.092,.058],clip=[.105,.062,.04];
  for(const c of[-.7525,.7525]){m.quad([c-.17,.003,.09],[c+.17,.003,.09],[c+.17,.003,-.09],[c-.17,.003,-.09],plate);
    for(const k of[-1,1]){const a=c+k*.06,b=c+k*.115,x0=Math.min(a,b),x1=Math.max(a,b),y=.026;
      m.quad([x0,y,.045],[x1,y,.045],[x1,y,-.045],[x0,y,-.045],clip);m.quad([x0,0,.055],[x1,0,.055],[x1,y,.045],[x0,y,.045],clip);m.quad([x1,0,-.055],[x0,0,-.055],[x0,y,-.045],[x1,y,-.045],clip)}}
  return m.geo()}
/** the flared foot of both rails for one metre of track (+z along it, y from the rail top) */
export function footGeo(){const m=new MB(),col=[.16,.095,.062];
  for(const c of[-.7525,.7525])for(const k of[-1,1]){const P=(a,y,z)=>[c+k*a,y,z],q=(a,b,d,e)=>k>0?m.quad(a,b,d,e,col):m.quad(e,d,b,a,col);
    q(P(.072,-.174,.5),P(.072,-.174,-.5),P(.072,-.158,-.5),P(.072,-.158,.5));q(P(.072,-.158,.5),P(.072,-.158,-.5),P(.034,-.136,-.5),P(.034,-.136,.5))}
  return m.geo()}
export const gearMat=new THREE.MeshLambertMaterial({vertexColors:true});
gearMat.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.fragmentShader='uniform float uSn;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.63,.68),uSn*.25);')};gearMat.customProgramCacheKey=()=>'trackgear';
bedMat.customProgramCacheKey=()=>'trackbed';tieMat.customProgramCacheKey=()=>'tracktie';
