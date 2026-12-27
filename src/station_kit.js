// Shared platform furniture and structures. A Frame is a local (a along, b across) axis pair in station coordinates; nothing here allocates per frame.
import{MB,canvasTex}from'./util.js';import*as THREE from'three';import{U,snowy,pane,MIRROR}from'./materials.js';
import{PolePools,wetPool,wetAmount}from'./wet_pools.js';
export const STEEL=[.20,.22,.23],DARK=[.055,.062,.066],WOOD=[.40,.23,.10],CONC=[.46,.45,.42],PALE=[.66,.67,.66],GREEN=[.11,.33,.08],OLIVE=[.36,.36,.05],ORANGE=[.85,.30,.02],BRICK=[.34,.12,.07],WHITE=[.80,.81,.80],GL=[1,1,1];
const night=(m,k)=>{
 const f=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  f(s);s.uniforms.uDeckBounce=U.bounce;s.uniforms.uN=U.night;s.uniforms.uRich=U.rich
  s.vertexShader='attribute float soffit,lampReach,parking;attribute vec2 roofSide;varying float vSoffit,vLampReach,vParking;varying vec2 vRoofSide;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoofSide=roofSide;vSoffit=soffit;vLampReach=lampReach;vParking=parking;')
  s.fragmentShader='uniform vec3 uDeckBounce;uniform float uN,uRich;varying float vSoffit,vLampReach,vParking;varying vec2 vRoofSide;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`float board=(vRoofSide.y*127.-1.)*(96./126.);
 float blur=fwidth(board);
 if(uRich>.5&&vRoofSide.y<0.){
   float x=vRoofSide.y*127.;
   float fade=1.-smoothstep(.17,.67,blur*1.3125);
   float rib=abs(fract(x+.5)-.5);
   diffuseColor.rgb*=1.+fade*(.38*(1.-smoothstep(.02,.09,rib))-.44*(1.-smoothstep(.06,.2,rib)));
 }
 if(vSoffit<.5&&vRoofSide.y>0.){
   // Staggered 400 x 200 mm blockwork, fading before the joints shimmer.
   vec2 cell=(vRoofSide*127.-vec2(0.,1.))/vec2(12.,7.);
   vec2 fw=fwidth(cell);
   cell.x+=.5*mod(floor(cell.y),2.);
   vec2 seam=abs(fract(cell+.5)-.5);
   vec2 ink=1.-smoothstep(vec2(.006,.012),vec2(.02,.04)+fw*.5,seam);
   diffuseColor.rgb*=1.-.39*max(ink.x,ink.y)*(1.-smoothstep(.09,.4,max(fw.x,fw.y)));
 }else if(uRich>.5&&vRoofSide.y>0.){
   float seam=abs(fract(board+.5)-.5);
   float gap=1.-smoothstep(.035,.105+min(.20,blur),seam);
   diffuseColor.rgb*=1.-.68*gap*(1.-smoothstep(.12,.59,blur));
 }
 totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.62)*uN*${k}*vLampReach;
// Cool deck openings behind the darker vertical ribs at Cooksville.
totalEmissiveRadiance+=vec3(.060,.066,.075)*vParking*uN;
if(uRich>.5&&uN>.0)totalEmissiveRadiance+=vec3(1.,.84,.63)*(.045+vColor.rgb*.22)*vSoffit*uN;`)
 // Downward bay faces see the lit deck. Fade its diffuse return with daylight
 // and wet concrete, keeping the separate night lamp response unchanged.
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 // Less sky reaches the middle of a broad panel. Keep warm slats unchanged.
 float pale=step(vColor.r*.78,vColor.b);
 float fill=mix(1.,.63+.28*abs(vRoofSide.x),pale);
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*fill*(.19+min(.78*uDeckBounce,vec3(.51)))*vSoffit*(1.-uN);`)
 }
 return m
};
export const structMat=night(snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.62,'plat'),'.10');
/** the deck: paving joints on concrete and studs on the yellow strip, worked out in the shader and faded before they shimmer */
export const deckMat=(()=>{const m=new THREE.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uShedRun={value:m.userData.shed??[1,0,0,0]};s.uniforms.uSn=U.snow;s.uniforms.uWt=U.wet;s.uniforms.slabRain=wetAmount;s.uniforms.uN=U.night;s.uniforms.uRich=U.rich;s.uniforms.uSky=U.sky;
  s.vertexShader='attribute vec4 aux;flat varying vec4 vOpen;varying float vUp;varying vec3 vP;varying vec2 vLampPhase;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal.y;vLampPhase=uv;vOpen=aux;vP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform vec4 uShedRun;uniform float slabRain;flat varying vec4 vOpen;varying float vUp;varying vec3 vP;varying vec2 vLampPhase;uniform float uSn,uWt,uN,uRich;uniform vec3 uSky;float pool;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader.replace('void main() {',MIRROR+'void main() {').replace('#include <color_fragment>',`#include <color_fragment>
{vec2 q=vP.xz;float fw=max(fwidth(q.x),fwidth(q.y));if(vUp>.9){
 if(vColor.r>.5&&vColor.b<.25){if(vColor.g<.55){vec2 d=fract(q/.11)-.5;diffuseColor.rgb*=1.-.48*(1.-smoothstep(.2,.34,length(d)))*clamp(1.-fw*14.,0.,1.);}}
 // Port Credit and Streetsville use aggregate with fine grain and sealed cracks.
 else if((vColor.r>.32&&vColor.r<.34&&vColor.g<.31&&vColor.b>.26)||
   (vColor.r<.305&&vColor.b>.25&&(vColor.r<.28||
   dot(q,uShedRun.xy)<uShedRun.z||dot(q,uShedRun.xy)>uShedRun.w))){
   bool aggregate=vColor.r>.32;
   vec3 mat=aggregate?vColor.rgb:vColor.g<.26?vec3(.252,.235,.232):vec3(.195,.201,.207);
   if(uRich>.5&&fw<.45){
     // Broad isolated repairs and short wandering seams, faded at distance.
     float age=ns(q*.38),wear=ns(q*1.85);
     float repair=smoothstep(.63,.67,age+.07*wear);
     float seam=abs(fract(dot(q,vec2(.121,.079))+.105*wear+.042*age)-.5);
     float seal=(1.-smoothstep(.001,.004+fw*.15,seam))*smoothstep(.38,.59,age);
     // Keep the hash small even 60 km from Union. Large inputs
     // quantize into repeating diagonal bands at platform height.
     float grain=hs(mod(floor(q*91.),vec2(257.,251.)))-.5;
     float finish=(.95*age+.45*wear-.70)*.19-repair*(aggregate?.065:.22);
     finish+=grain*(aggregate?.31:.14)*(1.-smoothstep(.006,.021,fw));
     finish-=seal*.56*(1.-smoothstep(.018,.092,fw));
     mat*=1.+finish*(1.-smoothstep(.16,.45,fw));
   }
   diffuseColor.rgb=mat;
 }
 // The central 1 km square contains only Union. Keep its existing finish.
 // Broom finish with transverse joints. Lamp phase is aligned to the
 // platform even where the railway runs diagonally through a city tile.
 else if(max(abs(q.x),abs(q.y))>500.){
   float along=vLampPhase.x*24.+6.;
   float joint=abs(mod(along+2.,4.)-2.);
   float cut=(1.-smoothstep(.004,.016+fw*.5,joint))*(1.-smoothstep(.015,.10,fw));
   float brush=hs(vec2(mod(floor(along*86.),251.),3.))-.5;
   float tone=.96+.075*hs(vec2(floor(along/4.),5.));
   tone+=brush*.075*(1.-smoothstep(.004,.018,fw));
   diffuseColor.rgb=vec3(.41,.399,.375)*(tone-.28*cut);
 }
 else{if(vColor.r>.28&&vColor.r<.305&&vColor.b>.25)diffuseColor.rgb=vec3(.33,.33,.34);vec2 g=abs(fract(q/1.6)-.5)*1.6;float j=smoothstep(.02+fw,.02,.8-max(g.x,g.y));float h=fract(sin(dot(floor(q/1.6),vec2(12.9,78.2)))*4375.);diffuseColor.rgb*=(1.-.3*j*clamp(1.-fw*1.5,0.,1.))*(.94+.1*h);}
 // Extra damp concrete shading only between roof edges. The existing
 // platform UV measures distance in 24 m pole intervals, starting at 6 m.
 float rainReach=1.;
 bool damp=uRich>1.5&&slabRain>0.&&uSn<.01&&vColor.b>.25;
 if(vLampPhase.y>.5&&vColor.b>.25&&(damp||uN<1.||uWt>.01)){
  float a=vLampPhase.x*24.+6.;
  // Require an entirely open bin. Ease the first metre inside a dry boundary.
  int cell=int(floor(a*.25)),index=clamp(cell,0,95);
  uvec4 openBits=uvec4(vOpen);
  int side=fract(a*.25)<.5?-1:1,adj=clamp(cell+side,0,95);
  uint exposed=(openBits[index/24]>>uint(index%24))&1u;
  uint nextOpen=(openBits[adj/24]>>uint(adj%24))&1u;
  float ramp=2.-abs(mod(a,4.)-2.);
  // Suppress standing water under a canopy. Keep a little splash at its ends.
  if(cell==index&&exposed==0u)rainReach=nextOpen==0u?.08:mix(.65,.08,smoothstep(0.,1.25,ramp));
  // Reuse the rain exposure mask, easing the transition at each roof end.
  if(cell==index&&exposed==0u)diffuseColor.rgb*=1.-.10*(1.-uN)*(nextOpen==0u?1.:smoothstep(0.,1.25,ramp));
  if(damp&&cell==index&&exposed==1u)diffuseColor.rgb*=1.-.20*slabRain*(nextOpen==1u?1.:smoothstep(0.,1.25,ramp));
 }
 pool=0.;if(uRich>1.5&&uWt>.01)pool=rainReach*uWt*(1.-uSn)*smoothstep(.56,.66,ns(q*.7)*.7+ns(q*2.3)*.3);   // puddles, on High
 diffuseColor.rgb*=(1.-.28*uWt)*(1.-.35*pool);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.82),uSn*(vColor.b<.25?.25:.62));}}`)
  .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.62)*uN*.10;
if(uRich>.5&&uN>0.&&vUp>.9){
 float l=abs(fract(vLampPhase.x+.5)-.5)*2.;
 // Keep this broad fill below the actual lamp footprints.
 float wash=.08+.19*(1.-l*l)*(1.-l*l)*(1.-l*l);
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.61)*wash*uN*vLampPhase.y;
}
if(uRich>.5&&uWt>.01&&vUp>.9){vec3 v=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,v),0.,1.),4.);   // wet: the sky at a low angle, and the lamps by night
 totalEmissiveRadiance+=(skyAt(inverseTransformDirection(reflect(-v,normal),viewMatrix),uSky*(1.-uN*.7))+vec3(.5,.38,.2)*uN*.35)*uWt*(1.-uSn)*mix(f*.4,.06+f*.75,pool);}`)};m.customProgramCacheKey=()=>'deck';return m})();
export const pickeringGlass=pane(new THREE.MeshLambertMaterial({color:0x606e69,transparent:true,opacity:.50,side:THREE.DoubleSide,depthWrite:false}),'pane');
export const glassMat=pane(new THREE.MeshLambertMaterial({color:0x9fb9bd,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}),'pane');
export const lampMat=new THREE.MeshBasicMaterial({vertexColors:true});
export const LAMP=[1,.93,.74],HEAT=[1,.32,.06];
export const poolMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:canvasTex(128,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(x+.5)/w*2-1,b=(y+.5)/h*2-1,v=Math.max(0,1-a*a)**2*(1-.45*b*b),i=(y*w+x)*4;d.data.set([255*v,226*v,170*v,255],i)}g.putImageData(d,0,0)})});
// An 8 m canopy bay carries a 12 m light decal. At the join the
// overlapping wings used to add almost two thirds of the lamp centre.
// Taper the wings before additive blending. Keep Light's original map.
poolMat.onBeforeCompile=s=>{
 s.uniforms.uRich=U.rich
 s.fragmentShader='uniform float uRich;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(uRich>.5){
  vec2 d=2.*vMapUv-1.;
  float core=max(0.,1.-d.x*d.x);
  diffuseColor.a*=.89*(.33+.67*core*core)*(1.-.18*d.y*d.y);
 }`)
}
poolMat.customProgramCacheKey=()=>'station-pool'
wetPool(poolMat,U)
/** one atlas per station: name blade, departure board, operator badge, way-out blade */
export const UV={name:[0,0,512,96],board:[0,96,384,128],badge:[384,96,128,128],out:[0,224,320,64],up:[320,224,192,64]};
/** the line on a GO station's departure boards, and where its trains go. Times on the boards are made up */
const LW=['Lakeshore West','Hamilton'],NI=['Lakeshore West','Niagara Falls'],LE=['Lakeshore East','Oshawa'],ST=['Stouffville','Old Elm'],KI=['Kitchener','Kitchener'],MI=['Milton','Milton'],BR=['Barrie','Allandale Waterfront'],RH=['Richmond Hill','Bloomington'];
const CALLS={};for(const[l,s]of[[LW,'Exhibition,Mimico,Long Branch,Port Credit,Clarkson,Oakville,Bronte,Appleby,Burlington,Aldershot,Hamilton'],[NI,'West Harbour,Confederation,St. Catharines,Niagara Falls'],[LE,'Danforth,Scarborough,Eglinton,Guildwood,Rouge Hill,Pickering,Ajax,Whitby,Oshawa'],[ST,'Kennedy,Agincourt,Milliken,Unionville,Centennial,Markham,Mount Joy,Stouffville,Old Elm'],[KI,'Bloor,Mount Dennis,Weston,Etobicoke North,Malton,Bramalea,Brampton,Mount Pleasant,Georgetown,Acton,Guelph Central,Kitchener'],[MI,'Kipling,Dixie,Cooksville,Erindale,Streetsville,Meadowvale,Lisgar,Milton'],[BR,'Downsview Park,Rutherford,Maple,King City,Aurora,Newmarket,East Gwillimbury,Bradford,Barrie South,Allandale Waterfront'],[RH,'Oriole,Old Cummer,Langstaff,Richmond Hill,Gormley,Bloomington']])for(const n of s.split(','))CALLS[n]=l;
// Hamilton, West Harbour and Niagara Falls share the trunk and the same line ID.
export function signAtlas(name,go,terminal,mixed=false){
  const[line,destination]=CALLS[name.replace(/ GO$/,'')]||['GO Transit'];
  const branch=terminal==='West Harbour'||terminal==='Niagara Falls'?terminal:'Hamilton';
  const trunk=destination==='Hamilton'&&name.replace(/ GO$/,'')!=='Hamilton';
  // The service to West Harbour terminates there. Only Niagara continues.
  const far=name.replace(/ GO$/,'')==='West Harbour'?'Niagara Falls':destination;
  // A raised UP platform and a low GO platform can share one sign mesh.
  // Put their two panels side by side so they still take a single draw.
  return canvasTex(mixed?1024:512,288,(g,w,h)=>{
  if(mixed){paint(true);g.translate(512,0);paint(false)}else paint(go);
  function paint(go){const R=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)},T=(t,x,y,f,c,al='center',mw)=>{g.fillStyle=c;g.font=f;g.textAlign=al;g.fillText(t,x,y,mw)};
  R(0,0,512,96,go?'#232b28':'#1d2024');R(0,86,512,10,go?'#4f9a2f':'#a8a42c');g.fillStyle=go?'#4f9a2f':'#a8a42c';g.beginPath();g.arc(52,43,30,0,7);g.fill();T(go?'GO':'UP',52,55,'bold 34px Arial','#fff');T(name,296,62,'bold 52px Arial','#fff','center',400);
  R(0,96,384,128,'#05070a');T(go?line:'UP Express',12,124,'bold 24px Arial','#fff','left');T('13:07',372,124,'bold 24px Arial','#fff','right');R(8,134,368,2,'#566');
  const rows=go&&trunk?[
    ['13:16','Union','Plat 1'],['13:22','Hamilton','Plat 2'],
    ['13:34','West Harbour','Plat 2'],['13:46','Niagara Falls','Plat 2']
  ]:go?far?[['13:16','Union','Plat 1'],['13:22',name.replace(/ GO$/,'')===far?'Union':far,'Plat 2'],['13:46','Union','Plat 1']]:[['13:16','Oshawa','Plat 6'],['13:22',branch,'Plat 10'],['13:34','Kitchener','Plat 4']]:[['13:07','Pearson','on time'],['13:12','Union','on time'],['13:22','Pearson','on time']];
  rows.forEach((r,i)=>{const y=rows.length===4?154+i*21:162+i*25;T(r[0],12,y,'bold 21px monospace','#ffb33a','left');T(r[1],104,y,'21px Arial','#ffb33a','left',186);T(r[2],372,y,'19px Arial','#8fd46a','right')});
  R(384,96,128,128,go?'#2f7d32':'#1d2024');g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.arc(448,160,46,0,7);g.stroke();T(go?'GO':'UP',448,179,'bold 52px Arial',go?'#fff':'#d8d240');
  R(0,224,320,64,go?'#232b28':'#1d2024');T('\u2190 Way out / Sortie',160,265,'bold 29px Arial','#fff');// Pickering uses the unused UP panel for the silver end frame.
  if(name==='Pickering'){
    R(320,224,192,64,'#a0a7ad')
    T('GO',346,264,'bold 22px Arial','#006f50')
    T(name,433,265,'bold 26px Arial','#fff','center',128)
  }
  if(name==='Dixie'||name==='Whitby'||name==='Oriole'||name==='Centennial'||name==='Mimico'){
    // Reuse the operator badge square on these non-shared stations.
    R(384,96,128,128,name==='Dixie'?'#cbd2cf':'#303336')
    T('GO',448,186,'bold 76px Arial',name==='Dixie'?'#079ab6':'#20925d','center',121)
  }
  if(name==='Mimico'){
    // Reuse the UP panel for the black and yellow platform markers.
    for(let i=0;i<4;i++){
      R(320+48*i,224,48,64,'#151618');R(322+48*i,263,44,22,'#efbe37')
      T(String(i+1),344+48*i,257,'bold 35px Arial','#fff')
    }
  }else if(name==='Exhibition'){
    R(320,224,192,64,'#478724')
    for(let i=0;i<24;i++)R(322+i*8,247,4,16,'#a1bf5b')
  }else if(name!=='Pickering'){R(320,224,192,64,'#1d2024');T('UP Express',416,265,'bold 30px Arial','#d8d240')}}})}
export class Frame{
  constructor(ax,az,ox=0,oz=0){const l=Math.hypot(ax,az);Object.assign(this,{ax:ax/l,az:az/l,ox,oz});this.ang=Math.atan2(-this.az,this.ax)}
  W(a,b){return[this.ox+a*this.ax-b*this.az,this.oz+a*this.az+b*this.ax]}
  P(a,b,y){const p=this.W(a,b);return[p[0],y,p[1]]}
  /** box with its foot centre given as along, across and centre height */
  box(M,a,b,y,sa,sy,sb,c){const p=this.W(a,b);M.box(p[0],y,p[1],sa,sy,sb,c,this.ang,M.open)}
  /** flat or tilted quads: heights may differ per side of b */
  down(M,a0,a1,b0,b1,y0,c,y1=y0){M.quad(this.P(a0,b0,y0),this.P(a1,b0,y0),this.P(a1,b1,y1),this.P(a0,b1,y1),c)}
  up(M,a0,a1,b0,b1,y0,c,y1=y0){M.quad(this.P(a0,b0,y0),this.P(a0,b1,y1),this.P(a1,b1,y1),this.P(a1,b0,y0),c)}
  /** a textured panel standing along a (faces +b when face=1) */
  sign(M,a,b,y,w,h,[u,v,uw,vh],face=1){const s=face>0?1:-1,n=M.p.length/3,p=(da,dy)=>this.P(a+da*s,b+.012*s,y+dy);M.quad(p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),GL);
    const panel=M.panel??0,width=panel?1024:512,start=u+(panel===2?512:0);
    const U0=start/width,U1=(start+uw)/width,V0=1-(v+vh)/288,V1=1-v/288;M.u.push(U0,V0,U1,V0,U1,V1,U0,V1)}
  /** sign standing across the platform, facing along +/- a */
  cross(M,a,b,y,w,h,uv,face=1){new Frame(-this.az,this.ax,...this.W(a,b)).sign(M,0,0,y,w,h,uv,face)}
}
/** builders for one station: deck, structure, small detail, glass, lamps, light pools, signs */
export const builders=()=>({deck:new MB(),m:new MB(),d:Object.assign(new MB(),{open:true}), // small things go without bottom faces
  glass:new MB(),lamps:new MB(),pools:new PolePools(),signs:new MB()});
export function pool(B,F,a,b,top,la,w,pole=false){const n=B.pools,q=(l,d)=>F.P(a+l,b+d,top+.02),k=w/2-.1,bulb=pole?[...F.W(a,b),-.6*F.az,.6*F.ax]:null;n.quad(q(-la,-k),q(la,-k),q(la,k),q(-la,k),GL,bulb&&[bulb,bulb,bulb,bulb]);n.u.push(0,0,1,0,1,1,0,1)}
// ---------- furniture (all on the platform; callers have checked the footprint)
export function bench(B,F,a,b,top,go){const d=B.d,c=go?WOOD:[.30,.31,.32];for(const s of[-.75,.75]){F.box(d,a+s,b,top+.22,.07,.44,.46,DARK);F.box(d,a+s,b-.2,top+.66,.05,.5,.05,DARK)}
  for(const k of[-.14,0,.14])F.box(d,a,b+k,top+.46,1.75,.04,.11,c);for(const y of[.68,.84])F.box(d,a,b-.22,top+y,1.75,.11,.035,c);for(const s of[-.86,0,.86])F.box(d,a+s,b,top+.62,.05,.05,.44,STEEL)}
export function bins(B,F,a,b,top){const d=B.d;[[.04,.12,.26],[.10,.25,.07],[.07,.07,.08]].forEach((c,i)=>{const x=a+(i-1)*.46;F.box(d,x,b,top+.48,.42,.96,.42,c);F.box(d,x,b,top+1,.46,.08,.46,STEEL);F.box(d,x,b+.215,top+.78,.24,.1,.01,DARK);F.box(d,x,b-.215,top+.78,.24,.1,.01,DARK)})}
export function ticket(B,F,a,b,top,go){const d=B.d,c=go?[.06,.20,.08]:[.04,.045,.05];F.box(d,a,b,top+.85,.8,1.7,.55,c);F.box(d,a,b,top+1.73,.86,.07,.62,STEEL);for(const s of[-1,1]){F.box(B.lamps,a-.12,b+s*.281,top+1.3,.36,.28,.01,[.20,.55,.75]);F.box(d,a+.22,b+s*.28,top+1.22,.18,.4,.012,PALE);F.box(d,a-.12,b+s*.285,top+.92,.36,.14,.03,STEEL)}}
export function reader(B,F,a,b,top){const d=B.d;F.box(d,a,b,top+.55,.12,1.1,.12,STEEL);F.box(d,a,b,top+1.2,.22,.3,.18,[.05,.28,.10]);for(const s of[-1,1])F.box(B.lamps,a,b+s*.095,top+1.24,.12,.1,.008,[.35,.9,.4])}
export function lampPole(B,F,a,b,top,w,black=false){const m=B.m,d=B.d;F.box(m,a,b,top+2.9,.13,5.8,.13,black?DARK:STEEL);F.box(d,a,b,top+.25,.34,.5,.34,CONC);F.box(d,a,b,top+5.75,.1,.08,1.3,STEEL);
  for(const s of[-.6,.6]){F.box(d,a,b+s,top+5.68,.34,.1,.4,DARK);F.box(B.lamps,a,b+s,top+5.62,.26,.04,.32,LAMP)}
  for(const s of[-1,1]){F.box(d,a+s*.16,b,top+3.7,.2,.2,.14,PALE);F.box(d,a+s*.29,b,top+3.7,.08,.28,.22,PALE)}F.box(d,a,b+.14,top+4.4,.14,.14,.16,DARK);pool(B,F,a,b,top,7,w,true)}
/** name blade on two posts, running along the platform so it reads from the train */
export function nameBoard(B,F,a,b,top){for(const s of[-1.25,1.25])F.box(B.m,a+s,b,top+1.3,.08,2.6,.08,STEEL);F.box(B.m,a,b,top+2.3,2.66,.54,.05,DARK);for(const s of[-1,1])F.sign(B.signs,a,b+s*.028,top+2.3,2.6,.49,UV.name,s)}
export function board(B,F,a,b,top,y){F.box(B.d,a,b,top+y,1.55,.6,.1,DARK);for(const s of[-1,1])F.sign(B.signs,a,b+s*.052,top+y,1.45,.5,UV.board,s);for(const s of[-.6,.6])F.box(B.d,a+s,b,top+y+.45,.04,.3,.04,STEEL)}
// Station-local footprints for the final passenger placement pass.
function entrance(B,F,a,b,ha,hb){
  (B.m.entrances??=[]).push([...F.W(a,b),F.ax,F.az,ha,hb])
}
/** glass waiting shelter: frame, bench, roof heater that glows. flat: with its own roof; station_shelter.js has others */
export function shelter(B,F,a,b,top,go,L,D,flat=true,trim){const m=B.m,d=B.d,fr=trim?.frame??DARK,x=(l,c,y,sa,sy,sb,col,M=m)=>F.box(M,a+l,b+c,top+y,sa,sy,sb,col);
  entrance(B,F,a,b,L/2+.045,D/2+.045)
  entrance(B,F,a,b+D/2+.55,L/6,.55)
  for(const l of[-L/2,-L/6,L/6,L/2])for(const c of[-D/2,D/2])x(l,c,1.2,.09,2.4,.09,fr);
  // Lower green metal aprons on the older Mimico huts. The central
  // doorway remains open, as it does on the glazed panels.
  if(trim?.skirt){
    x(0,-D/2,.36,L,.55,.065,GREEN)
    for(const s of [-1,1]){x(s*L/2,0,.36,.065,.55,D,GREEN);x(s*L/3,D/2,.36,L/3,.55,.065,GREEN)}
  }
  if(trim?.lime)for(const s of [-1,1])x(s*L/6,D/2,1.2,.11,2.4,.11,trim.stripe)
  if(trim?.handrail)for(const s of [-1,1]){
    x(s*L/2,0,1.08,.085,.085,D+.12,ORANGE)
    for(const v of [-1,1])x(s*L/2,v*D/2,.54,.11,1.08,.11,ORANGE)
  }
  if(trim?.exhibition){
    // A narrow aluminium cap. Collect its underside for daylight return
    // separately from the taller main canopies.
    const first=m.p.length
    x(0,0,2.455,L+.14,.11,D+.14,[.81,.82,.82])
    ;(m.hutLids??=[]).push([first,m.p.length])
  }else if(flat){x(0,0,2.47,L+.4,.1,D+.4,go?PALE:DARK);x(0,0,2.57,L*.9,.1,D*.7,STEEL)}
  if(flat&&!trim?.exhibition)for(const c of[-D/2-.2,D/2+.2])x(0,c,2.47,L+.4,.14,.03,go?GREEN:OLIVE);for(const c of[-D/2,D/2])x(0,c,2.3,L,.07,.07,fr,d);x(0,-D/2,.12,L,.05,.05,fr,d);
  // Contrasting safety stripe on older glass shelters. Split the front around the open middle third.
  if(trim?.exhibition){
    // Split the safety marking around the open third of the shelter.
    for(const s of [-1,1]){
      F.sign(B.signs,a,b-D/2+s*.017,top+1,L,.082,UV.up,s)
      for(const t of [-1,1])F.sign(B.signs,a+t*L/3,b+D/2+s*.017,top+1,L/3,.082,[320,224,64,64],s)
    }
    F.sign(B.signs,a,b-D/2-.022,top+2.05,1.52,.29,UV.name,-1)
  }else if(trim?.stripe){
    const c=trim.stripe;
    x(0,-D/2,1,L,.09,.036,c);
    for(const s of[-1,1]){x(s*L/3,D/2,1,L/3,.09,.036,c);if(!trim.lime)x(s*L/2,0,1,.036,.09,D,c)}
  }else x(0,-D/2,1,L,.05,.05,go?GREEN:OLIVE,d);
  x(0,-D*.2,.47,L*.65,.06,.4,WOOD,d);for(const l of[-L*.28,L*.28])x(l,-D*.2,.23,.07,.45,.34,fr,d);
  x(0,-D/2,1.25,L,2.1,.02,GL,B.glass);for(const s of[-1,1]){x(s*L/3,D/2,1.25,L/3,2.1,.02,GL,B.glass);if(trim?.lime){
    // Bright jambs around the end opening. Keep a clear path to the bench.
    const u=s*L/2,gap=.85,wing=(D-gap)/2
    for(const v of [-1,1]){
      x(u,v*(gap+wing)/2,1.25,.02,2.1,wing,GL,B.glass)
      x(u,v*gap/2,1.16,.078,2.32,.054,trim.stripe)
      x(u,v*(gap+wing)/2,1,.036,.09,wing,trim.stripe)
    }
    x(u,0,2.29,.085,.075,D,STEEL)
  }else x(s*L/2,0,1.25,.02,2.1,D,GL,B.glass)}
  x(0,0,2.38,1.4,.05,.22,DARK,d);x(0,0,2.35,1.3,.02,.14,HEAT,B.lamps);x(L*.3,0,2.39,.7,.03,.12,LAMP,B.lamps);F.sign(B.signs,a-L/3,b+D/2+.03,top+2.05,1.0,.19,UV.name,1)}
/** stair head over the way down to the tunnel: glass on three sides, open towards +a, steps sinking into a dark well */
export function stairHead(B,F,a,b,top,go,L,w,flat=true){const m=B.m,d=B.d,x=(l,c,y,sa,sy,sb,col,M=m)=>F.box(M,a+l,b+c,top+y,sa,sy,sb,col),h=w/2;
  entrance(B,F,a,b,L/2+.08,h+.08)
  entrance(B,F,a+L/2+.75,b,.75,h)
  F.up(d,a-L/2+.1,a+L/2,b-h+.1,b+h-.1,top+.016,[.015,.016,.018]);
  for(let i=0;i<9;i++){const l=L/2-.25-i*.52,k=.34*Math.pow(.74,i);x(l,0,.03,.1,.015,w-.3,[k,k*.98,k*.93],d);x(l+.07,0,.03,.035,.016,w-.3,[.55*Math.pow(.74,i),.4*Math.pow(.74,i),.02],d)}
  for(const s of[-1,1]){x(0,s*h,.14,L,.28,.16,CONC);x(0,s*h,1.15,L,1.75,.025,GL,B.glass);x(0,s*h,1.02,L,.07,.09,STEEL,d);x(.2,s*(h-.16),.95,L-.5,.05,.05,PALE,d);for(const l of[-L/2,-L/6,L/6,L/2])x(l,s*h,1.45,.09,2.9,.09,DARK)}
  x(-L/2,0,.14,.16,.28,w,CONC);x(-L/2,0,1.45,.025,2.4,w-.1,GL,B.glass);if(flat){x(0,0,2.98,L+.5,.14,w+.4,go?PALE:DARK);x(0,0,3.1,L+.2,.1,w+.1,STEEL);x(L/2+.2,0,2.98,.04,.2,w+.4,go?GREEN:OLIVE)}x(-.3,0,2.89,L*.6,.03,.14,LAMP,B.lamps);
  x(L/2+.1,0,2.6,.06,.5,w-.2,DARK,d);F.cross(B.signs,a+L/2+.14,b,top+2.6,Math.min(2,w-.3),.4,UV.out,1);pool(B,F,a,b,top,L/2+1.5,w+1)}
/** glazed lift shaft with a car parked in it */
export function liftTower(B,F,a,b,top,h,c,s=2.2,clad=false){const x=(l,c2,y,sa,sy,sb,col,M=B.m)=>F.box(M,a+l,b+c2,y,sa,sy,sb,col),e=s/2;
  entrance(B,F,a,b,e+.07,e+.07)
  for(const side of [-1,1])entrance(B,F,a,b+side*(e+.7),.7,.7)
  for(const i of[-e,e])for(const j of[-e,e])x(i,j,top+h/2,.14,h,.14,c);for(let y=2.6;y<h;y+=2.6){for(const j of[-e,e]){x(0,j,top+y,s,.09,.09,c,B.d);x(j,0,top+y,.09,.09,s,c,B.d)}}
  if(clad){
    // Port Credit, May 2026. The glazed lower storey and both entrances
    // remain below the white metal-clad lift overrun.
    const r=e+.12,h0=top+h+.9,h1=h0-.32,base=top+2.56
    F.up(B.m,a-r,a+r,b-r,b+r,h0,WHITE,h1)
    for(const side of [-1,1]){
      const t=side>0?h1:h0,face=(u,y)=>F.P(a+side*u,b+r*side,y)
      B.m.quad(face(-r,base),face(r,base),face(r,t),face(-r,t),WHITE)
      const end=(z,y)=>F.P(a+r*side,b-side*z,y)
      B.m.quad(end(-r,base),end(r,base),end(r,side>0?h0:h1),end(-r,side>0?h1:h0),WHITE)
      x(0,r*side,top+4.36,s+.24,.036,.028,STEEL,B.d)
      x(r*side,0,top+4.36,.028,.036,s+.24,STEEL,B.d)
      x(r*side,0,top+4.2,.028,3.25,.033,STEEL,B.d)
    }
  }else x(0,0,top+h+.12,s+.35,.26,s+.35,c);
  x(0,0,top+1.3,s-.5,2.3,s-.5,[.30,.31,.32]);
  x(0,0,top+2.47,s-.6,.04,s-.6,LAMP,B.lamps);
  // Keep the two existing ground entrances on the across axis, including
  // the wider bridge towers. Stop the plinth and glass at the door frames.
  const wing=e-.7;
  for(const side of[-1,1]){
    const edge=side*e,post=side*(.7+wing/2);
    const visible=clad?2.56:h
    x(edge,0,top+visible/2,.02,visible,s,GL,B.glass);
    if(!clad)x(0,edge,top+(h+2.5)/2,s,h-2.5,.02,GL,B.glass);
    x(post,0,top+.1,wing,.2,s+.1,CONC);
    for(const hand of[-1,1]){
      x(hand*(.7+wing/2),edge,top+1.35,wing,2.3,.02,GL,B.glass);
      x(hand*.64,edge,top+1.13,.12,2.26,.10,STEEL);
      x(hand*.295,side*(e-.045),top+1.13,.55,2.2,.05,hand<0?PALE:[.49,.53,.55]);
    }
    x(0,side*(e-.10),top+1.13,1.16,2.24,.04,DARK);
    x(0,side*(e-.065),top+.015,1.16,.03,.25,STEEL);
    x(0,edge,top+2.38,1.4,.24,.10,DARK);
    x(0,side*(e+.035),top+2.38,.22,.06,.07,LAMP,B.lamps);
    x(side*.64,side*(e+.035),top+1.1,.09,.24,.07,DARK,B.d);
  }
}
/** fence along a platform edge away from the tracks */
export function fence(B,A,C,top,inset,ok){const dx=C[0]-A[0],dz=C[1]-A[1],l=Math.hypot(dx,dz);if(l<2)return;const F=new Frame(dx,dz,A[0],A[1]),b=inset;
  const n=Math.ceil(l/2.4),s=l/n;for(let i=0;i<n;i++){const a=i*s;if(!ok(...F.W(a+s/2,b)))continue;for(const y of[.18,1.08])F.box(B.d,a+s/2,b,top+y,s,.05,.05,STEEL);F.box(B.d,a+.04,b,top+.6,.07,1.2,.07,DARK);for(let x=a+.4;x<a+s;x+=.45)F.box(B.d,x,b,top+.62,.025,.9,.025,STEEL)}}
