// What the sides and windows of subway trains and trams mirror, by graphics level: nothing on Light, the flat sides softly on Balanced,
// every surface and sharper on High. Below the eye's height that is the platform with its yellow edge; above it the roofs' lamp band
// under cover, or a skyline and the sky, whose colour the scene's background follows through the day. Strengths, heights and the skyline
// are estimates. A train fills the picture seen from the platform, and small graphics chips feel each sum done for every pixel:
// what can be is done at the corners (which paint shines, and for Balanced whether its side faces the eye).
import {MIRROR} from '../mirror.js'
/** Puts it in a material drawn unlit that has uAmb. pos, norm: its varyings in the car's own space; floor: the platform's height over
 *  the rail; from: where the platform begins, from the track's middle; kinds: GLSL that sets `gloss` and `steel`, 0 to 1, by `paint` */
export function sheen(shader,scene,{pos,norm,floor,from,kinds}){
 const q=scene.userData.quality??0
 if(!q)return
 const sharp=q>1,n=x=>x.toFixed(3)
 shader.uniforms.uSkyT={get value(){return scene.background}}
 shader.vertexShader='varying vec3 vEyeT;varying vec2 vShine;uniform float uDark;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vEyeT=vec3(0.);vShine=vec2(0.);
#ifndef USE_INSTANCING
 vEyeT=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
 {vec3 paint=color.rgb;float gloss=0.,steel=0.,hi=max(paint.r,max(paint.g,paint.b)),lo=min(paint.r,min(paint.g,paint.b));
  ${kinds}
  vShine=vec2(gloss,steel)${sharp?'*step(.1,dot(normal,normal))':'*step(.6,abs(normal.x))*step(abs(position.x),vEyeT.x*sign(position.x))'};}
#endif`)
 // the platform, from its yellow edge on: x metres in, b: one over how blurred
 const low='mix(vec3(.03),mix(vec3(.62,.40,.04),vec3(.36,.355,.34),clamp((x-.45)*b+.5,0.,1.)),clamp(x*b+.5,0.,1.))*uAmb'
 shader.fragmentShader='varying vec3 vEyeT;varying vec2 vShine;uniform vec3 uSkyT;\n'+(sharp?MIRROR:'')+shader.fragmentShader.replace('#include <opaque_fragment>',(sharp?`
 if(vShine.x+vShine.y>0.){
  vec3 v=normalize(vEyeT-${pos}),n=${norm};float c=dot(n,v);if(c<0.){n=-n;c=-c;}
  float slant=1.-c;
  if(slant>.15){
   vec3 r=2.*c*n-v,seen;slant*=slant*slant;
   float open=clamp(dot(uSkyT,vec3(3.,5.,2.))-.2,0.,1.),soft=.012+.09*vShine.y;
   if(r.y<0.){
    float t=(${n(floor)}-${pos}.y)/min(r.y,-.004),x=(${pos}.x+r.x*t)*sign(vEyeT.x)-${n(from)},b=1./(soft*(.4+min(t,12.)));
    seen=${low};
   }else{   // a lamp band over a dark ceiling, or roofs and trees against the sky
    float t=(4.2-${pos}.y)/max(r.y,.004),x=((${pos}.x+r.x*t)*sign(vEyeT.x)-2.4)/(.1+soft*min(t,30.));
    seen=vec3(.13)+vec3(1.3,1.26,1.17)/((1.+x*x*x*x)*(1.+t*.05));
    if(open>0.){
     float a=r.x/(abs(r.x)+abs(r.z)+.001),roofs=.06+.04*sin(a*19.)+.025*step(.3,sin(a*47.));
     vec3 far=skyAt(vec3(r.x,max(r.y,.04),r.z),uSkyT);
     seen=mix(seen,far*clamp((r.y-roofs)/soft+.5,.3,1.),open);
    }
   }
   outgoingLight=mix(outgoingLight,seen,min((vShine.x*.8+vShine.y*.55)*slant,.8));
  }}
`:`
 {vec3 e=vEyeT-${pos};   // on an upright side what is mirrored at a height is the same all along the train
  float in0=abs(${pos}.x),out0=abs(vEyeT.x)-in0,slant=1.-out0*inversesqrt(dot(e,e)),x=in0+out0*(${pos}.y-${n(floor)})/max(e.y,.05)-${n(from)},b=3.;
  vec3 seen=mix(mix(vec3(.2),uSkyT*.8,min(uSkyT.g*5.,1.)),${low},clamp(e.y*5.+.5,0.,1.));
  outgoingLight=mix(outgoingLight,seen,(vShine.x*.55+vShine.y*.38)*slant*slant*slant);}
`)+'#include <opaque_fragment>')
}
/** Puts the faces of a car's meshes in order from the outside in, so that the hidden ones behind them are never coloured. */
export function outsideFirst(root){
 root.traverse(m=>{
  const g=m.geometry,i=g?.index,p=g?.attributes.position
  if(!i||i.count<13||g.userData.sorted||g.groups.length)return
  g.userData.sorted=true;g.computeBoundingBox()
  const {min,max}=g.boundingBox,wide=Math.max(-min.x,max.x),long=(max.z-min.z)/2,mz=(max.z+min.z)/2,faces=[]
  for(let k=0;k<i.count;k+=3){
   const a=[i.getX(k),i.getX(k+1),i.getX(k+2)],mid=f=>Math.abs(f(a[0])+f(a[1])+f(a[2]))/3
   faces.push([Math.max(mid(v=>p.getX(v))/wide,mid(v=>p.getZ(v)-mz)/long,mid(v=>p.getY(v))/max.y),a])
  }
  faces.sort((a,b)=>b[0]-a[0]).forEach(([,a],k)=>a.forEach((v,j)=>i.setX(k*3+j,v)))
 })
}
