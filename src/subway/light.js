// Light on what is drawn unlit (trains, riders, the cab, Lines 1 and 2's track and ground), and how far the trains' windows glow.
// One and nothing, except outdoors in the evening, at night or in bad weather: see weather.js.
import {Color,DataTexture,LinearFilter,LinearMipMapLinearFilter,Matrix4,RedFormat,RepeatWrapping,Vector3} from 'three'
export const amb=new Color(1,1,1),dark={value:0},snow={value:0}
/** The headlight for unlit materials: where it is, where it points, how strong. */
export const head={at:{value:new Vector3()},to:{value:new Vector3(0,0,1)},on:{value:0}}

/** The sun for unlit materials: its light with the shadow map, toward it, and how much of it there is (0: none, and no shadows). */
export const sun={from:null,to:{value:new Vector3(0,1,0)},on:{value:0},map:{get value(){return sun.from?.shadow.map?.depthTexture??null}},place:{get value(){return sun.from?.shadow.matrix??still}}}
const still=new Matrix4()
// In shade or turned from the sun: about half the painted colour. Level ground in the sun keeps it, a face square to a low sun gets more
const SUN=`uniform highp sampler2DShadow uSunMap;uniform mat4 uSunAt;uniform vec3 uSunTo;uniform float uSun;
float sunOn(vec3 p,vec3 eye){vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,eye-p)<0.)n=-n;float f=dot(n,uSunTo);if(f<=0.)return .54;
 vec3 c=(uSunAt*vec4(p+n*.3,1.)).xyz,r=vec3(1./vec2(textureSize(uSunMap,0)),0.);float s=1.;c.z-=.0006;
 if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)s=.25*(texture(uSunMap,c+r*vec3(.35,.85,0.))+texture(uSunMap,c+r*vec3(-.85,.35,0.))+texture(uSunMap,c+r*vec3(-.35,-.85,0.))+texture(uSunMap,c+r*vec3(.85,-.35,0.)));
 {vec2 e=abs(c.xy*2.-1.);s=mix(s,1.,smoothstep(.72,.97,max(e.x,e.y)));}   // as in materials.js: no hard edge where the shadows end
 return .54+.5*s*min(1.4,f/max(uSunTo.y,.1));}
`

/** The inside of a driver's cab, built round the eye at 0: less light in the corners and under the desk, a fine unevenness, and on a dry day
 *  the sun through the windshield, unless a bridge or a roof is in the way. inside: the sun's direction as seen from the cab. */
export const inside={value:new Vector3(0,1,0)}
export function cabLight(mat){
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uSunMap:sun.map,uSunAt:sun.place,uSun:sun.on,uIn:inside})
  // Worked out at the corners, as the cab fills half the picture: where the ray toward the sun crosses the windshield, and how squarely
  // it falls. Two looks at the shadow map, left and right in the windshield, stand for all of it.
  shader.vertexShader=`varying vec2 vPane;varying vec4 vLit;varying vec3 vA,vB;uniform mat4 uSunAt;uniform vec3 uIn;uniform float uSun;
`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vPane=vec2(9.);vLit=vec4(position.xy,0.,.02);vA=(uSunAt*modelMatrix*vec4(-.5,.5,-1.,1.)).xyz-vec3(0.,0.,.0006);vB=(uSunAt*modelMatrix*vec4(.5,.5,-1.,1.)).xyz-vec3(0.,0.,.0006);
if(uSun>0.&&uIn.z<-.02){float t=(-.96-position.z)/uIn.z,f=dot(normal,uIn);vPane=position.xy+uIn.xy*t-vec2(0.,.037);
 if(f>0.&&t>-.06){vLit.z=f*uSun;vLit.w=.01+.03*max(t,0.);}}`)
  shader.fragmentShader='varying vec2 vPane;varying vec4 vLit;varying vec3 vA,vB;uniform highp sampler2DShadow uSunMap;uniform float uSun;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
  {vec4 e=clamp(vec4((1.1-abs(vLit.x))*3.3,(vLit.y+.72)*4.5,(.62-vLit.y)*6.,1.),0.,1.);
  vec2 w=clamp((vec2(.93,.452)-abs(vPane))/vLit.w+.5,0.,1.);float s=w.x*w.y*vLit.z;
  if(s>0.)s*=.5*(texture(uSunMap,vA)+texture(uSunMap,vB));
  diffuseColor.rgb*=(.72+.28*e.x)*(.55+.45*e.y)*(.8+.2*e.z)*(1.-.24*uSun+1.7*s);diffuseColor.rgb+=.025*s;}`)
 }
 mat.customProgramCacheKey=()=>'cablight'
 return mat
}
/** Gives each corner of a cab part the direction its face looks, always toward the eye at 0, and puts the nearest faces first. */
export function facing(g){
 g.computeVertexNormals()
 const p=g.attributes.position,n=g.attributes.normal
 for(let i=0;i<p.count;i++)if(n.getX(i)*p.getX(i)+n.getY(i)*p.getY(i)+n.getZ(i)*p.getZ(i)>0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
 // nearest first: what stands behind a nearer part is then never worked out
 const x=g.index.array,far=[]
 for(let i=0;i<x.length;i+=3){let d=0;for(let k=0;k<3;k++)d+=Math.hypot(p.getX(x[i+k]),p.getY(x[i+k]),p.getZ(x[i+k]));far.push([d,x[i],x[i+1],x[i+2]])}
 far.sort((a,b)=>a[0]-b[0]).forEach((f,i)=>{x[i*3]=f[1];x[i*3+1]=f[2];x[i*3+2]=f[3]})
 return g
}

/** What the lamps of a tunnel add at a point, as a colour to multiply with. quality 2: the light also depends on how the surface faces
 *  each lamp, and it shines a little. d: metres across to the two rows of lamps, h: up to them, z: the place along the line, every: from
 *  lamp to lamp, len: half a lamp's length, warm: are some of them amber, n: which way the surface faces, v: from it to the eye */
export const lampLight=quality=>`vec3 lampLight(vec2 d,float h,float z,float every,float len,bool warm,vec3 n,vec3 v){
 float k=floor(z/every+.5),dz=k*every-z;dz-=clamp(dz,-len,len);
 vec3 tint=warm&&mod(k*7.,5.)<1.5?vec3(1.22,.95,.6):vec3(.97,1.,1.);
 vec3 a=vec3(d.x,h,dz),b=vec3(d.y,h,dz);float p=dot(a,a),q=dot(b,b);
 ${quality>1?`vec2 s=inversesqrt(vec2(p,q)+.01),f=(.25+vec2(max(0.,dot(n,a)),max(0.,dot(n,b)))*s)/(.35+vec2(p,q)*.42);
 vec2 g=vec2(max(0.,dot(n,normalize(a*s.x+v))),max(0.,dot(n,normalize(b*s.y+v))));g*=g;g*=g;g*=g;g*=g;
 return tint*(f.x+f.y+dot(g*g,1./(1.+vec2(p,q)*.12))*1.6);`:'return tint/(.35+min(p,q)*.42);'}
}
`
/** a soft round glow, for the lamps on High */
export function halo(){
 const n=64,d=new Uint8Array(n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.min(1,Math.hypot(x-31.5,y-31.5)/31.5);d[y*n+x]=255*(1-r)**3}
 const t=new DataTexture(d,n,n,RedFormat);t.magFilter=t.minFilter=LinearFilter;t.needsUpdate=true;return t
}

// Gravel: a corner whose red is 2 more than its colour lies in it. Stones of 3 to 6 cm, light and dark, which melt into one tone far off.
export const stones=(()=>{
 const d=new Uint8Array(256*256);let n=97
 for(let i=0;i<d.length;i++){n=(n*16807)%2147483647;d[i]=n%256}
 const t=new DataTexture(d,256,256,RedFormat);t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true
 t.minFilter=LinearMipMapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t
})()
/** how much detail the grass has: 0 plain, 1 patches and tufts, 2 also blades and dry stalks. Set by world.js from the graphics level */
export const grass={value:0}
// Grass: a corner whose green is 2 more than its colour. The same noise at three sizes: patches of metres, tufts of 20 cm, blades of 3 cm.
const PEBBLES=`#include <color_fragment>
 if(diffuseColor.g>1.5){diffuseColor.g-=2.;
  diffuseColor.rgb*=1.+(texture2D(uStones,vOut.xz*.000183+.41).r-.5)*vec3(.31,.22,.13);
  if(uGrass>0.){vec2 g=vOut.xz;
   float p=texture2D(uStones,g*.0031).r-.5,t=texture2D(uStones,g.yx*.021+.3).r-.5,q=texture2D(uStones,g*.0009+.6).r-.5;
   float k=1.+p*.42+t*.55;
   if(uGrass>1.){float b=texture2D(uStones,vec2(g.x*.8+g.y*.6,(g.y*.8-g.x*.6)*.6)*.12).r-.5;k+=b*.6;}
   diffuseColor.rgb*=k*mix(vec3(1.),vec3(1.32,1.08,.78),clamp(q*1.6+t*.7,0.,1.));}}
 if(diffuseColor.r>1.5){diffuseColor.r-=2.;vec2 g=vOut.xz;
  float mineral=texture2D(uStones,g*.000183+.41).r-.5;
  diffuseColor.rgb*=1.+mineral*vec3(.32,.23,.15);
  float a=texture2D(uStones,g*.13).r-.5,b=texture2D(uStones,g.yx*.071+.3).r-.5;
  if(uGrass>.5)b=mix(b,texture2D(uStones,mat2(.8,.6,-.6,.8)*g*.095+.34).r,.46)-.23;
  diffuseColor.rgb*=1.+a*.75+b*.7;diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,1.,.9),clamp(b*2.,-1.,1.));}`
// Slow variation with height, narrow streaks across a vertical face.
// World coordinates keep the marks continuous across chunk and panel edges.
const RUNOFF=`
 if(diffuseColor.b>1.5){
  diffuseColor.b-=2.;
  vec2 bank=vOut.xz*.018;
  float streak=smoothstep(.54,.89,texture2D(uStones,bank).r);
  float damp=texture2D(uStones,bank*.31+vOut.y*.00075).r;
  diffuseColor.rgb*=1.-streak*(.045+.145*damp);
 }`
/** Gives an unlit material, on meshes left where they are built, the light outdoors, the headlight and, unless
 *  clear, the snow: 'sky' takes it from the vertices (1 in the open, below 0 where a station's own lamps light it, see lineScene.js), else it lies everywhere. */
export function outdoors(mat,key,clear=false){
 const before=mat.onBeforeCompile
 mat.onBeforeCompile=(shader,renderer)=>{
  before?.call(mat,shader,renderer)
  Object.assign(shader.uniforms,{uAmb:{value:amb},uSnow:clear===true?{value:0}:snow,uHeadAt:head.at,uHeadTo:head.to,uHead:head.on,uStones:{value:stones},uGrass:grass})
  const sky=clear==='sky',sunny=clear!==true
  const surface=key==='land'||key==='gallery'?PEBBLES+RUNOFF:PEBBLES
  if(sunny)Object.assign(shader.uniforms,{uSunMap:sun.map,uSunAt:sun.place,uSunTo:sun.to,uSun:sun.on})
  shader.vertexShader='varying vec3 vOut;varying float vSky;\n'+(sky?'attribute float sky;\n':'')+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvOut=(instanceMatrix*vec4(position,1.)).xyz;\n#else\nvOut=position;\n#endif\nvSky='+(sky?'sky':'1.')+';')
  // after everything else that colours it, right before the fog
  shader.fragmentShader='varying vec3 vOut;varying float vSky;uniform vec3 uAmb,uHeadAt,uHeadTo;uniform float uSnow,uHead,uGrass;uniform sampler2D uStones;\n'+(sunny?SUN:'')+shader.fragmentShader.replace('#include <color_fragment>',surface).replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
   if(uSnow>0.){vec3 up=normalize(cross(dFdx(vOut),dFdy(vOut)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.79,.84),uSnow*max(vSky,0.)*.72*smoothstep(.6,.92,up.y));}
   vec3 lit=mix(uAmb,max(uAmb,vec3(.93,.92,.88)),clamp(-vSky,0.,1.));
   if(uHead>0.){vec3 h=vOut-uHeadAt;float far=length(h);lit+=vec3(1.,.93,.78)*uHead*smoothstep(.94,.995,dot(h/far,uHeadTo))*exp(-far*.009)*min(1.,far*.12);}
   diffuseColor.rgb*=min(lit,vec3(1.1));${sunny?'if(uSun>0.&&vSky>0.)diffuseColor.rgb*=mix(1.,sunOn(vOut,cameraPosition),uSun*min(vSky,1.));':''}`)
 }
 mat.customProgramCacheKey=()=>'outdoors-'+key
 return mat
}
