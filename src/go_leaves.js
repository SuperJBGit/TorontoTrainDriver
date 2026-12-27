import * as THREE from 'three';
import {C,DARK,STEEL,WHITE,sideUV,tab} from './train_parts.js';

// A moving door gives the textured coach body four position targets.
// Cast its depth variant in the hidden warm-up without building a whole car.
export function warmDoors(add,skin){
  const g=new THREE.PlaneGeometry(1,1);
  g.morphTargetsRelative=true;
  g.morphAttributes.position=Array.from({length:4},()=>new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));
  add(new THREE.Mesh(g,skin)).castShadow=true;
  // The same targets also change the paint and window programs. Reuse
  // the active train's shared materials without opening its doors.
  // The windows use RGBA vertex colours, a separate Three program flag.
  const sampled=new Set(),glass=g.clone();
  glass.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(16).fill(1),4));
  return cars=>{
    for(const car of cars){
      if(!car.userData.setDoors)continue;
      const parts=car.userData.lv[0].b.children;
      for(const {material,geometry} of [parts[0],parts[1]])if(!sampled.has(material)){
        sampled.add(material);
        add(new THREE.Mesh(geometry.attributes.color?.itemSize===4?glass:g,material));
      }
    }
  };
}

// Two low-floor vestibules. The ordinary saloon builder would put seats and riders across the doorway.
export function vestibule(k,z,mid=false){
  const yellow=C('#f3c64b'),warm=C('#fff3d3'),wall=C('#cbc4ae');
  const strip=(x,w,y,h,col)=>k.poly([[x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h]],[0,y>2?-1:1,0],col);
  strip(0,1.255,.64,.9,C('#4c4a46'));strip(0,1.405,2.712,.9,wall);
  for(const s of [-1,1]){
    const a=z+s*.898;
    k.poly([[-1.39,.64,a],[1.39,.64,a],[1.39,2.712,a],[-1.39,2.712,a]],[0,0,-s],wall);
    strip(s*1.206,.045,.644,.82,yellow);
    if(mid)continue;
    strip(s*.55,.09,2.685,.89,warm);
    // Yellow stanchions and bulkhead kick plates. Flat faces keep the Light budget.
    const plate=(x,w,y0,y1,d,c)=>k.poly([[x-w,y0,a-s*d],[x+w,y0,a-s*d],[x+w,y1,a-s*d],[x-w,y1,a-s*d]],[0,0,-s],c);
    plate(0,1.25,.64,.87,.005,STEEL);
    for(const x of [-.91,.91])plate(x,.025,.64,2.7,.056,yellow);
    plate(0,.48,2.36,2.5,.012,C('#346957'));plate(0,.365,2.412,2.447,.024,warm);
  }
}

// Bake the two leaves into the coach skin and glazing, so opening costs no additional draw calls.
// The signed travel is in local Z. At full travel the leaves sit between the skin and the lining.
export function slidingLeaves({half,len,glassCol},centres,body,glass,mid){
  const spans=[];
  // At middle distance keep loft subdivision at its natural .62 and 3.12 m breaks.
  // Only the header above each opening needs filling. No new bands across the car.
  if(mid)for(const s of [-1,1])for(const z of centres){
    const q=[[z-.82,2.72],[z+.82,2.72],[z+.82,3.12],[z-.82,3.12]];
    body.poly(q.map(([t,y])=>[s*tab(half,y),y,t]),[s,0,0],WHITE,q.map(([t,y])=>sideUV(len,t,y,s)));
  }
  for(const s of [-1,1])for(const z of centres)for(const d of [-1,1]){
    const start=body.p.length,g0=glass.p.length;
    const p=(u,y,depth)=>[s*(tab(half,y)-depth),y,z+d*u];
    function panel(k,u,v,a,b,depth,outer,col){
      const q=[p(u,a,depth),p(v,a,depth),p(v,b,depth),p(u,b,depth)];
      k.poly(q,[outer?s:-s,0,0],col||WHITE,col?null:q.map(([,y,t])=>sideUV(len,t,y,s)));
    }
    if(mid){
      panel(body,0,.82,.62,2.12,.012,true);
      panel(body,0,.82,2.12,2.72,.012,true);
      panel(body,0,.82,.62,2.72,.086,false);
    }else{
      for(const [a,b] of [[.55,.62],[.62,1.3],[1.3,2.12],[2.12,2.42],[2.42,2.72]]){
        const win=a>=1.3&&b<=2.42;
        for(const [u,v] of win?[[0,.15],[.61,.82]]:[[0,.82]]){
          panel(body,u,v,a,b,.074,true);
          panel(body,u,v,a,b,.095,false);
        }
        if(win){
          panel(glass,.15,.61,a,b,.084,true,glassCol);
          panel(glass,.15,.61,a,b,.084,false,glassCol);
          for(const u of [.15,.61])body.poly([p(u,a,.074),p(u,b,.074),p(u,b,.095),p(u,a,.095)],[0,0,u<.38?d:-d],DARK);
        }
      }
      for(const [a,b] of [[.55,2.12],[2.12,2.72]])body.poly([p(0,a,.074),p(0,b,.074),p(0,b,.095),p(0,a,.095)],[0,0,-d],DARK);
      for(const y of [1.3,2.42])body.poly([p(.15,y,.074),p(.61,y,.074),p(.61,y,.095),p(.15,y,.095)],[0,y<2?1:-1,0],DARK);
    }
    spans.push({start,end:body.p.length,g0,g1:glass.p.length,d});
  }
  return spans;
}

function movingGeometry(k,spans,glass){
  const g=k.geo();
  g.morphTargetsRelative=true;
  g.morphAttributes.position=Array.from({length:4},(_,j)=>{
    const a=new Float32Array(k.p.length);
    for(const r of [spans[j*2],spans[j*2+1]]){
      for(let i=(glass?r.g0:r.start)+2;i<(glass?r.g1:r.end);i+=3)a[i]=r.d*.822;
    }
    return new THREE.BufferAttribute(a,3);
  });
  // Leaves stay well inside the original longitudinal body bounds.
  return g;
}

// Static parked trains and Light's far shells never allocate a separate rig. Only active
// doors switch body/glass buffers. Geometry and displacement textures are shared by livery,
// while morph weights belong to each individual coach. Wheels, lamps and numbers stay intact.
const rigs=new Map();
export function withDoors(car,kind,build){
  const {lv,tris}=car.userData;
  const shells=[lv[0].b.children[0],lv[0].b.children[1],lv[1].b.children[0]];
  const closed=shells.map(m=>m.geometry),base=tris.slice();
  let active=false;
  car.userData.setDoors=(open01,side=0,mask=3)=>{
    const f=Number.isFinite(open01)?Math.min(1,Math.max(0,open01)):0;
    const on=f>0&&(mask&3)!==0&&(side===0||side===1||side===-1);
    if(active!==on){
      let a=rigs.get(kind);
      if(on&&!a){
        const full=build(0),mid=build(1);
        a=[movingGeometry(full.body,full.spans,false),movingGeometry(full.glass,full.spans,true),movingGeometry(mid.body,mid.spans,false)];
        rigs.set(kind,a);
      }
      const next=on?a:closed;
      tris[0]=base[0];tris[1]=base[1];
      shells.forEach((m,i)=>{
        m.geometry=next[i];
        if(on)m.updateMorphTargets();
        else{m.morphTargetInfluences=undefined;m.morphTargetDictionary=undefined}
        tris[i<2?0:1]+=(next[i].index.count-closed[i].index.count)/3;
      });
      active=on;
    }
    if(on)for(const m of shells)for(let i=0;i<4;i++)
      m.morphTargetInfluences[i]=(!side||side===(i<2?-1:1))&&(mask&(1<<(i&1)))?f:0;
  };
  return car;
}
