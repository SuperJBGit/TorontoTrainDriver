import{shedVertex,shedFragment}from'./shed_material.js';
import * as THREE from 'three';import{canvasTex,rnd}from'./util.js';
import {MIRROR} from './mirror.js';
import {bindSky} from './reflect.js';
export const U={rich:{value:1}/* graphics level, 0 to 2: what glass, wet paving and paint show */,fine:{value:1.6}/* how early buildings lose their fine detail: more on lower graphics settings */,snow:{value:0},wet:{value:0},night:{value:0},sky:{value:new THREE.Color(0x9db8cf)},bounce:{value:new THREE.Color(0,0,0)}/* light the ground throws back at a wall, beyond what the hemisphere light has: wallBounce */};
// Haze takes the sun's colour where one looks toward it. Fog is mixed in after tone mapping, in screen colours
THREE.ShaderChunk.fog_fragment=THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(',`vec3 hazeC=fogColor;
#if (defined(LAMBERT)||defined(STANDARD))&&NUM_DIR_LIGHTS>0
  {vec3 l=directionalLights[0].color;float m=max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.);hazeC+=l/max(max(l.r,l.g),max(l.b,2.))*(pow(m,14.)*.2+pow(m,3.)*.07);}
#endif
  gl_FragColor.rgb = mix(`).replace('fogColor, fogFactor','hazeC, fogFactor');
// Sun shadows: four fixed places round the point, each blended by the graphics card, where three.js works out five from sines and cosines;
// and no look at all for faces turned away from the light, which are dark either way
{const C=THREE.ShaderChunk,k='shadowmap_pars_fragment',i=C[k].indexOf('float phi = interleavedGradientNoise'),j=C[k].indexOf(') * 0.2;',i),near=(x,y)=>`texture(shadowMap,vec3(shadowCoord.xy+vec2(${x},${y})*radius,shadowCoord.z))`;
 if(i>0&&j>i)C[k]=C[k].slice(0,i)+`shadow=.25*(${near('.35','.85')}+${near('-.85','.35')}+${near('-.35','-.85')}+${near('.85','-.35')});`+C[k].slice(j+8);
 C.lights_fragment_begin=C.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap','( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap')}
// Trains and rails mirror the sky above and the ground below: the two colours of the sky light, no picture of the surroundings
// The sun's shadows are drawn on a square round the train that moves along in steps: towards its edge they fade, or a wall's shadow jumps ahead
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll('bool frustumTest = inFrustum && shadowCoord.z <= 1.0;',m=>m+'\n{vec2 e=abs(shadowCoord.xy*2.-1.);shadowIntensity*=1.-smoothstep(.72,.97,max(e.x,e.y));}');
THREE.ShaderChunk.lights_fragment_maps+=`
#if defined(STANDARD)&&defined(RE_IndirectSpecular)&&NUM_HEMI_LIGHTS>0&&!defined(USE_ENVMAP)
  {float up=dot(reflect(-geometryViewDir,geometryNormal),hemisphereLights[0].direction),w=.06+.6*material.roughness;
  radiance+=mix(hemisphereLights[0].groundColor*.3,hemisphereLights[0].skyColor*(.42+.3*smoothstep(.5,0.,up)),smoothstep(-w,w,up));}
#endif
`;
const noise=canvasTex(256,256,(g,w,h)=>{const d=g.createImageData(w,h),r=rnd(5);for(let i=0;i<w*h;i++){const v=150+r()*105;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);
  const r2=rnd(9);for(let i=0;i<700;i++){g.fillStyle=`rgba(${r2()<.5?60:255},${r2()<.5?70:255},60,.05)`;g.beginPath();g.arc(r2()*w,r2()*h,3+r2()*16,0,7);g.fill()}},{repeat:true});
noise.colorSpace=THREE.NoColorSpace;const plainNoise=noise.clone();plainNoise.anisotropy=1;   // the dearer filter shows nowhere in it, and costs a laptop several pictures a second
/** Gives a plain coloured material, on meshes left where they are built, the same uneven surface as groundMat: grass fully, stone and
 *  asphalt less, as bright as before on average. Give it before outdoors() */
export function grain(mat,level=U.rich){
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey;
  mat.onBeforeCompile=(s,r)=>{before?.call(mat,s,r);s.uniforms.uGrain={value:plainNoise};s.uniforms.uGrainLevel=level;s.vertexShader='varying vec3 vGrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGrain=position;');
    s.fragmentShader='varying vec3 vGrain;uniform sampler2D uGrain;uniform float uGrainLevel;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 up=normalize(cross(dFdx(vGrain),dFdy(vGrain)));vec2 q=abs(up.y)>.5?vGrain.xz:vec2(vGrain.x+vGrain.z,vGrain.y);vec3 c=diffuseColor.rgb;
// Subway pavement encodes position across its two lanes in blue.
float lane=-c.b-2.,px=fwidth(lane);
if(c.b< -1.){c.b=c.g<.08?.07387:.10115;diffuseColor.b=c.b;}
float drift=texture2D(uGrain,q*.000183+.41).r-.79;
float n=texture2D(uGrain,q*.35).r*.45+texture2D(uGrain,q*.043).r*.55;
if(uGrainLevel>.5){
 vec2 uv=mat2(.8,.6,-.6,.8)*q;
 float patchy=texture2D(uGrain,uv*.0027+.29).r-.79;
 n=mix(n,texture2D(uGrain,uv*.067+.47).r,.34)+.32*patchy;
 if(lane>=0.){float tyre=abs(abs(fract(lane)-.5)-.226);
  n-=.19*(1.-smoothstep(.035,.081,tyre))*(1.-smoothstep(.045,.2,px));
  n-=.20*smoothstep(.103,.19,patchy);}
}
diffuseColor.rgb*=1.+drift*vec3(.91,.75,.55);
float green=smoothstep(1.02,1.2,c.g/max(c.r,.001))*smoothstep(1.2,1.6,c.g/max(c.b,.001));diffuseColor.rgb*=mix(1.,.38+n*.78,.45+.55*green);}`)};
  mat.customProgramCacheKey=()=>'grain-'+key.call(mat);return mat}
export function groundMat(map){const m=new THREE.MeshLambertMaterial({map});m.onBeforeCompile=s=>{s.uniforms.nz={value:plainNoise};s.uniforms.uSn=U.snow;s.uniforms.uW=U.wet;s.uniforms.uR=U.rich;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW,vLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position.xz;vW=position.xz+modelMatrix[3].xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW,vLocal;uniform sampler2D nz;uniform float uSn,uW,uR;').replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
// the ground picture enlarged with a smooth cubic (four reads): plain enlarging leaves a step at every pixel along a road's edge
vec4 smoothMap(vec2 uv,vec2 n){vec2 p=uv*n-.5,f=fract(p),f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,a=w0+w1,b=1.-a,A=(p-f-.5+w1/a)/n,B=(p-f+1.5+w3/b)/n;
 vec4 c=a.y*(a.x*textureLod(map,A,0.)+b.x*textureLod(map,vec2(B.x,A.y),0.))+b.y*(a.x*textureLod(map,vec2(A.x,B.y),0.)+b.x*textureLod(map,B,0.));
 // that softens an edge too: between asphalt and pale concrete, where both are grey, the step is made quicker again
 float grey=smoothstep(1.4,1.2,c.g/max(c.b,.001)),t=clamp((c.g-.19)/.27,0.,1.),h=.19+.27*smoothstep(.12,.88,t);c.rgb*=mix(1.,h/max(c.g,.01),grey*step(.19,c.g)*step(c.g,.46));return c;}`).replace('#include <map_fragment>',`
{vec2 n=vec2(textureSize(map,0)),dx=dFdx(vMapUv),dy=dFdy(vMapUv);float s=sqrt(max(dot(dx,dx),dot(dy,dy)))*n.x;   // picture pixels to a screen pixel, along the view. Further off the steps are too small to see
 vec4 c=vec4(0.);if(s<2.4)c=smoothMap(vMapUv,n);if(s>1.6)c=mix(c,textureGrad(map,vMapUv,dx,dy),min((s-1.6)/.8,1.));diffuseColor*=c;}
float nn=texture2D(nz,vLocal*.35).r*.45+texture2D(nz,vW*.043).r*.55;vec3 bs=diffuseColor.rgb;// open land: green, dry and bare patches of 5 to 60 m where the map's colour is earth or grass, not stone, road or water
{float g=smoothstep(1.12,1.4,bs.g/max(bs.b,.001))*smoothstep(1.6,1.1,bs.r/max(bs.g,.001)),a=texture2D(nz,vW*.00061).r,b=texture2D(nz,vW*.0023+.4).r,p=(a*.6+b*.4-.6)*2.4;
 vec3 lush=vec3(.118,.172,.052),dry=vec3(.285,.262,.128);float park=smoothstep(1.7,2.3,bs.g/max(bs.b,.001));
 diffuseColor.rgb=mix(bs,mix(lush,dry,smoothstep(.35+.25*park,.95,p)),g*(.85-.35*park));
 vec2 fw=fwidth(vW);float px=max(fw.x,fw.y),mot=texture2D(nz,vW.yx*.0047+.2,1.5).r-.79,big=texture2D(nz,vW*.000183+.41).r-.79;// lawns: worn, mown and clovery patches of 2 to 25 m
 // Carry slow tonal shifts across tile boundaries. Avoid tinting water.
 float land=1.-smoothstep(1.14,1.26,bs.b/max(bs.r,.001));
 diffuseColor.rgb*=1.+land*big*vec3(.93,.75,.58);
 diffuseColor.rgb*=1.+g*clamp(mot*2.4+big*1.3,-.26,.3)*vec3(1.2,1.,1.05);
 if(uR>.5){float reach=uR>1.5?1.8:1.,tuft=texture2D(nz,vW*vec2(1.3,1.1)*.034+.7).r-.79,blade=texture2D(nz,mat2(.8,.6,-.6,.8)*vW*.09).r-.79;// tufts and blades, gone where they would be smaller than a pixel or two
  // Reuse both grass reads for concrete and pavement. Their differently
  // oriented UVs vary the fine aggregate without an extra sampler.
  nn+=land*(.32*tuft+.23*blade+.46*mot)*(1.-g);
  diffuseColor.rgb*=1.+g*clamp(tuft*1.6*smoothstep(.3*reach,.05,px)+blade*1.5*smoothstep(.1*reach,.015,px),-.3,.3);
  if(uR>1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.34,.17),g*smoothstep(.93,1.,texture2D(nz,vW*.021+.55).r)*.5*smoothstep(.2,.03,px));}}
// rail land, one earth colour in the picture (#78736a, #6f6c62): cinders, pale gravel and weedy grass in patches of 3 to 40 m
{float q=bs.g/max(bs.b,.001),e=smoothstep(1.12,1.17,q)*smoothstep(1.42,1.3,q)*smoothstep(1.038,1.055,bs.r/max(bs.g,.001))*smoothstep(.25,.21,bs.g)*smoothstep(.09,.12,bs.g);
 vec2 fw=fwidth(vW);float px=max(fw.x,fw.y),lod=log2(max(px,1e-4)*float(textureSize(nz,0).x));
 if(e>0.){float a=textureLod(nz,vW*.0017+.31,lod-9.2).r-.79,b=textureLod(nz,vW.yx*.0083+.13,lod-6.9).r-.79,c=textureLod(nz,vW*.0031+.77,lod-8.3).r-.79,clump=0.;
  if(uR>.5)clump=(textureLod(nz,vW*vec2(.049,.041)+.37,lod-4.5).r-.79)*smoothstep(uR>1.5?.5:.28,.05,px);
  float weed=smoothstep(-.09,.15,a*1.1+b*.9+clump*.9),stone=smoothstep(.02,.18,c*1.2-b*.6+clump*.3);
  vec3 land=mix(mix(bs*vec3(.8,.78,.77),bs*vec3(1.42,1.41,1.4),stone),mix(vec3(.112,.138,.058),vec3(.225,.2,.112),smoothstep(-.12,.14,b-a*.5+clump*.6)),weed*.8);
  diffuseColor.rgb=mix(diffuseColor.rgb,land,e);}}
diffuseColor.rgb*=.38+nn*.78;
if(uSn+uW>0.){float road=smoothstep(.06,.02,abs(bs.r-bs.b))*smoothstep(.30,.16,bs.r),lake=step(bs.r*1.25,bs.b);diffuseColor.rgb*=1.-uW*.3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.82)*(.82+nn*.22),uSn*(1.-lake)*mix(.94,.22+.3*smoothstep(.62,.8,nn),road));}`)};m.customProgramCacheKey=()=>'ground';return m}
/** the inside of a driver's cab, built around x = 0 from floor lo to ceiling hi and from the windshield at z = front to z = back:
 *  corners and the space under the desk get less light, level tops shine a little toward the glass, and nothing is one flat colour */
export function cabShade(mat,{half,lo,desk,hi,front,back}){const f=x=>x.toFixed(3);mat.onBeforeCompile=s=>{s.uniforms.uGrain={value:plainNoise};s.uniforms.uS=U.sky;s.uniforms.uW=U.wet;s.uniforms.uSn=U.snow;s.uniforms.uSun={value:mat.userData.sun=new THREE.Vector3(0,1,0)};
  // the sun's shadow map, looked at in two points just ahead of and above the cab: under a bridge, a roof or a tower's shade no sun comes in
  const above=mat.userData.above={map:null,at:new THREE.Matrix4(),on:{value:0}};s.uniforms.uSkyOn=above.on;s.uniforms.uSky={get value(){return above.map}};s.uniforms.uSkyAt={value:above.at};
  s.vertexShader='varying vec3 vCab,vCabN,vA,vB;uniform mat4 uSkyAt;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvCab=position;vCabN=normal;vA=(uSkyAt*modelMatrix*vec4(-.7,${f(hi+.6)},${f(front-.6)},1.)).xyz;vB=(uSkyAt*modelMatrix*vec4(.7,${f(hi+.6)},${f(front-.6)},1.)).xyz;`);
  s.fragmentShader=`varying vec3 vCab,vCabN,vA,vB;uniform highp sampler2DShadow uSky;uniform float uSkyOn;uniform sampler2D uGrain;uniform vec3 uS,uSun;uniform float uW,uSn;
float pane(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}
// sunlight reaches what sees the sun through the windshield or a side window, with softer edges further in
float sunIn(vec3 p){float r=0.;if(uSun.z<-.02){float t=(${f(front+.1)}-p.z)/uSun.z;vec3 h=p+uSun*t;if(t>-.12){float w=.006+.012*max(t,0.);r=pane(h.x,-${f(half-.1)},${f(half-.1)},w)*pane(h.y,${f(desk+.09)},${f(desk+1.12)},w);}}
 if(abs(uSun.x)>.02){float t=(sign(uSun.x)*${f(half)}-p.x)/uSun.x;vec3 h=p+uSun*t;float w=.006+.012*max(t,0.);r=max(r,pane(h.y,${f(desk+.12)},${f(desk+1.03)},w)*max(pane(h.z,${f(front+.26)},${f(front+1.07)},w),pane(h.z,${f(front+1.19)},${f(front+1.77)},w)));}return r;}
`+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat sunny=0.;if(uW+uSn<1.){sunny=1.15*sunIn(vCab);if(sunny*uSkyOn>0.)sunny*=.5*(texture(uSky,vA-vec3(0.,0.,.0006))+texture(uSky,vB-vec3(0.,0.,.0006)));}\nreflectedLight.directDiffuse*=mix(sunny,.45,max(uW,uSn));').replace('#include <color_fragment>',`#include <color_fragment>
{vec3 p=vCab,n=abs(vCabN);float side=${f(half)}-abs(p.x),fr=p.z-(${f(front)}),bk=${f(back)}-p.z;
 float ao=mix(1.,.5+.5*smoothstep(0.,.42,side),1.-.8*n.x)*mix(1.,.55+.45*smoothstep(-.05,.5,fr),1.-.7*n.z)*(.7+.3*smoothstep(0.,.6,bk))*(.72+.28*smoothstep(0.,.5,${f(hi)}-p.y));
 ao*=mix(.3,1.,smoothstep(${f(desk-.75)},${f(desk-.02)},p.y));
 vec2 q=n.y>.6?p.xz:n.x>.6?p.zy:p.xy;float g=texture2D(uGrain,q*1.7).r;diffuseColor.rgb*=ao*(.8+.25*g)*1.12;}`)
  .replace('#include <opaque_fragment>',`{vec3 v=normalize(vViewPosition),nn=normalize(normal);float k=1.-max(dot(v,nn),0.);outgoingLight+=uS*smoothstep(.5,.9,vCabN.y)*(.012+.2*k*k*k*k)*smoothstep(${f(desk-.2)},${f(desk)},vCab.y);}
#include <opaque_fragment>`)};mat.customProgramCacheKey=()=>'cabshade';return mat}
// Let the detailed shore win depth ties without displacing either lake.
export const farMat=new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetUnits:2});
farMat.onBeforeCompile=s=>{
  s.uniforms.nz={value:plainNoise};s.uniforms.uSn=U.snow;s.uniforms.uW=U.wet;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D nz;uniform float uSn,uW;').replace('#include <color_fragment>',`#include <color_fragment>
if(vColor.b<vColor.g*1.15){
 // The wooded harbour banks have G/B above 1.7. The original horizon
 // ranges from 1.53 (grass) down to the blue of the lakes. Keep pale
 // rock flecks off the narrow woodland silhouette, including at speed.
 float field=step(vColor.g,1.7*vColor.b);
 float a=texture2D(nz,vW*.0006).r,b=texture2D(nz,vW*.00023+.3).r;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.28),smoothstep(.72,.86,a)*.6*field);
 diffuseColor.rgb*=mix(.95,.7+b*.45,field);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.65,.70)*(.8+a*.25),uSn*.85);}
else{
 // Same repeat noise, wet darkening and snow exclusion as groundMat.
 // A 500 m tile spans 175 whole repeats of the local channel.
 float nn=texture2D(nz,vW*.35).r*.45+texture2D(nz,vW*.043).r*.55;
 diffuseColor.rgb*=(.38+nn*.78)*(1.-uW*.3);
}`)
};
/** buildings: windows, shopfronts, doors and brickwork are drawn by the shader; aux=(metres along wall, counted in whole bays and 64 bays to a wall; metres up; style+seed, +20 on a wall that faces a street; wall height).
 *  px is the size of a screen pixel on the wall in metres: anything finer than a few of them fades out, so nothing shimmers in the distance */
export const buildMat=new THREE.MeshLambertMaterial({vertexColors:true});buildMat.defines={FINE:''};
/** street-level detail on or off (a different shader program), and how early it fades: q is the graphics setting */
/** GLSL. skyAt: what a surface mirrors in world direction r, bright at the horizon and dark below it. glint: the sun in it, with reflection m in view space */
export {MIRROR};
export const GLINT=(p,k)=>`
#if NUM_DIR_LIGHTS>0
{float g=pow(max(dot(m,directionalLights[0].direction),0.),${p})*${k};vec3 c=directionalLights[0].color;glare+=g*c/max(max(c.r,c.g),max(c.b,.001))*min(1.,c.r);}
#endif
`;
/** glass panes: the sky at a slant from Balanced, the sun's glint too on High. Light keeps the plain tint */
export function pane(mat,key){mat.onBeforeCompile=s=>{s.uniforms.uRich=U.rich;s.uniforms.uSky=U.sky;s.uniforms.uN=U.night;
  s.fragmentShader='uniform float uRich,uN;uniform vec3 uSky;\n'+s.fragmentShader.replace('void main() {',MIRROR+'void main() {').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(uRich>.5){vec3 v=normalize(vViewPosition),m=reflect(-v,normal),glare=vec3(0.);float f=.07+.05*uRich+.8*pow(1.-clamp(abs(dot(normal,v)),0.,1.),3.);
 if(uRich>1.5){${GLINT('350.','2.2')}}
 vec3 seen=skyAt(inverseTransformDirection(m,viewMatrix),uSky*(1.-uN*.7))*f*.8;float a=clamp(diffuseColor.a+f*.6+glare.r*.6,0.,.95);
 totalEmissiveRadiance+=(seen+glare)/a;diffuseColor.rgb*=diffuseColor.a/a;diffuseColor.a=a;}`)};mat.customProgramCacheKey=()=>key;return mat}
export function fineBuildings(q){U.rich.value=q;U.fine.value=q>1?1:1.6;if(!q===('FINE'in buildMat.defines)){if(q)buildMat.defines.FINE='';else delete buildMat.defines.FINE;buildMat.needsUpdate=true}}
buildMat.onBeforeCompile=s=>{
  const fine='FINE'in buildMat.defines;
  // Reflection is linear over each flat wall if we normalise only after interpolation.
  if(fine)s.vertexShader='varying vec3 vTowerRay;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
vTowerRay=transpose(mat3(viewMatrix))*reflect(mvPosition.xyz,normalize(transformedNormal));`);
  s.uniforms.uB=U.bounce;s.uniforms.uFine=U.fine;s.uniforms.uShedQ=U.rich;s.uniforms.uSn=U.snow;s.uniforms.uN=U.night;s.uniforms.uS=U.sky;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aux;varying vec4 vA;uniform float uShedQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aux;'+shedVertex);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=uB*(.5-.5*inverseTransformDirection(normal,viewMatrix).y)*BRDF_Lambert(diffuseColor.rgb);').replace('#include <common>',`#include <common>
${fine?'varying vec3 vTowerRay;\n'+bindSky(s)+'\n':''}varying vec4 vA;uniform float uN,uSn,uFine;uniform vec3 uS,uB;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float bx(float f,float a,float b,float w){w=max(w,.0001);return clamp((f-a)/w+.5,0.,1.)*clamp((b-f)/w+.5,0.,1.);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
vec3 gEm=vec3(0.);`).replace('#include <color_fragment>',`#include <color_fragment>
${shedFragment}{float fr=step(15.,vA.z),zz=vA.z-20.*fr,tg=step(10.,zz);zz-=10.*tg;float st=floor(zz),sd=floor(fract(zz)*256.+.5)/256.;if(st>5.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.79,.84),uSn*.92);
 vec2 cs=st<1.?vec2(3.6,2.9):st<2.?vec2(3.1,3.5):st<3.?vec2(7.,5.2):st<4.?vec2(1.6,3.3):vec2(3.8,2.95);
 float gf=(st>=1.&&st<5.&&st!=2.)?4.2:0.;{float H=vA.w-gf-.45;cs.y=H/max(1.,floor(H/cs.y+.5));}   // whole storeys
 float X=vA.x,Y=vA.y;vec2 uv=vec2(X,Y-gf),px=max(fwidth(vA.xy),vec2(.0001)),fw=px/cs;
 if(st<6.&&Y>-3.){
 vec4 w=st<1.?vec4(.30,.68,.32,.78):st<2.?vec4(.2,.8,.24,.8):st<3.?vec4(.12,.88,.62,.86):st<4.?vec4(.05,.95,.16,.97):vec4(.1,.9,.3,.86);if(st==5.){w=vec4(-9.);}
 vec2 g=uv/cs,f=fract(g),id=floor(g),d=(f-w.xz)*cs,D=(w.yw-f)*cs;float bay=mod(id.x,64.),P=max(px.x,px.y)*uFine;
 float far=clamp((max(fw.x,fw.y)-.35)*1.6,0.,1.),avg=(w.y-w.x)*(w.w-w.z);
#ifdef FINE
 float near=1.-smoothstep(.03,.1,P),mid=1.-smoothstep(.09,.3,P);
#else
 const float near=0.,mid=0.;P=1e3;   // the Light setting: the compiler drops everything that hangs on these
#endif
 float r=h2(id+floor(sd*97.)),q0=fract(sd*17.3),m=mix(bx(f.x,w.x,w.y,fw.x)*bx(f.y,w.z,w.w,fw.y),avg,far);bool low=gf>0.&&vA.w<gf+2.4;if(low||uv.y<0.||Y>vA.w-.5)m=0.;   // low: a shop with no floor above it
 vec3 wall=diffuseColor.rgb;bool brick=(st<2.||st==5.)&&wall.r>wall.b*1.45;
 // a house's sides (world.js: a gable has 200 or 400 + the height of its eaves, 200 with a window; a chimney has 99). Some have siding upstairs or in the gable
 bool gb=st==5.&&vA.w>150.;float hv=st<1.||gb?h2(vec2(floor(sd*256.+.5),7.)):1.;bool sid=gb?hv<.55:st<1.&&hv<.28&&id.y>.5;
 vec3 trim=hv<.7?vec3(.52,.51,.48):vec3(.085,.06,.045);
 if(sid){float k=fract(hv*37.);wall=k<.3?vec3(.50,.47,.40):k<.55?vec3(.55,.55,.53):k<.75?vec3(.29,.31,.32):k<.9?vec3(.36,.31,.23):vec3(.25,.31,.35);brick=false;
  wall*=1.-.3*(1.-smoothstep(.02,.05,P))*smoothstep(.7,1.,fract(Y/.12));}
 // the wall itself: brick courses, or panels with joints and a line at every floor
 if(brick){if(P<.024){float c=floor(Y/.075),b=floor(X/.225+.5*mod(c,2.)),v=h2(vec2(b,c));vec2 j=vec2(fract(X/.225+.5*mod(c,2.))*.225,fract(Y/.075)*.075);
  float mo=max(1.-smoothstep(.0,.012,j.x),1.-smoothstep(.0,.012,j.y)),n=1.-smoothstep(.008,.024,P);wall*=mix(1.,.8+.4*v,n);wall=mix(wall,wall*.55+vec3(.17,.16,.15),mo*n*.8);}}
 else if(mid<=0.){}
 else if(st==1.||st==4.){float jy=abs(f.y-.5)*cs.y,jx=abs(f.x-.5)*cs.x;wall*=1.-.22*mid*max(smoothstep(cs.y*.5-.05,cs.y*.5,jy),.7*smoothstep(cs.x*.5-.035,cs.x*.5,jx));}
 else if(st==2.)wall*=.95+.06*sin(X*18.)*near+.03*sin(X*4.)*mid;
 if(mid>0.)wall*=.965+.07*h2(floor(vec2(X*.31,Y*.7)))*mid;
 // the wall around a window: a pale sill, a course over it
 float gone=st<1.?step(h2(id+floor(sd*91.)),fr>0.?.12:.45):st==5.||low?1.:0.;if(st<1.&&fr>0.&&bay<.5&&id.y<.5)gone=1.;
 if(mid>0.&&uv.y>0.&&st!=3.&&st!=2.&&gone<.5){float in_=bx(f.x,w.x-.03,w.y+.03,fw.x);wall=mix(wall,wall*.55+vec3(.17,.165,.15),in_*mid*bx(d.y,-.14,0.,px.y));wall*=1.-.25*in_*mid*bx(D.y,-.2,0.,px.y)*(brick?1.:0.);}
 m*=mix(1.,far,gone);
#ifdef FINE
 // age: rain marks under sills and the coping, a splashed foot, a tone that drifts along the wall. By the building: some are clean. Not on glass towers or siding
 if(st<5.&&st!=3.&&!sid&&P<1.2){float old=.35+.65*h2(vec2(floor(sd*256.+.5),41.)),off=1.-smoothstep(.5,1.2,P),st1=1.-smoothstep(.12,.4,P);
  wall*=1.+off*old*.2*(vn(vec2(X*.13+sd*90.,Y*.21))-.5);
  if(st1>0.){float run=vn(vec2(X*2.3+sd*50.,Y*.12)),fine=vn(vec2(X*6.1,Y*.2+sd*30.)),top=max(0.,vA.w-Y-.44),dr=exp(-top*.75)*step(.5,st);
   if(gone<.5&&uv.y>0.){float t=-d.y;dr=max(dr,step(0.,t)*exp(-t*1.1)*bx(f.x,w.x-.01,w.y+.01,.03));}
   wall*=1.-st1*old*.42*dr*smoothstep(.3,.85,run*.65+fine*.35);
   wall=mix(wall,wall*vec3(.7,.67,.62),st1*old*.7*(1.-smoothstep(.1,.75+.5*run,Y)));}}
#endif
 // glass: sky in it, a shadow under the head and down one side, a frame and a bar, a blind now and then
 ${fine?`vec3 windowSky=uS;
 // Only upper panes. Keep luminous rooms, shop signs and the podium on their own colours.
 if(ttdMode>.5&&ttdAir>0.&&gf>0.&&vA.w>=16.&&m>0.&&r<1.-.26*uN)
  windowSky=mix(uS,ttdSky(normalize(vTowerRay)),ttdAir);
 `:''}vec3 glass=mix(vec3(.05,.07,.09),${fine?'windowSky':'uS'}*.62,st>=3.&&st<4.?.42+.3*r:.16+.3*r);
 if(tg>.5)glass=mix(vec3(dot(glass,vec3(.3,.6,.1))),glass,.45)*min(diffuseColor.rgb*2.6+.16,vec3(1.6));   // tinted glass, by the colour of the building
 float bl=0.,bar=0.;if(mid>0.&&m>0.){bl=st>=3.&&st<4.?0.:step(.7,fract(r*7.7))*step(1.-(.25+.6*fract(r*31.)),(f.y-w.z)/(w.w-w.z));glass=mix(glass,vec3(.42,.40,.36)*(1.-.75*uN),bl*mid*.8);
 float sh=clamp(1.-D.y/.22,0.,1.)*.6+clamp(1.-d.x/.14,0.,1.)*.35;glass*=1.-sh*mid*(st==3.?.3:1.);
 if(st==2.&&mid>0.){float z=d.x/1.33,k=1.-smoothstep(.1,.25,P);bar=k*(1.-smoothstep(.035,.035+px.x,abs(z-floor(z+.5))*1.33));bar=max(bar,k*(1.-smoothstep(.06,.06+px.y,min(d.y,D.y))));glass=mix(glass,(q0<.5?vec3(.40,.40,.38):vec3(.09,.09,.10))*(1.-.5*uN),bar*.85);}
 else if(near>0.){bar=max(1.-smoothstep(.05,.05+px.x,min(d.x,D.x)),1.-smoothstep(.05,.05+px.y,min(d.y,D.y)));if(st!=3.)bar=max(bar,1.-smoothstep(.03,.03+px.x,abs(f.x-(w.x+w.y)*.5)*cs.x));
 vec3 frame=q0<.5?vec3(.62,.61,.58):vec3(.10,.10,.11);glass=mix(glass,frame*(1.-.5*uN),bar*near*(st==3.?.5:.85));}}
 float lit=uN<=0.?0.:mix(step(1.-.26*uN,r),.13,far)*uN*(.45+.55*fract(r*53.))*(1.-.4*bl)*(1.-.9*bar*(st==2.?1.:near))*(1.-.35*mid*(1.-f.y));
 // apartment slabs: a balcony on every second bay
 if(st==4.&&uv.y>0.){wall*=mix(1.+.12*step(f.y,.3),1.04,far);
  if(P<1.6&&sd<.62&&vA.w>24.&&Y<vA.w-3.){float on=step(.5,abs(mod(bay,2.)-step(.31,sd))),h=f.y*cs.y,op=on*bx(f.x,.02,.98,fw.x);vec3 in_=mix(wall*.42,glass*.8,bx(f.x,.12,.88,fw.x)*step(h,2.3));in_*=1.-.35*smoothstep(1.2,2.9,h);
   vec3 rail=sd<.3?mix(uS*.42+vec3(.05,.08,.08),vec3(.5),.15):wall*1.12;vec3 b=mix(in_,rail,bx(h,.16,1.15,px.y)*(sd<.3?.75:1.));b=mix(b,wall*1.22,bx(h,-.02,.17,px.y));b=mix(b,vec3(.12),bx(h,1.13,1.2,px.y)*mid);
   float a=1.-smoothstep(.5,1.6,P);wall=mix(wall,b,op*a);m*=1.-op*a*(1.-step(1.2,h)*step(h,2.3)*.9);}}
 if(gf>0.&&Y<gf){float ub=st<2.?2.:st<4.?4.:2.,uw=ub*cs.x,un=floor(bay/ub)+floor(id.x/64.)*7.,q=h2(vec2(un,floor(sd*131.))),fx=fract(X/uw)*uw,wx=px.x,wy=px.y;
  if(fr>0.){bool shop=st<2.?sd<.8:st>3.5?sd>.55:sd>.7;
   if(shop){  // one shop to a unit: base panel, glazing in panes, a door set back to one side, a sign over it all and maybe an awning
    float dx=q<.5?uw*.14:uw*.72,inn=bx(fx,.28,uw-.28,wx);vec3 tr=q<.35?vec3(.02):q<.7?vec3(.17,.15,.12):vec3(.03,.05,.045);
    float k=fract(q*13.7)*8.;vec3 sc=k<1.?vec3(.30,.03,.025):k<2.?vec3(.02,.09,.05):k<3.?vec3(.02,.05,.16):k<4.?vec3(.025):k<5.?vec3(.42,.38,.30):k<6.?vec3(.40,.20,.03):k<7.?vec3(.03,.13,.15):vec3(.16,.04,.05);
    float gl=inn*bx(Y,.5,2.85,wy),dr=bx(fx,dx,dx+1.05,wx)*bx(Y,0.,2.45,wy),pn=fract(fx/1.45)*1.45;
    wall=mix(wall,tr,inn*bx(Y,0.,3.0,wy));
    vec3 inr=vec3(.07,.075,.08)+uS*(.12+.2*smoothstep(.5,2.8,Y));if(near>0.&&Y<1.9)inr=mix(inr,vec3(.13,.11,.09)*(.7+.6*h2(floor(vec2(X*1.3,Y*2.6))+un)),near*.4*step(Y,1.9));
    float pane=gl*(1.-.9*mid*(1.-smoothstep(.03,.03+wx,min(pn,1.45-pn)))),dg=bx(fx,dx+.16,dx+.89,wx)*bx(Y,.3,2.2,wy);wall=mix(wall,inr,pane);wall=mix(wall,mix(tr*.8,inr*.8,dg),dr);pane=mix(pane,dg*.8,dr);
    float goods=near<=0.||Y>1.75||uN<=0.?1.:mix(1.,.35+.65*step(.42,h2(floor(vec2(X*1.7,Y*2.6))+un)),near*step(Y,1.75));   // what stands in the window, dark against the light
    float sg=bx(fx,.12,uw-.12,wx)*bx(Y,3.05,3.8,wy);wall=mix(wall,sc,sg);
    float len=.25+.4*fract(q*23.),ch=1.,tx=mid<=0.||sg<=0.?0.:abs(fx/uw-.5)<len*.5?1.:0.;if(tx>0.){if(near>0.)ch=step(.32,fract(fx*2.6+q))*step(.25,h2(floor(vec2(fx*2.6+q,3.))));wall=mix(wall,(sc.g>.3?vec3(.03):vec3(.72,.70,.62)),sg*tx*mix(.55,ch,near)*mid*bx(Y,3.25,3.6,wy)*.85);}
    if(fract(q*7.)<.4){float aw=bx(fx,.2,uw-.2,wx)*bx(Y,2.35,3.02,wy);pane*=1.-aw;vec3 ac=mix(sc*.9,vec3(.62,.60,.55),step(.5,fract(fx/.6))*step(.5,fract(q*3.)));wall=mix(wall,ac*(.75+.5*smoothstep(2.35,3.,Y)),aw);wall*=1.-.45*bx(fx,.2,uw-.2,wx)*smoothstep(1.3,2.35,Y)*step(Y,2.35);}
    float open=step(.35,q);gEm+=mix(vec3(1.,.80,.52),vec3(.9,.95,1.),step(.7,fract(q*19.)))*pane*goods*uN*.42*open*(.45+.55*smoothstep(.5,2.8,Y))+(sc*.8+(sc.g>.3?vec3(0.):vec3(.55,.52,.45))*tx*mix(.55,ch,near)*mid*bx(Y,3.25,3.6,wy))*sg*uN*step(.3,q);}
   else{  // a lobby: tall glass between piers, the entrance in the first unit under a canopy
    float en=step(bay,ub-.5),c=X/cs.x*1.;float pf=fract(X/uw)*uw,gl=bx(pf,.45,uw-.45,wx)*bx(Y,en>0.?.05:.7,3.3,wy);float pn=fract(pf/1.3)*1.3;vec3 inr=vec3(.07,.08,.09)+uS*(.12+.2*smoothstep(.4,3.3,Y));
    gl*=1.-.9*mid*(1.-smoothstep(.035,.035+wx,min(pn,1.3-pn)));wall=mix(wall,inr,gl);wall=mix(wall,vec3(.13,.13,.14),bx(Y,2.35,2.45,wy)*gl*mid);
    if(en>0.){wall=mix(wall,vec3(.16,.16,.17),bx(pf,.2,uw-.2,wx)*bx(Y,3.0,3.4,wy));wall*=1.-.4*bx(pf,.2,uw-.2,wx)*smoothstep(2.2,3.,Y)*step(Y,3.);}
    gEm+=vec3(1.,.86,.64)*gl*(1.-.9*mid*bx(Y,2.35,2.45,wy))*uN*(en>0.?.5:.16)*(.4+.6*smoothstep(.3,3.2,Y));}}
  else{  // the back: plain wall, a few high windows, a steel door or a loading door here and there
   float hi=step(q,.45)*bx(fx,uw*.25,uw*.75,wx)*bx(Y,2.3,3.2,wy),dr=step(.86,q)*bx(fx,1.2,2.2,wx)*bx(Y,-.2,2.15,wy),ld=step(.6,q)*step(q,.68)*bx(fx,uw*.2,uw*.2+3.2,wx)*bx(Y,-.2,3.1,wy);
   wall=mix(wall,vec3(.08,.10,.11)+uS*.1,hi);wall=mix(wall,vec3(.24,.25,.26)*(.8+.4*q),dr);wall=mix(wall,vec3(.40,.41,.42)*(.92+.08*sin(Y*28.)*near),ld);gEm+=vec3(1.,.8,.5)*hi*uN*.16*step(q,.12);}
  m=0.;}
 else if(gf>0.&&st!=3.)wall*=1.+.14*bx(uv.y,.0,.28,px.y)*mid;
 float hm=st<1.||gb?mid*(1.-smoothstep(.07,.13,max(px.x,px.y))):0.;   // small things on a house: only where they are bigger than a pixel or two
 if(st<1.){float lx=X-floor(id.x/64.)*230.4,q=h2(id*1.7+floor(sd*61.)),hx=f.x*cs.x;
  wall=mix(wall,vec3(.31,.30,.28)*(.92+.12*q),bx(Y,-9.,.36,px.y));   // the foundation
  if(hm>0.){
   if(fr<.5){
    wall=mix(wall,vec3(.05,.06,.07)+uS*.12,hm*step(fract(q*11.),.4)*bx(hx,1.3,2.05,px.x)*bx(Y,.06,.32,px.y));
    if(gone>.5){
     if(q<.4&&f.y*cs.y+.4<cs.y){float a=bx(hx,1.45,2.15,px.x)*bx(f.y*cs.y,1.25,2.05,px.y),i=bx(hx,1.52,2.08,px.x)*bx(f.y*cs.y,1.32,1.98,px.y);   // a bathroom's small frosted window
      wall=mix(wall,trim,a*hm);wall=mix(wall,vec3(.20,.22,.23)+uS*.22,i*hm);gEm+=vec3(1.,.82,.58)*i*hm*uN*.35*step(.75,fract(q*23.));}
     else if(q>.8&&id.y<.5){float a=bx(hx,1.2,2.3,px.x)*bx(Y,.1,2.4,px.y),i=bx(hx,1.3,2.2,px.x)*bx(Y,.3,2.3,px.y);   // a side door
      wall=mix(wall,trim,a*hm);wall=mix(wall,q<.87?vec3(.42,.42,.40):q<.94?vec3(.10,.03,.025):vec3(.05,.06,.07),i*hm);wall=mix(wall,vec3(.14,.17,.2)+uS*.1,i*hm*bx(hx,1.5,2.,px.x)*bx(Y,1.45,2.1,px.y));}
     else if(q>.6&&id.y<.5){wall=mix(wall,vec3(.27,.28,.28),hm*max(bx(hx,2.5,2.84,px.x)*bx(Y,.62,1.0,px.y),bx(hx,2.56,2.61,px.x)*bx(Y,-.1,.7,px.y)));}}}   // a gas meter
   if(h2(vec2(floor(id.x/64.)+3.,floor(sd*97.)))<.7){float a=bx(lx,.12,.21,px.x);wall*=1.-.3*hm*bx(lx,.21,.27,px.x);wall=mix(wall,trim*.92,a*hm);}}}   // a downspout
 if(gb&&vA.w<300.&&hm>0.){float y=Y-vA.w+200.,a=bx(X,-.5,.5,px.x)*bx(y,.5,1.55,px.y),i=bx(X,-.42,.42,px.x)*bx(y,.58,1.47,px.y)*(1.-near*bx(y,1.,1.05,px.y));   // an attic window
  wall=mix(wall,trim,a*hm);wall=mix(wall,vec3(.05,.07,.09)+uS*.2,i*hm);gEm+=vec3(1.,.74,.42)*i*hm*uN*.4*step(.82,fract(hv*91.));}
 // a house: its front door in the first bay of the street side, with a step and a light
 if(st<1.&&fr>0.&&bay<.5&&id.y<.5){float dr=bx(X-floor(id.x/64.)*64.*3.6,1.15,2.1,px.x)*bx(Y,.3,2.4,px.y),tr=bx(X-floor(id.x/64.)*64.*3.6,1.0,2.25,px.x)*bx(Y,.0,2.55,px.y);vec3 dc=q0<.25?vec3(.13,.02,.018):q0<.45?vec3(.018,.035,.07):q0<.6?vec3(.02,.05,.03):q0<.8?vec3(.02):vec3(.20,.13,.07);
  m=mix(m,0.,max(tr,mid*.99));wall=mix(wall,vec3(.55,.53,.49),tr);wall=mix(wall,dc,dr);wall=mix(wall,vec3(.14,.17,.2)+uS*.1,dr*bx(Y,1.75,2.2,px.y)*mid);gEm+=vec3(1.,.75,.42)*uN*step(.4,q0)*(.45*dr*bx(Y,1.75,2.2,px.y)+.10*exp(-6.*length(vec2(X-floor(id.x/64.)*64.*3.6-1.62,Y-2.6))));}
 // a shed: loading doors along the street side, one plain door in three on the others
 if(st==2.){float v=mod(bay,3.),on=fr>0.?step(v,1.5):step(v,.5)*step(.6,h2(vec2(floor(id.x/3.),sd)));float k=fr>0.||q0>.5?on*bx(f.x,.25,.77,fw.x)*bx(Y,.0,4.,px.y):on*bx(f.x,.4,.55,fw.x)*bx(Y,.0,2.2,px.y);wall=mix(wall,vec3(.44,.45,.46)*(.93+.07*sin(Y*21.)*near),k);wall*=1.-.5*mid*bx(f.x,.25,.77,fw.x)*bx(Y,3.9,4.12,px.y)*on*step(.5,max(fr,q0));if(id.y<.5)m*=1.-k;}
 // plinth, coping
 if(st!=3.){if(st<5.)wall*=1.-.22*bx(Y,-3.,.45,px.y)*(gf>0.&&fr>0.?.3:1.);if(st>0.&&st<5.)wall=mix(wall,wall*.6+vec3(.17,.165,.155),mid*bx(vA.w-Y,-.1,.32,px.y));wall*=1.-.3*mid*bx(vA.w-Y,.32,.44,px.y)*step(.5,st)*step(st,4.5);}
 diffuseColor.rgb=wall;
 diffuseColor.rgb=mix(diffuseColor.rgb,glass,m);gEm+=mix(vec3(1.,.74,.42),vec3(.85,.93,1.),step(.6,fract(r*7.)))*m*lit*.75;
 if(st<5.)diffuseColor.rgb*=.72+.28*smoothstep(0.,5.,Y);}}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;')};
/** snow settles on upward faces; k = how much */
export function snowy(m,k,key){m.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.vertexShader='varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal.y;');s.fragmentShader='varying float vUp;uniform float uSn;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.79,.84),uSn*${k.toFixed(2)}*smoothstep(.45,.85,vUp));`)};m.customProgramCacheKey=()=>'snow'+key;return m}
export const vcMat=snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.62,'vc');export const vcMat2=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
export const railMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.42});
// rp = (across the head -1..1, height under the rail top, metres along). switches.js rails have none: zeros, all running band
// Give the rails and ballast their own response to the existing cab beam.
// Use the original attenuation on track only, scaled to 2/3 near the cab,
// 1/3 at 150 m and 1/10 at 300 m. Keep vertical scenery out of this boost.
export function trackBeam(s){
  s.uniforms.uTrackNight=U.night;
  const spot='getSpotLightInfo( spotLight, geometryPosition, directLight );';
  const lights=THREE.ShaderChunk.lights_fragment_begin.replace(spot,`
    if(uTrackNight>.99){
      float metres=distance(spotLight.position,geometryPosition);
      float gain=.67-.34*smoothstep(80.,150.,metres)-.23*smoothstep(150.,300.,metres);
      spotLight.color*=gain*(700./6.);
      spotLight.decay=1.;
      spotLight.distance=420.;
    }
    ${spot}`);
  s.fragmentShader='uniform float uTrackNight;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',lights);
}
import{railGlint}from'./wet_signal.js';
railMat.onBeforeCompile=s=>{trackBeam(s);railGlint(s);s.uniforms.uW=U.wet;s.uniforms.uSn=U.snow;s.vertexShader='attribute vec3 rp;varying vec3 vRp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRp=rp;');
  s.fragmentShader='uniform float uW,uSn;varying vec3 vRp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float shine=smoothstep(.36,.46,diffuseColor.r)*(1.-smoothstep(.55,.9,abs(vRp.x)));
if(diffuseColor.r>.4)diffuseColor.rgb=mix(vec3(.2,.125,.08),diffuseColor.rgb,shine);
diffuseColor.rgb*=1.-.55*uSn;shine*=1.-.5*uSn;   // in snow the rails read as dark lines
diffuseColor.rgb*=1.-.5*smoothstep(-.034,-.05,vRp.y)*smoothstep(-.152,-.135,vRp.y);
if(vRp.z>0.){float d=abs(fract(vRp.z/23.8)-.5)*23.8,w=fwidth(vRp.z);diffuseColor.rgb*=1.-.28*clamp((.025-d)/max(w,.001)+.5,0.,1.)*min(1.,.05/max(w,.001));}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.82,.3,shine)*(1.-.45*uW);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(.2,.68,shine);')};
/** crushed stone, 2.5 m square */
export const stoneTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#57514a';g.fillRect(0,0,w,h);const r=rnd(3),C=[[140,134,126],[122,116,108],[160,154,145],[104,99,93],[138,122,104],[118,112,108],[175,170,160]];
  const poly=(P,dx,dy,c)=>{g.fillStyle=c;g.beginPath();P.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x+dx,y+dy));g.fill()};
  for(let i=0;i<4200;i++){const x=r()*w,y=r()*h,R=4+r()*r()*8,n=5+(r()*3|0),a=r()*6,P=[],c=C[r()*r()*C.length|0],v=.85+r()*.3,col=k=>`rgb(${c[0]*v*k|0},${c[1]*v*k|0},${c[2]*v*k|0})`;
    for(let j=0;j<n;j++){const t=a+j/n*6.283,q=R*(.7+r()*.6);P.push([x+Math.cos(t)*q,y+Math.sin(t)*q])}
    for(const ox of x<14?[0,w]:x>w-14?[0,-w]:[0])for(const oy of y<14?[0,h]:y>h-14?[0,-h]:[0]){poly(P,ox+2,oy+2.5,'rgba(20,17,14,.55)');poly(P,ox,oy,col(1));poly([P[n-2],P[n-1],P[0],[x,y]],ox,oy,col(1.13));poly([P[1],P[2],P[3],[x,y]],ox,oy,col(.84))}}},{repeat:true,aniso:16});
export const ballastMat=new THREE.MeshLambertMaterial({map:stoneTex});
