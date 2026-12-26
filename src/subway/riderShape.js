// Upright in metres, +Z forward. Rings share a centre line so the moving
// arms and legs can use the original shoulder and hip pivots.
import * as T from 'three'
import {MB} from '../util.js'
const CLOTH=0,SKIN=1,HAIR=2,FIXED=3,TRIM=4,SLEEVE=5,HEM=6,HAT=7
export function riderShape(part){
 const m=new MB(),tags=[]
 function face(a,b,c,d,tag,k=1){
  const i=m.c.length
  m.quad(a,b,c,d,[1,1,1])
  const nx=m.n[i],ny=m.n[i+1],nz=m.n[i+2]
  const light=k*(.70+.19*ny+.08*nz-.075*nx)
  for(let j=i;j<i+12;j++)m.c[j]=light
  tags.push(tag,tag,tag,tag)
 }
 function ring(y,w,d,z=0,n=8){
  return Array.from({length:n},(_,i)=>{
   const a=(i+.5)*2*Math.PI/n
   return [w*Math.sin(a),y,z+d*Math.cos(a)]
  })
 }
 function join(a,b,tag,k){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face(a[i],a[j],b[j],b[i],tag,k)
  }
 }
 function cap(a,tag,k){
  for(let i=1;i<a.length-1;i+=2)face(a[0],a[i],a[i+1],a[i+2],tag,k)
 }
 function strip(x,y,z,r,t,h,tag,k){
  face([x-r,y,z],[x+r,y,z],[x+r,t,h],[x-r,t,h],tag,k)
 }
 if(part==='leg'){
  const ankle=ring(-.745,.082,.089,0,6),knee=ring(-.385,.098,.103,.02,6)
  join(ankle,knee,CLOTH,.78)
  join(knee,ring(.005,.104,.106,0,6),CLOTH)
  const sole=ring(-.845,.085,.153,.046,6),welt=ring(-.809,.086,.155,.046,6)
  const upper=ring(-.731,.082,.108,.018,6)
  join(sole,welt,FIXED,.075);join(welt,upper,FIXED,.032);cap(upper,FIXED,.05)
 }else if(part==='arm'){
  const hand=ring(-.627,.04,.042,.084,6),wrist=ring(-.514,.049,.052,.061,6)
  const elbow=ring(-.298,.058,.071,.002,6),short=ring(-.22,.062,.075,.002,6)
  const shoulder=ring(-.034,.065,.09,0,6),top=ring(.029,.031,.061,0,6)
  for(const v of top)v[1]-=.014*Math.abs(v[0])/.038
  join(hand,wrist,SKIN,.9);cap(hand.reverse(),SKIN,.6)
  join(wrist,elbow,SLEEVE,.91);join(elbow,short,SLEEVE)
  join(short,shoulder,CLOTH);join(shoulder,top,CLOTH);cap(top,CLOTH)
 }else if(part==='far'){
  const waist=ring(.78,.234,.156,0,6),shoulder=ring(1.4,.28,.15,0,6)
  const neck=ring(1.49,.12,.1,0,6),brow=ring(1.69,.118,.125,.01,6)
  join(waist,shoulder,CLOTH);join(shoulder,neck,CLOTH)
  join(neck,brow,SKIN);const top=ring(1.78,.087,.094,0,6)
  join(brow,top,HAIR);cap(top,HAIR)
 }else{
  const hem=ring(.76,.231,.17),waist=ring(1.02,.174,.136)
  const chest=ring(1.32,.192,.157),shoulder=ring(1.391,.207,.132)
  const collar=ring(1.45,.136,.115),neck=ring(1.508,.103,.095)
  join(hem,waist,HEM,.82);join(waist,chest,CLOTH)
  join(chest,shoulder,CLOTH);join(shoulder,collar,CLOTH)
  join(collar,neck,TRIM);cap(neck,TRIM)
  strip(0,1.02,.128,.009,1.32,.148,FIXED,.055)
  strip(0,1.32,.148,.009,1.391,.125,FIXED,.055)
  strip(0,1.391,.125,.009,1.45,.111,FIXED,.055)
  strip(0,1.35,.143,.015,1.386,.132,FIXED,.52)
  // Jaw, cheeks and temples. The hairline sits lower behind the ears.
  const chin=ring(1.534,.07,.077,.035),cheek=ring(1.62,.108,.114,.016)
  const brow=ring(1.692,.108,.117,.009),fringe=ring(1.705,.124,.134,.009)
  const crown=ring(1.749,.11,.116),top=ring(1.785,.052,.062)
  join(ring(1.477,.077,.068),chin,SKIN,.7)
  join(chin,cheek,SKIN);join(cheek,brow,SKIN);cap(brow,SKIN)
  for(const p of fringe){
   const back=Math.min(1,Math.max(0,(.114-p[2])*5.5))
   p[1]-=.134*back
   p[2]-=.021*back
  }
  const rim=ring(1.709,.129,.141,.005)
  join(fringe,rim,HAIR);join(rim,crown,HAT);join(crown,top,HAT);cap(top,HAT)
  for(const x of [-.031,.031]){
   strip(x,1.643,.123,.009,1.654,.122,FIXED,.026)
   strip(x,1.665,.122,.016,1.672,.121,HAIR,.7)
  }
  strip(0,1.599,.126,.012,1.646,.122,SKIN,.77)
  strip(0,1.576,.109,.019,1.581,.111,SKIN,.38)
 }
 const g=m.geo()
 g.setAttribute('region',new T.Uint8BufferAttribute(tags,1))
 return g
}

// The head shares its draw call with the coat. Skin, haircut and layers
// follow a stable per-person sample, even when switching to the far model.
export function outfitMaterial(ambient){
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 mat.color=ambient
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute float region; attribute vec4 outfit;\n'+sh.vertexShader
   .replace('#include <color_vertex>',`#include <color_vertex>
    float id=fract(outfit.w);
    float cut=fract(id*11.31);
    float dye=fract(id*27.71);
    bool cold=outfit.w>=2.||id<.19;
    bool summer=outfit.w<1.&&id>.63;
    vec3 hair=dye<.38?vec3(.022,.016,.015):dye<.7?vec3(.097,.046,.023):
              dye<.88?vec3(.38,.22,.09):vec3(.36,.34,.315);
    vec3 accent=cut<.32?vec3(.5,.13,.07):cut<.65?vec3(.13,.28,.35):vec3(.47,.43,.34);
    if(region==1.||(region==5.&&summer))vColor.rgb=color.rgb*outfit.rgb;
    else if(region==2.||region==7.)vColor.rgb=color.rgb*(cold && region==7. ? accent : hair);
    else if(region==3.)vColor.rgb=color.rgb;
    else if(region==4.&&cold)vColor.rgb=color.rgb*accent;
   `)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    if(region==2.||region==7.){
     if(position.y>1.72)transformed.y+=cold ? .044 : .024*cut;
     if(position.z<.015&&position.y<1.67&&cut>.64)transformed.y-=.15;
    }
    if(region==6.&&position.y<.8&&cold){
     transformed.y-=.08;
     transformed.xz*=1.09;
    }
   `)
 }
 return mat
}
