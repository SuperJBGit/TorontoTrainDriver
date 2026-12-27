// Turnouts: blades, frog, guard rails, long ties and the switch machine; diamonds and overlapping track
// world.js keeps drawing every rail, tie and ballast bed. This file tells it (W.setCuts) which stretches to leave out
// and draws the replacements from the same centrelines, so everything lines up with what the train runs on.
import * as THREE from 'three';import{MB,clamp,lerp}from'./util.js';import{railMat,snowy}from'./materials.js';
const G=.7525,HW=.036,OFF=HW*2+.045,   // rail centre, half railhead, centre spacing that leaves a 45 mm flangeway
  CL=500,SUB=200,SEE=650,NEAR=80;               // cluster size, draw distance, and how close a cluster shows tie sides and plates
export const tieMat=snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.45,'swtie');
const TOP=[.52,.51,.5],SIDE=[.23,.15,.11],CAST=[.095,.08,.07],WOOD=[.135,.105,.08],PLATE=[.12,.08,.06],BOX=[.22,.24,.245],LID=[.3,.32,.32],ROD=[.07,.065,.06],DUCT=[.085,.09,.095];

/** a baked centreline piece: three coords, distance along, vertex tangents the way world.js takes them */
class Piece{
  constructor(a){const n=a.length/3;this.n=n;this.E=[];this.N=[];this.x=[];this.y=[];this.z=[];this.s=[0];this.tx=[];this.tz=[];
    for(let i=0,E=0,N=0,U=0;i<n;i++){E+=a[i*3];N+=a[i*3+1];U+=a[i*3+2];this.E[i]=E;this.N[i]=N;this.x[i]=E/100;this.z[i]=-N/100;this.y[i]=U/100;if(i)this.s[i]=this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1])}
    for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),l=Math.hypot(this.x[b]-this.x[a],this.z[b]-this.z[a])||1;this.tx[i]=(this.x[b]-this.x[a])/l;this.tz[i]=(this.z[b]-this.z[a])/l}
    this.len=this.s[n-1]}
  seg(s){let a=0,b=this.n-1;while(b-a>1){const m=a+b>>1;this.s[m]<=s?a=m:b=m}return a}
  at(s){const i=this.seg(s),t=clamp((s-this.s[i])/(this.s[i+1]-this.s[i]||1),0,1),f=a=>lerp(a[i],a[i+1],t);return{x:f(this.x),y:f(this.y),z:f(this.z),tx:f(this.tx),tz:f(this.tz)}}
  /** nearest point to (x,z) between distances a and b: distance along and signed offset along (-tz,tx) */
  project(x,z,a,b){let best=null;for(let i=this.seg(Math.max(0,a)),e=this.seg(Math.min(this.len,b));i<=e;i++){const dx=this.x[i+1]-this.x[i],dz=this.z[i+1]-this.z[i],L=dx*dx+dz*dz||1,u=clamp(((x-this.x[i])*dx+(z-this.z[i])*dz)/L,0,1),wx=x-this.x[i]-dx*u,wz=z-this.z[i]-dz*u,d=Math.hypot(wx,wz);
      if(!best||d<best.d)best={d,s:this.s[i]+u*Math.sqrt(L),l:(dx*wz-dz*wx)/Math.sqrt(L)}}return best}
}
/** piecewise linear table */
const table=(X,Y)=>x=>{let a=0,b=X.length-1;if(x<=X[0])return Y[0];if(x>=X[b])return Y[b];while(b-a>1){const m=a+b>>1;X[m]<=x?a=m:b=m}return lerp(Y[a],Y[b],(x-X[a])/(X[b]-X[a]||1))};
const firstAt=(X,Y,v)=>{for(let i=0;i<X.length;i++)if(Y[i]>=v)return i?lerp(X[i-1],X[i],(v-Y[i-1])/(Y[i]-Y[i-1]||1)):X[0];return null};

export class Switches{
  /** list: public/data/<line>/switches.json, made by tools/bake_switches.py */
  constructor(root,list,W){Object.assign(this,{root,list,W});this.cuts=new Map();this.cells=new Map();this.tieHash=new Map();this.stat={switches:0,simple:0,diamonds:0,overlaps:0};
    const P=list.p.map(a=>new Piece(a));
    for(const[p,a,b]of list.dup){this.cut(P[p],a/100,b/100,'gone');this.stat.overlaps++}
    this.level(P,list.sw,list.grades);
    for(const w of list.sw)this.turnout(P[w[0]],w[1]/100,w[2],P[w[3]],w[4],w[5]/100);
    for(const x of list.x)this.diamond(P[x[0]],x[1]/100,P[x[2]],x[3]/100);
    for(const [a,sa,b,sb,h,dir] of list.slips||[])this.slip(P[a],sa/100,P[b],sb/100,h/100,dir);
    this.tieHash=null;W.setCuts(this.cuts)}
  /** tracks smoothed separately can be at different heights where they join: bring each branch to its through track, fading out */
  level(P,sw,grades=[]){const key=(p,i)=>p.E[i]+','+p.N[i];let corr=new Map();const done=new Set();
    for(let pass=0;pass<3;pass++){const sum=new Map();
      for(const[j,s,m,k,,cap]of sw){const T=P[j],B=P[k],s0=s/100;
        for(let i=0;i<B.n;i++){const v=B.s[i],w=clamp(1-(v-Math.min(cap/100,30))/60,0,1);if(!w)break;
          const at=s0+m*Math.min(v,30),h=T.seg(at),t=clamp((at-T.s[h])/(T.s[h+1]-T.s[h]||1),0,1),yT=lerp(T.y[h]+(corr.get(key(T,h))||0),T.y[h+1]+(corr.get(key(T,h+1))||0),t),
            yB0=B.at(Math.min(v,30)).y,dy=yT-yB0;if(Math.abs(dy)>1.5)continue;
          const K=key(B,i),o=sum.get(K)||[0,0];o[0]+=w*dy;o[1]+=w;sum.set(K,o)}}
      corr=new Map([...sum].map(([k,[a,w]])=>[k,a/Math.max(1,w)]))}
    // Long turnouts can share a fitted grade through the frog. One
    // rail height in millimetres for every vertex of the named piece.
    for(const [id,...mm] of grades){
      const p=P[id]
      if(mm.length!==p.n)throw Error('Wrong grade length on piece '+id)
      for(let i=0;i<p.n;i++)corr.set(key(p,i),mm[i]/1000-p.y[i])
    }
    for(const p of P){for(let i=0;i<p.n-1;i++){const a=corr.get(key(p,i))||0,b=corr.get(key(p,i+1))||0,id=(p.E[i]+p.E[i+1])+','+(p.N[i]+p.N[i+1]);if((Math.abs(a)<.008&&Math.abs(b)<.008)||done.has(id))continue;done.add(id);
          const dx=p.x[i+1]-p.x[i],dz=p.z[i+1]-p.z[i],flip=dx<0||(dx===0&&dz<0);let c=this.cuts.get(id);if(!c)this.cuts.set(id,c=[]);c.push({k:'y',a:0,b:0,y0:flip?b:a,y1:flip?a:b,dx:flip?-dx:dx,dz:flip?-dz:dz})}}
    for(const p of P)for(let i=0;i<p.n;i++)p.y[i]+=corr.get(key(p,i))||0}
  cell(x,z){const k=Math.floor(x/CL)+','+Math.floor(z/CL);let c=this.cells.get(k);if(!c)this.cells.set(k,c={rails:[],ties:[],things:[],tiles:new Set(),x:(Math.floor(x/CL)+.5)*CL,z:(Math.floor(z/CL)+.5)*CL,g:null});c.tiles.add(Math.floor(x/500)+','+Math.floor(-z/500));return c}
  /** leave out of world.js: 'plain' = ties and painted ties, 'gone' = the whole track, +1/-1 = the rail on that side of the piece */
  cut(p,s0,s1,what,test){s0=Math.max(0,s0);s1=Math.min(p.len,s1);if(s1-s0<.02)return false;
    for(let i=p.seg(s0);i<p.n-1&&p.s[i]<s1;i++){const l=p.s[i+1]-p.s[i];if(l<.001)continue;let a=clamp((s0-p.s[i])/l,0,1),b=clamp((s1-p.s[i])/l,0,1);if(b-a<.001)continue;
      let dx=p.x[i+1]-p.x[i],dz=p.z[i+1]-p.z[i],k=what;if(dx<0||(dx===0&&dz<0)){dx=-dx;dz=-dz;[a,b]=[1-b,1-a];if(typeof k==='number')k=-k}
      const key=(p.E[i]+p.E[i+1])+','+(p.N[i]+p.N[i+1]);let c=this.cuts.get(key);
      if(test){if(c?.some(o=>o.k===k&&o.a<b-.02&&o.b>a+.02))return true}else{if(!c)this.cuts.set(key,c=[]);c.push({a,b,k,dx,dz})}}
    return false}
  /** one tie across a frame point from lateral lo to hi; ties that land on each other become one */
  tie(f,nx,nz,lo,hi,plates){const cx=Math.round(f.x/6),cz=Math.round(f.z/6);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)for(const t of this.tieHash.get(i+','+j)||[]){const dot=nx*t.nx+nz*t.nz;if(Math.abs(dot)<.965)continue;const dx=f.x-t.x,dz=f.z-t.z,along=Math.abs(dx*t.nz-dz*t.nx),side=dx*t.nx+dz*t.nz;if(along>.34||Math.abs(side)>4.6||Math.abs(f.y-t.y)>.5)continue;
      const s=dot>0?1:-1,a=side+s*lo,b=side+s*hi,m=Math.min(a,b),M=Math.max(a,b);if(M<t.lo-.3||m>t.hi+.3)continue;t.lo=Math.min(t.lo,m);t.hi=Math.max(t.hi,M);for(const p of plates){const q=side+s*p;if(!t.pl.some(o=>Math.abs(o-q)<.3))t.pl.push(q)}return t}
    const t={x:f.x,y:f.y,z:f.z,nx,nz,lo,hi,pl:[...plates]},k=cx+','+cz;let h=this.tieHash.get(k);if(!h)this.tieHash.set(k,h=[]);h.push(t);this.cell(f.x,f.z).ties.push(t);return t}
  /** ties for a stretch of frame track; other(u) = lateral of the second track there, null if none */
  longTies(frame,u0,u1,other){for(let u=u0+.27;u<u1;u+=.55){const f=frame(u),nx=-f.tz,nz=f.tx,l=Math.hypot(nx,nz)||1,d=other(u),join=d!==null&&Math.abs(d)<=2.75;
      this.tie(f,nx/l,nz/l,join?Math.min(-1.3,d-1.3):-1.3,join?Math.max(1.3,d+1.3):1.3,join&&Math.abs(d)>.3?[-G,G,d-G,d+G]:[-G,G])}}
  turnout(T,s0,m,B,flags,cap){
    // branch in the through track's frame: u along it in the facing direction, l across it
    const U=[],C=[],I=[],O=[],V=[];let hand=0,raw=[];const vmax=Math.min(B.len,Math.max(cap,20)+1);
    for(let v=0;v<=vmax;v+=.5){const b=B.at(v),near=s0+m*v,q=[0,-G,G].map(c=>{const p=T.project(b.x-b.tz*c,b.z+b.tx*c,near-9,near+9);return{u:(p.s-s0)*m,l:p.l*m}});raw.push({v,q});if(!hand&&Math.abs(q[0].l)>1)hand=Math.sign(q[0].l)}
    if(!hand)return;
    // inner = the branch rail on the through side, outer = the far one
    for(const[K,Y]of[[hand>0?1:2,I],[hand>0?2:1,O]]){const X=[];for(const r of raw){const q=r.q[K];if(X.length&&q.u<=X.at(-1))continue;X.push(q.u);Y.push(q.l*hand)}Y.X=X}
    for(const r of raw){const q=r.q[0];if(U.length&&q.u<=U.at(-1))continue;U.push(q.u);C.push(q.l*hand);V.push(r.v)}
    const lc=table(I.X,I),lo=table(O.X,O),dC=table(U,C),uOfV=table(V,U),vOfU=table(U,V),D=I.map(l=>l+G),DX=I.X,d=u=>lc(u)+G;
    const last=U.at(-1),frame=u=>{const f=T.at(s0+m*u);f.tx*=m;f.tz*=m;return f};
    const at=v=>firstAt(DX,D,v),heel0=at(.17),frogEnd=at(2*G+.3)??(at(2*G+.08)!==null?Math.min(last,at(2*G+.08)+1.2):null),heel=heel0??0,toe=Math.max(0,at(.012)??0,heel-13),
      uB=Math.min(last,at(3.6)??last),uA=toe-4;
    const zoneEnd=Math.max(uB,frogEnd??0),vB=vOfU(zoneEnd);
    this.cut(T,s0+m*(m>0?uA:zoneEnd),s0+m*(m>0?zoneEnd:uA),'plain');this.cut(B,0,vB,'plain');
    this.longTies(frame,uA,zoneEnd,u=>u<toe-.3?null:hand*dC(u));
    // branch ties of its own once the two are too far apart to share
    for(let v=.3;v<vB;v+=.6){const u=uOfV(v);if(dC(u)<=2.75)continue;const b=B.at(v),l=Math.hypot(b.tx,b.tz)||1;this.tie(b,-b.tz/l,b.tx/l,-1.3,1.3,[-G,G])}
    const sS=(a,b)=>[s0+m*(m>0?a:b),s0+m*(m>0?b:a)],S=frogEnd===null?null:sS(toe,frogEnd),vC=frogEnd===null?0:vOfU(frogEnd),vT=vOfU(toe);
    if(frogEnd===null||heel0===null||frogEnd<toe+6||this.cut(T,...S,hand*m,true)||this.cut(B,vT,vC,-hand,true)){this.stat.simple++;return}
    this.cut(T,...S,hand*m);this.cut(B,vT,vC,-hand);this.stat.switches++;
    const set=!!(flags&3),c=this.cell(frame(toe).x,frame(toe).z),
      // a run of rail: from..to, edges(u) = [lateral, lateral] of the head, extra = distances that must be sampled
      rail=(a,b,edges,opt={})=>{if(b-a<.05)return;const n=Math.max(1,Math.ceil((b-a)/(opt.step||1.6))),q=[];for(let i=0;i<=n;i++){const u=lerp(a,b,i/n),f=frame(u),[l,r]=edges(u);q.push({f,a:Math.min(l*hand,r*hand),b:Math.max(l*hand,r*hand),y:opt.y||0})}c.rails.push({q,solid:opt.solid})},
      head=f=>u=>{const l=f(u);return[l-HW,l+HW]};
    // ---- switch blades, hinged at the heel; one lies against its stock rail, the other stands open
    const tip=u=>lerp(.01,HW*2,clamp((u-toe)/3,0,1)),throwAt=u=>.11*clamp(1-(u-toe)/(heel-toe),0,1);
    const bladeS=u=>{const out=Math.min(G+HW,lo(u)-HW)-(set?throwAt(u):0);return[out-tip(u),Math.min(out,G+HW)]},bladeC=u=>{const inn=Math.max(lc(u)-HW,-G+HW)+(set?0:throwAt(u));return[inn,inn+tip(u)]};
    const ug=clamp(at(2*G-.117)??heel,heel,frogEnd),uv0=clamp(at(2*G-.057)??ug,ug,frogEnd),uv1=clamp(at(2*G+.072)??uv0,uv0,frogEnd),uw=Math.min(frogEnd,uv1+.5);
    rail(toe,heel,bladeS,{y:-.003});rail(toe,heel,bladeC,{y:-.003});rail(heel,ug,head(()=>G));rail(heel,ug,head(lc));
    // ---- frog: wing rails turn alongside the point and flare out; the point is solid where the two rails merge
    const wS=u=>Math.max(G,lc(u)+OFF),wC=()=>G-OFF;rail(ug,uw,head(wS),{step:.4});rail(ug,uw,head(wC),{step:.8});
    rail(uw,uw+.7,u=>{const l=wS(uw)+(u-uw)*.14;return[l-HW,l+HW]});rail(uw,uw+.7,u=>{const l=wC()-(u-uw)*.14;return[l-HW,l+HW]});
    rail(uv0,uv1,u=>[G-HW,Math.max(G-HW+.014,lc(u)+HW)],{step:.4,solid:1});rail(uv1,frogEnd,head(()=>G));rail(uv1,frogEnd,head(lc));
    rail(ug-.5,uv1+.9,u=>[G-OFF-.06,Math.max(G,lc(u))+OFF+.06],{step:.8,y:-.158,solid:2});   // casting base plate
    // ---- guard rails opposite the frog, ends flared
    const g0=Math.max(heel,uv0-2.4),g1=uv1+1.9,flare=u=>.075*(clamp(1-(u-g0)/.6,0,1)+clamp(1-(g1-u)/.6,0,1));
    for(const e of[[g0,g0+.6],[g0+.6,g1-.6],[g1-.6,g1]]){rail(...e,head(u=>-G+OFF+flare(u)));rail(...e,head(u=>lo(u)-OFF-flare(u)))}
    c.things.push({frame,hand,toe,heel,d,set,yard:!!(flags&4),lc,lo,bladeS,bladeC})}
  /** two tracks crossing: flangeways through both pairs of rails, ties under both */
  /** Single slip from the incoming piece to the outgoing piece. Existing
   * diamonds still carry trains running straight across either road.
   * h is the fitted distance from the crossing centre to each tangent. */
  slip(A,sa,B,sb,h,dir=1){
    // Approaching against the first piece reverses both its sample
    // offset and tangent. The projection window stays symmetric.
    const start=A.at(sa-dir*h),end=B.at(sb+h),n=Math.ceil(2*h/.5)
    if(dir===-1){start.tx=-start.tx;start.tz=-start.tz}
    const coord=(axis,t)=>{
      const u=1-t
      return start[axis]+(end[axis]-start[axis])*t*t*(3-2*t)+
        2*h*t*u*(u*start['t'+axis]-t*end['t'+axis])
    }
    const rails=[[],[]],middle=A.at(sa),cell=this.cell(middle.x,middle.z)
    for(let i=0;i<=n;i++){
      const t=i/n,x=coord('x',t),z=coord('z',t)
      const dx=coord('x',t+.001)-coord('x',t-.001),dz=coord('z',t+.001)-coord('z',t-.001)
      const len=Math.hypot(dx,dz),f={x,z,y:lerp(start.y,end.y,t),tx:dx/len,tz:dz/len}
      // Taper the heads next to the stock rails. The existing long ties
      // and crossing already support this movement.
      const d=Math.min(A.project(x,z,sa-h-1,sa+h+1).d,B.project(x,z,sb-h-1,sb+h+1).d)
      if(d<.009)continue
      for(const j of [0,1]){
        const m=j?G:-G
        rails[j].push({f,a:m-HW,b:m+clamp(d-HW,-.012,HW),y:-.001})
      }
    }
    for(const q of rails)if(q.length>1)cell.rails.push({q})
  }
  diamond(A,sa,B,sb){const a=A.at(sa),b=B.at(sb),sin=a.tx*b.tz-a.tz*b.tx,s=Math.abs(sin);if(s<.04)return;this.stat.diamonds++;
    const half=(.0225+.012)/s+.01;
    for(const[P,p,sp,o,sgn]of[[A,a,sa,b,sin],[B,b,sb,a,-sin]])for(const c of[-G,G])for(const k of[-G,G]){
      // distance along P where its rail at offset c meets the flangeway beside the other track's rail at offset k
      const u=((k-Math.sign(k)*.058)-c*(p.tx*o.tx+p.tz*o.tz))/sgn;if(Math.abs(u)<30)this.cut(P,sp+u-half,sp+u+half,Math.sign(c))}
    const L=Math.min(22,2.9/s),dir=Math.sign(a.tx*b.tx+a.tz*b.tz)||1,frame=u=>A.at(sa+u),other=u=>{const f=A.at(sa+u),q=B.at(sb+dir*u);const p=B.project(f.x,f.z,sb+dir*u-8,sb+dir*u+8),v=B.at(p.s),d=(v.x-f.x)*-f.tz+(v.z-f.z)*f.tx;return Math.abs(d)<2.75?d:null};
    this.cut(A,sa-L,sa+L,'plain');this.cut(B,sb-L,sb+L,'plain');this.longTies(frame,Math.max(-sa,-L),Math.min(L,A.len-sa),other);
    for(let v=-L+.3;v<L;v+=.6){const q=B.at(sb+v),p=A.project(q.x,q.z,sa+dir*v-8,sa+dir*v+8);if(p.d<=2.75)continue;const l=Math.hypot(q.tx,q.tz)||1;this.tie(q,-q.tz/l,q.tx/l,-1.3,1.3,[-G,G])}}
  build(c){const g=new THREE.Group(),R=new MB(),M=new MB(),Ds=new Map(),ox=c.x,oz=c.z;g.position.set(ox,0,oz);
    const pt=(f,l,y)=>[f.x-f.tz*l-ox,f.y+y,f.z+f.tx*l-oz];
    for(const{q,solid}of c.rails){let p=null;for(const s of q){const{f,a,b,y}=s,v=solid===2?[pt(f,a,y),pt(f,b,y)]:[pt(f,a,y-.17),pt(f,a,y),pt(f,b,y),pt(f,b,y-.17)];
        if(p){if(solid===2)R.quad(p[0],p[1],v[1],v[0],CAST);else{R.quad(p[0],v[0],v[1],p[1],SIDE);R.quad(p[1],p[2],v[2],v[1],TOP);R.quad(v[3],p[3],p[2],v[2],SIDE)}}
        else if(solid!==2)R.quad(v[0],v[3],v[2],v[1],SIDE);p=v}
      if(solid!==2)R.quad(p[3],p[0],p[1],p[2],SIDE)}
    for(const t of c.ties){const k=Math.floor(t.x/SUB)*SUB+','+Math.floor(t.z/SUB)*SUB;let D=Ds.get(k);if(!D)Ds.set(k,D=new MB());const P=(q,l,y)=>[t.x+t.nx*l+t.nz*q-ox,t.y+y,t.z+t.nz*l-t.nx*q-oz],A=.12,y1=-.162,y0=-.31;   // q = along the track, l = across
      M.quad(P(-A,t.lo,y1),P(-A,t.hi,y1),P(A,t.hi,y1),P(A,t.lo,y1),WOOD);
      for(const k of[-1,1]){D.quad(P(A*k,k>0?t.hi:t.lo,y0),P(A*k,k>0?t.lo:t.hi,y0),P(A*k,k>0?t.lo:t.hi,y1),P(A*k,k>0?t.hi:t.lo,y1),WOOD);
        const l=k>0?t.hi:t.lo;D.quad(P(-A*k,l,y0),P(A*k,l,y0),P(A*k,l,y1),P(-A*k,l,y1),WOOD)}
      for(const l of t.pl)D.quad(P(-.09,l-.17,-.159),P(-.09,l+.17,-.159),P(.09,l+.17,-.159),P(.09,l-.17,-.159),PLATE)}
    for(const w of c.things)this.machine(M,w,ox,oz);
    const add=(b,mat)=>{if(b.empty)return;const o=new THREE.Mesh(b.geo(),mat);o.receiveShadow=true;g.add(o);return o};add(R,railMat);add(M,tieMat);
    for(const[k,D]of Ds){const o=add(D,tieMat),[x,z]=k.split(',').map(Number);if(o){o.userData.sub=[x+SUB/2,z+SUB/2];o.visible=false}}
    g.updateMatrixWorld(true);g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});this.root.add(g);c.g=g;c.rails=c.ties=c.things=null}
  /** switch machine (or hand stand) beside the points, throw rods, and the snow-melting heater */
  machine(M,w,ox,oz){const{frame,hand,toe,heel,d,set,yard}=w,f0=frame(toe+.3),free=l=>{const x=f0.x-f0.tz*l*hand,z=f0.z+f0.tx*l*hand;return this.W.trackDist(x,z)>1.85};
    const side=free(-2.15)?-1:free(d(toe+.3)+2.15)?1:0;if(!side)return;
    // box(u along, lateral l in the hand frame, height of its middle, length, width, height)
    const box=(u,l,y,sx,sz,sy,col,turn=0)=>{const f=frame(u);M.box(f.x-f.tz*l*hand-ox,f.y+y,f.z+f.tx*l*hand-oz,sx,sy,sz,col,Math.atan2(-f.tz,f.tx)+turn,true)};
    const at=side<0?-2.1:d(toe+.3)+2.1,far=side<0?w.bladeS(toe+.3)[1]:w.bladeC(toe+.3)[0],reach=(u)=>box(u,(at+far)/2,-.178,.05,Math.abs(far-at),.035,ROD);
    for(const u of[toe,toe+.55])box(u,at+side*-.25,-.255,.24,1.5,.18,WOOD);      // the two head ties run out to carry it
    reach(toe+.28);box(toe+.42,0,-.19,.04,G*2-.12,.03,ROD);
    if(yard){box(toe+.28,at,-.06,.34,.5,.14,ROD);box(toe+.28,at,.36,.07,.07,.82,BOX);box(toe+.28,at,.8,.34,.04,.3,set?[.75,.55,.04]:[.05,.3,.14]);box(toe+.28,at,.8,.04,.34,.3,set?[.75,.55,.04]:[.05,.3,.14]);box(toe+.72,at,.02,.66,.06,.05,[.62,.6,.55])}
    else{reach(toe+.83);box(toe+.55,at,-.05,1.15,.56,.22,BOX);box(toe+.55,at,.085,.92,.46,.07,LID);box(toe+.15,at,.0,.2,.3,.32,BOX);
      // heater cabinet and the ducts that blow along the stock rails
      const cab=at+side*.15;box(toe-2.1,cab,-.04,.62,.42,.42,BOX);box(toe-2.1,cab,.2,.68,.48,.05,LID);
      for(const[l,s]of[[u=>-G-.14,-1],[u=>w.lo(u)+.14,1]]){const n=Math.ceil((heel-toe)/3);for(let i=0;i<n;i++){const u=toe+(i+.5)*(heel-toe)/n;box(u,l(u),-.165,(heel-toe)/n*.96,.08,.06,DUCT,-hand*Math.atan((l(u+.5)-l(u-.5))))}}}}
  update(camera){const cam=camera.position,W=this.W;let todo=null,best=1e9;
    for(const c of this.cells.values()){const d=Math.hypot(Math.max(0,Math.abs(cam.x-c.x)-CL/2),Math.max(0,Math.abs(cam.z-c.z)-CL/2));
      if(c.g){c.g.visible=d<SEE;for(const o of c.g.children){const s=o.userData.sub;if(s)o.visible=Math.hypot(Math.max(0,Math.abs(cam.x-s[0])-SUB/2),Math.max(0,Math.abs(cam.z-s[1])-SUB/2))<NEAR}}
      else if(d<SEE&&d<best&&[...c.tiles].every(k=>!W.have.has(k)||W.tiles.get(k)?.state===2)){best=d;todo=c}}
    if(todo)this.build(todo)}
}
