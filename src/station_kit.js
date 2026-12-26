// Shared platform furniture and structures. A Frame is a local (a along, b across) axis pair in station coordinates; nothing here allocates per frame.
import{MB,canvasTex}from'./util.js';import*as THREE from'three';import{U,snowy,pane,MIRROR}from'./materials.js';
export const STEEL=[.20,.22,.23],DARK=[.055,.062,.066],WOOD=[.40,.23,.10],CONC=[.46,.45,.42],PALE=[.66,.67,.66],GREEN=[.11,.33,.08],OLIVE=[.36,.36,.05],ORANGE=[.85,.30,.02],BRICK=[.34,.12,.07],WHITE=[.80,.81,.80],GL=[1,1,1];
const night=(m,k)=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.uN=U.night;s.fragmentShader='uniform float uN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.62)*uN*${k};`)};return m};
export const structMat=night(snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.62,'plat'),'.10');
/** the deck: paving joints on concrete and studs on the yellow strip, worked out in the shader and faded before they shimmer */
export const deckMat=(()=>{const m=new THREE.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.uniforms.uWt=U.wet;s.uniforms.uN=U.night;s.uniforms.uRich=U.rich;s.uniforms.uSky=U.sky;
  s.vertexShader='varying float vUp;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal.y;vP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying float vUp;varying vec3 vP;uniform float uSn,uWt,uN,uRich;uniform vec3 uSky;float pool;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader.replace('void main() {',MIRROR+'void main() {').replace('#include <color_fragment>',`#include <color_fragment>
{vec2 q=vP.xz;float fw=max(fwidth(q.x),fwidth(q.y));if(vUp>.9){
 if(vColor.r>.5&&vColor.b<.25){vec2 d=fract(q/.11)-.5;diffuseColor.rgb*=1.-.35*smoothstep(.34,.2,length(d))*clamp(1.-fw*14.,0.,1.);}
 else{vec2 g=abs(fract(q/1.6)-.5)*1.6;float j=smoothstep(.02+fw,.02,.8-max(g.x,g.y));float h=fract(sin(dot(floor(q/1.6),vec2(12.9,78.2)))*4375.);diffuseColor.rgb*=(1.-.3*j*clamp(1.-fw*1.5,0.,1.))*(.94+.1*h);}
 pool=0.;if(uRich>1.5&&uWt>.01)pool=uWt*(1.-uSn)*smoothstep(.56,.66,ns(q*.7)*.7+ns(q*2.3)*.3);   // puddles, on High
 diffuseColor.rgb*=(1.-.28*uWt)*(1.-.35*pool);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.82),uSn*(vColor.b<.25?.25:.62));}}`)
  .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.62)*uN*.10;
if(uRich>.5&&uWt>.01&&vUp>.9){vec3 v=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,v),0.,1.),4.);   // wet: the sky at a low angle, and the lamps by night
 totalEmissiveRadiance+=(skyAt(inverseTransformDirection(reflect(-v,normal),viewMatrix),uSky*(1.-uN*.7))+vec3(.5,.38,.2)*uN*.35)*uWt*(1.-uSn)*mix(f*.4,.06+f*.75,pool);}`)};m.customProgramCacheKey=()=>'deck';return m})();
export const glassMat=pane(new THREE.MeshLambertMaterial({color:0x9fb9bd,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}),'pane');
export const lampMat=new THREE.MeshBasicMaterial({vertexColors:true});
export const LAMP=[1,.93,.74],HEAT=[1,.32,.06];
export const poolMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:canvasTex(128,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(x+.5)/w*2-1,b=(y+.5)/h*2-1,v=Math.max(0,1-a*a)**2*(1-.45*b*b),i=(y*w+x)*4;d.data.set([255*v,226*v,170*v,255],i)}g.putImageData(d,0,0)})});
/** one atlas per station: name blade, departure board, operator badge, way-out blade */
export const UV={name:[0,0,512,96],board:[0,96,384,128],badge:[384,96,128,128],out:[0,224,320,64],up:[320,224,192,64]};
/** the line on a GO station's departure boards, and where its trains go. Times on the boards are made up */
const LW=['Lakeshore West','Hamilton'],NI=['Lakeshore West','Niagara Falls'],LE=['Lakeshore East','Oshawa'],ST=['Stouffville','Old Elm'],KI=['Kitchener','Kitchener'],MI=['Milton','Milton'],BR=['Barrie','Allandale Waterfront'],RH=['Richmond Hill','Bloomington'];
const CALLS={};for(const[l,s]of[[LW,'Exhibition,Mimico,Long Branch,Port Credit,Clarkson,Oakville,Bronte,Appleby,Burlington,Aldershot,Hamilton'],[NI,'West Harbour,Confederation,St. Catharines,Niagara Falls'],[LE,'Danforth,Scarborough,Eglinton,Guildwood,Rouge Hill,Pickering,Ajax,Whitby,Oshawa'],[ST,'Kennedy,Agincourt,Milliken,Unionville,Centennial,Markham,Mount Joy,Stouffville,Old Elm'],[KI,'Bloor,Mount Dennis,Weston,Etobicoke North,Malton,Bramalea,Brampton,Mount Pleasant,Georgetown,Acton,Guelph Central,Kitchener'],[MI,'Kipling,Dixie,Cooksville,Erindale,Streetsville,Meadowvale,Lisgar,Milton'],[BR,'Downsview Park,Rutherford,Maple,King City,Aurora,Newmarket,East Gwillimbury,Bradford,Barrie South,Allandale Waterfront'],[RH,'Oriole,Old Cummer,Langstaff,Richmond Hill,Gormley,Bloomington']])for(const n of s.split(','))CALLS[n]=l;
// Hamilton, West Harbour and Niagara Falls share the trunk and the same line ID.
export function signAtlas(name,go,terminal){
  const[line,destination]=CALLS[name.replace(/ GO$/,'')]||['GO Transit'];
  const branch=terminal==='West Harbour'||terminal==='Niagara Falls'?terminal:'Hamilton';
  const far=line==='Lakeshore West'&&terminal?branch:destination;
  return canvasTex(512,288,(g,w,h)=>{const R=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)},T=(t,x,y,f,c,al='center',mw)=>{g.fillStyle=c;g.font=f;g.textAlign=al;g.fillText(t,x,y,mw)};
  R(0,0,512,96,go?'#232b28':'#1d2024');R(0,86,512,10,go?'#4f9a2f':'#a8a42c');g.fillStyle=go?'#4f9a2f':'#a8a42c';g.beginPath();g.arc(52,43,30,0,7);g.fill();T(go?'GO':'UP',52,55,'bold 34px Arial','#fff');T(name,296,62,'bold 52px Arial','#fff','center',400);
  R(0,96,384,128,'#05070a');T(go?line:'UP Express',12,124,'bold 24px Arial','#fff','left');T('13:07',372,124,'bold 24px Arial','#fff','right');R(8,134,368,2,'#566');
  const rows=go?far?[['13:16','Union','Plat 1'],['13:22',name.replace(/ GO$/,'')===far?'Union':far,'Plat 2'],['13:46','Union','Plat 1']]:[['13:16','Oshawa','Plat 6'],['13:22',branch,'Plat 10'],['13:34','Kitchener','Plat 4']]:[['13:07','Pearson','on time'],['13:12','Union','on time'],['13:22','Pearson','on time']];rows.forEach((r,i)=>{const y=162+i*25;T(r[0],12,y,'bold 21px monospace','#ffb33a','left');T(r[1],104,y,'21px Arial','#ffb33a','left',186);T(r[2],372,y,'19px Arial','#8fd46a','right')});
  R(384,96,128,128,go?'#2f7d32':'#1d2024');g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.arc(448,160,46,0,7);g.stroke();T(go?'GO':'UP',448,179,'bold 52px Arial',go?'#fff':'#d8d240');
  R(0,224,320,64,go?'#232b28':'#1d2024');T('\u2190 Way out / Sortie',160,265,'bold 29px Arial','#fff');R(320,224,192,64,'#1d2024');T('UP Express',416,265,'bold 30px Arial','#d8d240')})}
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
    const U0=u/512,U1=(u+uw)/512,V0=1-(v+vh)/288,V1=1-v/288;M.u.push(U0,V0,U1,V0,U1,V1,U0,V1)}
  /** sign standing across the platform, facing along +/- a */
  cross(M,a,b,y,w,h,uv,face=1){new Frame(-this.az,this.ax,...this.W(a,b)).sign(M,0,0,y,w,h,uv,face)}
}
/** builders for one station: deck, structure, small detail, glass, lamps, light pools, signs */
export const builders=()=>({deck:new MB(),m:new MB(),d:Object.assign(new MB(),{open:true}), // small things go without bottom faces
  glass:new MB(),lamps:new MB(),pools:new MB(),signs:new MB()});
export function pool(B,F,a,b,top,la,w){const n=B.pools,q=(l,d)=>F.P(a+l,b+d,top+.02),k=w/2-.1;n.quad(q(-la,-k),q(la,-k),q(la,k),q(-la,k),GL);n.u.push(0,0,1,0,1,1,0,1)}
// ---------- furniture (all on the platform; callers have checked the footprint)
export function bench(B,F,a,b,top,go){const d=B.d,c=go?WOOD:[.30,.31,.32];for(const s of[-.75,.75]){F.box(d,a+s,b,top+.22,.07,.44,.46,DARK);F.box(d,a+s,b-.2,top+.66,.05,.5,.05,DARK)}
  for(const k of[-.14,0,.14])F.box(d,a,b+k,top+.46,1.75,.04,.11,c);for(const y of[.68,.84])F.box(d,a,b-.22,top+y,1.75,.11,.035,c);for(const s of[-.86,0,.86])F.box(d,a+s,b,top+.62,.05,.05,.44,STEEL)}
export function bins(B,F,a,b,top){const d=B.d;[[.04,.12,.26],[.10,.25,.07],[.07,.07,.08]].forEach((c,i)=>{const x=a+(i-1)*.46;F.box(d,x,b,top+.48,.42,.96,.42,c);F.box(d,x,b,top+1,.46,.08,.46,STEEL);F.box(d,x,b+.215,top+.78,.24,.1,.01,DARK);F.box(d,x,b-.215,top+.78,.24,.1,.01,DARK)})}
export function ticket(B,F,a,b,top,go){const d=B.d,c=go?[.06,.20,.08]:[.04,.045,.05];F.box(d,a,b,top+.85,.8,1.7,.55,c);F.box(d,a,b,top+1.73,.86,.07,.62,STEEL);for(const s of[-1,1]){F.box(B.lamps,a-.12,b+s*.281,top+1.3,.36,.28,.01,[.20,.55,.75]);F.box(d,a+.22,b+s*.28,top+1.22,.18,.4,.012,PALE);F.box(d,a-.12,b+s*.285,top+.92,.36,.14,.03,STEEL)}}
export function reader(B,F,a,b,top){const d=B.d;F.box(d,a,b,top+.55,.12,1.1,.12,STEEL);F.box(d,a,b,top+1.2,.22,.3,.18,[.05,.28,.10]);for(const s of[-1,1])F.box(B.lamps,a,b+s*.095,top+1.24,.12,.1,.008,[.35,.9,.4])}
export function lampPole(B,F,a,b,top,w){const m=B.m,d=B.d;F.box(m,a,b,top+2.9,.13,5.8,.13,STEEL);F.box(d,a,b,top+.25,.34,.5,.34,CONC);F.box(d,a,b,top+5.75,.1,.08,1.3,STEEL);
  for(const s of[-.6,.6]){F.box(d,a,b+s,top+5.68,.34,.1,.4,DARK);F.box(B.lamps,a,b+s,top+5.62,.26,.04,.32,LAMP)}
  for(const s of[-1,1]){F.box(d,a+s*.16,b,top+3.7,.2,.2,.14,PALE);F.box(d,a+s*.29,b,top+3.7,.08,.28,.22,PALE)}F.box(d,a,b+.14,top+4.4,.14,.14,.16,DARK);pool(B,F,a,b,top,7,w)}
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
  for(const l of[-L/2,-L/6,L/6,L/2])for(const c of[-D/2,D/2])x(l,c,1.2,.09,2.4,.09,fr);if(flat){x(0,0,2.47,L+.4,.1,D+.4,go?PALE:DARK);x(0,0,2.57,L*.9,.1,D*.7,STEEL)}
  if(flat)for(const c of[-D/2-.2,D/2+.2])x(0,c,2.47,L+.4,.14,.03,go?GREEN:OLIVE);for(const c of[-D/2,D/2])x(0,c,2.3,L,.07,.07,fr,d);x(0,-D/2,.12,L,.05,.05,fr,d);
  // Contrasting safety stripe on older glass shelters. Split the front around the open middle third.
  if(trim?.stripe){
    const c=trim.stripe;
    x(0,-D/2,1,L,.09,.036,c);
    for(const s of[-1,1]){x(s*L/3,D/2,1,L/3,.09,.036,c);x(s*L/2,0,1,.036,.09,D,c)}
  }else x(0,-D/2,1,L,.05,.05,go?GREEN:OLIVE,d);
  x(0,-D*.2,.47,L*.65,.06,.4,WOOD,d);for(const l of[-L*.28,L*.28])x(l,-D*.2,.23,.07,.45,.34,fr,d);
  x(0,-D/2,1.25,L,2.1,.02,GL,B.glass);for(const s of[-1,1]){x(s*L/3,D/2,1.25,L/3,2.1,.02,GL,B.glass);x(s*L/2,0,1.25,.02,2.1,D,GL,B.glass)}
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
export function liftTower(B,F,a,b,top,h,c,s=2.2){const x=(l,c2,y,sa,sy,sb,col,M=B.m)=>F.box(M,a+l,b+c2,y,sa,sy,sb,col),e=s/2;
  entrance(B,F,a,b,e+.07,e+.07)
  for(const side of [-1,1])entrance(B,F,a,b+side*(e+.7),.7,.7)
  for(const i of[-e,e])for(const j of[-e,e])x(i,j,top+h/2,.14,h,.14,c);for(let y=2.6;y<h;y+=2.6){for(const j of[-e,e]){x(0,j,top+y,s,.09,.09,c,B.d);x(j,0,top+y,.09,.09,s,c,B.d)}}
  x(0,0,top+h+.12,s+.35,.26,s+.35,c);
  x(0,0,top+1.3,s-.5,2.3,s-.5,[.30,.31,.32]);
  x(0,0,top+2.47,s-.6,.04,s-.6,LAMP,B.lamps);
  // Keep the two existing ground entrances on the across axis, including
  // the wider bridge towers. Stop the plinth and glass at the door frames.
  const wing=e-.7;
  for(const side of[-1,1]){
    const edge=side*e,post=side*(.7+wing/2);
    x(edge,0,top+h/2,.02,h,s,GL,B.glass);
    x(0,edge,top+(h+2.5)/2,s,h-2.5,.02,GL,B.glass);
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
