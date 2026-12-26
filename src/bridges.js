import {westonStreets} from './bridge_roof.js'
import{innes}from'./innes_bridge.js';import{footbridges,hasFoot}from'./footbridges.js';
import {approaches} from './ramps.js';
// Bridges: roads over the line, the line over roads and rivers, retaining walls
import * as THREE from 'three';import{bridgeMat,fenceMat,Tracks,newSet}from'./bridge_kit.js';import{deckList,roadDeck}from'./bridge_road.js';import{railTile}from'./bridge_rail.js';import{walls,stepWall}from'./bridge_wall.js';import{TS,east,south}from'./corridor_tile.js';
const NEAR=520;   // close-up detail is dropped beyond this from the tile centre
/** world.js calls this along every track; bridges are built a whole tile at a time instead, below */
export function railBridge(){}
/** everything bridge-like in one tile. It waits for the tiles around it, so that nothing is stood on a neighbour's track */
export function roadBridges(W,t,d){const g=t.g,around=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=t.i+i,b=t.j+j,key=a+','+b;if(!i&&!j)around.push([d,0,0,true]);else if(W.have.has(key))around.push(W.region(a,b).then(r=>r[key]?[r[key],i*TS,-j*TS,false]:null,()=>null))}
  // a busy tile is 20-40 ms of work, so it is done a few milliseconds at a time between frames
  Promise.all(around).then(all=>{const it=build(W,t,d,g,all.filter(x=>x)),step=()=>{if(t.g!==g)return;const a=performance.now();let r;do r=it.next();while(!r.done&&performance.now()-a<4);if(!r.done)setTimeout(step,12)};setTimeout(step,0)})}
function* build(W,t,d,g,all){
  const own=t.runs.some(r=>r.q.some(v=>v.f&3));if(!own&&!d.d.length&&!d.w.length&&!d.s?.length&&!hasFoot(t.i,t.j))return;
  const T=new Tracks(all);yield;const O=newSet(),origin=[t.ctx.ox,t.ctx.oz],G=(x,z)=>W.height(t,x,z);
  if(own||d.d.length){const rd=[];for(const[x,ox,oz]of all)for(const[c,w,q]of x.r)if(c!=='v')for(let i=2;i<q.length;i+=2)rd.push([east(q[i-2],10,ox),south(q[i-1],10,oz),east(q[i],10,ox),south(q[i+1],10,oz),w/20+1]);
    if(d.d.length){const list=deckList(all),approach=approaches(all,t);yield;for(const k of list)if(k.own){yield*roadDeck(k,list,T,G,O,origin,approach,rd);yield}}
    const onRoad=(x,z,more=0)=>rd.some(([ax,az,bx,bz,w])=>{const dx=bx-ax,dz=bz-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(ax+dx*u-x,az+dz*u-z)<w+more});yield;
    if(own)for(const r of t.runs){railTile(t,[r],T,G,O,origin,onRoad,v=>W.isSpur(t,v));yield}}
  westonStreets(O.S,T,origin)
  innes(O,origin,G)
  yield;footbridges(O,origin);yield
  const W0={S:O.W,D:O.D,F:O.F};   // walls throw no shadow: it would cost their triangles twice
  for(const q of d.w){walls([q],T,W0,origin);yield}
  for(const q of d.s||[]){stepWall(q,W0);yield}
  const mesh=(m,mat,cast)=>{const o=new THREE.Mesh(m.geo(),mat);o.castShadow=cast;o.receiveShadow=true;return o},add=(o,p)=>{p.add(o);o.updateMatrix();o.matrixAutoUpdate=false};
  const put=o=>{o.position.set(TS/2,0,-TS/2);o.updateMatrix();o.matrixAutoUpdate=false;g.add(o)};
  yield;
  if(!O.S.empty){const o=mesh(O.S,bridgeMat,true);o.updateMatrix();add(o,g);o.updateMatrixWorld(true);yield}
  if(!O.W.empty){const o=mesh(O.W,bridgeMat,false);add(o,g);o.updateMatrixWorld(true)}
  if(!O.D.empty||!O.F.empty){const lod=new THREE.LOD(),near=new THREE.Group();put(lod);near.position.set(-TS/2,0,TS/2);near.updateMatrix();if(!O.D.empty)add(mesh(O.D,bridgeMat,false),near);if(!O.F.empty)add(mesh(O.F,fenceMat,false),near);near.matrixAutoUpdate=false;lod.addLevel(near,0);lod.addLevel(new THREE.Object3D(),NEAR)}
  g.updateMatrixWorld(true)}
