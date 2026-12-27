import{lambton,buildLambton}from'./lambton.js';
// The approach to Union and the Exhibition stretch: signal gantries, masts and dwarfs, North Bathurst Yard's parked trains, light towers, Gardiner lamps.
// Everything is instanced. A place is worked out once from the drawn tracks, then copied into the meshes while it is near.
// No head is ever lit over or beside a driven track: those signals are the game's own (main.js lineside), and these must not contradict them.
import*as THREE from 'three';import{canvasTex}from'./util.js';import{U,snowy}from'./materials.js';import{coach,loco}from'./go.js';
import{BRIDGES,MASTS,PARKED}from'./approach_data.js';
const TS=500,CAP={box:4200,lens:420,glow:420,lamp:400};
const GV=[.36,.38,.39],DK=[.022,.024,.026],CON=[.45,.44,.41],RED=[1,.04,.02],YEL=[.55,.36,.02],PED=[.3,.32,.33],GRN=[.008,.13,.06],WHT=[.7,.72,.7],WARM=[1,.86,.6];
const boxMat=snowy(new THREE.MeshLambertMaterial(),.6,'apbox'),lensMat=new THREE.MeshBasicMaterial({fog:false});
const dot=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.25,'rgba(255,255,255,.28)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const pointMat=size=>new THREE.PointsMaterial({map:dot,size,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false});
const unit=new THREE.BoxGeometry(1,1,1),disc=new THREE.CircleGeometry(.13,10);unit.shared=disc.shared=true;
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1),C=new THREE.Color();

/** one thing in the world: its boxes, lenses and lights, drawn while the camera is within r */
class Item{
  constructor(x,z,r){Object.assign(this,{x,z,r,b:[],bc:[],l:[],lc:[],g:[],gc:[],w:[],wc:[]})}
  /** a frame at (x,y,z) whose local x runs across the track and local z back towards a train travelling (tx,tz) */
  frame(x,y,z,tx,tz){this.o=[x,y,z,tz,-tx,Math.atan2(-tx,-tz)];return this}
  at(l,y,k,out){const o=this.o,c=Math.cos(o[5]),s=Math.sin(o[5]);return out.set(o[0]+l*c+k*s,o[1]+y,o[2]-l*s+k*c)}
  box(l,y,k,sl,sy,sk,col,roll=0){this.at(l,y,k,P);Q.setFromAxisAngle(Y,this.o[5]);if(roll)Q.multiply(Q2.setFromAxisAngle(Z,roll));M.compose(P,Q,S.set(sl,sy,sk));this.b.push(...M.elements);this.bc.push(...col)}
  /** a member from (l0,y0) to (l1,y1) in the plane k */
  bar(l0,y0,l1,y1,k,w,col){const dl=l1-l0,dy=y1-y0;this.box((l0+l1)/2,(y0+y1)/2,k,Math.hypot(dl,dy),w,w,col,Math.atan2(dy,dl))}
  /** a lit lens facing +k (face 1) or -k (-1) */
  lens(l,y,k,face,col,size=1){this.at(l,y,k,P);Q.setFromAxisAngle(Y,this.o[5]+(face<0?Math.PI:0));M.compose(P,Q,S.setScalar(size));this.l.push(...M.elements);this.lc.push(...col);this.at(l,y,k+face*.12,P);this.g.push(P.x,P.y,P.z);this.gc.push(...col.map(v=>v*.85*Math.min(1,size+.2)))}
  lamp(l,y,k,col=WARM){this.at(l,y,k,P);this.w.push(P.x,P.y,P.z);this.wc.push(...col)}
  /** three heads one above the other, as the game draws its own; lit = all red */
  heads(l,y,k,face,lit,gap=.68){for(let i=0;i<3;i++){const h=y-i*gap;this.box(l,h,k,.46,gap*.86,.2,DK);this.box(l,h+gap*.3,k+face*.15,.3,.05,.12,DK);if(lit)this.lens(l,h,k+face*.11,face,RED);else this.box(l,h,k+face*.105,.2,.2,.02,[.05,.04,.035])}}
}

export class Approach{
  /** getSim: the running Sim, whose signals say what the game itself draws */
  constructor(root,R,W,paths,cam,getSim){Object.assign(this,{root,R,W,paths,cam,getSim});this.group=new THREE.Group();this.group.userData.approach=this;root.add(this.group);this.n=0;this.sim=null;this.at=new THREE.Vector3(1e9,0,0);this.dirty=true;this.items=new Map();
    const inst=(g,m,n,sh)=>{const o=new THREE.InstancedMesh(g,m,n);o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);o.count=0;o.visible=false;o.castShadow=!!sh;o.receiveShadow=true;this.group.add(o);return o};
    this.box=inst(unit,boxMat,CAP.box,true);this.lens=inst(disc,lensMat,CAP.lens);
    const points=(n,size)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);const o=new THREE.Points(g,pointMat(size));o.frustumCulled=false;this.group.add(o);return o};
    this.glow=points(CAP.glow,1.5);this.lamps=points(CAP.lamp,4.5);this.trains=null;
    // the scene updates its matrices once a frame, so this is the only hook main.js has to give
    const base=this.group.updateMatrixWorld.bind(this.group);this.group.updateMatrixWorld=f=>{if(this.n++%15===0)this.update();base(f)}}
  update(){const c=this.cam.position,sim=this.getSim();if(!sim)return;if(this.parking&&this.parking.next().done)this.parking=null;if(sim!==this.sim){this.sim=sim;this.items.clear();this.jobs=null;this.dirty=true;
      if(this.R.line.id==='mil'){
        const it=new Item(lambton.x,lambton.z,850);
        buildLambton(it);this.items.set('lambton',it)
      }
    }
    this.lamps.visible=U.night.value>.3;
    if(c.x<900&&c.x>-5200&&c.z<2000&&c.z>-600){this.jobs??=this.plan();const t0=performance.now();for(const j of this.jobs){if(this.items.has(j.key)||Math.hypot(j.x-c.x,j.z-c.z)>j.r+150||!this.ready(j.x,j.z))continue;const it=new Item(j.x,j.z,j.r);j.make(it);this.items.set(j.key,it);this.dirty=true;if(performance.now()-t0>3)break}
      if(!this.trains&&!this.parking&&Math.hypot(c.x+1350,c.z-330)<1100&&[-1500,-1350,-1200].every(x=>this.ready(x,-(x*.36+160))))this.parking=this.park()}
    if(this.dirty||this.at.distanceToSquared(c)>900){this.at.copy(c);this.dirty=false;this.fill(c)}}
  settle(){for(let i=0;i<60;i++)this.update()}
  stat(){let calls=0,tris=0;for(const m of this.group.children)if(m.visible){if(m.isInstancedMesh){if(m.count){calls+=m.castShadow?2:1;tris+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3}}else if(m.geometry.drawRange.count)calls++}return{calls,tris,boxes:this.box.count,lens:this.lens.count}}
  fill(c){const B=this.box,L=this.lens,gp=this.glow.geometry,wp=this.lamps.geometry;let nb=0,nl=0,ng=0,nw=0;
    for(const it of this.items.values()){if(Math.hypot(it.x-c.x,it.z-c.z)>it.r)continue;
      const k=it.b.length/16;if(nb+k<=CAP.box){B.instanceMatrix.array.set(it.b,nb*16);B.instanceColor.array.set(it.bc,nb*3);nb+=k}
      const m=it.l.length/16;if(nl+m<=CAP.lens){L.instanceMatrix.array.set(it.l,nl*16);L.instanceColor.array.set(it.lc,nl*3);nl+=m;gp.attributes.position.array.set(it.g,ng*3);gp.attributes.color.array.set(it.gc,ng*3);ng+=m}
      const w=it.w.length/3;if(nw+w<=CAP.lamp){wp.attributes.position.array.set(it.w,nw*3);wp.attributes.color.array.set(it.wc,nw*3);nw+=w}}
    for(const[o,n]of[[B,nb],[L,nl]]){o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;if(n)o.computeBoundingSphere()}
    for(const[g,n]of[[gp,ng],[wp,nw]]){g.setDrawRange(0,n);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}
    if(this.trains)for(const m of this.trains){const far=Math.hypot(c.x+1350,c.z-330)>950;m.visible=!far}}
  // ---------- where things are
  ready(x,z){for(const a of[-60,60])for(const b of[-60,60]){const i=Math.floor((x+a)/TS),j=Math.floor(-(z+b)/TS);if(this.W.have.has(i+','+j)&&this.W.tiles.get(i+','+j)?.state!==2)return false}return true}
  /** every track that crosses the line through (x,z) square to (tx,tz): offset l along (-tz,tx), rail height y */
  section(x,z,tx,tz,half=55){const out=[];for(const t of this.W.tiles.values()){if(t.state!==2)continue;const ox=t.i*TS-x,oz=-t.j*TS-z;if(ox>half+30||ox<-TS-half-30||oz<-half-30||oz>TS+half+30)continue;
      for(const r of t.runs)for(let i=0;i<r.q.length-1;i++){const a=r.q[i],b=r.q[i+1];if(Math.abs(a.x+ox)>half+60||Math.abs(a.z+oz)>half+60)continue;const u=(a.x+ox)*tx+(a.z+oz)*tz,v=(b.x+ox)*tx+(b.z+oz)*tz;if(u*v>0||u===v||b.s-a.s>60)continue;const k=u/(u-v),l=-(a.x+ox+(b.x-a.x)*k)*tz+(a.z+oz+(b.z-a.z)*k)*tx;if(Math.abs(l)<half&&!out.some(o=>Math.abs(o.l-l)<1.2))out.push({l,y:a.y+(b.y-a.y)*k,yard:!!(a.f&4)})}}
    return out.sort((a,b)=>a.l-b.l)}
  /** distance to the nearest driven path, either direction */
  driven(x,z){let m=1e9;for(const p of this.paths){this.near??=new Map();let a=this.near.get(p);if(!a){a=[];for(let i=0;i<p.n;i++)if(p.x[i]<300&&p.x[i]>-4500)a.push(i);this.near.set(p,a)}
      for(const i of a){const j=i+1<p.n?i+1:i,dx=p.x[j]-p.x[i],dz=p.z[j]-p.z[i],u=Math.max(0,Math.min(1,((x-p.x[i])*dx+(z-p.z[i])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(p.x[i]+dx*u-x,p.z[i]+dz*u-z);if(d<m)m=d}}return m}
  /** the current direction's travel vector near (x,z) */
  travel(x,z){const p=this.sim.path;let b=0,bd=1e18;for(let i=0;i<p.n;i++){const d=(p.x[i]-x)**2+(p.z[i]-z)**2;if(d<bd){bd=d;b=i}}const a=Math.max(0,b-2),c=Math.min(p.n-1,b+2),l=Math.hypot(p.x[c]-p.x[a],p.z[c]-p.z[a])||1;return[(p.x[c]-p.x[a])/l,(p.z[c]-p.z[a])/l]}
  /** signal gantries the game builds itself in these stretches */
  gameBridges(){const out=[],v=new THREE.Vector3();for(const g of this.sim.sig){if(g.pos!=='bridge')continue;this.sim.path.at(g.s,v);if(v.x<300&&v.x>-4000&&v.z<1300)out.push({x:v.x,y:v.y,z:v.z,s:g.s})}return out}
  plan(){const jobs=[],job=(key,x,z,r,make)=>jobs.push({key,x,z,r,make}),game=this.gameBridges(),W=this.W;
    // heads for the other tracks, hung on the game's own gantry
    for(const g of game)job('g'+g.s,g.x,g.z,800,it=>{const f=this.sim.path.dir(g.s),tx=f.x,tz=f.z,D=l=>W.trackDist(g.x-tz*l,g.z+tx*l);let a=-3,b=3;while(a>-45&&D(a)<2.7)a-=.5;while(b<45&&D(b)<2.7)b+=.5;
      it.frame(g.x,g.y,g.z,tx,tz);for(const t of this.section(g.x,g.z,tx,tz))if(t.l>a+1&&t.l<b-1&&this.driven(g.x-tz*t.l,g.z+tx*t.l)>2.2)it.heads(t.l,8.15,.66,1,true,.62)});
    // gantries mapped where the game has none
    BRIDGES.forEach((hs,i)=>{let x=0,z=0;for(const h of hs){x+=h[0]/hs.length;z-=h[1]/hs.length}if(game.some(g=>Math.hypot(g.x-x,g.z-z)<60))return;
      job('b'+i,x,z,800,it=>this.gantry(it,x,z,hs))});
    MASTS.forEach((h,i)=>{const x=h[0],z=-h[1];job('m'+i,x,z,450,it=>this.mast(it,x,z,h))});
    this.yardJobs(job);this.switchJobs(job);this.gardinerJobs(job);return jobs}
  /** is a road or footbridge deck within r of (x,z), low enough over rail height y to hit a structure h tall? */
  roofed(x,z,y,r,h=10){for(const t of this.W.tiles.values()){const d=t.md?.d;if(!d)continue;const ox=t.i*TS,oz=-t.j*TS;for(const[w,q]of d)for(let i=0;i+5<q.length;i+=3){const ax=ox+q[i]/10,az=oz-q[i+1]/10,dx=ox+q[i+3]/10-ax,dz=oz-q[i+4]/10-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),Y=(q[i+2]+(q[i+5]-q[i+2])*u)/10-y;
        if(Y>2&&Y<h+1.5&&Math.hypot(ax+dx*u-x,az+dz*u-z)<w/20+r)return true}}return false}
  ground(x,z){const t=this.W.tiles.get(Math.floor(x/TS)+','+Math.floor(-z/TS));return t?.state===2?this.W.height(t,x-t.i*TS,z+t.j*TS):-1e3}
  // ---------- signals
  gantry(it,x0,z0,hs){const[tx,tz]=this.travel(x0,z0);let x=x0,z=z0,all=[];
    // slid along the line until it clears any bridge overhead
    for(const s of[0,8,-8,16,-16,24,-24,32,-32]){x=x0+tx*s;z=z0+tz*s;all=this.section(x,z,tx,tz);if(all.length&&!all.some(t=>this.roofed(x-tz*t.l,z+tx*t.l,t.y,3)))break;all=[]}if(!all.length)return;
    // one structure per group of tracks that has a mapped head, broken where the gap is wider than a road
    const groups=[[all[0]]];for(const t of all.slice(1))t.l-groups.at(-1).at(-1).l>14||Math.abs(t.y-groups.at(-1).at(-1).y)>1.6?groups.push([t]):groups.at(-1).push(t);
    const mine=groups.filter(g=>hs.some(h=>{const l=-(h[0]-x)*tz+(-h[1]-z)*tx;return l>g[0].l-4&&l<g.at(-1).l+4}));
    for(const g of mine.length?mine:groups.slice(0,1)){const y=g.reduce((a,t)=>Math.max(a,t.y),-1e9),D=l=>this.W.trackDist(x-tz*l,z+tx*l);let a=g[0].l-3,b=g.at(-1).l+3;for(let i=0;i<20&&D(a)<2.4;i++)a-=.5;for(let i=0;i<20&&D(b)<2.4;i++)b+=.5;
      it.frame(x,y,z,tx,tz);                                   // local l is the section's offset
      const A=a,B=b,posts=[A,B],n=Math.ceil((B-A)/2.2),w=(B-A)/n;
      for(let span=B-A,last=A,j=0;j<g.length-1&&span>30;j++){const l0=g[j].l,l1=g[j+1].l,m=(l0+l1)/2;if(l1-l0>=4.6&&Math.abs(m-(A+B)/2)<9){posts.push(m);break}}
      for(const l of posts){const foot=Math.max(-7,Math.min(-1,this.ground(x-tz*l,z+tx*l)-y));for(const k of[-.6,.6]){it.box(l,(7.7+foot)/2,k,.24,7.7-foot,.24,GV);it.box(l,foot+.15,k,.7,.7,.7,CON)}for(const h of[1,3,5]){it.box(l,h,0,.08,.08,1.2,GV);it.box(l,h+1,0,.06,.06,1.2,GV)}}
      for(const k of[-.6,.6]){for(const h of[6.5,7.65])it.box((A+B)/2,h,k,B-A,.14,.14,GV);for(let i=0;i<=n;i++){it.box(A+i*w,7.07,k,.09,1.2,.09,GV);if(i<n)it.bar(A+i*w,i%2?7.65:6.5,A+(i+1)*w,i%2?6.5:7.65,k,.07,GV)}}
      it.box((A+B)/2,6.5,0,B-A,.04,1.1,[.2,.21,.22]);for(let i=0;i<=n;i+=2)it.box(A+i*w,7.65,0,.07,.07,1.2,GV);
      // a ladder up one end
      for(const k of[-.3,.3])it.box(B+.45,3.2,k,.05,8.4,.05,GV);for(let h=-.4;h<7.4;h+=.45)it.box(B+.45,h,0,.04,.04,.6,GV);
      // a head over each track that the player never runs on, facing the way its signal is mapped
      for(const t of g){const wx=x-tz*t.l,wz=z+tx*t.l;if(this.driven(wx,wz)<2.6||t.yard)continue;const h=hs.reduce((m,h)=>{const d=Math.hypot(h[0]-wx,-h[1]-wz);return!m||d<m[0]?[d,h]:m},null)[1],along=h[2]*tx-h[3]*tz,face=h[4]&&along*h[4]<0?-1:1;
        it.heads(t.l,8.35,face*.72,face,true,.62);it.box(t.l,7.2,face*.68,.1,1.2,.1,GV)}}}
  mast(it,x,z,h){if(this.driven(x,z)<4)return;const[px,pz]=this.travel(x,z),along=h[2]*px-h[3]*pz,sg=along<0?-1:1,tx=h[2]*sg,tz=-h[3]*sg,face=h[4]&&along*h[4]<0?-1:1,sec=this.section(x,z,tx,tz,12);if(!sec.length)return;
    const t=sec.reduce((a,b)=>Math.abs(b.l)<Math.abs(a.l)?b:a),free=(l,m)=>this.W.trackDist(x-tz*l,z+tx*l)>m&&this.driven(x-tz*l,z+tx*l)>2.9;
    for(const[m,hi]of[[2,true],[1.68,false]])for(const d of[m,-m,m+.6,-m-.6]){const l=t.l+d;if(!free(l,m-.02)||this.roofed(x-tz*l,z+tx*l,t.y,1,6))continue;it.frame(x,t.y,z,tx,tz);
      if(hi){it.box(l,1.8,0,.13,5.6,.13,GV);it.box(l,-.8,0,.5,.6,.5,CON);it.heads(l,4.75,face*.1,face,true,.5)}else this.dwarf(it,l,face,true);return}}
  dwarf(it,l,face,lit){it.box(l,-.12,0,.2,.3,.2,CON);it.box(l,.22,0,.3,.46,.22,DK);if(lit){it.lens(l,.32,face*.12,face,RED,.5)}}
  /** dwarfs at the switches of tracks the player does not run on */
  switchJobs(job){const fetched=fetch(`data/${this.R.line.id}/switches.json`).then(r=>r.ok?r.json():null);fetched.then(list=>{if(!list||!this.jobs)return;const seen=[];
      for(const[p,s,m]of list.sw){const a=list.p[p],s0=s/100-m*3.5;let e=a[0],n=a[1],y=a[2],d=0,i=3;for(;i<a.length;i+=3){const l=Math.hypot(a[i],a[i+1])/100;if(d+l>=s0||i+3>=a.length)break;d+=l;e+=a[i];n+=a[i+1];y+=a[i+2]}
        if(i>=a.length)continue;const l=Math.hypot(a[i],a[i+1])||1,u=Math.max(0,s0-d),x=e/100+a[i]/l*u,z=-(n/100+a[i+1]/l*u),tx=a[i]/l*m,tz=-a[i+1]/l*m;
        if(x>300||x<-4000||z>1300||seen.some(q=>Math.hypot(q[0]-x,q[1]-z)<12))continue;seen.push([x,z]);
        this.jobs.push({key:'w'+seen.length,x,z,r:260,make:it=>{if(this.driven(x,z)<3.2)return;const sec=this.section(x,z,tx,tz,6);if(!sec.length)return;const t=sec.reduce((a,b)=>Math.abs(b.l)<Math.abs(a.l)?b:a);
          for(const o of[1.9,-1.9,2.2,-2.2]){const X=x-tz*(t.l+o),Z=z+tx*(t.l+o);if(this.W.trackDist(X,Z)>1.72&&this.driven(X,Z)>3){it.frame(x,t.y,z,tx,tz);this.dwarf(it,t.l+o,1,true);return}}}})}},()=>{})}
  // ---------- North Bathurst Yard
  *park(){const kinds={},v=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3();let t0=performance.now();
    // each line bakes its own heights, so the cars are stood on the rails that are there
    for(const t of PARKED)for(const c of t){const[k,e,n,,de,dn]=c,l=Math.hypot(de,dn),tx=de/l,tz=-dn/l,h=[-9,9].map(o=>this.railY(e+tx*o,-n+tz*o,tx,tz));if(h[0]!==null&&h[1]!==null)(kinds[k]??=[]).push([e,n,(h[0]+h[1])/2,de,dn,(h[1]-h[0])/18*l]);if(performance.now()-t0>3){yield;t0=performance.now()}}
    this.trains=[];this.dirty=true;
    for(const k in kinds){const G=k==='loco'?loco():coach(k),src=G.userData.lv[2].b.children[0],list=kinds[k],m=new THREE.InstancedMesh(src.geometry,src.material,list.length);
      list.forEach(([e,n,h,de,dn,dy],i)=>{v.set(de,dy,-dn).normalize();if(k==='loco')v.negate();x.crossVectors(Y,v).normalize();y.crossVectors(v,x);M.makeBasis(x,y,v).setPosition(e,h,-n);m.setMatrixAt(i,M)});
      m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();this.group.add(m);this.trains.push(m)}}
  /** rail height of the track under (x,z) running along (tx,tz), or null */
  railY(x,z,tx,tz){const t=this.section(x,z,tx,tz,1.2)[0];return t?t.y:null}
  yardJobs(job){
    // ground power pedestals beside the stabled cars, where there is room between the tracks
    PARKED.forEach((train,k)=>train.forEach((c,i)=>{if(i%2)return;const[,e,n,,de,dn]=c,x=e,z=-n,l=Math.hypot(de,dn),tx=de/l,tz=-dn/l;
      job(`p${k}_${i}`,x,z,230,it=>{const h=this.railY(x,z,tx,tz);if(h===null)return;for(const s of[1.95,-1.95])if(this.W.trackDist(x-tz*s,z+tx*s)>1.85){it.frame(x,h,z,tx,tz);it.box(s,.25,0,.24,.8,.34,PED);it.box(s,.7,0,.28,.1,.4,YEL);it.box(s,-.19,6,.2,.08,11,[.13,.13,.13]);break}})}));
    // floodlight towers along the yard's north edge and by the ladder
    for(const[e,n]of[[-1430,-352],[-1300,-304],[-1170,-256],[-1060,-222],[-1330,-402],[-840,-196]])job('t'+e,e,-n,900,it=>{const x=e,z=-n,g=this.W;for(let d=0;d<30;d+=2)for(const s of[1,-1]){const Z=z-s*d;if(g.trackDist(x,Z)<4)continue;const t=this.section(x,Z,1,0,40)[0];if(!t||this.roofed(x,Z,t.y,4,26))continue;
          it.frame(x,t.y,Z,.95,-.31);it.box(0,-.7,0,1.1,.9,1.1,CON);it.box(0,6,0,.46,13,.46,GV);it.box(0,18,0,.32,11.2,.32,GV);it.box(0,23.6,0,2.6,.14,1.2,GV);it.box(0,24.3,0,2.6,.1,.1,GV);
          for(const l of[-1,-.34,.34,1])for(const k of[-.55,.55]){it.box(l,24.05,k,.5,.34,.26,DK);it.box(l,24.0,k*1.26,.4,.24,.03,[.95,.93,.85]);it.lamp(l,24,k*1.4)}return}})}
  // ---------- the Gardiner: lamp standards and overhead signs on the deck as the bake draws it
  gardinerJobs(job){for(let e=-3450;e<=-2300;e+=45)job('r'+e,e,880+(e+2900)*-.36,750,it=>{for(const t of this.W.tiles.values()){const d=t.md?.d;if(!d)continue;const ox=t.i*TS,oz=-t.j*TS;
        for(const[w,q]of d){if(w/20+.8<6)continue;for(let i=0;i+5<q.length;i+=3){const a=ox+q[i]/10,b=ox+q[i+3]/10;if((a-e)*(b-e)>0||a===b)continue;const u=(e-a)/(b-a),y=(q[i+2]+(q[i+5]-q[i+2])*u)/10,za=oz-q[i+1]/10,zb=oz-q[i+4]/10,z=za+(zb-za)*u,l=Math.hypot(b-a,zb-za),half=w/20;
              if(z<700||z>1150||this.W.trackDist(e,z)<12)continue;const k=(e+3450)/45;it.frame(e,y,z,(b-a)/l,(zb-za)/l);
              const side=k%2?1:-1;it.box(side*(half+.2),5,0,.2,10,.2,GV);it.box(side*(half-.8),10,0,2.2,.12,.12,GV);it.box(side*(half-1.8),9.9,0,.8,.18,.4,PED);it.lamp(side*(half-1.8),9.75,0);
              // Reuse the same deck sample and standard as the glow. The regular
              // lamp bake skips this part of the elevated Gardiner.
              const tx=(b-a)/l,tz=(zb-za)/l,rise=(q[i+5]-q[i+2])/(10*l),X=side*tz,Z=-side*tx;
              (it.pools??=[]).push({x:e-X*(half+.2),z:z-Z*(half+.2),y,X,Z,k:2,e:tx*rise,n:-tz*rise,deckOnly:true});
              if(k%11===4){for(const s of[-1,1])it.box(s*(half+.3),3.6,0,.3,7.2,.3,GV);it.box(0,7.2,0,2*half+.9,.3,.3,GV);for(const s of[-.45,.45]){it.box(s*half,6.6,.2,half*.75,2,.08,GRN);it.box(s*half,6.9,.25,half*.5,.22,.01,WHT);it.box(s*half,6.3,.25,half*.6,.22,.01,WHT)}}}}}})}
}
export const approach=(root,R,W,paths,cam,getSim)=>new Approach(root,R,W,paths,cam,getSim);
