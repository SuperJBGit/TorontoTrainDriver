import {track12,stoneApron} from './track12.js'
// The 1929-30 Bush train shed (low deck, a smoke slot over every track, columns on the platforms) and the raised glass atrium
import * as THREE from 'three';import{MB,canvasTex,clamp}from'./util.js';import{mat,strut,block,mesh,P,toUV,toWorld}from'./union_common.js';
export const SHED={u0:-124,u1:232,v0:-56.5,vW:40,vE:34};export const ATR={u0:14,u1:87,v0:-56.5,v1:35};
const BAY=14;
const DECK=[.20,.21,.21],TOP=[.46,.47,.46],STEEL=[.055,.066,.068],FL=[.10,.11,.11],CURB=[.13,.12,.11],WH=[.50,.50,.47],MAST=[.075,.085,.095];
const steelMat=mat('steel',.55),colMat=mat('shcol',.5);
stoneApron(steelMat);
const lampMat=new THREE.MeshBasicMaterial({color:0xfff2d2});
const glassMat=new THREE.MeshLambertMaterial({color:0xbcd6dc,emissive:0x1a2226,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
let panelMat=null;
function panels(){if(panelMat)return panelMat;const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#dfe6e8';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*64,y=j*64,r=g.createRadialGradient(x+32,y+32,4,x+32,y+32,44);r.addColorStop(0,'#ffffff');r.addColorStop(1,'#b7c3c8');g.fillStyle=r;g.fillRect(x+3,y+3,58,58)}
    g.strokeStyle='#59636a';g.lineWidth=4;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke()}g.strokeStyle='rgba(90,100,108,.35)';g.lineWidth=2;for(let i=-4;i<8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+h,h);g.moveTo(i*64,0);g.lineTo(i*64-h,h);g.stroke()}},{repeat:true});
  return panelMat=new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0x777777,side:THREE.DoubleSide})}
/** stand-ins with the shed's real materials for the hidden warm-up views in main.js: an inbound train meets the shed only at the end of its trip */
export function warmShed(add){const p=new THREE.PlaneGeometry(1,1);p.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));
  const c=add(new THREE.InstancedMesh(p,colMat,1));c.castShadow=c.receiveShadow=true;add(new THREE.Mesh(p,steelMat)).castShadow=true;for(const m of[panels(),glassMat,lampMat])add(new THREE.Mesh(p,m)).receiveShadow=true}
// The columns already run west to east. A west-facing camera can leave
// all the rows behind it out of the draw without changing instance order,
// uploading new data or losing off-camera casters in the shadow pass.
function columnRange(mesh){
  const n=mesh.count,clip=new THREE.Matrix4(),frustum=new THREE.Frustum()
  mesh.geometry.computeBoundingBox()
  const bounds=Array.from({length:n},(_,i)=>{
    mesh.getMatrixAt(i,clip)
    return mesh.geometry.boundingBox.clone().applyMatrix4(clip).expandByScalar(.035)
  })
  mesh.onBeforeRender=function(renderer,scene,camera){
    if(!camera.isPerspectiveCamera||camera.isArrayCamera)return
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
    let end=n
    while(end&&!frustum.intersectsBox(bounds[end-1]))end--
    mesh.count=end
  }
  mesh.onAfterRender=()=>{mesh.count=n}
}
/** builds the shed into g a little at a time: every yield is a place to stop until the next picture. Returns the day/night setter. */
export function*trainShed(g,R,W){
  // ---------- what is under us: track centre lines and platforms, in shed coordinates
  const segs=[];let top=0;
  for(const t of W.tiles.values()){if(!t.runs||!t.g)continue;const ox=t.g.position.x,oz=t.g.position.z;for(const r of t.runs){let p=null;for(const q of r.q){const[u,v]=toUV(ox+q.x,-(oz+q.z));const c=[u,v,q.y];
    if(p&&Math.max(u,p[0])>-140&&Math.min(u,p[0])<250&&v>-65&&v<48){segs.push([p,c]);top=Math.max(top,c[2])}p=c}}}
  yield;const lanes=u=>{const o=[];for(const[a,b]of segs)if((a[0]-u)*(b[0]-u)<=0&&a[0]!==b[0])o.push(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]));return o.sort((a,b)=>a-b)};
  const plats=R.platforms.map(p=>{const q=p[4],o=[];for(let i=0;i<q.length;i+=2)o.push(toUV(q[i]/100,q[i+1]/100));return o});
  const platAt=u=>{const all=[];for(const q of plats){const x=[];for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[j],b=q[i];if((a[0]>u)!==(b[0]>u))x.push(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]))}x.sort((a,b)=>a-b);for(let i=0;i+1<x.length;i+=2)all.push([x[i],x[i+1]])}
    all.sort((a,b)=>a[0]-b[0]);const o=[];for(const s of all){const l=o.at(-1);if(l&&s[0]<l[1]+.5)l[1]=Math.max(l[1],s[1]);else o.push([...s])}return o};
  const Y0=clamp(top+5.65,10.3,11),YD=Y0+.8,YT=YD+.3; // lowest steel, deck underside, deck top
  const clear=(u,v)=>W.trackDist(...toWorld(u,v));
  const north=u=>u<ATR.u1?SHED.vW:SHED.vE,inAtr=(u,v)=>u>ATR.u0&&u<ATR.u1&&v<ATR.v1;

  const m=new MB(),lamps=new MB(),cols=[];
  // ---------- column positions, one line of them per cross girder
  const us=[];for(let u=SHED.u0+1;u<ATR.u0-5;u+=BAY)us.push(u);us.push(ATR.u0);for(let u=ATR.u1;u<SHED.u1-8;u+=BAY)us.push(u);us.push(SHED.u1-1);
  const colsAt=u=>{const o=[];for(const[a,b]of platAt(u)){if(b-a<2||a<SHED.v0-1||b>north(u)+2)continue;const n=b-a>13?2:1;for(let k=0;k<n;k++){const c=a+(b-a)*(k+.5)/n;
      for(const d of[0,.6,-.6,1.2,-1.2]){const v=c+d;if(v>SHED.v0+.6&&v<north(u)-.4&&clear(u,v)>2.25){o.push(v);break}}}}
    // the outer edges also stand on columns
    for(const v of[SHED.v0+1,north(u)-1])if(!o.some(x=>Math.abs(x-v)<6)&&clear(u,v)>2.25)o.push(v);return o.sort((a,b)=>a-b)};
  const at=[];for(const u of us){at.push(colsAt(u));yield}

  // ---------- the deck: strips between the smoke slots, built in short pieces so the slots follow the tracks
  const breaks=[];for(let i=0;i+1<us.length;i++){const n=us[i]===ATR.u0?0:Math.max(1,Math.round((us[i+1]-us[i])/BAY));for(let k=0;k<n;k++)breaks.push([us[i]+(us[i+1]-us[i])*k/n,us[i]+(us[i+1]-us[i])*(k+1)/n])}
  breaks.unshift([SHED.u0,us[0]]);breaks.push([us.at(-1),SHED.u1]);breaks.push([ATR.u0,ATR.u1]);
  let last=[];
  for(const[a,b]of breaks){const mid=(a+b)/2,atr=a===ATR.u0&&b===ATR.u1,v0=atr?ATR.v1:SHED.v0,v1=atr?SHED.vW:north(mid);
    let l=lanes(mid);if(l.length)last=l;else l=last;
    const slots=[];for(const v of l){if(v<v0+1.6||v>v1-1.6)continue;const s=slots.at(-1);if(s&&v-.75<s[1]+.7&&v+.75-s[0]<=3.4)s[1]=Math.max(s[1],v+.75);else if(s&&v-.75<s[1]+.7)continue;else slots.push([v-.75,v+.75])}
    let v=v0;for(const s of[...slots,[v1,v1]]){if(s[0]>v){m.quad(P(a,YD,s[0]),P(b,YD,s[0]),P(b,YD,v),P(a,YD,v),DECK);m.quad(P(a,YT,v),P(b,YT,v),P(b,YT,s[0]),P(a,YT,s[0]),TOP)}v=s[1]}
    // duct walls: both faces and the bottom lip
    for(const s of slots)for(const[w,o]of[[s[0],-1],[s[1],1]]){const i=w,j=w+o*.16,lo=YD-.45,hi=YT+.35,x=Math.min(i,j),z=Math.max(i,j);
      m.quad(P(a,lo,x),P(b,lo,x),P(b,hi,x),P(a,hi,x),CURB);m.quad(P(b,lo,z),P(a,lo,z),P(a,hi,z),P(b,hi,z),CURB);m.quad(P(a,lo,z),P(b,lo,z),P(b,lo,x),P(a,lo,x),FL);m.quad(P(a,hi,x),P(b,hi,x),P(b,hi,z),P(a,hi,z),CURB)}
    // ribs across the underside
    let p=v0;for(const s of[...slots,[v1,v1]]){if(s[0]-p>.8){const c=p+.2,d=s[0]-.2,a0=mid-.09,a1=mid+.09,y=YD-.22;m.quad(P(a1,y,d),P(a0,y,d),P(a0,y,c),P(a1,y,c),STEEL);m.quad(P(a0,y,c),P(a0,y,d),P(a0,YD,d),P(a0,YD,c),STEEL);m.quad(P(a1,y,d),P(a1,y,c),P(a1,YD,c),P(a1,YD,d),STEEL)}p=s[1]}yield}

  // ---------- cross girders: plate girders with a shallow arched soffit from column to column
  // Increasing v goes towards negative z. The lower flange faces down.
  const girder=(u,v0,v1,nodes,w,yt,rise)=>{const x=[v0,...nodes.filter(v=>v>v0+.6&&v<v1-.6),v1];for(let i=0;i+1<x.length;i++){const a=x[i],b=x[i+1],n=b-a>5?4:2,r=Math.min(rise,(b-a)*.08),y=k=>Y0+r*Math.pow(Math.sin(Math.PI*clamp(k/n,0,1)),.7),v=k=>a+(b-a)*k/n;
      for(let k=0;k<n;k++){const p=v(k),q=v(k+1),y0=y(k),y1=y(k+1);for(const s of[-1,1]){const f=u+s*w;s>0?m.quad(P(f,y0+.14,p),P(f,y1+.14,q),P(f,yt,q),P(f,yt,p),STEEL):m.quad(P(f,y1+.14,q),P(f,y0+.14,p),P(f,yt,p),P(f,yt,q),STEEL);
            s<0?m.quad(P(u-w-.07,y1,q),P(u-w-.07,y0,p),P(u-w-.07,y0+.14,p),P(u-w-.07,y1+.14,q),FL):m.quad(P(u+w+.07,y0,p),P(u+w+.07,y1,q),P(u+w+.07,y1+.14,q),P(u+w+.07,y0+.14,p),FL)}
          m.quad(P(u+w+.07,y0,p),P(u-w-.07,y0,p),P(u-w-.07,y1,q),P(u+w+.07,y1,q),FL)}
      if(b-a>6)for(const k of[1.3,2.7]){const p=v(k);for(const s of[-1,1]){const f=u+s*(w+.04),p0=p-.05,p1=p+.05,y0=y(k)+.14;s>0?m.quad(P(f,y0,p0),P(f,y0,p1),P(f,yt,p1),P(f,yt,p0),FL):m.quad(P(f,y0,p1),P(f,y0,p0),P(f,yt,p0),P(f,yt,p1),FL)}}}};
  for(let i=0;i<us.length;i++){const u=us[i],edge=u===ATR.u0||u===ATR.u1;girder(u,SHED.v0,north(u),at[i],edge?.16:.12,YD,edge?.5:.55);yield}
  // ---------- beams along the tracks from column head to column head, and the columns themselves
  for(let i=0;i<us.length;i++)for(const v of at[i]){yield;cols.push([us[i],v]);const nx=at[i+1];if(!nx||us[i]===ATR.u0)continue;let w=null;for(const x of nx)if(w===null||Math.abs(x-v)<Math.abs(w-v))w=x;if(w===null||Math.abs(w-v)>3)continue;
    const a=us[i],b=us[i+1];strut(m,[a,YD-.2,v],[b,YD-.2,w],.3,STEEL);strut(m,[a,Y0-.3,v],[a+2,YD-.25,v+(w-v)*2/(b-a)],.14,STEEL);strut(m,[b,Y0-.3,w],[b-2,YD-.25,w-(w-v)*2/(b-a)],.14,STEEL);
    // pendant lamp half way along the bay
    const lu=(a+b)/2,lv=(v+w)/2;if(clear(lu,lv)>2.2){strut(m,[lu,YD-.3,lv],[lu,Y0-.45,lv],.06,STEEL);strut(m,[lu,Y0-.45,lv],[lu,Y0-.62,lv],.5,STEEL,true);lamps.box(lu,Y0-.72,-lv,.36,.2,.36,[1,1,1])}}
  // South perimeter beyond the low platform. The first free-standing
  // column's 2.60 m base ends above a local ground dip at 2.44 m.
  for(const [u,v] of cols)if(u===185&&v===SHED.v0+1)
    block(m,u-.33,u+.33,2.30,2.69,v-.36,v+.36,CURB,false);
  // Carry the full-width dark shoe down to the same footing as the steel.
  // Keep the shoulder at 4.85 m on both sides of the atrium.
  {const c=new MB(),lo=2.6,h=Y0-lo,shoulder=4.85;c.box(0,lo+h/2,0,.22,h,.3,STEEL,0,true);for(const z of[-.19,.19])c.box(0,lo+h/2,z,.34,h,.07,STEEL,0,true);c.box(0,5.1,0,.46,1.6,.56,WH,0,false);c.box(0,(lo+shoulder)/2,0,.6,shoulder-lo,.7,FL,0,true);c.box(0,Y0+.15,0,.55,.5,.62,STEEL,0,false);
    for(const s of[-1,1]){strut(c,[0,Y0-.1,s*.2],[0,Y0+.4,s*.85],.14,STEEL);strut(c,[s*.15,Y0-1.2,0],[s*1.1,Y0+.1,0],.13,STEEL)}
    const im=new THREE.InstancedMesh(c.geo(),colMat,cols.length),M=new THREE.Matrix4();cols.forEach(([u,v],i)=>im.setMatrixAt(i,M.makeTranslation(u,0,-v)));im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();columnRange(im);g.add(im)}yield;
  // ---------- end portals and the long side edges
  for(const[u,out]of[[SHED.u0,-1],[SHED.u1,1]]){const v1=north(u),n=colsAt(u-out);girder(u,SHED.v0,v1,n,.22,YD+.05,.9);block(m,u-.25,u+.25,YD,YT+1.1,SHED.v0,v1,STEEL,false);block(m,u-.4,u+.4,YT+1.1,YT+1.35,SHED.v0-.2,v1+.2,TOP,false);
    for(let v=SHED.v0+2;v<v1-1;v+=4)block(m,u+out*.25-.06,u+out*.25+.06,YD+.15,YT+.95,v,v+2.6,FL,false);
    for(const v of n){strut(m,[u,2.6,v],[u,Y0,v],.4,STEEL);strut(m,[u,Y0-.2,v],[u,Y0+.5,v+1],.16,STEEL);strut(m,[u,Y0-.2,v],[u,Y0+.5,v-1],.16,STEEL)}yield}
  for(const[a,b,v]of[[SHED.u0,SHED.u1,SHED.v0],[SHED.u0,ATR.u1,SHED.vW],[ATR.u1,SHED.u1,SHED.vE]])block(m,a,b,Y0+.2,YT+.5,v-.2,v+.2,CURB,false);
  block(m,ATR.u1-.2,ATR.u1+.2,Y0+.2,YT+.5,SHED.vE,SHED.vW,CURB,false);
  // low ventilator housings on the roof
  for(let u=SHED.u0+20;u<SHED.u1-10;u+=BAY*3,yield)for(let v=-46;v<30;v+=19)if(!inAtr(u,v)&&clear(u,v+6)>2.5)block(m,u,u+5,YT,YT+.6,v+4.5,v+7.5,[.33,.35,.36]);

  // ---------- the glass atrium: billowed translucent roof, clear louvred walls, branching steel masts
  const AY=Y0+6.6,{u0,u1,v0,v1}=ATR,nu=5,nv=6,pos=[],uv=[],idx=[],bu=(u1-u0)/nu,bv=(v1-v0)/nv;
  const h=(fu,fv)=>AY+1.7*Math.pow(Math.sin(Math.PI*fu)*Math.sin(Math.PI*fv),.6);
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const o=pos.length/3,N=5;for(let q=0;q<=N;q++)for(let p=0;p<=N;p++){const u=u0+(i+p/N)*bu,v=v0+(j+q/N)*bv;pos.push(...P(u,h(p/N,q/N),v));uv.push(u/7.3,v/7.3)}
    for(let q=0;q<N;q++)for(let p=0;p<N;p++){const a=o+q*(N+1)+p;idx.push(a,a+1,a+N+2,a,a+N+2,a+N+1)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(idx);rg.computeVertexNormals();
  const pm=panels();mesh(rg,pm,g,false);yield;
  for(let i=0;i<=nu;i++)strut(m,[u0+i*bu,AY-.1,v0],[u0+i*bu,AY-.1,v1],.34,MAST);
  for(let j=0;j<=nv;j++){strut(m,[u0,AY-.1,v0+j*bv],[u1,AY-.1,v0+j*bv],.34,MAST)}
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){yield;const u=clamp(u0+i*bu,u0+.6,u1-.6),v=v0+j*bv;
    // a mast at each node that lands on a platform
    let best=null;for(const[a,b]of platAt(u)){const c=clamp(v,a+1,b-1);if(b-a>2&&Math.abs(c-v)<4.5&&(best===null||Math.abs(c-v)<Math.abs(best-v)))best=c}
    if(best===null||clear(u,best)<2.3)continue;const fork=Y0-.2;strut(m,[u,2.6,best],[u,fork,best],.42,MAST);
    for(const[du,dv]of[[-.3,0],[.3,0],[0,-.22],[0,.22]])strut(m,[u,fork,best],[clamp(u+du*bu,u0,u1),AY,clamp(v+dv*bv,v0,v1)],.22,MAST);
    strut(m,[u,Y0-.9,best],[u,Y0-1.05,best],.6,STEEL,true);lamps.box(u,Y0-1.16,-best,.45,.16,.45,[1,1,1])}
  const gl=new MB(),wall=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/3.6);gl.quad(P(a[0],YT,a[1]),P(b[0],YT,b[1]),P(b[0],AY,b[1]),P(a[0],AY,a[1]),[1,1,1]);
    for(let k=0;k<=n;k++){const u=a[0]+(b[0]-a[0])*k/n,v=a[1]+(b[1]-a[1])*k/n;strut(m,[u,YT,v],[u,AY,v],.13,MAST)}
    for(const y of[YT+.1,YT+2.2,YT+4])strut(m,[a[0],y,a[1]],[b[0],y,b[1]],.14,MAST)};
  wall([u0,v0],[u1,v0]);wall([u1,v0],[u1,v1]);wall([u1,v1],[u0,v1]);wall([u0,v1],[u0,v0]);
  // where the south edge has no platform for a mast, legs from the girders carry it
  yield;track12(m)
  yield;mesh(m,steelMat,g).receiveShadow=false;yield;mesh(gl,glassMat,g,false).renderOrder=3;mesh(lamps,lampMat,g,false);
  return v=>{lampMat.color.setRGB(.8+v*1.2,.76+v*1.0,.62+v*.55);pm.emissive.setRGB(.33+v*.36,.33+v*.24,.33+v*.04);glassMat.emissive.setRGB(.01+v*.14,.015+v*.11,.02+v*.06)}}
