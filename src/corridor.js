import{paved}from'./city_ground.js';
import{onUnionFloor,unionTile}from'./union_floor.js';
import {TREES,leafMat} from './world.js'
import {seedWoods,receivePower} from './woodsides.js'
import {seedMargins} from './land_paint.js'
import {seedReeds} from './land_banks.js'
import {surfaceWater} from './culvert_water.js'
// Things that stand beside the track: huts, cabinets, cable troughs, fences, mileposts, yard stock and light masts.
// Each tile's places are worked out once from its own data (so they never move), then copied into one InstancedMesh per kind.
import{growing,fading}from'./fade.js';
import * as THREE from 'three';import{MB,rnd,canvasTex,clamp}from'./util.js';import{vcMat,snowy,U}from'./materials.js';import{TS,east,south,ownsSpan}from'./corridor_tile.js';import{WEST}from'./union_west.js';
const MILE=1609.34,WQ=402.3; // quarter mile: where the CROR puts a whistle post before a crossing
/** how far from the camera each kind is drawn, and room for how many */
const STEP=12;   // metres between two renewals of the lists. Everything has faded out this much, and the 8 m until the next look, before its reach ends
const KIND={fence:[260,2400],scrub:[330,1300],sapling:[330,420],broad:[245,136],grass:[110,1700],stalk:[130,500],trough:[220,900],hut:[800,80],cab:[500,160],box:[300,160],ties:[500,60],rails:[500,60],mast:[1000,160],post:[600,80]};
const link=canvasTex(64,64,g=>{g.strokeStyle='#aeb3b5';g.lineWidth=5;g.beginPath();for(const k of[-64,0,64]){g.moveTo(k,0);g.lineTo(k+64,64);g.moveTo(k+64,0);g.lineTo(k,64)}g.stroke()},{repeat:true});
// leaves of wild scrub (two pictures) and of a young tree, on stems that fan out from the ground: a ragged outline with gaps in it
const wilds=canvasTex(1024,512,g=>{const R=rnd(23);
  const leaf=(x,y,up)=>{const v=.42+.5*up+R()*.3,a=R()*6.3,l=5+R()*5;g.fillStyle=`rgb(${(88+R()*26)*v|0},${(114+R()*18)*v|0},${(44+R()*16)*v|0})`;g.beginPath();g.ellipse(x,y,l,l*.5,a,0,7);g.fill()};
  const stem=(x0,y0,x1,y1,w,n,spread,h)=>{const mx=(x0+x1)/2+(R()-.5)*30,my=(y0+y1)/2-12;g.strokeStyle='#4a4032';g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx,my,x1,y1);g.stroke();
    for(let i=0;i<n;i++){const t=.12+.9*Math.sqrt(R()),u=1-t,x=u*u*x0+2*u*t*mx+t*t*x1,y=u*u*y0+2*u*t*my+t*t*y1,d=spread*(1.15-.75*t),a=R()*6.3,q=Math.sqrt(R())*d,Y=y+Math.sin(a)*q*.8;leaf(x+Math.cos(a)*q,Math.min(Y,508),1-Y/h)}};
  for(let c=0;c<2;c++){g.save();g.beginPath();g.rect(c*384,0,384,512);g.clip();const m=c*384+192;
    for(let k=0;k<26;k++){const a=(k%13-6)/6+(R()-.5)*.2,far=.45+.5*R();stem(m+a*70,512,m+a*150*(.75+R()*.35),512-(470-a*a*250)*far,3,120,44,512)}g.restore()}
  g.save();g.beginPath();g.rect(768,0,256,512);g.clip();g.strokeStyle='#4a4032';g.lineWidth=6;g.beginPath();g.moveTo(896,512);g.lineTo(894,150);g.stroke();
  for(let k=0;k<22;k++){const y=400-k*15,w=Math.sin(Math.min(1,(k+3)/12)*1.57)*(k>12?1-(k-12)/13:1)*100,d=k&1?1:-1;stem(895,y+20,895+d*w*(.6+R()*.45),y-30-R()*20,3,95,26,480)}g.restore()});
const glow=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,248,225,1)');r.addColorStop(.2,'rgba(255,230,180,.45)');r.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const atlas=canvasTex(512,512,g=>{g.textAlign='center';g.textBaseline='middle';for(let n=0;n<64;n++){const x=n%8*64,y=(n>>3)*64;g.fillStyle='#f2efe2';g.fillRect(x,y,64,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(x+4,y+4,56,56);g.fillStyle='#111';g.font='bold 34px Arial';g.fillText(n===63?'W':n,x+32,y+34)}});
const linkMat=snowy(new THREE.MeshLambertMaterial({map:link,alphaTest:.22,side:THREE.DoubleSide}),.3,'link');
const wildMat=new THREE.MeshLambertMaterial({map:wilds,alphaTest:.4,vertexColors:true});
// under snow: bare brown twigs, white where the leaves catch the light and more so near the top
wildMat.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.fragmentShader='uniform float uSn;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`if(uSn>0.){float l=diffuseColor.g,h=vMapUv.y;diffuseColor.a*=1.-uSn*.75*smoothstep(.16,.05,l)*h;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.12,.10)*(.6+l*2.),vec3(.66,.69,.74),smoothstep(.10,.24,l)*(.25+.6*h)),uSn);}
#include <alphatest_fragment>`)};wildMat.customProgramCacheKey=()=>'wild';
const boardMat=new THREE.MeshLambertMaterial({map:atlas,emissive:0x222222});
boardMat.onBeforeCompile=s=>{s.vertexShader='attribute float cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(uv+vec2(mod(cell,8.),7.-floor(cell/8.)))/8.;')};
const lampMat=new THREE.PointsMaterial({map:glow,size:4.5,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false});

// ---------- shapes: origin on the ground, x along the track
const GR=[.36,.38,.39],DG=[.14,.15,.16],CON=[.47,.46,.43],ALU=[.58,.6,.6],RUST=[.17,.09,.055],WOOD=[.11,.08,.055];
function shapes(){const make=f=>{const m=new MB();f(m);return m.geo()},r=rnd(11);
  const panel=new THREE.PlaneGeometry(3,1.75).translate(0,.95,0),uv=panel.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i)*3.5);
  // scrub 3.6 m high and a young tree of 8 m at scale 1: three pictures of leaves set crosswise, seen from both sides and lit as if they were ground, so that no side is black
  const cards=(w,h,cells)=>{const p=[],n=[],t=[],c=[];for(let k=0;k<3;k++){const a=k*1.047+.2,ax=Math.cos(a)*w/2,az=Math.sin(a)*w/2,o=(k-1)*w*.07,[u0,u1]=cells[k%cells.length],q=[[-1,0],[1,0],[1,1],[-1,1]].map(([x,y])=>[x*ax-az*o,y*h-.12,x*az+ax*o,x<0?u0:u1,y]);
    for(const f of[[0,1,2,0,2,3],[2,1,0,3,2,0]])for(const v of f){const[x,y,z,u,V]=q[v];p.push(x,y,z);n.push(x*.22,1,z*.22);t.push(u,V);c.push(1,1,1)}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.normalizeNormals();return G};
  // weeds: thin leaning blades, seen from both sides and lit as if they were ground, so that a tuft is never half black. b: [height, spread, half width, foot colour, tip colour]
  const weeds=(n,h,spread,w,foot,tip,head)=>{const p=[],c=[],m=[];const tri=(...v)=>{for(const o of[[0,1,2],[2,1,0]])for(const i of o){const[x,y,z,k]=v[i];p.push(x,y,z);c.push(...k);m.push(x*.5,1,z*.5)}};
    for(let i=0;i<n;i++){const a=i/n*6.283+r()*.9,f=.12+r()*.22,ax=Math.cos(a),az=Math.sin(a),H=h*(.6+r()*.55),o=f+spread*(.4+r()*.9),t=tip.map(v=>v*(.75+r()*.5)),X=ax*o,Z=az*o;tri([ax*f-az*w,-.08,az*f+ax*w,foot],[ax*f+az*w,-.08,az*f-ax*w,foot],[X,H,Z,t]);
      if(head){const g=head.map(v=>v*(.7+r()*.5)),k=.015+r()*.012;tri([X-k,H-.16,Z-k,g],[X+k,H-.16,Z+k,g],[X*1.12,H+.2,Z*1.12,g])}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(m,3));G.normalizeNormals();return G};
  return{fence:panel,grass:weeds(15,.62,.42,.045,[.045,.065,.022],[.22,.235,.095]),stalk:weeds(8,.95,.26,.022,[.05,.07,.025],[.16,.16,.07],[.30,.25,.11]),
    frame:make(m=>{m.box(-1.5,.85,0,.07,2.1,.07,GR,0,true);m.box(0,1.84,0,3,.045,.045,GR)}),
    scrub:cards(4.6,3.6,[[0,.375],[.375,.75]]),sapling:cards(4,8,[[.75,1]]),
    trough:make(m=>{for(const x of[-1,0,1])m.box(x,-.4,0,.965,1,.46,x?CON:CON.map(v=>v*.92),0,true)}),
    hut:make(m=>{m.box(0,0,0,3.3,.3,2.9,CON,0,true);m.box(0,1.45,0,2.8,2.6,2.4,ALU,0,true);
      // The cab looks down onto these relay huts. Estimated folded sheet
      // roof, with all joints inside the previous box and one shared mesh.
      const a=1.525,b=1.325,y=2.93,w=2*a/6
      const strip=(l,r,c)=>m.quad([l,y,b],[r,y,b],[r,y,-b],[l,y,-b],c)
      for(let i=0;i<6;i++){
        const x=-a+i*w
        strip(x,x+.034,DG)
        strip(x+.034,x+w,i%2?[.245,.265,.275]:[.274,.293,.30])
      }
      for(const s of[-1,1]){
        m.quad([-a*s,2.75,b*s],[a*s,2.75,b*s],[a*s,y,b*s],[-a*s,y,b*s],GR)
        m.quad([a*s,2.75,b*s],[a*s,2.75,-b*s],[a*s,y,-b*s],[a*s,y,b*s],GR)
      }
      m.quad([-a,2.75,-b],[a,2.75,-b],[a,2.75,b],[-a,2.75,b],GR)
      m.box(-.55,1.2,1.21,.85,2.0,.04,DG);m.box(.75,1.75,1.22,.6,.45,.06,GR);m.box(1.46,1.0,0,.14,.9,.8,GR);m.box(-.55,.2,1.5,1.0,.1,.6,CON);for(const x of[-1.39,1.39])m.box(x,1.45,1.205,.07,2.6,.03,GR)}),
    cab:make(m=>{m.box(0,.05,0,1.5,.2,.9,CON,0,true);m.box(0,.95,0,1.15,1.55,.6,ALU,0,true);m.box(0,1.76,0,1.25,.08,.72,GR);for(const x of[-.02,.02])m.box(x,.95,.31,.02,1.4,.01,DG);for(const x of[-.14,.14])m.box(x,1.0,.32,.04,.16,.02,DG)}),
    box:make(m=>{m.box(0,.35,0,.09,.8,.09,DG,0,true);m.box(0,.95,0,.5,.55,.28,GR);m.box(0,1.25,0,.56,.06,.34,DG)}),
    ties:make(m=>{for(const x of[-.8,.8])m.box(x,.06,0,.18,.12,2.0,WOOD,0,true);for(let k=0;k<3;k++)for(let i=0;i<6-k;i++)m.box((r()-.5)*.08,.22+k*.19,(i-(5-k)/2)*.3,2.6,.18,.25,WOOD.map(v=>v*(.8+r()*.6)),0,true)}),
    rails:make(m=>{for(const x of[-4.5,-1.5,1.5,4.5])m.box(x,.09,0,.25,.18,1.7,WOOD,0,true);for(let i=0;i<5;i++){const z=(i-2)*.3,x=(r()-.5)*.5,col=RUST.map(v=>v*(.8+r()*.5));m.box(x,.205,z,11.8,.05,.14,col);m.box(x,.275,z,11.8,.09,.035,col,0,true);m.box(x,.34,z,11.8,.045,.075,col)}}),
    mast:make(m=>{m.box(0,.2,0,.8,.5,.8,CON,0,true);m.box(0,6,0,.28,12,.28,GR,0,true);m.box(0,14.5,0,.18,5,.18,GR,0,true);m.box(0,16.9,0,2.2,.12,.12,GR);m.box(0,16.4,0,1.6,.1,.1,GR);for(const x of[-.95,-.35,.35,.95]){m.box(x,17.05,0,.42,.26,.3,DG);m.box(x,17.0,.16,.34,.18,.02,[1,.96,.82]);m.box(x,17.0,-.16,.34,.18,.02,[1,.96,.82])}}),
    post:make(m=>m.box(0,.7,0,.12,1.9,.12,ALU,0,true)),
    board:new THREE.PlaneGeometry(.62,.62).translate(0,1.55,0)}}

/** is any track within r of (x,z)? points of this tile and its neighbours, bucketed in 8 m cells */
const C=8,O=-48,N=76;
class Near{
  constructor(){this.head=new Int32Array(N*N);this.next=new Int32Array(1<<17);this.x=new Float32Array(1<<17);this.z=new Float32Array(1<<17);this.n=0}
  clear(){this.head.fill(0);this.n=0}
  add(x,z){const i=Math.floor((x-O)/C),j=Math.floor((-z-O)/C);if(i<0||j<0||i>=N||j>=N||this.n>=(1<<17)-1)return;const k=++this.n;this.x[k]=x;this.z[k]=z;this.next[k]=this.head[j*N+i];this.head[j*N+i]=k}
  has(x,z,r){const i0=Math.max(0,Math.floor((x-r-O)/C)),i1=Math.min(N-1,Math.floor((x+r-O)/C)),j0=Math.max(0,Math.floor((-z-r-O)/C)),j1=Math.min(N-1,Math.floor((-z+r-O)/C)),rr=r*r;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)for(let k=this.head[j*N+i];k;k=this.next[k]){const a=this.x[k]-x,b=this.z[k]-z;if(a*a+b*b<rr)return true}return false}
}
/** roads and buildings filed by 32 m square, so a spot only looks at what is around it */
class Bins{
  constructor(){this.m=[]}
  add(x0,z0,x1,z1,v){for(let j=Math.max(0,Math.floor((-z1-O)/32));j<=Math.min(18,Math.floor((-z0-O)/32));j++)for(let i=Math.max(0,Math.floor((x0-O)/32));i<=Math.min(18,Math.floor((x1-O)/32));i++)(this.m[j*19+i]??=[]).push(v)}
  at(x,z){return this.m[clamp(Math.floor((-z-O)/32),0,18)*19+clamp(Math.floor((x-O)/32),0,18)]??NONE}
}
const NONE=[],REACH=1100,tint=new THREE.Color();
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if(P[i+1]>y!==P[j+1]>y&&x<(P[j]-P[i])*(y-P[i+1])/(P[j+1]-P[i+1])+P[i])c=!c;return c};
const segDist=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(ax+dx*u-x,ay+dy*u-y)};
/** the same number for the same place, whatever order tiles load in */
const hash=(x,z,k=0)=>{let a=Math.imul(Math.round(x/2),73856093)^Math.imul(Math.round(z/2),19349663)^Math.imul(k+1,83492791);a=Math.imul(a^a>>>15,2246822519);return((a^a>>>13)>>>0)/4294967296};

/** the same weeds and scrub for the subway's banks (subway/bankgreen.js) */
export const wild=()=>{const g=shapes();return{grass:[g.grass,vcMat],stalk:[g.stalk,vcMat],scrub:[g.scrub,wildMat]}};
export class Corridor{
  /** root: the line's group. R: route.json. W: World (tiles, height). paths: the two driven Paths */
  constructor(root,R,W,paths,camera=null){Object.assign(this,{root,R,W,paths,camera,lite:!(W.opt.tex>512)});this.done=new Map();this.data=new Map();this.v=new THREE.Vector3();this.near=new Near();this.at=new THREE.Vector3(1e9,0,0);this.dirty=false;this.group=new THREE.Group();this.group.userData.corridor=this;root.add(this.group);
    const g=shapes(),mk=(geo,mat,n,shadow)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=!!shadow;this.group.add(m);return m};
    this.pools={};this.mesh={};this.reach={};const own=(k,mat)=>{let G;
      // At zero height leaning blades still form triangles on the ground.
      if(k==='grass'||k==='stalk'){const reach={value:1e6};G={reach,mat:fading(mat,'blade','transformed.y*=1.-smoothstep(uReach*.6,uReach,D); transformed.xz*=1.-smoothstep(uReach*.9,uReach,D);',{uReach:reach},false,'grass')}}else G=growing(mat,k==='broad'?(this.lite?'':'leaf'):k==='scrub'||k==='sapling'?'scrub':'');
      (this.reach[k]??=[]).push(G.reach);return G.mat};g.broad=TREES.hi[0];for(const k in KIND)this.mesh[k]=[mk(g[k],own(k,k==='broad'?leafMat:k==='fence'?linkMat:k==='scrub'||k==='sapling'?wildMat:vcMat),KIND[k][1],k==='hut'||k==='cab'||k==='ties')];
    // Compile the tinted foliage variant even when the first tile is bare.
    for(const k of ['broad','scrub','sapling'])this.mesh[k][0].setColorAt(0,tint)
    this.mesh.fence.push(mk(g.frame,own('fence',vcMat),KIND.fence[1]));const b=mk(g.board,own('post',boardMat),KIND.post[1]);this.cell=new THREE.InstancedBufferAttribute(new Float32Array(KIND.post[1]),1);g.board.setAttribute('cell',this.cell);this.mesh.post.push(b);
    const lg=new THREE.BufferGeometry();this.lamp=new THREE.BufferAttribute(new Float32Array(KIND.mast[1]*3),3);lg.setAttribute('position',this.lamp);lg.setDrawRange(0,0);this.glow=new THREE.Points(lg,lampMat);this.glow.frustumCulled=false;this.glow.visible=false;this.group.add(this.glow);
    W.woodside=this
    const cap=KIND.broad[1]
    this.wood={count:0,matrix:new Float32Array(cap*16),color:new Float32Array(cap*3),sphere:new THREE.Sphere()}
    this.marks(R,paths)}
  // World already computes the view planes before each render. Keep the full
  // list independent of the compacted draw, including while turning in place.
  clipWood(frustum,eye){
    const w=this.wood,m=this.mesh.broad[0]
    if(!w.count)return
    const limit=(this.reach.broad[0].value+.1)**2
    const a=w.matrix,b=m.instanceMatrix.array,c=m.instanceColor.array,s=w.sphere
    let n=0
    for(let i=0;i<w.count;i++){
      const j=i*16,scale=a[j+5]
      // Same 3D root distance as growing(), with a little rounding slack.
      if((a[j+12]-eye.x)**2+(a[j+13]-eye.y)**2+(a[j+14]-eye.z)**2>limit)continue
      s.center.set(a[j+12],a[j+13]+3.6*scale,a[j+14])
      s.radius=5.5*scale
      if(!frustum.intersectsSphere(s))continue
      for(let k=0;k<16;k++)b[16*n+k]=a[j+k]
      for(let k=0;k<3;k++)c[3*n+k]=w.color[3*i+k]
      n++
    }
    m.count=n
    if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
  /** places that come from the route: signal and switch huts, mileposts counted from Union (the subdivisions' mile 0) */
  setPower(data){receivePower(this,data)}
  marks(R,paths){this.gear=[];this.miles=[];const v=new THREE.Vector3(),d=new THREE.Vector3(),at=(P,s,o)=>{P.at(s,v);P.dir(s,d);return{x:v.x,y:v.y,z:v.z,tx:d.x,tz:d.z,...o}};
    R.routes.forEach((r,i)=>{for(const[s]of r.signals)this.gear.push(at(paths[i],s+5,{sig:true}));for(const s of r.points)this.gear.push(at(paths[i],s,{sig:false}))});
    const u=R.routes[0].stops[0][1];for(let m=1;m<63&&u+m*MILE<paths[0].len;m++)this.miles.push(at(paths[0],u+m*MILE,{n:m}));
    this.plat=R.platforms.map(p=>{const q=p[4].map((v,i)=>(i&1?south:east)(v,100));let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i<q.length;i+=2){a=Math.min(a,q[i]);b=Math.min(b,q[i+1]);c=Math.max(c,q[i]);e=Math.max(e,q[i+1])}return{q,a,b,c,e,cov:p[2]}})}
  /** Count placeable tiles without fetching data. At low detail some neighbours stay outside the world radius. */
  pending(cam){const c=cam.position;let n=0;
    for(const[k,t]of this.W.tiles)if(t.state===2&&!this.done.has(k)&&Math.hypot(t.i*TS+250-c.x,-t.j*TS-250-c.z)<REACH&&this.ready(t,true))n++;
    return n}
  /** Build one nearby tile once its neighbours are in, drop what is far. */
  update(cam){const c=cam.position,W=this.W;let best=null,bd=REACH;
    if(this.lots!==W.lots){this.lots=W.lots;this.done.clear();this.dirty=true}   // the car parks come late: nothing may grow on them
    if(this.pilotQ!==U.rich.value){
      this.pilotQ=U.rich.value
      for(const k of this.done.keys())if(this.data.get(k)?.lp){this.done.delete(k);this.dirty=true}
    }
    for(const k of this.data.keys())if(!W.tiles.has(k))this.data.delete(k);
    for(const[k,e]of this.done)if(Math.hypot(e.i*TS+250-c.x,-e.j*TS-250-c.z)>1700||!W.tiles.has(k)){this.done.delete(k);this.dirty=true}
    for(const[k,t]of W.tiles){if(t.state!==2||this.done.has(k))continue;const d=Math.hypot(t.i*TS+250-c.x,-t.j*TS-250-c.z);if(d<bd&&this.ready(t)){bd=d;best=t}}
    if(best){this.done.set(best.i+','+best.j,this.place(best));this.dirty=true}
    // The streaming centre may lead or trail the view. Select the draw
    // lists for the actual camera, even if rendering immediately after update.
    const eye=this.camera?.position??c;
    if(this.dirty||this.at.distanceToSquared(eye)>STEP*STEP){this.fill(eye);this.at.copy(eye);this.dirty=false}
    else this.focus(eye);
    this.glow.visible=U.night.value>.3}
  /** the tile and its neighbours are built and their data is here. The minimap drops t.md once it has drawn a tile, so it comes from the world's region cache */
  ready(t,residentOnly=false){let ok=true;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=t.i+a,j=t.j+b,k=i+','+j;if(!this.W.have.has(k))continue;if(this.W.tiles.get(k)?.state!==2){ok=false;continue}
      if(residentOnly)continue;
      if(!this.data.has(k)){this.data.set(k,null);this.W.region(i,j).then(d=>this.data.set(k,d[k]),()=>this.data.delete(k))}if(!this.data.get(k))ok=false}return ok}
  // Keep up to 32 m of search slack. Only dense vegetation needs a new
  // histogram while moving. A 10 cm bin keeps the shader's reach continuous
  // to within a blade length, including when the search list is replaced.
  reachAt(r){return Math.max(.1,r*.4,r-STEP-8)}
  rank(b,c){
    if(b.points.length<=b.cap*2)return b.r;
    const H=this.bins??=new Uint32Array(1+Math.ceil(10*1.3*KIND.scrub[0])),end=Math.round(b.r*10);
    H.fill(0,0,end);
    for(let i=0;i<b.points.length;i+=2){
      const d=Math.sqrt((b.points[i]-c.x)**2+(b.points[i+1]-c.z)**2);
      if(d<b.r)H[d*10|0]++;
    }
    let left=b.cap;
    for(let i=0;i<end;i++)if((left-=H[i])<0)return i/10;
    return b.r;
  }
  focus(c){
    for(const k in this.pools){
      const b=this.pools[k],d=Math.hypot(c.x-b.x,c.z-b.z);
      if(b.lastX===c.x&&b.lastZ===c.z)continue;
      b.lastX=c.x;b.lastZ=c.z;
      const reach=this.reachAt(this.rank(b,c));
      // Refresh early only if the actual eye could see past the listed
      // instances. Keep the existing matrix buffers on ordinary frames.
      if(d>32||d+reach+.05>b.cover)this.fill(c,k);
      else this.reach[k][0].value=reach;
    }
  }
  fill(c,only){const M=this.M??=new THREE.Matrix4(),Q=this.Q??=new THREE.Quaternion(),Y=this.Y??=new THREE.Vector3(0,1,0),p=this.p??=new THREE.Vector3(),s=this.s??=new THREE.Vector3();
    for(const k in KIND){if(only&&k!==only)continue;let[r,cap]=KIND[k];const ms=this.mesh[k];let n=0;const wild=k==='broad'||k==='scrub'||k==='sapling';if(wild&&U.rich.value>1.5)r*=1.3;if(k==='grass'||k==='stalk'||wild){if(this.lite){r*=.65;cap*=.4}
        const b=this.pools[k]??={points:[]};
        b.r=r;b.cap=cap;b.x=b.lastX=c.x;b.z=b.lastZ=c.z;b.points.length=0;
        for(const e of this.done.values()){
          const a=e[k];
          for(let i=0;i<a.length;i+=6)if((a[i]-c.x)**2+(a[i+2]-c.z)**2<(r+32)**2)b.points.push(a[i],a[i+2]);
        }
        b.cover=r=this.rank(b,c);
      }
      for(const u of this.reach[k])u.value=this.reachAt(r);
      for(const e of this.done.values()){const a=e[k];for(let i=0;i<a.length&&n<cap;i+=6){const dx=a[i]-c.x,dz=a[i+2]-c.z;if(dx*dx+dz*dz>=r*r)continue;M.compose(p.set(a[i],a[i+1],a[i+2]),Q.setFromAxisAngle(Y,a[i+3]),s.setScalar(a[i+4]));if(k==='fence')M.elements[1]=a[i+5];/* a shear: posts stay upright */for(const m of ms)m.setMatrixAt(n,M);if(wild){
          const u=a[i+5],h=-1-u
          if(k==='broad')tint.setRGB(.75+h*.41,.79+(h*7%1)*.29,.66+(h*3%1)*.43)
          else if(u<0)tint.setRGB(.23+h*.14,.36+(h*7%1)*.18,.28+(h*3%1)*.26)
          else tint.setRGB(.5+u*.3,.6+u*7%1*.2,.55+u*3%1*.4)
          ms[0].setColorAt(n,tint)
        }
          if(k==='post')this.cell.array[n]=a[i+5];if(k==='mast')this.lamp.array.set([a[i],a[i+1]+17,a[i+2]],n*3);n++}}
      if(k==='broad'){
        this.wood.count=n
        if(n){this.wood.matrix.set(ms[0].instanceMatrix.array);this.wood.color.set(ms[0].instanceColor.array)}
      }
      for(const m of ms){m.count=n;m.instanceMatrix.needsUpdate=true}if(wild&&ms[0].instanceColor)ms[0].instanceColor.needsUpdate=true;if(k==='post')this.cell.needsUpdate=true;if(k==='mast'){this.lamp.needsUpdate=true;this.glow.geometry.setDrawRange(0,n)}}}
  /** everything that belongs to one tile, as [x,y,z,yaw,scale,extra] in world coordinates */
  place(t){const W=this.W,near=this.near,{ox,oz}=t.ctx,out={i:t.i,j:t.j};for(const k in KIND)out[k]=[];
    const nb=[],roads=new Bins(),blds=new Bins(),bare=new Bins();near.clear();if(t.i>-3&&t.i<1&&t.j>-3&&t.j<2)for(const p of WEST){const q=p.flatMap(([e,n])=>[e-t.i*TS,t.j*TS-n]),X=q.filter((v,i)=>!(i&1)),Z=q.filter((v,i)=>i&1),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z);blds.add(x0-3,z0-3,x1+3,z1+3,{q,x0,z0,x1,z1})}
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const u=W.tiles.get((t.i+a)+','+(t.j+b));if(u?.state!==2)continue;const md=this.data.get((t.i+a)+','+(t.j+b));const dx=a*TS,dz=-b*TS;nb[(b+1)*3+a+1]=u;
      for(const r of u.runs)for(let i=0;i<r.q.length-1;i++){const p=r.q[i],q=r.q[i+1],L=q.s-p.s;if(L>20)continue;const n=Math.ceil(L/1.5);for(let k=0;k<=n;k++)near.add(dx+p.x+(q.x-p.x)*k/n,dz+p.z+(q.z-p.z)*k/n)}
      const seg=(q,w,k)=>{for(let i=0;i+k+1<q.length;i+=k){const s=k===2?10:100,ax=east(q[i],s,dx),az=south(q[i+1],s,dz),bx=east(q[i+k],s,dx),bz=south(q[i+k+1],s,dz);const e=w+3;roads.add(Math.min(ax,bx)-e,Math.min(az,bz)-e,Math.max(ax,bx)+e,Math.max(az,bz)+e,[ax,az,bx,bz,w])}};
      for(const[c,w,q]of md.r)if(c!=='v')seg(q,w/20,2);for(const[w,q]of md.x||[])seg(q,w/20,3);
      // car parks and water, where nothing grows
      for(const P of[...(W.lots?.[(t.i+a)+','+(t.j+b)]??[]),...md.a.filter(v=>v[0]==='w').map(v=>v[1])]){const q=P.map((v,i)=>i&1?south(v,10,dz):east(v,10,dx)),X=q.filter((v,i)=>!(i&1)),Z=q.filter((v,i)=>i&1);bare.add(Math.min(...X)-3,Math.min(...Z)-3,Math.max(...X)+3,Math.max(...Z)+3,q)}
      for(const r of md.b){const q=r[3].map((v,i)=>i&1?south(v,10,dz):east(v,10,dx));let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=0;i<q.length;i+=2){x0=Math.min(x0,q[i]);x1=Math.max(x1,q[i]);z0=Math.min(z0,q[i+1]);z1=Math.max(z1,q[i+1])}blds.add(x0-3,z0-3,x1+3,z1+3,{q,x0,z0,x1,z1})}}
    const plats=this.plat.filter(p=>p.c>ox-50&&p.a<ox+550&&p.e>oz-550&&p.b<oz+50);
    const gy=(x,z)=>{const a=Math.floor(x/TS),b=Math.floor(-z/TS),u=nb[(b+1)*3+a+1]||t;return W.height(u,x-(u.i-t.i)*TS,z+(u.j-t.j)*TS)};
    /** the ground as it is drawn, two flat triangles to a grid square: up to a few centimetres off the smooth height */
    const drawn=(x,z)=>{const u=nb[(Math.floor(-z/TS)+1)*3+Math.floor(x/TS)+1]||t,n=u.n,s=(n-1)/TS,a=clamp((x-(u.i-t.i)*TS)*s,0,n-1.001),b=clamp(-(z+(u.j-t.j)*TS)*s,0,n-1.001),i=a|0,j=b|0,f=a-i,g=b-j,h=u.h,k=j*n+i;
      return(f>=g?h[k]+(h[k+1]-h[k])*f+(h[k+n+1]-h[k+1])*g:h[k]+(h[k+n]-h[k])*g+(h[k+n+1]-h[k+n])*f)/10};
    /** clear of roads, buildings and platforms (m to spare) */
    const free=(x,z,m=1)=>{for(const r of roads.at(x,z))if(segDist(x,z,r[0],r[1],r[2],r[3])<r[4]+m)return false;
      for(const b of blds.at(x,z))if(x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m&&(inPoly(b.q,x,z)||inPoly(b.q,x+m,z)||inPoly(b.q,x-m,z)||inPoly(b.q,x,z+m)||inPoly(b.q,x,z-m)))return false;return!byPlat(x,z,m+4)};
    const byPlat=(x,z,m,cov)=>{const X=x+ox,Z=z+oz;for(const p of plats){if(cov&&!p.cov||X<p.a-m||X>p.c+m||Z<p.b-m||Z>p.e+m)continue;if(inPoly(p.q,X,Z))return true;for(let i=0;i<p.q.length;i+=2){const j=(i+2)%p.q.length;if(segDist(X,Z,p.q[i],p.q[i+1],p.q[j],p.q[j+1])<m)return true}}return false};
    const td=this.data.get(t.i+','+t.j);
    // Land polygons are painted after inferred paving. Keep vegetation
    // inside designated parks and forest even near the surrounding buildings.
    const green=t.city?td.a.filter(([kind])=>kind==='p'||kind==='f').map(([,q])=>q):[]
    const station=W.route?.line?.map==='toronto'&&unionTile(t.i,t.j)
    const put=(k,x,y,z,yaw,s=1,e=0)=>{
      if((k==='grass'||k==='stalk'||k==='scrub'||k==='sapling'||k==='broad')&&(
        station&&onUnionFloor(ox+x,-oz-z)||paved(t.city,x,-z)&&!green.some(q=>inPoly(q,x*10,-z*10))))return
      return out[k].push(ox+x,y,oz+z,yaw,s,e)
    };
    /** at most one thing per g-metre square */
    const sown=new Set(),seen=new Set(),once=(k,x,z,g)=>{const id=k+Math.floor((x+ox)/g)+','+Math.floor((z+oz)/g);if(seen.has(id))return false;seen.add(id);return true};
    t.runs.forEach((r,ri)=>{const route=td.k[ri][0],q=r.q;let next=1.5,nt=1.5;
      for(let i=0;i<q.length-1;i++){if(!ownsSpan(r,i+1))continue;const a=q[i],b=q[i+1],L=b.s-a.s;if(L>20||L<.01)continue;if(next<a.s)next=a.s;if(a.f&3){next=b.s;continue}
        const tx=(b.x-a.x)/L,tz=(b.z-a.z)/L,yaw=Math.atan2(-tz,tx);
        for(;next<b.s;next+=3){const u=(next-a.s)/L,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u,z=a.z+(b.z-a.z)*u,h=hash(x+ox,z+oz);
          for(const sd of[-1,1]){const px=l=>x-tz*l*sd,pz=l=>z+tx*l*sd;
            // cable trough: beside the driven tracks, on whichever side has room
            if(route&&sd>0){let s=4.3;if(near.has(px(s),pz(s),3.4))s=-4.3;const X=px(s),Z=pz(s),Gy=gy(X,Z);if(!near.has(X,Z,3.4)&&Gy<y-.2&&[-15,-7,0,7,15].every(l=>gy(X+tx*l,Z+tz*l)>y-1.5)/* on level ground, not down a bank */&&free(X,Z,.5)&&once('t',X,Z,2.1)/* under 3 m along either axis, so neighbours on a diagonal both stay */){let top=-1e9;for(const l of[-1.4,0,1.4])for(const o of[-.23,.23])top=Math.max(top,drawn(X+tx*l-tz*o,Z+tz*l+tx*o));put('trough',X,top+.02,Z,yaw)}}
            // weeds in patches, from the edge of the ballast to a little beyond the fence. Whole steps are ruled out first: this runs for every track of a yard
            {const X=x+ox,Z=z+oz,patch=hash(X/7,Z/7,4+sd)*.65+hash(X/19,Z/19,9+sd)*.35;if(patch>.34&&!(near.has(px(5.6),pz(5.6),3.6)&&near.has(px(9),pz(9),3.6)))for(let w=0,h1=hash(X,Z,sd+6);w<7;w++){
              h1=h1*7.31+.137;h1-=Math.floor(h1);const h2=h1*13.7%1,l=5+9*(w+h1)/7,al=(h2-.5)*3,wx=px(l)+tx*al,wz=pz(l)+tz*al,id=Math.floor(wx+48)*640+Math.floor(wz+560);
              if(sown.has(id)||near.has(wx,wz,4.4))continue;const Gy=drawn(wx,wz);if(Gy>y+2.5||Gy<y-4||!free(wx,wz,.6))continue;sown.add(id);
              put(h2>.78&&patch>.55?'stalk':'grass',wx,Gy,wz,h1*40,.75+patch*(h2>.78?.7:1.1))}}
            // the property edge: nothing but open ground further out
            const X=px(9.2),Z=pz(9.2);if(near.has(X,Z,8.7)||near.has(px(15),pz(15),13.5)||near.has(px(22),pz(22),20)||near.has(px(31),pz(31),28))continue;
            // scrub and young trees behind the fence, in stretches with gaps between them, also up a cut and down a bank
            {const E=x+ox,F=z+oz,thick=hash(E/45,F/45,20+sd)*.6+hash(E/12,F/12,30+sd)*.4;if(thick>.36)for(let w=0,k=hash(E,F,40+sd);w<2;w++){k=k*7.31+.137;k-=Math.floor(k);const g=k*13.7%1,m=k*29.3%1;if(g>(w?.6:.85))continue;
              const l=(w?14.2:11.2)+k*2.8,al=(m-.5)*2.4,sx=px(l)+tx*al,sz=pz(l)+tz*al,tall=m<(w?.36:.1),size=tall?.42+k*.5:(.5+thick*.75)*(.7+k*.55)*(w?1.1:.8);
              if(!once('c',sx,sz,1.7)||near.has(sx,sz,8.6)||byPlat(sx,sz,14)||!free(sx,sz,tall?1.8:1+size))continue;const by=gy(sx,sz);if(by>y+7||by<y-6||bare.at(sx,sz).some(q=>inPoly(q,sx,sz)||[-2,2].some(e=>inPoly(q,sx+e,sz)||inPoly(q,sx,sz+e))))continue;
              put(tall?'sapling':'scrub',sx,by-.1,sz,g*6.283,size,m)}}
            const Gy=gy(X,Z);if(Math.abs(Gy-y+.9)>2.5||!free(X,Z,1.6)||byPlat(X,Z,25,true)||!once('f',X,Z,2.2))continue;
            // from the ground at one end to the ground at the other, so that panels meet on a slope. Over a ledge it stays level
            const e0=drawn(X-tx*1.5,Z-tz*1.5),e1=drawn(X+tx*1.5,Z+tz*1.5),sl=(e1-e0)/3,lean=Math.abs(sl)<.7;put('fence',X,lean?(e0+e1)/2:Gy,Z,yaw,1,lean?sl:0);
            const hb=hash(X+ox,Z+oz,1);if(hb<.34){const l=10.3+hb*4,bx=px(l),bz=pz(l);if(!near.has(bx,bz,8.6)&&free(bx,bz,1.3)&&!bare.at(bx,bz).some(q=>inPoly(q,bx,bz)))put('scrub',bx,gy(bx,bz)-.1,bz,hb*40,.28+hash(bx,bz,2)*.3,hash(bx,bz,5))}
            if((a.f&4||Math.hypot(x+ox,z+oz)<1900)&&once('m',X,Z,75))put('mast',px(8.4),gy(px(8.4),pz(8.4)),pz(8.4),yaw)}
          // junction boxes beside the main line, stock in the yards
          if(route&&h<.016){const s=hash(x+ox,z+oz,3)<.5?3.5:-3.5,X=x-tz*s,Z=z+tx*s;if(!near.has(X,Z,3)&&free(X,Z,.5))put('box',X,gy(X,Z),Z,yaw)}
          if((a.f&4)&&h>.975&&once('s',x,z,90))for(const s of[5.5,-5.5]){const X=x-tz*s,Z=z+tx*s,k=h>.988?'rails':'ties',e=k==='rails'?5.5:1.2,Gy=gy(X,Z);
            if(Math.abs(Gy-y+.9)<1&&[-e,0,e].every(v=>!near.has(X+tx*v,Z+tz*v,3.6))&&free(X,Z,2)){put(k,X,Gy,Z,yaw);break}}
          if((a.f&4)&&once('y',x,z,110))for(const s of[7,-7]){const X=x-tz*s,Z=z+tx*s;if(!near.has(X,Z,4.5)&&free(X,Z,1.5)&&!byPlat(X,Z,25,true)&&once('m',X,Z,75)){put('mast',X,gy(X,Z),Z,yaw);break}}}}});
    if(W.route?.line?.map==='toronto')seedWoods(td,t.ctx,this.woodPower,this.gear,this.lite,near,
      (x,z)=>free(x,z,3)&&!bare.at(x,z).some(p=>inPoly(p,x,z)),inPoly,segDist,hash,
      (kind,x,z,h,size)=>put(kind,x,drawn(x,z)-.13,z,h*6.283,size,-1-h))
    if(td.lp)seedMargins(td,U.rich.value,(x,z,h,wood)=>{
      if(near.has(x,z,6)||!free(x,z,1.6)||bare.at(x,z).some(p=>inPoly(p,x,z))||!once('margin',x,z,3))return
      const y=drawn(x,z)
      if(Math.abs(drawn(x+.5,z)-y)>.38||Math.abs(drawn(x,z+.5)-y)>.38)return
      put('scrub',x,y-.09,z,h*43,(wood?.45:.4)+h*.48)
    })
    if(td.lp)seedReeds(surfaceWater(td,t.i,t.j,W.route?.line?.map),U.rich.value,(x,z,h,lift)=>{
      if(near.has(x,z,5.5)||!free(x,z,1)||bare.at(x,z).some(p=>inPoly(p,x,z))||!once('reed',x,z,2))return
      const y=drawn(x,z)
      if(Math.abs(drawn(x+.5,z)-y)>.28||Math.abs(drawn(x,z+.5)-y)>.28)return
      put('stalk',x,y+lift-.045,z,h*37,.75+(h*11%1)*.75)
    })
    // signal bungalows and relay cabinets: the nearest clear ground to each signal and switch
    const huts=[];
    for(const g of this.gear){const x=g.x-ox,z=g.z-oz;if(x<0||x>=TS||z>0||z<=-TS||huts.some(h=>Math.hypot(h[0]-x,h[1]-z)<28))continue;
      search:for(let l=5.5;l<30;l+=1.5)for(const sd of[1,-1]){const X=x-g.tz*l*sd,Z=z+g.tx*l*sd,Gy=gy(X,Z),yaw=Math.atan2(-g.tz,g.tx)+(sd>0?Math.PI:0);
        if(near.has(X,Z,4.6)||Math.abs(Gy-g.y+.9)>1.8||!free(X,Z,2)||byPlat(X,Z,20,true))continue;huts.push([x,z]);
        if(g.sig){put('hut',X,Gy,Z,yaw);const cx=X+g.tx*3.4,cz=Z+g.tz*3.4;if(!near.has(cx,cz,3.5)&&free(cx,cz,1))put('cab',cx,gy(cx,cz),cz,yaw)}else put('cab',X,Gy,Z,yaw);break search}}
    // mileposts, and a whistle post a quarter mile before each level crossing in either direction
    const sign=(p,cell)=>{for(const l of[4.8,-4.8,3.2,-3.2]){const x=p.x-p.tz*l-ox,z=p.z+p.tx*l-oz;if(near.has(x,z,2.8))continue;put('post',x,p.y-.9,z,Math.atan2(-p.tx,-p.tz),1,cell);break}};
    for(const m of this.miles)if(Math.floor(m.x/TS)===t.i&&Math.floor(-m.z/TS)===t.j)sign(m,m.n);
    for(const x of t.xg||[])this.paths.forEach((P,d)=>{let bs=0,bd=1e9;const v=this.v;for(let s=0;s<P.len;s+=10){P.at(s,v);const k=Math.hypot(v.x-x.x,v.z-x.z);if(k<bd){bd=k;bs=s}}if(bd>12||bs<WQ)return;const f=P.dir(bs-WQ);P.at(bs-WQ,v);sign({x:v.x,y:v.y,z:v.z,tx:f.x,tz:f.z},63)});
    return out}
}
