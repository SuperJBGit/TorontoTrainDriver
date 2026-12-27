// Trains parked in GO's yards, Willowbrook above all, and in VIA Rail's beside it. Places come from tools/bake_stabled.py; North Bathurst Yard's are in approach.js
import*as THREE from 'three';import{MB}from'./util.js';import{snowy}from'./materials.js';import{coach,loco}from'./go.js';import{car,paint,LEN}from'./via.js';
import{sideUV}from'./train_parts.js';
const NEAR=240,FAR=3200,KINDS=['lime','teal','cab','loco','vcab','vcoach','vloco'],rgb=c=>new THREE.Color(c).toArray();
/** from afar a car is a plain body with the bands of its paint */
const BANDS={lime:['#8cc63f','#eef0ee','#4f9a3c'],teal:['#1b6b4f','#ecebe0','#1b6b4f'],cab:['#8cc63f','#eef0ee','#4f9a3c'],loco:['#4f9a3c','#eef0ee','#4f9a3c'],vcab:['#c3c8cb','#191b1e','#f2b71b'],vcoach:['#c3c8cb','#191b1e','#f2b71b'],vloco:['#45494f','#45494f','#45494f']};
export function body(kind){const m=new MB(),V=LEN[kind],l=V?V/2:kind==='loco'?10.2:12.9,w=V?1.58:1.47,k=rgb('#25282a'),r=rgb('#c9ceca'),b=BANDS[kind].map(rgb),[y1,y2,y3,y4,y5]=V?[1.95,3.2,3.7,3.75,4.27]:[2.45,3.1,4.05,4.2,4.85],Y=[[.45,1.1,k],[1.1,y1,b[0]],[y1,y2,b[1]],[y2,y3,b[2]],[y3,y4,r]];
  for(const s of[1,-1]){for(const[y0,y1,c]of Y){m.quad([s*w,y0,s*l],[s*w,y0,-s*l],[s*w,y1,-s*l],[s*w,y1,s*l],c);m.quad([-s*w,y0,s*l],[s*w,y0,s*l],[s*w,y1,s*l],[-s*w,y1,s*l],c)}
    m.quad([s*w,y4,s*l],[s*w,y4,-s*l],[s*1.05,y5,-s*l],[s*1.05,y5,s*l],r);m.quad([-s*w,y4,s*l],[s*w,y4,s*l],[s*1.05,y5,s*l],[-s*1.05,y5,s*l],r)}
  m.quad([-1.05,y5,l],[1.05,y5,l],[1.05,y5,-l],[-1.05,y5,-l],r);return m.geo()}
// Keep the same two rows of windows when a parked GO coach becomes a
// banded silhouette. Reuse its emissive atlas, not a second body or draw.
function yardGlass(geometry,source){
  const {position:p,normal:n}=geometry.attributes,uv=[];
  for(let i=0;i<p.count;i++){
    const side=n.getX(i);
    uv.push(...(Math.abs(side)>.99?sideUV(25.9,p.getZ(i),p.getY(i),side):[0,1]));
  }
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const mat=snowy(new THREE.MeshLambertMaterial({vertexColors:true,emissive:0xffffff,emissiveMap:source.emissiveMap}),.8,'yard');
  mat.emissiveIntensity=source.emissiveIntensity;
  return mat;
}
export class Stabled{
  constructor(root,yards){this.at=null;const Y=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3();
    this.cars=yards.flat(2).map(([kind,e,n,h,de,dn,dy])=>{v.set(de,dy,-dn).normalize();if(kind==='loco'||kind==='vloco')v.negate();x.crossVectors(Y,v).normalize();y.crossVectors(v,x);return{k:KINDS.indexOf(kind),x:e,z:-n,m:new THREE.Matrix4().makeBasis(x,y,v).setPosition(e,h,-n)}});
    const mk=(g,mat,k,shade)=>{const o=new THREE.InstancedMesh(g,mat,Math.max(1,this.cars.filter(c=>c.k===k).length));o.frustumCulled=false;o.count=0;o.visible=false;o.receiveShadow=true;o.castShadow=shade;root.add(o);return o};
    const plain=snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.8,'yard');
    this.near=KINDS.map((k,i)=>{if(LEN[k])return mk(car(k),paint(),i,true);const s=(k==='loco'?loco():coach(k)).userData.lv[2].b.children[0];return mk(s.geometry,s.material,i,true)});this.far=KINDS.map((k,i)=>mk(body(k),plain,i,false));
    this.plain=plain;
    this.windows=this.far.slice(0,3).map((o,i)=>yardGlass(o.geometry,this.near[i].material))}
  update(cam){
    for(let i=0;i<this.windows.length;i++){
      const mat=this.windows[i];mat.emissiveIntensity=this.near[i].material.emissiveIntensity;
      this.far[i].material=mat.emissiveIntensity?mat:this.plain;
    }
    const c=cam.position;if(this.at&&(c.x-this.at.x)**2+(c.z-this.at.z)**2<400)return;this.at={x:c.x,z:c.z};const all=[...this.near,...this.far];for(const o of all)o.count=0;
    for(const q of this.cars){const d=(q.x-c.x)**2+(q.z-c.z)**2;if(d>FAR*FAR)continue;const o=(d<NEAR*NEAR?this.near:this.far)[q.k];o.setMatrixAt(o.count++,q.m)}
    for(const o of all){o.visible=o.count>0;if(o.count)o.instanceMatrix.needsUpdate=true}}
}
