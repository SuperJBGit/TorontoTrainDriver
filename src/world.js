import{cityCells,cityLots,paintCity}from'./city_ground.js';
const urbanLots=new WeakMap()
import{onUnionFloor,paintUnion,unionTile}from'./union_floor.js';
import {harbourLand,count as shorePoints} from './harbour_land.js'
import{shedProfile,shedFace}from'./shed_face.js';
import {warmFruit,fruitBatches,showFruit} from './fruit_rows.js'
import {canopyMesh,canopyMaterial} from './land_canopy.js'
import {paintLand} from './land_paint.js'
import {paintBanks} from './land_banks.js'
import {surfaceWater} from './culvert_water.js'
import{verifiedFront}from'./verified_fronts.js';
import{FarCrowns}from'./far_crowns.js';
import{prepareSubset,updateSubset,shadowSubset}from'./tree_subset.js';
import{loadPack}from'./packs.js';
import{fading,farTree,nearTree,treeReach,setTreeReach}from'./fade.js';
import{crossingEnds}from'./crossing_ends.js';
import {roadCover,highwayEnds,bankFaces} from './roadCover.js'
import{garage}from'./garage.js';
import{trackSide,wallKit,chimney}from'./building_kit.js';
import{lowerDon,bank,bed}from'./don.js';
import{paintRoads,markRoads,motorways,onMotorway}from'./roads.js';
import * as THREE from 'three';import{skipBuilding}from'./union.js';import{roadBridges,railBridge}from'./bridges.js';import{hasFoot}from'./footbridges.js';import{LOOKS}from'./tower_looks.js';import{bridgeMat,fenceMat}from'./bridge_kit.js';import{trackGeo,packRuns,openGeo,bytes,heightAt,cutKey}from'./track_worker.js';import{MB,rnd,hex,clamp,canvasTex}from'./util.js';import{updateTrackEdges}from'./track_edges.js';import{TS,tileContext}from'./corridor_tile.js';import{U,groundMat,farMat,buildMat,vcMat,vcMat2,railMat}from'./materials.js';import{bedMat,tieMat,tieGeo,clipGeo,footGeo,gearMat,PITCH,FIRST,TOP}from'./trackmat.js';
const TREE_SHADOW=7,treeClip=new THREE.Frustum(),treeView=new THREE.Matrix4(),treeBounds=new THREE.Sphere();
// Dense tiles can contain hundreds of trees beyond the shader's near fade.
// Keep the original instances for distance and shadows. Compact just the leafy
// pass after 16 m of travel, with an overlap so nothing visible is dropped.
function leafyRange(tree,x,z,reach){
  const hi=tree.leafy;
  if(!hi.compact)return;
  const dx=x-hi.lastX,dz=z-hi.lastZ;
  if(hi.reach===reach&&dx*dx+dz*dz<256)return;
  hi.lastX=x;hi.lastZ=z;hi.reach=reach;
  const A=tree.instanceMatrix.array,C=tree.instanceColor.array,
    B=hi.instanceMatrix.array,D=hi.instanceColor.array,r2=(reach+24)**2;
  let n=0;
  for(let i=0;i<tree.count;i++){
    const u=i*16,dx=A[u+12]-x,dz=A[u+14]-z;
    if(dx*dx+dz*dz>r2)continue;
    for(let j=0;j<16;j++)B[n*16+j]=A[u+j];
    for(let j=0;j<3;j++)D[n*3+j]=C[i*3+j];
    n++;
  }
  hi.count=n;hi.instanceMatrix.needsUpdate=hi.instanceColor.needsUpdate=true;
}
// Three r188 uses the light camera mask when a non-default layer is enabled.
// Keep layer zero for ordinary casters and reserve layer 7 for low-poly crowns.
function treeShadow(tree){
  const shadow=new THREE.InstancedMesh(treeDistant[tree.crown],treeMat,0);
  shadow.instanceMatrix=tree.instanceMatrix;shadow.count=tree.count;
  shadow.boundingSphere=tree.boundingSphere;shadow.layers.set(TREE_SHADOW);
  shadow.castShadow=true;tree.add(shadow);tree.shadowProxy=shadow;
}
const BR=['#8d5a44','#9b6a50','#7d4b3b','#a88b6e','#b7a68c','#8f8478','#6f5a50','#a5715a'].map(hex),CO=['#a9a59c','#bdb8ad','#8f8d88','#c8c2b4','#9d9489','#a89c8c'].map(hex),GL=['#6f8796','#5d7383','#7d929c','#8b9aa3','#566878','#93a4a8'].map(hex),IN=['#a7a9a8','#bfbdb6','#8b9298','#b3a893','#9aa3a5'].map(hex),RF=['#5a5550','#6d6a66','#4d4a49','#7b7670','#8a8680'].map(hex),SH=['#4a4542','#5b4a42','#3f4146','#6a564b'].map(hex);
const BAY=[[3.6,1],[3.1,2],[7,1],[1.6,4],[3.8,2]];   // metres a window bay takes up, and bays to a shop, by style: house, walk-up, shed, glass, slab (materials.js draws them)
/** the blocks whose real look is known: first corner and height -> [style, colour, tinted glass] */
const KNOWN=new Map();for(const k in LOOKS){const g=k[0],c=k.length>1?hex('#'+[...k.slice(1)].map(v=>v+v).join('')):null;for(const b of LOOKS[k].split(' '))KNOWN.set(b,[g==='g'||g==='G'?3:4,c,g==='g'?10:0])}
const EAVE=[.36,.35,.32];
/** does a footprint fill most of the rectangle along its longest wall? If not, a ridged roof would hang over nothing */
const fills=(P,ar)=>{let l=0,x=1,z=0,a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;P.forEach((p,i)=>{const q=P[(i+1)%P.length],k=Math.hypot(q[0]-p[0],q[1]-p[1]);if(k>l){l=k;x=(q[0]-p[0])/k;z=(q[1]-p[1])/k}});
  for(const p of P){const a=p[0]*x+p[1]*z,b=p[1]*x-p[0]*z;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}return ar>.6*(a1-a0)*(b1-b0)};
/** extrude footprint (flat [e,n,...] in decimetres) */
// Street-facing walls are inferred from a plan view. At railway cuttings a
// single shop row can float over one storey at one end and bury its doors at
// the other. Keep the usual windows, but suppress that row and its awnings.
// Sample at half a fine grid cell. Never infer a slope from clamped tile edges.
function splitGrade(t,q,i,base){
  const a=i*2,b=(a+2)%q.length,x=q[a]/10,y=q[a+1]/10,u=q[b]/10,v=q[b+1]/10;
  if(Math.min(x,y,u,v)<0||Math.max(x,y,u,v)>500)return false;
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/2.5));
  let high=false,low=false;
  for(let k=0;k<=n;k++){
    const h=heightAt(t,x+(u-x)*k/n,-y-(v-y)*k/n);
    if(h>base+.5)high=true;
    if(h<base-2.5)low=true;
    if(high&&low)return true;
  }
  return false
}
/** A building's level and the ground under it come from two surveys, and on slopes they differ by metres. One whose foot
 *  is clear of the ground all round is set down on it; the walls of the others reach down to their lowest corner */
export function seated(t,b){
  if(b[2])return b;   // a part held up by others
  const q=b[3];let lo=1e9,hi=-1e9;for(let i=0;i<q.length;i+=2){const y=heightAt(t,Math.max(0,Math.min(500,q[i]/10)),-Math.max(0,Math.min(500,q[i+1]/10)));if(y<lo)lo=y;if(y>hi)hi=y}
  const base=b[0]/10,on=base-hi>1?hi+.2:base;
  const r=on===base&&lo>=base-3?b:[Math.round(on*10),b[1],b[2],q,b[4],Math.min(on-3,lo-.3),b[6]]
  const street=r[4];
  if(!street?.length)return r;
  let kept;
  for(let j=0;j<street.length;j++){
    if(splitGrade(t,q,street[j],r[0]/10))kept??=street.slice(0,j);
    else kept?.push(street[j])
  }
  if(!kept)return r;
  const out=r.slice();out[4]=kept;return out
}
// 81 Bay St, Toronto massing ID 2604. The railway side is a concrete crash
// wall supporting the park (Canadian Consulting Engineer, Sep/Oct 2021 p27,
// SkyriseToronto CIBC Square #3166, 11 Jan 2019). Full 11.1 m height, joints, piers and
// coping depth are estimates. Preserve the north return and roof outline.
function bayPodium(m,P,base,foot,top){
  const plain=Array(4).fill([0,-9,5,0]),concrete=[.32,.313,.295],joint=[.122,.126,.122];
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);
    const V=(x,y,d=0)=>[a[0]+(dx*x-dz*d)/l,y,a[1]+(dz*x+dx*d)/l];
    const face=(x,r,y,t,d,col)=>m.quad(V(x,y,d),V(r,y,d),V(r,t,d),V(x,t,d),col,plain);
    if(i===5||i===6||i===13||i===14||i===42||i===44){
      // Metrolinx, Nov 30 2020, Bay St entrance. Two levels of curtain wall.
      const u=64*1.6*(i%16),e=u+1.6*Math.max(1,Math.round(l/1.6)),sill=base+.65;
      const pane=(x,y)=>[x,y,13.5,11.25]; // skip the generic loading door
      face(0,l,foot,sill,0,[.16,.17,.17]);
      m.quad(V(0,sill),V(l,sill),V(l,top),V(0,top),[.088,.153,.178],
        [pane(u,4.2),pane(e,4.2),pane(e,11.25),pane(u,11.25)]);
      continue;
    }
    if(i<34||i>37){face(0,l,foot,top,0,concrete);continue}
    const seat=top-.54,count=Math.max(1,Math.round(l/(i===34?7.8:3.9))),step=l/count;
    // Coplanar pour breaks. No overlapping decals or windows in the wall.
    face(0,l,foot,base+2.25,0,[.195,.187,.175]);
    for(let row=0;row<3;row++){
      const y=base+2.25+(seat-base-2.25)*row/3,t=base+2.25+(seat-base-2.25)*(row+1)/3;
      face(0,l,y,y+.026,0,joint);
      for(let j=0;j<count;j++){
        const x=step*j,r=step*(j+1),shade=.93+((i*3+row*5+j*11)%7)*.018;
        face(x,r-.024,y+.026,t,0,concrete.map(v=>v*shade));
        face(r-.024,r,y+.026,t,0,joint);
        if(i===36){
          const h=y+.67;
          for(const q of [x+.53,r-.53])face(q-.02,q+.02,h-.02,h+.02,.009,[.082,.081,.076]);
          const stain=concrete.map(v=>v*(shade-.055)),b=r-.23;
          m.quad(V(b-.05,t-.45-((j+row)%3)*.21,.008),V(b,t-.51,.008),
            V(b+.04,t,.008),V(b-.12,t,.008),stain,plain);
        }
      }
    }
    for(let j=1;j<count;j+=2){
      const x=j*step-.17,r=x+.34;
      face(x,r,foot,seat,.075,[.355,.345,.327]);
      m.quad(V(x,foot),V(x,foot,.075),V(x,seat,.075),V(x,seat),joint,plain);
      m.quad(V(r,foot,.075),V(r,foot),V(r,seat),V(r,seat,.075),joint,plain);
    }
    face(0,l,seat,top,.14,[.24,.245,.242]);
    m.quad(V(0,seat),V(l,seat),V(l,seat,.14),V(0,seat,.14),joint,plain);
    m.quad(V(0,top,.14),V(l,top,.14),V(l,top),V(0,top),concrete,Array(4).fill([0,0,9,0]));
    m.quad(V(0,seat),V(0,seat,.14),V(0,top,.14),V(0,top),concrete,plain);
    m.quad(V(l,seat,.14),V(l,seat),V(l,top),V(l,top,.14),concrete,plain);
  }
}
export function addBuilding(m,rec,ox=0,oz=0,kit=null,only=false,place=null,quality=0){
  const[b,h0,mh0,q,street,foot]=rec,n=q.length/2,h=h0/10,base=b/10,mh=mh0/10,R=rnd(q[0]*7+q[1]*13+h0),P=[];let ar=0,cx=0,cz=0;
  for(let i=0;i<n;i++)P.push([ox+q[i*2]/10,oz-q[i*2+1]/10]);
  for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];ar+=a[0]*c[1]-c[0]*a[1];cx+=a[0];cz+=a[1]}ar=Math.abs(ar)/2;cx/=n;cz/=n;
  const pick=a=>a[R()*a.length|0];let st,col;const sd=(1+(R()*250|0))/256;
  const house=h<11.5&&ar<270&&!mh;
  if(house){st=0;col=pick(R()<.75?BR:CO)}else if(h<16&&ar>1800){st=2;col=pick(IN)}else if(h<26){st=1;col=pick(R()<.6?BR:CO)}else if(h>70?R()<.72:R()<.35){st=3;col=pick(GL)}else{st=4;col=pick(CO)}let tint=0;const own=KNOWN.get(q[0]+','+q[1]+','+h0);if(own){if(!house&&(h>=16||st!==2))st=h<26&&own[0]===4?1:own[0];if(own[1]||!house)col=own[1]??GL[(q[0]+q[1])%GL.length];if(st===3)tint=own[2]}
  const j=.88+R()*.2;{const g=(col[0]*.3+col[1]*.6+col[2]*.1)*.3;col=own?col.map(v=>v*(.94+(j-.88)*.6)):col.map(v=>(v*.7+g)*j)}
  // Preserve verified apartment windows on large homes raised above the industrial fallback.
  const mapped=st===2||(!mh&&ar>1800&&h>=16)?verifiedFront(h0,mh0,q):0;
  if(mapped)st=mapped;
  let top=base+h;const pitched=house&&n<=10&&ar>28&&fills(P,ar);let wt=pitched?base+h*.74:top;const y0=mh?base+mh:foot??base-3,[bay,unit]=BAY[st];let block=0,seen=false;
  const profile=place&&st===2&&!own&&!mapped&&!mh&&shedProfile(place,b,h0,q);
  const terminal=b===838&&h0===266&&n===31&&q[0]===5039&&q[1]===3109
  if(h0===111&&!mh0&&n===46&&q[0]===2238&&q[1]===4740&&q[72]===2286&&q[73]===5166&&q[74]===2133&&q[75]===5120){
    if(!only)bayPodium(m,P,base,y0,top);
  }else if(!terminal) for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.05)continue;const H=wt-base,front=!mapped&&street?.includes(i),z=st+sd+(front?20:0)+tint;
    // whole window bays from corner to corner, none on a sliver; a street front holds whole shops, and its first bay the door
    const k=front&&l>unit*bay*.6?Math.max(1,Math.round(l/bay/unit))*unit:Math.round(l/bay),u=64*bay*(block++&15),e=u+Math.max(k*bay,.01);
    if(!only&&profile?.[i]){m.hasSheds=true;shedFace(m,a,c,l,col,base,y0,wt,sd,profile[i],quality,front,u,e)}
    else if(!only)m.quad([a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],wt,c[1]],[a[0],wt,a[1]],col,[[u,y0-base,z,H],[e,y0-base,z,H],[e,H,z,H],[u,H,z,H]]);if(!mapped&&kit?.(a,c)){seen=true;wallKit(m,a,c,l,{st,sd,col,H,base,mh,k,bay,front,block:(block-1)&15})}}
  if(only&&!(pitched&&seen))return;
  if(terminal)garage(m,P,base,top);
  const rc=pick(pitched?SH:RF),none=[0,0,9,0];
  if(pitched){let bl=0,dx=1,dz=0;for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>bl){bl=l;dx=(c[0]-a[0])/l;dz=(c[1]-a[1])/l}}
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of P){const a=p[0]*dx+p[1]*dz,b=-p[0]*dz+p[1]*dx;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
    if(b1-b0>a1-a0){[dx,dz]=[-dz,dx];[a0,a1,b0,b1]=[b0,b1,-a1,-a0]}
    const e=.35,W=(a,b,y)=>[a*dx-b*dz,y,a*dz+b*dx],mid=(b0+b1)/2,ry=top+.6,hip=R()<.45?(b1-b0)*.4:0;a0-=e;a1+=e;b0-=e;b1+=e;const ey=wt-.15,A=[none,none,none,none];
    if(only){if(sd*37.7%1<.6)chimney(m,W,a0+hip+.6+(a1-a0-2*hip)*.22,mid,ry,base,sd,col);return}
    m.quad(W(a0,b1,ey),W(a1,b1,ey),W(a1-hip,mid,ry),W(a0+hip,mid,ry),rc,A);m.quad(W(a1,b0,ey),W(a0,b0,ey),W(a0+hip,mid,ry),W(a1-hip,mid,ry),rc,A);
    m.quad(W(a0,b0,ey),W(a1,b0,ey),W(a1,b1,ey),W(a0,b1,ey),EAVE,A);   // closed from below: the roof is a rectangle, the walls may leave a corner of it open
    const gc=hip?rc:col,z=5+sd,y=ey-base,t=ry-base,hw=(b1-b0)/2,w=(t-y>2.1&&hw>3?200:400)+y,g=hip?A:[[-hw,y,z,w],[hw,y,z,w],[0,t,z,w],[0,t,z,w]];   // a gable carries the wall's brick up to the ridge
    m.quad(W(a0,b0,ey),W(a0,b1,ey),W(a0+hip,mid,ry),W(a0+hip,mid,ry),gc,g);m.quad(W(a1,b1,ey),W(a1,b0,ey),W(a1-hip,mid,ry),W(a1-hip,mid,ry),gc,g);return}
  const roof=(Q,y,c)=>{const V=Q.map(p=>new THREE.Vector2(p[0],-p[1])),t=THREE.ShapeUtils.triangulateShape(V,[]),o=Q.map(p=>m.v(p[0],y,p[1],0,1,0,c,none));for(const f of t){const[a,b,d]=f,A=V[a],B=V[b],D=V[d];(B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x)>0?m.i.push(o[a],o[b],o[d]):m.i.push(o[a],o[d],o[b])}};
  roof(P,top,rc);
  // Surveyed roofs carry their OSM way in field 6. Their top already includes the measured roof profile.
  if(!terminal&&!rec[6]&&h>18&&ar>250){const k=.34+R()*.2,mx=P.map(p=>[cx+(p[0]-cx)*k,cz+(p[1]-cz)*k]),hh=h>60?5:3;for(let i=0;i<n;i++){const a=mx[i],c=mx[(i+1)%n];m.quad([a[0],top,a[1]],[c[0],top,c[1]],[c[0],top+hh,c[1]],[a[0],top+hh,a[1]],rc.map(v=>v*1.15),[none,none,none,none])}roof(mx,top+hh,rc)}
}
// Two crowns: a broad one and a tall narrow one. [x,y,z,radius] of four clumps, metres. A far tree has 92 triangles, a near one 156
const CROWN=[[[0,4.3,0,2.1],[1.25,3.5,.8,1.5],[-1.15,3.7,-.7,1.55],[.15,5.8,-.25,1.45]],[[-.35,3.75,.3,1.6],[.5,4.6,-.35,1.8],[-.3,5.6,.1,1.75],[.15,6.75,0,1.35]]];
const SOLID=1/256;   // a place in the picture of sprigs that is solid white: for bark and the core
const CARDS=8,mkTree=(kind,lo,cards)=>{const m=new MB(),leaf=[],uv=[],bark=[.13,.10,.08];
  // the trunk: four tapering sides, then two limbs up into the crown
  const face=(A,n)=>{const[a,b,c]=A,u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]),d=(u[1]*w[2]-u[2]*w[1])*n[0]+(u[2]*w[0]-u[0]*w[2])*n[1]+(u[0]*w[1]-u[1]*w[0])*n[2],q=(d<0?[a,c,b]:A).map(v=>m.v(...v,...n,bark));m.i.push(...q);leaf.push(0,0,0)};
  const top=kind?3:2.6,c4=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let k=0;k<4;k++){const[a,b]=c4[k],[c,d]=c4[(k+1)%4],n=[(a+c)/2,.05,(b+d)/2],p=[a*.17,-.3,b*.17],q=[c*.17,-.3,d*.17],P=[a*.1,top,b*.1],Q=[c*.1,top,d*.1];face([p,q,Q],n);face([p,Q,P],n)}
  for(const[x,z]of[[1,.55],[-.95,-.6]]){const t=[x,top+1.1,z],a=[z*.09,1.5,-x*.09],b=[-z*.09,1.62,x*.09];face([a,b,t],[-z*.6,0,x*.6]);face([a,b,t],[z*.6,0,-x*.6])}
  const blob=(cx,cy,cz,r,sd)=>{const g=lo===2?new THREE.OctahedronGeometry(1.08):new THREE.IcosahedronGeometry(1,lo||cards?0:1),P=g.attributes.position,R=rnd(sd),J={};for(let i=0;i<P.count;i+=3){const v=[];for(let k=0;k<3;k++){const x=P.getX(i+k),y=P.getY(i+k),z=P.getZ(i+k),q=[x,y,z].map(t=>Math.round(t*50)).join(),j=J[q]??=.8+R()*.38,sh=.62+.38*(y*.5+.5);
      const l=Math.hypot(x,y+.35,z);v.push(m.v(cx+x*r*j,cy+y*r*j*.92,cz+z*r*j,x/l*.8,(y+.35)/l,z/l*.8,[.105*sh*(.9+j*.2),.165*sh*(.8+j*.25),.055*sh]));leaf.push(1)}m.i.push(...v)}};
  // panels of leaves round a clump, each turned a little its own way. Their normals point out from the clump, so it takes the light as one soft shape
  const sprigs=(cx,cy,cz,r,sd)=>{const R=rnd(sd*13+5),a=new THREE.Vector3(),n=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),t=new THREE.Vector3();
    for(let i=0;i<CARDS;i++){const y=1-2*(i+.5)/CARDS,f=i*2.4+R()*.7,q=Math.sqrt(1-y*y);a.set(Math.cos(f)*q,y,Math.sin(f)*q);n.set(a.x+R()-.5,a.y+R()-.5,a.z+R()-.5).normalize();
      u.set(R()-.5,R()-.5,R()-.5).cross(n).normalize();w.crossVectors(n,u);const h=r*(.60+R()*.14),d=r*.5,c=R()*4|0,o=[];
      for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){t.copy(a).multiplyScalar(d).addScaledVector(u,x*h).addScaledVector(w,z*h);const sh=.62+.38*Math.max(0,Math.min(1,(cy+t.y-2.4)/5)),l=Math.hypot(t.x,t.y+.35*r,t.z)||1;
        o.push(m.v(cx+t.x,cy+t.y*.92,cz+t.z,t.x/l*.8,(t.y+.35*r)/l,t.z/l*.8,[.112*sh,.172*sh,.057*sh]));leaf.push(2);uv.push((c%2+.5+x*.47)/2,((c>>1)+.5+z*.47)/2)}
      m.i.push(o[0],o[1],o[2],o[0],o[2],o[3])}};
  CROWN[kind].forEach(([x,y,z,r],k)=>blob(x,y,z,cards?r*.74:r,k+1+kind*4));if(cards){while(uv.length<leaf.length*2)uv.push(SOLID,1-SOLID);CROWN[kind].forEach((c,k)=>sprigs(...c,k+1+kind*4))}
  const g=m.geo();if(!lo)g.setAttribute('leaf',new THREE.Float32BufferAttribute(leaf,1));if(cards)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.shared=true;return g};
// Four simpler crowns beyond 450 m and in the shadow map. Keep the same centres and trunk.
const treeDistant=[mkTree(0,2),mkTree(1,2)],treeHi=[mkTree(0,false,true),mkTree(1,false,true)],treeLo=[mkTree(0,true),mkTree(1,true)];/** for the subway's surroundings: near and far trees, broad and narrow, and their heights */export const TREES={hi:treeHi,lo:treeLo,tall:[7.25,8.1]};
// The tile switches at 450 m from its nearest edge. Collapse each plain
// crown to its actual distant vertices before then, per tree, so the swap
// only removes zero-area faces. Leave subway trees and shadow proxies alone.
const treeMiddle=treeLo.map((g,kind)=>{
  const far=treeDistant[kind],h=new THREE.BufferGeometry(),to=[];
  h.shared=true;h.setIndex(g.index);
  const a=g.attributes.position,b=far.attributes.position;
  let i=a.count-CROWN[kind].length*60,j=b.count-CROWN[kind].length*24;
  for(let k=0;k<i;k++)to[k]=k; // identical trunk and limbs
  for(const c of CROWN[kind]){
    const axis=(p,k)=>{
      let d=0;
      for(let t=1;t<3;t++)if(Math.abs(p.getComponent(k,t)-c[t])>Math.abs(p.getComponent(k,d)-c[d]))d=t;
      return 2*d+(p.getComponent(k,d)>c[d]?1:0)
    };
    const ends=[];
    for(let k=0;k<24;k++,j++)ends[axis(b,j)]=j;
    for(let k=0;k<60;k++,i++)to[i]=ends[axis(a,i)]
  }
  for(const [name,dest] of [['position','farP'],['normal','farN'],['color','farC']]){
    const target=g.attributes[name].clone();
    to.forEach((j,i)=>target.copyAt(i,far.attributes[name],j));
    h.setAttribute(name,g.attributes[name]);h.setAttribute(dest,target)
  }
  return h
});
function blendTrees(){
  const mat=farTree(treeMat),base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-crown';
  mat.onBeforeCompile=(s,r)=>{
    base(s,r);
    s.vertexShader='attribute vec3 farP,farN,farC;\n'+s.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        float keep=1.-smoothstep(340.,445.,length((modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz));
        vColor.rgb=mix(farC*instanceColor,vColor.rgb,keep);`)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mix(farN,objectNormal,keep);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=mix(farP,transformed,keep);')
      .replace('vUp=normal.y;', 'vUp=objectNormal.y;')
  };
  return mat
}

export const treeMat=new THREE.MeshLambertMaterial({vertexColors:true});export const treeCut={value:0};const treeShade=s=>{s.uniforms.uCut=treeCut;s.uniforms.uSn=U.snow;s.vertexShader='varying float vUp;uniform float uCut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal.y;if(uCut>0.){vec4 o=modelViewMatrix*instanceMatrix*vec4(0.,3.5,0.,1.);transformed*=smoothstep(uCut,uCut*1.7,dot(o.xyz,o.xyz));}');s.fragmentShader='uniform float uSn;varying float vUp;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.14,.12)*(.6+diffuseColor.g),vec3(.74,.77,.82),smoothstep(.15,.75,vUp)*.85),uSn);')};treeMat.onBeforeCompile=treeShade;
// near crowns: clumps of leaves, and edges broken up where the surface turns away. From one small picture of leaves, which blurs to plain grey with distance, so nothing shimmers
const leaves=canvasTex(256,256,g=>{const R=rnd(5);g.fillStyle='#6a6a6a';g.fillRect(0,0,256,256);for(let i=0;i<950;i++){const x=R()*256,y=R()*256,l=5+R()*7,a=R()*6.3,v=20+R()*215|0;g.fillStyle=`rgb(${v},${v},${v})`;for(const X of[x-256,x,x+256])for(const Y of[y-256,y,y+256]){if(X<-14||X>270||Y<-14||Y>270)continue;g.beginPath();g.ellipse(X,Y,l,l*.5,a,0,7);g.fill()}}},{repeat:true,aniso:2});leaves.colorSpace=THREE.NoColorSpace;
// four sprigs: twigs from the middle, darker leaves behind lighter ones, a ragged edge with gaps. Grey: the tree gives the colour
const sprigTex=canvasTex(512,512,g=>{const R=rnd(31);g.clearRect(0,0,512,512);
  for(let c=0;c<4;c++){const x0=c%2*256+128,y0=(c>>1)*256+128,T=[];for(let k=0;k<9;k++){const a=k/9*6.283+R()*.5,r=74+R()*42;T.push([Math.cos(a)*r,Math.sin(a)*r])}
    g.strokeStyle='#3a3a3a';g.lineWidth=3;for(const[x,y]of T){g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+x*.9,y0+y*.9);g.stroke()}
    for(let i=0;i<330;i++){const[x,y]=T[R()*9|0],t=Math.sqrt(R()),d=26*(1.15-t*.6),a=R()*6.3,q=R()*d,X=x*t+Math.cos(a)*q,Y=y*t+Math.sin(a)*q,l=7+R()*6;if(Math.hypot(X,Y)>118-l)continue;
      const v=40+i/330*95+R()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(x0+X,y0+Y,l,l*.52,R()*6.3,0,7);g.fill()}}
  g.fillStyle='#fff';g.fillRect(0,0,5,5)},{aniso:2});sprigTex.colorSpace=THREE.NoColorSpace;
export const leafMat=new THREE.MeshLambertMaterial({vertexColors:true,map:sprigTex,alphaTest:.4,side:THREE.DoubleSide});leafMat.onBeforeCompile=s=>{treeShade(s);s.uniforms.uLeaf={value:leaves};
  s.vertexShader='attribute float leaf;varying float vLeaf;varying vec3 vAt,vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=leaf;vOn=normal;vAt=position+instanceMatrix[3].xyz*.37;');
  s.fragmentShader='varying float vLeaf;varying vec3 vAt,vOn;uniform sampler2D uLeaf;\n'+s.fragmentShader.replace('#include <map_fragment>',`float lf=.5;if(vLeaf>1.5){vec4 t=texture2D(map,vMapUv);if(t.a<.4)discard;lf=t.g;diffuseColor.rgb*=.42+1.3*lf;}
else if(vLeaf>.5){vec3 w=vOn*vOn;w/=w.x+w.y+w.z;vec3 q=vAt*.36;lf=(texture2D(uLeaf,q.zy).r*w.x+texture2D(uLeaf,q.xz).r*w.y+texture2D(uLeaf,q.xy).r*w.z)*.8;diffuseColor.rgb*=.25+.9*lf;}`).replace('#include <alphatest_fragment>','').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);   // both sides of a panel take the light alike')
   .replace('smoothstep(.15,.75,vUp)*.85),uSn);','smoothstep(.15,.75,vUp+(lf-.5)*1.3)*.85)*(.62+.76*lf),uSn);')};leafMat.customProgramCacheKey=()=>'leaf';
const canopyMat=canopyMaterial(leaves)
export function warmCanopy(add){
 warmFruit(add,treeMat,leafMat)
 const sample=canopyMesh([[0,0,0,10,100,10,0,0,12,125,0,10,0,10,100],[0,1,2],[]],canopyMat)
 add(sample)
}
const idxCache={};
function gridIndex(n){if(idxCache[n])return idxCache[n];const N=n+2,a=[];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const o=j*N+i;a.push(o,o+1,o+N+1,o,o+N+1,o+N)}return idxCache[n]=new THREE.BufferAttribute(N*N>65535?new Uint32Array(a):new Uint16Array(a),1)}
const AC={w:'#3f6070',f:'#6a665a',p:'#75834f',a:'#8d8e8c',r:'#78736a'};
const LG=new THREE.CircleGeometry(.17,14);LG.shared=true;export const LOFF=new THREE.MeshBasicMaterial({color:0x2a0c0a}),LON=new THREE.MeshBasicMaterial({color:0xff2a18});
// ---------- the track worker: one for the page, one job at a time, so a job overtaken by eviction or new cuts is simply never sent
// What a tile's trees and the ties near the train are drawn with: they come and go by distance (fade.js). Ties sink into the painted ones
const treeFar=farTree(treeMat),treeBlend=blendTrees(),leafNear=nearTree(leafMat),tieFar=fading(tieMat,'sink','transformed.y-=.17*smoothstep(30.,51.,D);'),clipFar=fading(gearMat,'clip','transformed.y-=.08*smoothstep(11.,19.,D);'),footFar=fading(gearMat,'foot','transformed.y-=.05*smoothstep(20.,35.,D);',{},true);
const MATS={bridge:bridgeMat,fence:fenceMat,vc:vcMat},UPLOAD=1.5e6,NEARBY=[-1,0,1];   // bytes of new buffers a driving frame may take on
let worker=null,state=0,live=null,busy=null,jobs=0;   // state: 0 starting, 1 answering, -1 none (the main thread builds)
function noWorker(why){if(state<0)return;console.warn('track worker unavailable, building on the main thread:',why);state=-1;worker?.terminate();worker=busy=null}
function startWorker(){if(worker||state<0)return;try{worker=new Worker(new URL('./track_worker.js',import.meta.url),{type:'module'});
    const t=setTimeout(()=>{if(state===0)noWorker('no answer')},10000);
    worker.onerror=e=>{clearTimeout(t);noWorker(e.message||'error')};worker.onmessageerror=()=>noWorker('unreadable message');
    worker.onmessage=({data:m})=>{if(m.ready){clearTimeout(t);state=1}else if(m.failed)noWorker(m.failed);else{const j=busy;if(j?.id!==m.id)return;busy=null;if(j.world===live)live.got(j,m)}live?.pump()}}catch(e){noWorker(e)}}
/** the meshes of a structure job, hung the way bridges.js hangs them */
function openTree(n){let o;if(n.levels){o=new THREE.LOD();for(const[c,d]of n.levels)o.addLevel(openTree(c),d)}else if(n.geo){o=new THREE.Mesh(openGeo(n.geo),MATS[n.mat]);o.castShadow=n.cast;o.receiveShadow=n.recv}else{o=new THREE.Group();for(const c of n.kids)o.add(openTree(c))}o.position.fromArray(n.p);return o}
const treeBytes=n=>n.geo?bytes(n.geo):n.levels?n.levels.reduce((a,[c])=>a+treeBytes(c),0):n.kids.reduce((a,c)=>a+treeBytes(c),0);
const hang=(o,p)=>{p.add(o);o.traverse(c=>{c.updateMatrix();c.matrixAutoUpdate=false});o.updateMatrixWorld(true)};
export class World{
  constructor(scene,route,opt,base='data/'){
    const host=scene.parent||scene;
    let sun=null;
    host.traverse(o=>{if(o.isDirectionalLight){o.shadow.camera.layers.enable(TREE_SHADOW);sun=o}});
    // Run after camera matrices settle and before Three uploads instances.
    // This also covers a photo view or a camera turn between simulation ticks.
    if(host.isScene){
      const previous=host.onBeforeRender,world=this;
      function trees(renderer,root,camera,target){
        previous.call(this,renderer,root,camera,target);
        world.treeView(camera,sun);
      }
      host.onBeforeRender=trees;
      scene.addEventListener('removed',()=>{if(host.onBeforeRender===trees)host.onBeforeRender=previous});
      this.cullTrees=true;this.farCrowns=new FarCrowns(scene);
    }
    this.base=base;this.scene=scene;this.route=route;this.opt=opt;this.tiles=new Map();this.regs=new Map();this.have=new Set(route.tiles.map(k=>k.join()));this.ties=null;this.stat={built:0,sent:0,dropped:0,sendMs:0,applyMs:0,frameMB:0};this.rev=0;this.ready=[];this.eye=null;live=this;busy=null;startWorker();
    const inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.count=0;o.visible=false;o.frustumCulled=false;o.receiveShadow=true;o.matrixAutoUpdate=false;scene.add(o);return o};
    const tg=tieGeo();this.tieT=new THREE.InstancedBufferAttribute(new Float32Array(3600*3),3);tg.setAttribute('aT',this.tieT);
    this.tieMesh=inst(tg,tieFar,3600);this.clipMesh=inst(clipGeo(),clipFar,1200);this.footMesh=inst(footGeo(),footFar,500);this.tieAt=new THREE.Vector3(1e9)}
  async far(){const f=new Float32Array(await(await fetch(this.base+'far.json')).json()),[nx,ny,cs,x0,y0]=this.farD=f,g=new THREE.BufferGeometry();
    // Match the mapped lake paint, in linear colour space. The horizon
    // grid uses -500 for both lakes, regardless of their local datum.
    const water=new THREE.Color(AC.w).toArray()
    const toronto=this.route.line?.map==='toronto'
    // Only the Toronto 125 m backdrop spanning the harbour owns these points.
    const sx=(-41500-x0)/cs,sy=(-41000-y0)/cs
    const shore=toronto&&cs===125&&sx>=0&&sy>=4&&sx+8<nx&&sy+12<ny&&sx%32<=24&&sy%32>=4&&sy%32<=20
    const p=new Float32Array(3*(nx*ny+(shore?shorePoints:0))),c=new Float32Array(p.length)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const k=j*nx+i,v=f[5+k]>900?0:f[5+k],w=v<-400,x=x0+i*cs,y=y0+j*cs
      const lake=toronto&&y>=60000?143:-1.6
      p.set([x,w?lake:toronto?bed(x,y,v-9):v-9,-y],k*3)
      c.set(w?water:[.23,.26,.17],k*3)
    }
    const id=[],none=k=>f[5+k]>900/* land too far from every line to be seen: left out */,tri=(i,j)=>{const o=j*nx+i;if(none(o)||none(o+1)||none(o+nx)||none(o+nx+1))return;id.push(o,o+1,o+nx+1,o,o+nx+1,o+nx)};for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++)tri(i,j);
    const ridge=shore?harbourLand(p,c,nx*ny):[]
    id.push(...ridge)
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(id);g.computeVertexNormals();
    // The adjacent dry horizon is nine metres lower. Do not let its
    // sloping triangles tilt the lighting of a flat water patch.
    const normals=g.attributes.normal
    for(let k=0;k<nx*ny;k++)if(f[5+k]<-400)normals.setXYZ(k,0,1,0)
    for(let k=nx*ny;k<normals.count;k++)normals.setXYZ(k,0,1,0)
    // Keep each 4 km patch's original culling sphere, but store its indices
    // contiguously. Normals were computed above in the original grid order.
    const P=32,v=new THREE.Vector3(),patches=[],bounds=new THREE.Box3();
    let start=0;
    for(let J=0;J<ny-1;J+=P)for(let I=0;I<nx-1;I+=P){
      const i1=Math.min(I+P,nx-1),j1=Math.min(J+P,ny-1),b=new THREE.Box3();
      id.length=0;
      for(let j=J;j<j1;j++)for(let i=I;i<i1;i++)tri(i,j);
      if(shore&&sx>=I&&sx<i1&&sy>=J&&sy<j1)id.push(...ridge)
      if(!id.length)continue;
      for(let j=J;j<=j1;j++)for(let i=I;i<=i1;i++)b.expandByPoint(v.fromArray(p,(j*nx+i)*3));
      bounds.union(b);
      g.index.array.set(id,start);
      patches.push({sphere:b.getBoundingSphere(new THREE.Sphere()),count:id.length,group:{start,count:id.length,materialIndex:0}});
      start+=id.length;
    }
    if(!start)return;
    g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
    g.addGroup(0,start,0);
    const mesh=new THREE.Mesh(g,[farMat]);
    mesh.frustumCulled=false; // farView does this for each patch before the render list is built
    this.scene.add(mesh);this.horizon={mesh,patches,sphere:new THREE.Sphere()};
  }
  farView(clip){
    if(!this.horizon)return;
    const {mesh,patches,sphere}=this.horizon,groups=mesh.geometry.groups;
    let run=null,n=0;
    for(const p of patches){
      sphere.copy(p.sphere).applyMatrix4(mesh.matrixWorld);
      if(!clip.intersectsSphere(sphere)){run=null;continue}
      if(run)run.count+=p.count;
      else{run=p.group;run.count=p.count;groups[n++]=run}
    }
    groups.length=n;
  }
  async skyline(){const a=await(await fetch(this.base+'skyline.json')).json(),G={};this.towers=new Map();for(const r of a){const n=r[0]+','+r[1];this.towers.set(n,[...this.towers.get(n)??[],r.slice(2)]);const k=(Math.floor(r[0]/3))+','+(Math.floor(r[1]/3));(G[k]??=[]).push(r)}
    for(const k in G){const[a0,b0]=k.split(',').map(v=>v*3*TS),m=new MB(1);for(const r of G[k])addBuilding(m,r.slice(2),r[0]*TS-a0,-(r[1]*TS-b0));const o=new THREE.Mesh(m.geo(),buildMat);o.position.set(a0,0,-b0);o.castShadow=true;this.scene.add(o);(this.tall??=[]).push({g:o,size:3*TS,solid:G[k].map(r=>{const q=r.slice(2),x=(r[0]*TS-a0)*10,y=(r[1]*TS-b0)*10;q[3]=q[3].map((v,i)=>v+(i&1?y:x));return q})})}}
  region(i,j){const I=Math.floor(i/4),J=Math.floor(j/4),k=I+'_'+J;let r=this.regs.get(k);if(!r){r={I,J,p:loadPack(this.base,I,J).then(data=>{
      // The bridge worker and the ground must use the same Park Lawn cut.
      if(I===-5&&J===-2&&this.route.line?.map==='toronto')for(const x of [-18,-17]){
        const key=x+',-5'
        if(data[key])data[key]=bank(data[key],x,-5)
      }
      if(this.route.line?.map==='toronto'){
        const lots=cityLots(data)
        for(const [key,list] of lots)urbanLots.set(data[key],list)
      }
      return data
    })};r.p.catch(()=>this.regs.delete(k));this.regs.set(k,r)}return r.p}
  // A tier change only affects relief geometry on tiles with a verified
  // profile match. Keep the mesh, material, seated records and collision data.
  buildingBatch(t){
    const tex=this.opt.tex,level=tex>1024?2:tex>512?1:0,m=new MB(1);
    for(const b of t.solid)addBuilding(m,b,0,0,null,false,t,level);
    if(m.empty)return;
    if(t.shedBatch){
      const old=t.shedBatch.geometry;t.shedBatch.geometry=m.geo();old.dispose();
    }else{
      const o=new THREE.Mesh(m.geo(),buildMat);o.castShadow=o.receiveShadow=true;t.g.add(o);
      if(m.hasSheds)t.shedBatch=o;
    }
    if(t.shedBatch)t.shedTex=tex;
  }
  update(cam,R,budget=6){setTreeReach(R);for(const[k,r]of this.regs)if(Math.hypot((r.I*4+2)*TS-cam.x,(r.J*4+2)*TS+cam.z)>R+3200)this.regs.delete(k);const cx=cam.x/TS,cz=-cam.z/TS,r=R/TS,want=[];
    for(let i=Math.floor(cx-r);i<=cx+r;i++)for(let j=Math.floor(cz-r);j<=cz+r;j++){const d=Math.hypot(i+.5-cx,j+.5-cz),k=i+','+j;if(d<r&&this.have.has(k)&&!this.tiles.has(k))want.push([d,k,i,j])}
    want.sort((a,b)=>a[0]-b[0]);for(const[,k,i,j]of want.slice(0,4)){if([...this.tiles.values()].filter(t=>t.state===0).length>5)break;const t={state:0,i,j};this.tiles.set(k,t);this.region(i,j).then(d=>{t.data=d[k];t.state=1}).catch(()=>{this.fails=(this.fails||0)+1;t.state=3;setTimeout(()=>{if(this.tiles.get(k)===t)this.tiles.delete(k)},2000)})}
    const t0=performance.now();let stale=null,nearest=Infinity;for(const[k,t]of this.tiles){const d=Math.hypot(t.i+.5-cx,t.j+.5-cz);
      if(d>r+1){if(t.g){if(t.trackEdges?.length)updateTrackEdges(this,t,null);this.scene.remove(t.g);t.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.geometry.shared)o.geometry.dispose();if(o.own){o.material.map.dispose();o.material.dispose()}})}this.tiles.delete(k);continue}
      if(t.state===1&&performance.now()-t0<budget){this.build(t);t.state=2}
      if(t.shedBatch&&t.shedTex!==this.opt.tex&&d<nearest){stale=t;nearest=d}
      if(t.g){if(t.stripes)t.stripes.visible=d*TS<680;if(t.kit)t.kit.visible=d*TS<700;t.rail.visible=d*TS<1500;const dn=TS*Math.hypot(Math.max(0,Math.abs(t.i+.5-cx)-.5),Math.max(0,Math.abs(t.j+.5-cz)-.5));for(const o of t.tree){o.visible=dn<treeReach.value.y;o.geometry=(dn>450?treeDistant:treeMiddle)[o.crown];o.material=dn>450?treeFar:treeBlend;o.leafy.visible=dn<treeReach.value.x*1.18;if(o.leafy.visible&&!o.subset)leafyRange(o,cam.x-t.g.position.x,cam.z-t.g.position.z,treeReach.value.x*1.18);o.shadowProxy.visible=d<1.1}}}
    // At most one retained batch per frame, nearest first, within the tile budget.
    if(stale&&performance.now()-t0<budget)this.buildingBatch(stale);
    this.eye=cam;this.apply(budget);this.pump();
    if(cam.distanceTo(this.tieAt)>8){this.tieAt.copy(cam);this.placeTies(cam)}}
  treeView(camera,sun){
    const eye=camera.position,shadow=sun?.shadow;
    treeClip.setFromProjectionMatrix(treeView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    this.woodside?.clipWood(treeClip,eye);
    this.farView(treeClip);
    for(const t of this.tiles.values())if(t.g)t.canopy?.clipCrowns?.(treeClip,t.g.position)
    for(const t of this.tiles.values())if(t.fruit)showFruit(t,eye,treeClip,this.opt.tex>512);
    let lightPlanes=null;
    if(sun?.castShadow&&(shadow.needsUpdate||shadow.autoUpdate)){
      if(!shadow.map)shadow.camera.updateProjectionMatrix();
      shadow.updateMatrices(sun);
      lightPlanes=shadow.getFrustum().planes;
    }
    for(const t of this.tiles.values())if(t.g)for(const o of t.tree){
      if(!o.visible)continue;
      // Disable the source on layer zero while leaving its shadow child
      // visible to the light on layer seven.
      o.layers.disable(0);
      const origin=t.g.position;
      if(lightPlanes&&o.subset&&o.shadowProxy.visible)shadowSubset(o,origin,lightPlanes);
      treeBounds.copy(o.boundingSphere);treeBounds.center.add(origin);
      if(!treeClip.intersectsSphere(treeBounds))continue;
      if(o.subset)updateSubset(o,origin,eye,treeReach.value,treeClip.planes);
      this.farCrowns.add(o,origin);
    }
    this.farCrowns.finish();
  }
  get pending(){let n=0;for(const t of this.tiles.values())if(t.state<2||t.state===3||t.trk||t.str)n++;return n}
  height(t,x,z){return heightAt(t,x,z)}
  build(t){const d=t.j===2&&this.route.line?.map==='toronto'?bank(t.data,t.i,t.j):t.data,g=new THREE.Group();g.position.set(t.i*TS,0,-t.j*TS);t.g=g;t.n=d.n;t.h=d.h;
    // terrain with skirts
    const n=d.n,N=n+2,st=TS/(n-1),p=new Float32Array(N*N*3),nm=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),H=(i,j)=>d.h[clamp(j,0,n-1)*n+clamp(i,0,n-1)]/10;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=clamp(i-1,0,n-1),b=clamp(j-1,0,n-1),k=j*N+i,sk=i<1||j<1||i>n||j>n;p[k*3]=a*st;p[k*3+1]=H(a,b)-(sk?5:0);p[k*3+2]=-b*st;const nx=H(a-1,b)-H(a+1,b),nz=H(a,b+1)-H(a,b-1),l=Math.hypot(nx,2*st,nz);nm[k*3]=nx/l;nm[k*3+1]=2*st/l;nm[k*3+2]=nz/l;uv[k*2]=a*st/TS;uv[k*2+1]=b*st/TS}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(nm,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setIndex(gridIndex(n));if(d.flip)bankFaces(G,n,d.flip);
    const covered=t.i===-29&&t.j===13&&n===101&&this.route.line?.map==='toronto'
    const pavement=covered?roadCover(G,d):d
    const surface=surfaceWater(d,t.i,t.j,this.route.line?.map)
    const city=t.city=cityCells(urbanLots.get(t.data))
    const station=this.route.line?.map==='toronto'&&unionTile(t.i,t.j)?t:null
    const river=this.route.line?.map==='toronto'&&lowerDon(g,t.i,t.j);
    const near=n>50&&!d.lo/* fine ground for a distant bridge, without the close-up paint */,highways=motorways(pavement.r,t.i,t.j),nodes=near&&(this.opt.tex>=1024||highways.size)?new Map():null,tm=new THREE.Mesh(G,groundMat(this.paint(surface,near?this.opt.tex:256,nodes,river,this.lots?.[t.i+','+t.j],highways,station,city)));tm.own=true;t.repaint=()=>{const L=this.lots?.[t.i+','+t.j];if(!L)return;const o=tm.material.map;tm.material.map=this.paint(surface,near?this.opt.tex:256,near&&this.opt.tex>=1024?new Map():null,river,L,highways,station,city);o.dispose()};tm.receiveShadow=true;g.add(tm);t.earth=tm.material;
    if(nodes||covered){const paint=new MB();if(covered)highwayEnds(paint,pavement.h);if(nodes)markRoads(paint,pavement,nodes,t.i,t.j,highways,this.opt.tex<1024);if(!paint.empty){t.stripes=new THREE.Mesh(paint.geo(),vcMat);t.stripes.receiveShadow=true;g.add(t.stripes)}}
    const kit=this.opt.tex>512?trackSide(d):null,km=new MB(1);t.solid=[];for(const r of d.b)if(!skipBuilding(t,r)){const b=seated(t,r);if(kit)addBuilding(km,b,0,0,kit,true);t.solid.push(b)}if(kit)for(const r of this.towers?.get(t.i+','+t.j)??[])addBuilding(km,r,0,0,kit,true);   // the skyline draws the towers themselves
    this.buildingBatch(t);
    if(!km.empty){const o=new THREE.Mesh(km.geo(),buildMat);o.castShadow=o.receiveShadow=true;g.add(o);t.kit=o}
    t.runs=d.k.map(k=>{const q=[];let s=0;for(let i=0;i<k[1].length;i+=3){const v={x:k[1][i]/100,z:-k[1][i+1]/100,y:k[1][i+2]/100,f:k[2][i/3]};if(q.length)s+=Math.hypot(v.x-q.at(-1).x,v.z-q.at(-1).z);v.s=s;q.push(v)}
      q.forEach((v,i)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(q.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;v.tx=(b.x-a.x)/l;v.tz=(b.z-a.z)/l});return{q,a:k[3],b:k[4]}});
    t.route=d.k.map(k=>k[0]);   // kept here: the minimap drops t.md once it has drawn a tile
    t.ctx=tileContext(this.route.line?.id,t.i,t.j,t.n,t.h,t.runs,d);
    t.rail=new THREE.Group();g.add(t.rail);this.wantTracks(t);this.structures(t,d);t.xg=(d.x||[]).map(x=>this.crossing(t,x));
    // The King Liberty south stair tower was added after the Toronto tree bake.
    const kingSouth=t.i===-6&&t.j===-1&&this.route.line?.map==='toronto'
    // Two crowns protruded through the new Kodak Building 9 facade.
    const kodak=t.i===-18&&t.j===9&&this.route.line?.map==='toronto'
    if(d.fruit)t.fruit=fruitBatches(g,d.fruit,treeMat,leafMat)
    if(d.canopy)g.add(t.canopy=canopyMesh(d.canopy,canopyMat,d.lpOrigin))
    t.tree=[];if(d.t.length){const c=d.t.length/3,groups=2;for(let k=0;k<groups;k++){const im=new THREE.InstancedMesh(treeMiddle[k],treeBlend,Math.ceil(c/groups)),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),co=new THREE.Color();let w=0;for(let i=k;i<c;i+=groups){if(highways.size&&onMotorway(highways,d.t[i*3],d.t[i*3+1]))continue;if(station&&onUnionFloor(t.i*TS+d.t[i*3]/10,t.j*TS+d.t[i*3+1]/10))continue;if(kingSouth&&d.t[i*3]===1522&&d.t[i*3+1]===151)continue;if(kodak&&((d.t[i*3]===4628&&d.t[i*3+1]===3503)||(d.t[i*3]===4530&&d.t[i*3+1]===3215)))continue;if(covered&&d.t[i*3]===3993&&d.t[i*3+1]===4051)continue;const R=rnd(i*31+d.t[i*3]),s=.75+R()*.75;
        const row=d.lpRows?.[i-c+d.lpRows.length]
        const rise=row?(.72+R()*.58)*row[1]/255:1
        q.setFromAxisAngle(Y,R()*6.3);M.compose(new THREE.Vector3(d.t[i*3]/10,d.t[i*3+2]/10-.1,-d.t[i*3+1]/10),q,new THREE.Vector3(s,s*(.85+R()*.4)*rise,s));im.setMatrixAt(w,M);im.setColorAt(w++,co.setRGB(.8+R()*.55,.85+R()*.4,.7+R()*.5))}if(!w)continue;im.count=w;im.computeBoundingSphere();im.crown=k;treeShadow(im);g.add(im);t.tree.push(im);const hi=im.leafy=new THREE.InstancedMesh(treeHi[k],leafNear,1);hi.compact=w>=64;hi.instanceMatrix=hi.compact?im.instanceMatrix.clone():im.instanceMatrix;hi.instanceColor=hi.compact?im.instanceColor.clone():im.instanceColor;hi.count=w;hi.boundingSphere=im.boundingSphere;hi.receiveShadow=im.receiveShadow;hi.visible=false;if(this.cullTrees)prepareSubset(im);g.add(hi)}}
    g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});g.updateMatrixWorld(true);for(const x of t.xg)for(const a of x.arms)a.matrixAutoUpdate=true;this.scene.add(g);t.md=d;t.data=null;this.stat.built++}
  /** outlines of parking lots by tile (tools/bake_lots.py). Tiles already there are painted again */
  setLots(lots){this.lots=lots;for(const t of this.tiles.values())if(t.g)t.repaint?.()}
  paint(d,S,nodes,river,lots,highways,station,city){const k=S/5000;return canvasTex(S,S,g=>{g.fillStyle='#7f8463';g.fillRect(0,0,S,S);paintCity(g,S,city);const poly=(q,c)=>{g.beginPath();for(let i=0;i<q.length;i+=2)g.lineTo(q[i]*k,S-q[i+1]*k);if(c)g.closePath()};
    for(const[c,q]of d.a){if(c==='w')continue;g.fillStyle=AC[c];poly(q,1);g.fill()}
    if(d.lp){paintLand(g,d,S);paintBanks(g,d,S)}
    if(station)paintUnion(g,S,station.i,station.j)
    if(lots){for(const q of lots){poly(q,1);g.strokeStyle='#a9a69b';g.lineWidth=7*k;g.stroke()}g.fillStyle='#626161';for(const q of lots){poly(q,1);g.fill()}}
    g.lineCap=g.lineJoin='round';g.strokeStyle='#6f6c62';g.lineWidth=60*k;for(const r of d.k){g.beginPath();for(let i=0;i<r[1].length;i+=3)g.lineTo(r[1][i]/10*k,S-r[1][i+1]/10*k);g.stroke()}
    const bank=river&&river(g,S,AC.w);for(const[c,w,q]of d.r)if(c==='v'){g.strokeStyle=bank?bank(q):AC.w;g.lineWidth=w*k;poly(q);g.stroke()}for(const[c,q]of d.a)if(c==='w'){g.fillStyle=bank?bank(q):AC.w;poly(q,1);g.fill()}
    paintRoads(g,d.r,S,nodes,highways,true)
  })}
  /** switches.js: stretches of bed, ties and rail that it draws itself. Rebuilds the track of tiles already there */
  setCuts(map){this.cuts=map;this.rev++;this.tieAt.set(1e9,0,0);for(const t of this.tiles.values())if(t.g&&t.runs)this.wantTracks(t);this.pump()}
  /** cuts on the segment a-b of a tile run, or undefined */
  cutsAt(t,a,b){return this.cuts?.get(cutKey(t,a,b))}
  /** (re)make a tile's bed and rails; what it shows now stays until the new ones are in. A newer request replaces an older one */
  wantTracks(t){if(state<0){t.trk=null;this.tracks(t)}else t.trk={rev:this.rev,route:t.route,sent:false}}
  /** the same, here and now */
  tracks(t,route=t.route){this.mount(t,trackGeo(t,this.cuts,route,(t,a,b,S)=>railBridge(this,t,a,b,S)))}
  mount(t,G){updateTrackEdges(this,t,G);for(const o of t.bed||[]){o.removeFromParent();o.geometry.dispose()}t.bed=[];this.tieAt.x=1e9;   // place the near ties again, even standing still
    if(!G)return;const b=new THREE.Mesh(G.bed,bedMat);b.receiveShadow=true;hang(b,t.g);const rm=new THREE.Mesh(G.rail,railMat);hang(rm,t.rail);t.bed.push(b,rm);if(G.extra){const s=new THREE.Mesh(G.extra,vcMat);s.castShadow=s.receiveShadow=true;hang(s,t.g);t.bed.push(s)}}
  /** send the worker the most wanted job: bed and rails before bridges, nearest first */
  pump(){if(busy&&performance.now()-busy.at>15000)noWorker('a job never came back');if(state!==1||busy||live!==this)return;let best=null,kind,bd=1e18;const c=this.eye;
    for(const[k,t]of this.tiles){const trk=t.trk&&!t.trk.sent;if(!trk&&!(t.str?.near&&!t.str.sent))continue;const d=(c?Math.hypot((t.i+.5)*TS-c.x,(t.j+.5)*TS+c.z):0)+(trk?0:1e9);if(d<bd){bd=d;best=t;kind=trk?'trk':'str'}}
    if(!best)return;const t=best,req=t[kind],a=performance.now(),m={id:++jobs,kind,key:t.i+','+t.j,rev:this.rev,t:{...t.ctx,runs:packRuns(t.runs),ends:t.runs.map(r=>[r.a,r.b])}};
    if(kind==='trk'){let cuts=null;if(this.cuts){cuts=[];for(const r of t.runs)for(let i=1;i<r.q.length;i++){const key=cutKey(t,r.q[i-1],r.q[i]),v=this.cuts.get(key);if(v)cuts.push([key,v])}}m.cuts=cuts;m.route=req.route}
    else{m.d={k:req.d.k,d:req.d.d,r:req.d.r,w:req.d.w,s:req.d.s};m.near=req.near}
    req.sent=true;busy={id:m.id,world:this,t,kind,req,at:a};worker.postMessage(m,m.t.runs.map(r=>r.buffer));this.stat.sent++;this.stat.sendMs=Math.max(this.stat.sendMs,performance.now()-a)}
  /** an answer: kept for update() to put up, unless it failed, when the main thread does that one */
  got(j,m){if(!m.error)return void this.ready.push({...j,out:m.out});console.warn(m.error);const{t,kind,req}=j;if(this.tiles.get(t.i+','+t.j)!==t||t[kind]!==req)return;t[kind]=null;
    if(kind==='trk')this.tracks(t,req.route);else roadBridges(this,t,req.d)}
  /** put finished work into the scene, a bounded upload each frame; anything for a tile since evicted or re-cut is dropped */
  apply(budget){if(state<0){this.ready.length=0;for(const t of this.tiles.values()){const a=t.trk,b=t.str;t.trk=t.str=null;if(a)this.tracks(t,a.route);if(b)roadBridges(this,t,b.d);if(a||b)break}return}   // a tile a frame
    let n=0;const max=budget>6?UPLOAD*4:UPLOAD,t0=performance.now();
    while(this.ready.length){const{t,kind,req,out}=this.ready[0],size=!out?0:kind==='trk'?Object.values(out).reduce((a,g)=>a+(g?bytes(g):0),0):out.reduce((a,c)=>a+treeBytes(c),0);
      if(this.tiles.get(t.i+','+t.j)!==t||t[kind]!==req||kind==='trk'&&req.rev!==this.rev){this.ready.shift();this.stat.dropped++;continue}
      if(n&&(n+size>max||performance.now()-t0>3))break;this.ready.shift();n+=size;t[kind]=null;
      if(kind==='trk'){const G=out&&{};for(const k in out)G[k]=out[k]&&openGeo(out[k]);this.mount(t,G)}else for(const c of out)hang(openTree(c),t.g)}
    if(n){this.stat.frameMB=Math.max(this.stat.frameMB,n/1e6);this.stat.applyMs=Math.max(this.stat.applyMs,performance.now()-t0)}}
  inside(v){return v.x>=0&&v.x<TS&&v.z<=0&&v.z>-TS}
  isSpur(t,v){return v.y-this.height(t,v.x,v.z)>5.5}
  /** bridges and walls: the neighbours' tracks are fetched here, then the worker builds (bridges.js, the same code) */
  structures(t,d){if(state<0)return roadBridges(this,t,d);if(!(t.runs.some(r=>r.q.some(v=>v.f&3))||d.d.length||d.w.length||d.s||hasFoot(t.i,t.j)))return;
    const req=t.str={d,near:null,sent:false},around=[];
    for(const i of NEARBY)for(const j of NEARBY){const a=t.i+i,b=t.j+j,key=a+','+b;if((i||j)&&this.have.has(key))around.push(this.region(a,b).then(r=>r[key]&&[key,{k:r[key].k,d:r[key].d,r:r[key].r,n:r[key].n,h:d.d.length&&r[key].r.length?r[key].h:undefined}],()=>null))}
    Promise.all(around).then(all=>{req.near=Object.fromEntries(all.filter(x=>x));this.pump()})}
  /** level crossing: deck, gates, crossbucks and lamps. The arms are posed by crossings.js. kind 1: lights and bells, no gates; mx, my: the middle between the two roadways of a street, decimetres */
  crossing(t,[w0,q,span,kind=0,mx,my]){const S=new MB(),w=w0/20+.4,P=[];for(let i=0;i<q.length;i+=3)P.push([q[i]/100,q[i+2]/100,-q[i+1]/100]);const n=P.length,a=P[0],b=P[n-1],L=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L,nx=-dz,nz=dx,at=(p,l,y=0)=>[p[0]+nx*l,p[1]+y,p[2]+nz*l];
    const asphalt=[],lines=t.stripes?.geometry.attributes.position;
    // the lane lines were laid on the ground: those a slab covers come up onto it
    const lift=(u,v)=>{if(!lines)return;const l=(v[0]-u[0])*dx+(v[2]-u[2])*dz;for(let i=0;i<lines.count;i++){const X=lines.getX(i)-u[0],Z=lines.getZ(i)-u[2],s=X*dx+Z*dz;if(s<0||s>l||Math.abs(X*nx+Z*nz)>w)continue;const y=u[1]+(v[1]-u[1])*s/l+.02;if(lines.getY(i)<y)lines.setY(i,y)}};
    // outside the panels the road goes on: the ground's own picture laid on the slab, so colour, wear, snow and wet match on every graphics level
    const road=[],slab=(u,v,c)=>{const top=[at(u,w),at(v,w),at(v,-w),at(u,-w)];if(c===asphalt){for(const k of[0,1,2,0,2,3])road.push(...top[k]);lift(u,v)}else S.quad(...top,c);for(const k of[-1,1])k>0?S.quad(at(u,w,-1.2),at(v,w,-1.2),at(v,w),at(u,w),[.4,.38,.35]):S.quad(at(v,-w,-1.2),at(u,-w,-1.2),at(u,-w),at(v,-w),[.4,.38,.35])};
    for(let i=0;i<n-1;i++){
      const s=(i+.5)*L/(n-1);
      slab(P[i],P[i+1],s>11&&s<L-11?[.27,.26,.25]:asphalt)
    }
    // End slabs meet the deck exactly. Their far edges finish below the
    // actual terrain triangles. Keep P unchanged for signals and gates.
    for(const side of [-1,1]){
      const p=side<0?a:b;
      const key=[Math.round((t.i*TS+p[0])*100),Math.round((t.j*TS-p[2])*100),Math.round(p[1]*100)].join(',');
      const ramp=crossingEnds[key];
      if(!ramp)continue;
      const [run,grade]=ramp;
      const tip=[p[0]+side*dx*run,p[1]-run*grade/1000,p[2]+side*dz*run];
      if(side<0)slab(tip,p,asphalt);else slab(p,tip,asphalt)
    }
    if(road.length){const G=new THREE.BufferGeometry(),n=road.length/3;G.setAttribute('position',new THREE.Float32BufferAttribute(road,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from({length:n*3},(_,i)=>+(i%3===1)),3));G.setAttribute('uv',new THREE.Float32BufferAttribute(Array.from({length:n*2},(_,i)=>i&1?-road[(i>>1)*3+2]/TS:road[(i>>1)*3]/TS),2));const m=new THREE.Mesh(G,t.earth);m.receiveShadow=true;t.g.add(m)}
    const arms=[],lamps=[],gy=[.5,.52,.53],ang=Math.atan2(-dz,dx);
    for(const e of[0,1]){const p=e?P[n-4]:P[3],s=e?1:-1,side=(w+.9)*(e?-1:1),o=at(p,side);S.box(o[0],p[1]+1.6,o[2],.14,4,.14,gy,ang);S.box(o[0],p[1]+.1,o[2],.7,1,.7,[.6,.6,.58],ang);
      for(const r of[-1,1]){const M=new MB();M.box(0,0,0,.04,.22,1.5,[.93,.93,.91]);const x=new THREE.Mesh(M.geo(),vcMat);x.position.set(o[0]+dx*s*.12,p[1]+3.35,o[2]+dz*s*.12);x.rotation.set(0,ang,0);x.rotateX(r*.85);t.g.add(x)}
      if(kind===2)continue; // Passive crossbucks. Cars still yield to trains.
      S.box(o[0]+dx*s*.1,p[1]+2.5,o[2]+dz*s*.1,.1,.1,1.5,gy,ang);for(const k of[-1,1]){const l=new THREE.Mesh(LG,LOFF);l.position.set(o[0]+dx*s*.24+nx*k*.6,p[1]+2.5,o[2]+dz*s*.24+nz*k*.6);l.rotation.y=Math.atan2(dx*s,dz*s);t.g.add(l);lamps.push([l,k])}
      if(kind===1)continue;
      const M=new MB(),A=w*1.02+.9;for(let i=0;i<6;i++)M.box(0,0,(i+.5)*A/6,.07,.12,A/6,i%2?[.85,.12,.08]:[.94,.94,.92]);M.box(0,0,-.5,.2,.3,.8,[.3,.3,.3]);const arm=new THREE.Group(),m=new THREE.Mesh(M.geo(),vcMat);m.castShadow=true;arm.add(m);arm.position.set(o[0]-dx*s*.0+dx*s*.2,p[1]+1.05,o[2]+dz*s*.2);const inw=e?1:-1;arm.userData.y=Math.atan2(nx*inw,nz*inw);t.g.add(arm);arms.push(arm)}
    const o=new THREE.Mesh(S.geo(),vcMat);o.receiveShadow=o.castShadow=true;t.g.add(o);const c=P[n>>1];return{x:t.i*TS+c[0],y:c[1],z:-t.j*TS+c[2],dx,dz,arms,lamps,twin:mx===undefined?null:[mx/10,-my/10,Math.hypot(t.i*TS+c[0]-mx/10,t.j*TS-c[2]-my/10)],down:0,half:L/2-8,on:false}}
  /** 3D ties near the camera, with fastenings and rail feet on the nearest; everything further is painted on the bed */
  placeTies(c){const M=new THREE.Matrix4(),R=Math.min(this.opt.ties,62),T=this.tieT.array;let n=0,nc=0,nf=0;for(const t of this.tiles.values()){if(!t.runs||!t.g||!t.bed?.length)continue;const ox=t.g.position.x,oz=t.g.position.z;if(Math.abs(ox+250-c.x)>250+R||Math.abs(oz-250-c.z)>250+R)continue;
      for(let ri=0;ri<t.runs.length;ri++){const r=t.runs[ri],route=t.route[ri];for(let i=0;i<r.q.length-1;i++){const a=r.q[i],b=r.q[i+1],sx=b.x-a.x,sz=b.z-a.z,h=clamp(((c.x-ox-a.x)*sx+(c.z-oz-a.z)*sz)/(sx*sx+sz*sz||1),0,1),dist=Math.hypot(a.x+sx*h+ox-c.x,a.z+sz*h+oz-c.z);if(dist>R)continue;if(r.hiddenSpans?.has(i+1))continue;const cut=this.cutsAt(t,a,b);let ya=0,yb=0,whole=true;for(const o of cut||[])if(o.k==='y'){const fl=(b.x-a.x)*o.dx+(b.z-a.z)*o.dz<0;ya=fl?o.y1:o.y0;yb=fl?o.y0:o.y1}else whole=false;
        const dx=b.x-a.x,dy=b.y+yb-a.y-ya,dz=b.z-a.z,l=Math.hypot(dx,dz);
        if(whole&&b.s-a.s<60&&dist<45&&nf<500&&l>.01){M.set(dz/l,0,dx,ox+a.x+dx/2, 0,1,dy,a.y+ya+dy/2, -dx/l,0,dz,oz+a.z+dz/2, 0,0,0,1);this.footMesh.setMatrixAt(nf++,M)}
        const near=a.s+h*(b.s-a.s);for(let s=Math.ceil((Math.max(a.s,near-R-1)-FIRST)/PITCH)*PITCH+FIRST,s1=Math.min(b.s,near+R+1);s<s1&&n<3600;s+=PITCH){const u=(s-a.s)/(b.s-a.s);if(cut?.some(o=>{if(o.k!=='plain'&&o.k!=='gone')return false;const w=(b.x-a.x)*o.dx+(b.z-a.z)*o.dz<0?1-u:u;return w>o.a&&w<o.b}))continue;
          const x=ox+a.x+dx*u,z=oz+a.z+dz*u,v=u<.5?a:b,yard=v.f&4,wx=ox+v.x,wz=oz+v.z,D=Math.hypot(x-c.x,z-c.z);if(D>R)continue;
          M.makeRotationY(Math.atan2(a.tx+(b.tx-a.tx)*u,a.tz+(b.tz-a.tz)*u)).setPosition(x,a.y+ya+dy*u+TOP,z);
          T[n*3]=Math.round((s-FIRST)/PITCH);T[n*3+1]=yard?1:0;T[n*3+2]=clamp((yard?.82:route?.1:.28)+.13*Math.sin(wx*.031+wz*.19)+.08*Math.sin(wx*.011-wz*.007),0,1);this.tieMesh.setMatrixAt(n++,M);
          if(D<28&&nc<1200&&whole)this.clipMesh.setMatrixAt(nc++,M)}}}}
    for(const[m,k]of[[this.tieMesh,n],[this.clipMesh,nc],[this.footMesh,nf]]){m.count=k;m.visible=k>0;m.instanceMatrix.needsUpdate=true}this.tieT.needsUpdate=true}
  /** distance from a world point to closest track centre, ignoring points nearer than `skip` */
  /** how far along the line from a to b (0..1) the first building wall stands, 1 when the view is clear */
  clearTo(a,b){let best=1;const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z);
    for(const t of[...this.tiles.values(),...this.tall||[]]){if(!t.solid||!t.g)continue;const ox=t.g.position.x,oz=t.g.position.z,w=t.size||TS;if(x1<ox-150||x0>ox+w+150||z0>oz+150||z1<oz-w-150)continue;const ax=(a.x-ox)*10,ay=(oz-a.z)*10,dx=(b.x-a.x)*10,dy=(a.z-b.z)*10;
      for(const r of t.solid){const q=r[3],n=q.length,lo=(r[2]?r[0]+r[2]:r[0]-30)/10-1,hi=(r[0]+r[1])/10+1;
        for(let i=0,j=n-2;i<n;j=i,i+=2){const ex=q[i]-q[j],ey=q[i+1]-q[j+1],D=dx*ey-dy*ex;if(!D)continue;const wx=q[j]-ax,wy=q[j+1]-ay,u=(wx*ey-wy*ex)/D;if(u<=0||u>=best)continue;const v=(wx*dy-wy*dx)/D;if(v<0||v>1)continue;const y=a.y+(b.y-a.y)*u;if(y>lo&&y<hi)best=u}}}
    return best}
  trackDist(x,z){let m=1e9;for(const t of this.tiles.values()){if(!t.runs||!t.g)continue;const ox=t.g.position.x,oz=t.g.position.z;if(x<ox-60||x>ox+560||z>oz+60||z<oz-560)continue;for(const r of t.runs)for(let i=0;i<r.q.length-1;i++){const a=r.q[i],b=r.q[i+1],dx=b.x-a.x,dz=b.z-a.z,u=clamp(((x-ox-a.x)*dx+(z-oz-a.z)*dz)/(dx*dx+dz*dz),0,1);m=Math.min(m,Math.hypot(ox+a.x+dx*u-x,oz+a.z+dz*u-z))}}return m}
}
