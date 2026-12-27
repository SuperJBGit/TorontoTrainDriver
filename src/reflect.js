import {Color,DataTexture,UnsignedByteType,RGBAFormat,RepeatWrapping,LinearFilter} from 'three'

// One horizontal turn in 256 bins. RG and BA are two successive samples,
// packed together so a reflection needs just one bilinear texture lookup.
const N=256,TAU=2*Math.PI
const bytes=new Uint8Array(N*4),profile=new DataTexture(bytes,N,1,RGBAFormat,UnsignedByteType)
profile.wrapS=RepeatWrapping
profile.magFilter=profile.minFilter=LinearFilter
profile.generateMipmaps=false
profile.needsUpdate=true
const uniforms={
 ttdDay:{value:0},ttdMode:{value:0},ttdAir:{value:0},ttdHorizon:{value:new Color()},ttdZenith:{value:new Color()},
 ttdProfile:{value:profile},ttdMix:{value:1}
}
const active=typeof location==='undefined'||new URLSearchParams(location.search).get('reflect')!=='0'
let source=null,anchorX=Infinity,anchorZ=Infinity,work=null

function add(x,z,roof,radius){
 const d=Math.hypot(x,z)
 if(d<Math.max(36,radius*1.25)||d>2200||roof<4)return
 const center=Math.atan2(z,x)*N/TAU
 const span=Math.max(.5,Math.asin(Math.min(.99,radius/d))*N/TAU)
 const top=Math.round(Math.min(1,roof/Math.hypot(d,roof))*255)
 const strength=Math.round(220-140*d/2200)
 for(let j=Math.floor(center-span);j<=Math.floor(center+span);j++){
  const k=4*(j&(N-1))+2
  if(top>bytes[k]){bytes[k]=top;bytes[k+1]=strength}
 }
}
function sample(pos,towers){
 const {x,z}=pos,dist=Math.hypot(x-anchorX,z-anchorZ)
 if(towers!==source||dist>480){
  source=towers;work=null;anchorX=anchorZ=Infinity
  bytes.fill(0);profile.needsUpdate=true
 }
 if(!towers)return
 if(!work&&Math.hypot(x-anchorX,z-anchorZ)>100){
  work={x,z,y:pos.y,i:0,tx:Math.floor(x/500),tz:Math.floor(-z/500),rows:[],n:0}
  for(let k=0;k<bytes.length;k+=4){
   bytes[k]=bytes[k+2];bytes[k+1]=bytes[k+3];bytes[k+2]=bytes[k+3]=0
  }
  anchorX=x;anchorZ=z;uniforms.ttdMix.value=0
  profile.needsUpdate=true
 }
 if(!work){
  uniforms.ttdMix.value=Math.min(1,uniforms.ttdMix.value+.045)
  return
 }
 const w=work
 // Bound both empty-cell lookups and record decoding in dense neighbourhoods.
 for(let steps=0;steps<96;steps++){
  if(w.n>=w.rows.length){
   if(w.i===121){work=null;profile.needsUpdate=true;break}
   w.e=w.tx+w.i%11-5;w.north=w.tz+Math.floor(w.i/11)-5;w.i++
   w.rows=towers.get(w.e+','+w.north)||[];w.n=0
   continue
  }
  const b=w.rows[w.n++],ring=b[3]
  let l=Infinity,r=-Infinity,a=Infinity,h=-Infinity
  for(let j=0;j<ring.length;j+=2){
   l=Math.min(l,ring[j]);r=Math.max(r,ring[j]);a=Math.min(a,ring[j+1]);h=Math.max(h,ring[j+1])
  }
  add(w.e*500+(l+r)*.05-w.x,-w.north*500-(a+h)*.05-w.z,(b[0]+b[1])*.1-w.y,Math.max(4,Math.hypot(r-l,h-a)*.04))
 }
}
export function setSky(mode,air,horizon,zenith,position,towers,day=false){
 const u=uniforms
 u.ttdDay.value=day?1:0;u.ttdMode.value=active?mode:0;u.ttdAir.value=air
 if(!active||mode<1)return
 u.ttdHorizon.value.copy(horizon);u.ttdZenith.value.copy(zenith)
 if(mode===2&&air>0){
  if(towers&&position)sample(position,towers)
  else if(source){source=work=null;bytes.fill(0);profile.needsUpdate=true}
 }
}
export function restoreSky(){
 const u=uniforms,mode=u.ttdMode.value,air=u.ttdAir.value,h=u.ttdHorizon.value.clone(),z=u.ttdZenith.value.clone()
 const prev={source,anchorX,anchorZ,work,bytes:bytes.slice(),mix:u.ttdMix.value}
 work=source=null;anchorX=anchorZ=Infinity
 bytes.fill(0);profile.needsUpdate=true
 return ()=>{
  source=prev.source;anchorX=prev.anchorX;anchorZ=prev.anchorZ;work=prev.work
  bytes.set(prev.bytes);profile.needsUpdate=true;u.ttdMix.value=prev.mix
  u.ttdMode.value=mode;u.ttdAir.value=air;u.ttdHorizon.value.copy(h);u.ttdZenith.value.copy(z)
 }
}
export function bindSky(shader){
 Object.assign(shader.uniforms,uniforms)
 return `
uniform float ttdMode,ttdAir,ttdMix,ttdDay;
uniform vec3 ttdZenith,ttdHorizon;
uniform sampler2D ttdProfile;
vec3 ttdSky(vec3 v){
 float el=clamp(v.y,0.,1.);
 // Most panes face the bright horizon. Diffuse light from adjacent
 // streets keeps downward rays neutral, even below the roof line.
 float lum=dot(ttdHorizon,vec3(.2126,.7152,.0722));
 vec3 pavement=mix(ttdHorizon,vec3(lum)*vec3(1.03,1.,.95),.65);
 vec3 c=mix(ttdHorizon*mix(1.15,1.,ttdDay),ttdZenith,mix(.62,1.,ttdDay)*sqrt(el));
 if(ttdMode>1.5 && abs(v.y)<.99){
  float az=atan(v.z,v.x)*.159154943;
  vec4 row=textureLod(ttdProfile,vec2(az,.5),0.);
  vec2 height=mix(row.rg,row.ba,ttdMix);
  float tower=(1.-smoothstep(height.x-.018,height.x+.018,el))*height.y;
  c=mix(c,mix(mix(pavement,ttdHorizon,.55)*.59,ttdHorizon*vec3(.24,.28,.34),ttdDay),tower);
 }
 vec3 ground=mix(pavement*.86,ttdHorizon*vec3(.21,.20,.19),.5*ttdDay);
 return mix(ground,c,smoothstep(-.24,.01,v.y));
}
`
}
