import {reserveMilton} from './milton_links.mjs';
import{panel,fenceMat}from'./bridge_kit.js';
// Every platform: deck, edges, furniture, canopies and people, merged per station. Station-specific structures are in station_sites.js.
import*as THREE from 'three';import{MB,rnd}from'./util.js';import{vcMat2,U}from'./materials.js';
import{underShed}from'./union.js';import{toUV}from'./union_common.js';import{SHED,ATR}from'./union_shed.js';
import{structMat,deckMat,glassMat,lampMat,poolMat,signAtlas,Frame,builders,pool,bench,bins,ticket,reader,lampPole,nameBoard,board,shelter,stairHead,liftTower,fence,STEEL,DARK,PALE,CONC,UV}from'./station_kit.js';
import{canopyBay}from'./station_canopy.js';import{outlines,deckOutline}from'./station_outline.js';export{deckOutline};import{east,south}from'./corridor_tile.js';import{crowd}from'./station_people.js';import{site,landmarksOf}from'./station_sites.js';import{house}from'./station_house.js';import{hall}from'./station_pearson.js';import{shelterRoof,gableSign}from'./station_shelter.js';import{housesOf,housesOn}from'./station_house_data.js';import{kiplingFoot}from'./kipling_terminal.js';
const signMats=[],extras=[];let dark=0;
export function stationNight(v){dark=v;poolMat.opacity=v*.5;poolMat.visible=v>.05;for(const m of signMats)m.emissive.setScalar(.22+v*.75);
  for(const[k,o]of extras)o.visible=k==='wet'?U.wet.value>0:U.snow.value>0}
/** how close (in metres along the shed) a point is to one of the train shed's column lines */
const colGap=u=>{if(u>=ATR.u0-1&&u<=ATR.u1+1)return 0;const k=u<ATR.u0?SHED.u0+1:ATR.u1,d=((u-k)%14+14)%14;return Math.min(d,14-d)};
/** own: what outlines() leaves it. Everything is laid out from the mapped outline, so that cutting an end back moves nothing else */
function platform(rec,ox,oz,out,own){const[st,hi,cov,z0,q,gr]=rec,n=q.length/2,P=[];let cx=0,cz=0;for(let i=0;i<n;i++){P.push([east(q[i*2],100,-ox),south(q[i*2+1],100,-oz)]);cx+=P[i][0]/n;cz+=P[i][1]/n}
  let L=0,ax=1,az=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>L){L=l;ax=(b[0]-a[0])/l;az=(b[1]-a[1])/l}}
  if(out&&ax*out[0]-az*out[1]<0){ax=-ax;az=-az} // a runs outbound, away from Union
  const Q=own?.cuts.length?own.q.map(p=>[p[0]-ox,p[1]-oz,p[2]]):null; // what is drawn, if cut
  const F=new Frame(ax,az),inside=(x,z)=>{let c=false;for(let i=0,j=n-1;i<n;j=i++){const A=P[i],B=P[j];if((A[1]>z)!==(B[1]>z)&&x<(B[0]-A[0])*(z-A[1])/(B[1]-A[1])+A[0])c=!c}return c&&!own?.cuts.some(([ux,uz,nx,nz])=>(x+ox-ux)*nx+(z+oz-uz)*nz<0)};
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of P){const a=p[0]*F.ax+p[1]*F.az,b=-p[0]*F.az+p[1]*F.ax;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  const at=(a,b)=>inside(...F.W(a,b)),used=[];
  const pf={rec,P:Q??P,n:(Q??P).length,edge:Q&&Q.map(p=>p[2]),F,at,st,hi,cov,z0,gr,cx,cz,ox,oz,a0,a1,b0,b1,top:z0+(hi?1.22:.3),used,
    span(a){let lo=null,h=null;for(let b=b0;b<=b1;b+=.2)if(at(a,b)){lo??=b;h=b}return lo===null?null:[lo,h]},
    /** the whole rectangle, with a margin, is on the platform: nothing built on it can then reach the train */
    fits(a,b,ha,hb,m=.35){for(let i=-1;i<=1;i+=.5)for(const j of[-1,0,1])if(!at(a+i*(ha+m),b+j*(hb+m)))return false;return true},
    free(a,b,ha,hb,m=.35){return pf.fits(a,b,ha,hb,m)&&!used.some(u=>Math.abs(u[0]-a)<u[2]+ha&&Math.abs(u[1]-b)<u[3]+hb)},
    claim(a,b,ha,hb){used.push([a,b,ha,hb])},
    /** first free spot near the middle at a; returns b or null */
    spot(a,ha,hb,off=[0,.8,-.8,1.6,-1.6],m=.35){const s=pf.span(a);if(!s)return null;const c=(s[0]+s[1])/2;for(const o of off)if(pf.free(a,c+o,ha,hb,m)){pf.claim(a,c+o,ha,hb);return c+o}return null},
    shed(a){const s=pf.span(a);if(!s)return false;const p=F.W(a,(s[0]+s[1])/2);return cov&&underShed(p[0]+ox,p[1]+oz)},
    colFree(a,ha){const s=pf.span(a);if(!s)return false;const p=F.W(a,(s[0]+s[1])/2),u=toUV(p[0]+ox,-(p[1]+oz))[0];return colGap(u)>ha+.5}};
  // a station building that stands on the platform: nothing else goes there, and its doors stay clear
  for(const h of[...housesOn(cx+ox,-cz-oz),...kiplingFoot(cx+ox,-cz-oz)]){const q=h.p.map(([e,n])=>{const x=e-ox,z=-n-oz;return[x*F.ax+z*F.az,-x*F.az+z*F.ax]}),A=q.map(v=>v[0]),B=q.map(v=>v[1]),a=Math.min(...A),b=Math.max(...A),c=Math.min(...B),d=Math.max(...B);pf.claim((a+b)/2,(c+d)/2,(b-a)/2+.6,(d-c)/2+1.2);(pf.halls??=[]).push([a-.8,b+.8,c-1.6,d+1.6])}
  return pf}
// The closed Kennedy deck runs south to north along its first side.
// The 1.76 m platform offset and half the 4.8 m track spacing put the
// chain link midway between rails. All parts follow the platform grade.
function kennedyDivider(B,pf){
  const face=pf.P.slice(0,pf.n/2),y=pf.z0;
  const points=face.map(([x,z],i)=>{
    const a=face[Math.max(0,i-1)],b=face[Math.min(i+1,face.length-1)];
    const F=new Frame(b[0]-a[0],b[1]-a[1],x,z);
    return F.P(0,4.16,y)
  });
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
    const F=new Frame(dx,dz,a[0],a[2]),n=Math.ceil(l/2.6);
    panel(B.divider,a,b,.09,1.24,[.19,.21,.22]);
    for(const h of [.09,1.24])F.box(B.d,l/2,0,y+h,l,.05,.05,STEEL);
    for(let j=i===1?0:1;j<=n;j++)F.box(B.d,j*l/n,0,y+.55,.07,1.5,.07,DARK)
  }
}
/** deck, edge walls with a pale coping, tactile strips, and a fence on edges that face away from the tracks */
function deck(B,pf,backs,high,probe){const{P,n,top,hi,F}=pf,con=hi?[.55,.54,.51]:[.33,.33,.34],V=P.map(p=>new THREE.Vector2(p[0],-p[1])),T=THREE.ShapeUtils.triangulateShape(V,[]),m=B.deck;
  const flat=(y,up,c,M)=>{const o=V.map(v=>M.v(v.x,y,-v.y,0,up,0,c));for(const[a,b,d]of T)up>0?M.i.push(o[a],o[b],o[d]):M.i.push(o[a],o[d],o[b])};flat(top,1,con,m);
  if(high){flat(top-1.7,-1,[.30,.30,.29],B.m)}
  let area=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}
  for(let i=0;i<n;i++){const A=P[i],Z=P[(i+1)%n],l=Math.hypot(Z[0]-A[0],Z[1]-A[1]);if(l<.05)continue;
    // walk the edge so that the outward side is the same whichever way the outline was drawn
    const[a,b]=area>0?[Z,A]:[A,Z],nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,W=(p,d,y)=>[p[0]+nx*d,y,p[1]+nz*d],wall=(y0,y1,c)=>B.m.quad(W(a,0,y0),W(b,0,y0),W(b,0,y1),W(a,0,y1),c);
    wall(top-(pf.rec[7]==="agincourt-east"?2.25:1.7),top-.62,[.27,.26,.25]);wall(top-.62,top-.16,[.19,.185,.18]);wall(top-.16,top,[.62,.61,.57]);
    if(pf.rec[7]==='agincourt-east'||pf.rec[7]==='works'){
      // Temporary mesh closes the whole perimeter, including the ends.
      const u=W(a,.18,top),v=W(b,.18,top),frame=new Frame(b[0]-a[0],b[1]-a[1],u[0],u[2]);
      const trim=l<5.5 ? (pf.rec[7]==='works'?Math.min(.18,l*.25):.18) : 0;
      if(trim){
        for(const k of [0,2]){const dx=(v[k]-u[k])*trim/l;u[k]+=dx;v[k]-=dx}
      }
      panel(B.divider,u,v,.08,1.25,[.19,.21,.22]);
      frame.box(B.d,l/2,0,top+1.25,l-2*trim,.05,.05,STEEL);
      const count=Math.ceil(l/2.6);
      for(let j=0;j<count;j++)frame.box(B.d,trim+(l-2*trim)*j/count,0,top+.64,.065,1.3,.065,DARK);
      continue
    }
    if(l<6){
      // Preserve the strip on a long side that was split into short spans.
      if(!pf.refined||pf.edge[i]<0)continue;
      const j=2*pf.edge[i],q=pf.rec[4],k=(j+2)%q.length;
      if(Math.hypot(q[j]-q[k],q[j+1]-q[k+1])<600)continue;
    }
    // The curved deck can move beneath a bench. Hold the yellow strip
    // at the old line there, maintaining its width and leaving the coping free.
    const inset=p=>{
      if(!pf.refined||hi||pf.edge[i]<0)return 0;
      const j=pf.edge[i]*2,q=pf.rec[4],k=(j+2)%q.length;
      const x=east(q[j],100,-pf.ox),z=south(q[j+1],100,-pf.oz);
      const dx=q[k]-q[j],dz=q[j+1]-q[k+1],len=Math.hypot(dx,dz);
      if(!len)return 0;
      return Math.min(.14,Math.max(-.28,((p[0]-x)*dz-(p[1]-z)*dx)*(area>0?-1:1)/len));
    };
    const band=(d0,d1,c,hold=false)=>{
      const u=hold?inset(a):0,v=hold?inset(b):0,y=top+.012;
      if(probe&&(hold||hi&&d0===.2))probe.strip([W(a,d0-u,y),W(b,d0-v,y),W(b,d1-v,y),W(a,d1-u,y)]);
      m.quad(W(a,d0-u,y),W(b,d0-v,y),W(b,d1-v,y),W(a,d1-u,y),c);
    };
    if(backs.includes(pf.edge?pf.edge[i]:i)){fence(B,a,b,top,-.22,(x,z)=>{const u=x*F.ax+z*F.az,s=pf.span(u);if(pf.halls){const v=-x*F.az+z*F.ax;if(pf.halls.some(h=>u>h[0]&&u<h[1]&&v>h[2]&&v<h[3]))return false}return u>pf.a0+9&&u<pf.a1-9&&!!s&&s[1]-s[0]>2.4});continue} // not on the pointed ends, which run in among the tracks // b of the fence frame points outward
    band(0,.14,[.72,.71,.66]);if(hi){band(.2,.8,[.80,.60,.04]);band(.8,.86,[.12,.12,.12])}else{band(.62,.78,[.82,.62,.05],true);band(.14,.2,[.20,.20,.20])}}}
const YD=[.7,-.7,0];
function furnish(B,pf,cfg,go,people,r){const{F,top,a0,a1,hi}=pf,len=a1-a0,fx=f=>a0+len*f,shedded=pf.shed(a0+len/2)||pf.shed(a0+len*.3),style=cfg.style??(go?'go':'up'),waits=[];
  const put=(a,ha,hb,f,off,m)=>{if(shedded&&!pf.colFree(a,ha))return false;const b=pf.spot(a,ha,hb,off,m);if(b===null)return false;f(b);return true};
  const stairs=[],lifts=[],gaps=[];   // where a stair has a roof of its own the long roof leaves room for it
  // ways in and out first: they need the most room
  for(const f of cfg.lifts??[])for(let k=0;k<9;k++)if(put(fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3,1.2,1.2,b=>{const a=fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3;lifts.push([a,b]);liftTower(B,F,a,b,top,cfg.liftH??6.2,cfg.liftC??DARK);waits.push([fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3+2.6,b])},[0,.8,-.8],.7))break;
  for(const f of shedded?[.18,.34,.5,.66,.82]:cfg.stairs??[])for(let k=0;k<13;k++){const a=fx(f)+(k%2?1:-1)*Math.ceil(k/2)*(shedded?1.5:4),w=pf.span(a);if(!w)continue;const sw=Math.min(2.6,w[1]-w[0]-2.3);if(sw<1.3)continue;
    if(put(a,3.1,sw/2,b=>{stairHead(B,F,a,b,top,go,6,sw,!cfg.stairRoof);if(!shedded)stairs.push([a,b,sw]);if(cfg.stairRoof){gaps.push(a);shelterRoof(B,F,a,b,top,6,sw,cfg.stairRoof,2.92);gableSign(B,F,a,b,top,6.3,3.3)}waits.push([a+5,b])},[0,.6,-.6],.6))break}
  // Shift a column along its existing beam clear of the 2.2 m lift
  // shaft. Prefer the nearer end. Stay inside the same eight-metre bay.
  function column(a,c,w){
    const offset=style==='black'||style==='confederation'?w/4:0
    for(const [u,v] of lifts)if(Math.abs(a-u)<1.45&&Math.abs(c-v)<2.25+offset){
      const dir=a<u?-1:1
      for(const side of [dir,-dir]){
        const p=u+side*1.7
        if(pf.free(p,c,.35,.35+offset,.22))return p
      }
    }
    return a
  }
  // Keep wind screens, lamp posts and other furniture off the landing.
  for(const [a,b,w] of stairs)pf.claim(a+3.8,b,.7,w/2)
  // canopy bays
  const bays=[];if(!shedded)for(const [f0,f1] of cfg.canopies??(cfg.canopy?[cfg.canopy]:[])){let last=null;const s=fx(f0),e=fx(f1);for(let a=s+4;a<=e-3.5;a+=8){const S=[pf.span(a-3.9),pf.span(a),pf.span(a+3.9)];if((cfg.linkBay&&a+4>cfg.linkBay[0]&&a-4<cfg.linkBay[1])||S.some(x=>!x)||gaps.some(x=>Math.abs(x-a)<7.6))continue;
      let lo=Math.max(...S.map(x=>x[0]))+.3,h=Math.min(...S.map(x=>x[1]))-.3;if(h-lo<1.9)continue;const w=Math.min(h-lo,cfg.maxW??7),c=(lo+h)/2;if(!pf.fits(a,c,4,w/2,.22))continue;
      const p=column(a,c,w)
      if(p!==a)pf.claim(p,c,.35,.35)
      if(cfg.bay)cfg.bay(B,pf,a,c,w,last,bays.length)
      else canopyBay(B,F,a,c,w,top,style,last&&Math.abs(a-last[0]-8)<1e-6?last:null,8,stairs,p-a);
      last=[a,c,w];bays.push([a,c,w]);if(cfg.glazed&&bays.length%3!==0&&pf.free(a+4,c,2.6,.05,.3)){pf.claim(a+4,c,2.7,.12);F.box(B.glass,a+4,c,top+1.3,5,2,.02,[1,1,1]);for(const l of[-2.5,0,2.5])F.box(B.d,a+4+l,c,top+1.2,.07,2.4,.07,DARK);for(const y of[.28,2.32])F.box(B.d,a+4,c,top+y,5,.06,.06,DARK)}if(!pf.used.some(u=>Math.abs(u[0]-a)<u[2]+.3&&Math.abs(u[1]-c)<u[3]+.3))pf.claim(a,c,.35,.35)}}
  // A closed deck has no passenger facilities, departure boards or crowd.
  if(pf.rec[7]==='agincourt-east')return;
  const under=a=>bays.some(([x])=>Math.abs(x-a)<4.1);
  // the rest, on a 4 m rhythm
  // Mapped shelters take priority over the regular spacing of poles and benches.
  const stationShelter=a=>{const s=pf.span(a);if(s){const K=cfg.shelter,D=Math.min(K==='hip'?2.6:1.8,s[1]-s[0]-2);if(D>=1.1)put(a,3.2,D/2,b=>{shelter(B,F,a,b,top,go,6,D,!K,cfg.shelterTrim);if(K)shelterRoof(B,F,a,b,top,6,D,K);if(K==='hip')gableSign(B,F,a,b,top,6);waits.push([a,b+D/2+.7],[a+4,b]);pool(B,F,a,b,top,4,D+1.5)},[0,.5,-.5],.5)}};
  if(cfg.shelterAt&&!shedded)for(const f of cfg.shelterAt){
    const a=fx(f);
    if(!under(a)&&!bays.some(([x])=>Math.abs(a-x)<7.6))stationShelter(a);
  }
  let k=0;for(let a=a0+6;a<a1-5;a+=4,k++){const sh=shedded;
    if(under(a)){if(k%4===1)put(a,.95,.35,b=>{bench(B,F,a,b,top,go);waits.push([a,b+1])},YD);
      if(k%8===3)put(a,.75,.3,b=>bins(B,F,a,b,top),YD);if(k%10===5)put(a,.45,.35,b=>ticket(B,F,a,b,top,go),YD);
      if(k%8===6||k%8===2){
        // Appleby's island signs otherwise line up with alternate uprights.
        const u=style==='appleby'&&bays.some(([x])=>Math.abs(x-a)<1.1)?a+1.75:a
        const s=pf.span(u)
        if(s)(k%8===6?nameSign:board)(B,F,u,(s[0]+s[1])/2,top,k%8===6?3:2.75)
      }}
    else if(sh){if(k%7===2)put(a,.95,.4,b=>{bench(B,F,a,b,top,go);waits.push([a,b+1])});if(k%7===5)put(a,.75,.3,b=>bins(B,F,a,b,top));
      if(k%9===4)put(a,1.35,.1,b=>nameBoard(B,F,a,b,top));if(k%12===7)put(a,.8,.15,b=>{F.box(B.m,a,b,top+1.5,.1,3,.1,STEEL);board(B,F,a,b,top,2.7)})}
    else{if(k%6===0)put(a,.3,.3,b=>{const s=pf.span(a);lampPole(B,F,a,b,top,s[1]-s[0])},[0,.5,-.5],.3);
      if(!cfg.shelterAt&&k%11===4)stationShelter(a);
      if(k%8===2)put(a,1.35,.1,b=>nameBoard(B,F,a,b,top),[0,.6,-.6]);if(k%7===5)put(a,.95,.35,b=>bench(B,F,a,b,top,go),YD);if(k%13===6)put(a,.75,.3,b=>bins(B,F,a,b,top),YD);
      if(k%14===9)put(a,.45,.35,b=>ticket(B,F,a,b,top,go),YD)}
    if(k%9===7)put(a,.15,.15,b=>reader(B,F,a,b,top),[1,-1,0])}
  // people: clusters by the doors at the edges, and by shelters, benches and stairs
  const want=Math.min(shedded?36:60,Math.round(len/(shedded?11:hi?5:8)));let got=0;
  // Use the actual bay width and lateral position, including gaps between roofs.
  pf.covered=(a,b,x,z)=>underShed(x+pf.ox,z+pf.oz)||bays.some(([u,v,w])=>Math.abs(a-u)<=4&&Math.abs(b-v)<=w/2)
  const stand=(a,b,yaw)=>{if(got>=want||shedded&&!pf.colFree(a,.3)||!pf.free(a,b,.25,.25,.6))return;pf.claim(a,b,.25,.25);const p=F.W(a,b);people.push([p[0],top+(p[0]-pf.cx)*pf.gr[0]-(p[1]-pf.cz)*pf.gr[1],p[1],yaw,pf.covered(a,b,p[0],p[1])]);got++};
  const along=Math.atan2(F.ax,F.az),across=Math.atan2(-F.az,F.ax);
  for(const[a,b]of waits){const m=r()*3.4|0;for(let i=0;i<m;i++)stand(a+(r()-.5)*2.4,b+(r()-.5)*1.4,r()*6.28)}
  for(let i=0;i<60&&got<want;i++){const a=a0+4+r()*(len-8),s=pf.span(a);if(!s)continue;const side=r()<.5?-1:1,m=1+(r()*4|0);for(let j=0;j<m;j++){const aa=a+(r()-.5)*2.6,w=pf.span(aa);if(w)stand(aa,side>0?w[1]-.95-r()*.9:w[0]+.95+r()*.9,r()<.7?across+(side>0?0:Math.PI)+(r()-.5):along+(r()<.5?0:Math.PI)+(r()-.5))}}}
// People are seeded along with the furniture. Move blocked riders only after
// the bridge lifts and all platform entrances are known. Keep the seed, count
// and order so coats, bags and the other platforms stay unchanged.
function clearEntrances(m,groups,people){
  const entrances=m.entrances??[]
  // A 51 cm umbrella sits 25 cm off centre and scales up to 1.24 times.
  const blocked=(x,z)=>entrances.some(([u,v,ax,az,l,w])=>{
    const a=Math.abs((x-u)*ax+(z-v)*az)-l,b=Math.abs((z-v)*ax-(x-u)*az)-w
    return Math.max(a,0)**2+Math.max(b,0)**2<.97**2
  })
  // A wide winter coat reaches about 46 cm to either side. Keep the
  // original draw order, so only the second rider of each close pair moves.
  const close=(x,z,n,r)=>{
    for(let j=0;j<n;j++){
      const q=people[j]
      if((q[0]-x)**2+(q[2]-z)**2<r*r)return true
    }
    return false
  }
  for(const [pf,start,end] of groups){
    const {F,top,cx,cz,gr}=pf
    for(let i=start;i<end;i++){
      const p=people[i]
      if(!blocked(p[0],p[2])&&!close(p[0],p[2],i,.92))continue
      const a=p[0]*F.ax+p[2]*F.az,b=p[2]*F.ax-p[0]*F.az
      // Search along the same platform, preferring the original waiting edge.
      search:for(let j=1;j<=40;j++)for(const d of [-1,1])for(const db of [0,.35,-.35,.7,-.7,1.4,-1.4]){
        const u=a+d*j*.5,v=b+db,[x,z]=F.W(u,v)
        if(close(x,z,i,.92)||blocked(x,z)||!pf.free(u,v,.6,.6,.35)||pf.shed(u)&&!pf.colFree(u,.6))continue
        pf.claim(u,v,.6,.6)
        p[0]=x;p[2]=z;p[1]=top+(pf.covered?0:.03)+(x-cx)*gr[0]-(z-cz)*gr[1]
        p[4]=pf.covered?.(u,v,x,z)??true
        break search
      }
    }
  }
}
function nameSign(B,F,a,b,top,y){for(const s of[-1,1])F.sign(B.signs,a,b+s*.11,top+y,1.9,.36,UV.name,s);F.box(B.d,a,b,top+y,1.96,.4,.19,DARK)}
/** shift the vertices added since `from` to follow the platform's grade */
function tilt(B,from,pf){const{gr,cx,cz}=pf;for(const k in B){const p=B[k].p;for(let i=from[k];i<p.length;i+=3)p[i+1]+=(p[i]-cx)*gr[0]-(p[i+2]-cz)*gr[1]}}
export function buildStations(scene,R,probe){const r=rnd(11),go=R.line.train==='go',line=R.line.id;signMats.length=extras.length=0;
  const by=new Map(),cells=[];/* platforms of no station of this line: one group per kilometre square, so that each is dropped when it is far */R.platforms.forEach((p,i)=>{let k=p[0];if(k<=0){let x=0,y=0;const n=p[4].length/2;for(let j=0;j<n*2;j+=2){x+=p[4][j]/100/n;y+=p[4][j+1]/100/n}if(Math.abs(x)<900)k=0;else{const c=Math.floor(x/1000)+','+Math.floor(y/1000);if(!cells.includes(c))cells.push(c);k=-1-cells.indexOf(c)}}(by.get(k)??by.set(k,[]).get(k)).push([p,i])});
  const own=outlines(R.platforms),mid=list=>{let x=0,z=0,c=0;for(const[p]of list)for(let j=0;j<p[4].length;j+=2){x+=p[4][j]/100;z-=p[4][j+1]/100;c++}return[x/c,z/c]},mids=[...by.values()].map(mid);
  for(const[k,list]of by){const[ox,oz]=mid(list);
    const name=k<0?'':R.line.stations[k],S=site(line,name),B=builders(),people=[],groups=[],high=name.startsWith('Pearson');
    const pfs=list.map(([p,i])=>Object.assign(platform(p,ox,oz,S?.out,own[i]),{i,gone:!own[i]}));
    for(const pf of pfs){
      const closed=pf.rec[7]==='kennedy-west';
      const east=pf.rec[7]==='agincourt-east',works=pf.rec[7]==='works';
      if((closed||east||works)&&!B.divider)B.divider=new MB();
      const from={};for(const n in B)from[n]=B[n].p.length;const cfg=S?S.pf(pf):{};
      const walkers=go&&k>0||(!!S&&!pf.hi&&line==='up');
      // one that another platform has all of is furnished into a bin: the shared random run, and so everyone else, stays put
      if(pf.gone){if(k>=0&&!works)furnish(builders(),pf,cfg,walkers,[],r);continue}
      const link=line==='mil'&&S?reserveMilton(name,pf,cfg,Frame):null;
      const draw=deckOutline(pf,R.platformEdges?.[pf.i],own[pf.i].cuts);
      deck(B,draw,k===0?[]:pf.rec[6]??[],high,probe);
      // A mesh-only test can compare the placement of all fixtures before and after.
      const start=people.length;probe?.start(B,people);
      if(cfg.hall&&!works)hall(B,pf,people,r);else if(k>=0&&!works)furnish(east?{...B,signs:new MB()}:B,pf,cfg,walkers,closed?[]:people,r);
      if(closed)kennedyDivider(B,pf);
      // Keep the corners of the canopy light pools on the curved decks.
      if(name==='Agincourt'){
        const {ax,az}=pf.F,q=B.pools.p;
        for(let j=from.pools;j<q.length;j+=3){
          const a=q[j]*ax+q[j+2]*az,b=-q[j]*az+q[j+2]*ax;
          if(pf.at(a,b))continue;
          const s=pf.span(a);
          if(s)[q[j],q[j+2]]=pf.F.W(a,Math.max(s[0]+.08,Math.min(s[1]-.08,b)));
        }
      }
      if(people.length>start)groups.push([pf,start,people.length]);
      probe?.finish(pf,draw,B,people);
      tilt(B,from,pf)
      // Replace the trial rail and station roof datums with the bake's verified values.
      link?.draw(B,name==='Cooksville'?55.46:71.97,76.35)}
    if(k>=0)landmarksOf(line,name,B,{ox,oz,pfs:pfs.filter(p=>!p.gone),z0:list[0][0][3]});
    clearEntrances(B.m,groups,people);
    for(const h of housesOf(ox,oz,mids))house(B,h,ox,oz,h.stop===name);
    if(!probe)emit(scene,B,ox,oz,name,go,people,31+k,R.line.stations.at(-1))}
  stationNight(dark)}
function emit(scene,B,ox,oz,name,go,people,seed,terminal){const g=new THREE.Group();g.position.set(ox,0,oz);const add=(mb,mat,o={})=>{if(mb.empty)return null;const q=new THREE.Mesh(mb.geo(),mat);Object.assign(q,o);g.add(q);return q};
  if(B.divider)add(B.divider,fenceMat);
  add(B.deck,deckMat,{receiveShadow:true});add(B.m,structMat,{castShadow:true,receiveShadow:true});add(B.glass,glassMat);add(B.lamps,lampMat);add(B.pools,poolMat,{renderOrder:2});
  if(!B.signs.empty){const map=signAtlas(name,go,terminal),m=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:0x444444});signMats.push(m);add(B.signs,m)}
  // small things and people are only drawn from near by
  const near=(o,c,d)=>{const lod=new THREE.LOD();lod.position.copy(c);o.position.copy(c).negate();lod.addLevel(o,0);lod.addLevel(new THREE.Object3D(),d);g.add(lod)};
  if(!B.d.empty){const q=new THREE.Mesh(B.d.geo(),structMat);q.receiveShadow=true;q.geometry.computeBoundingSphere();const S=q.geometry.boundingSphere;near(q,S.center.clone(),260+S.radius)}
  if(people.length){const h=new THREE.Group(),c=new THREE.Vector3();for(const p of people)c.x+=p[0]/people.length,c.y+=p[1]/people.length,c.z+=p[2]/people.length;let R=0;for(const p of people)R=Math.max(R,Math.hypot(p[0]-c.x,p[2]-c.z));extras.push(...crowd(h,people,seed));near(h,c,280+R)}
  // and the whole station not at all from a long way off, as the buildings round it are
  const all=new THREE.LOD();all.position.set(ox,0,oz);g.position.set(0,0,0);let R=0;for(const o of g.children){const s=o.geometry?.boundingSphere??(o.geometry&&(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));if(s)R=Math.max(R,Math.hypot(s.center.x,s.center.z)+s.radius)}
  all.addLevel(g,0);all.addLevel(new THREE.Object3D(),1400+R);scene.add(all)}
export function landmarks(scene,R){ // CN Tower and stadium dome, plus Union's train shed
  const[x,n,y]=R.cn,g=new THREE.Group();g.position.set(x,y,-n);const con=new THREE.MeshLambertMaterial({color:0xb9b6ae}),dk=new THREE.MeshLambertMaterial({color:0x4c545c}),wh=new THREE.MeshLambertMaterial({color:0xe4e6e8});
  const lathe=(p,m,s=28)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),s),m);o.material.side=THREE.DoubleSide;g.add(o);return o};
  lathe([[7.5,0],[6.6,120],[5.6,330],[5.2,446]],con,6);const leg=new MB();for(let k=0;k<3;k++){const a=k*2.094,c=Math.cos(a),s=Math.sin(a);let p=null;for(let i=0;i<=16;i++){const h=i/16*335,r=5+27*Math.pow(1-i/16,1.75),w=3.4-1.2*i/16;const q=[r,h,w];if(p){const P=(r,h,w)=>[r*c-w*s,h,r*s+w*c];const C=[.70,.69,.66];leg.quad(P(p[0],p[1],p[2]),P(q[0],q[1],q[2]),P(q[0],q[1],-q[2]),P(p[0],p[1],-p[2]),C);leg.quad(P(0,p[1],p[2]),P(0,q[1],q[2]),P(q[0],q[1],q[2]),P(p[0],p[1],p[2]),C);leg.quad(P(p[0],p[1],-p[2]),P(q[0],q[1],-q[2]),P(0,q[1],-q[2]),P(0,p[1],-p[2]),C)}p=q}}g.add(new THREE.Mesh(leg.geo(),vcMat2));
  lathe([[6,330],[13,336],[20,340],[21.5,343],[20,346]],wh);lathe([[20,346],[20,352],[18.5,352],[18.5,357],[16,357],[16,361]],dk);lathe([[16,361],[14,364],[6,368]],con);lathe([[5.2,440],[8.5,446],[8.5,451],[4,456]],wh);lathe([[2.6,456],[2.2,490],[1.2,520],[.5,553]],wh,8);
  const led=new THREE.Mesh(new THREE.CylinderGeometry(20.4,21.6,2.4,28,1,true),new THREE.MeshBasicMaterial({color:0xff3b30}));led.position.y=343;led.visible=false;g.add(led);scene.add(g);
  const[dx,dn,dy]=R.dome,d=new THREE.Group();d.position.set(dx,dy,-dn);const wall=new THREE.Mesh(new THREE.CylinderGeometry(98,100,34,40,1,true),con);wall.position.y=17;d.add(wall);const cap=new THREE.Mesh(new THREE.SphereGeometry(118,40,12,0,6.284,0,.98),wh);cap.scale.y=.92;cap.position.y=34-118*.92*Math.cos(.98);d.add(cap);for(let i=-1;i<2;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(112-Math.abs(i)*9,.7,5,40,2.3),dk);t.scale.y=.92;t.rotation.z=.42;t.rotation.order='YXZ';t.position.set(0,cap.position.y+4,i*36);d.add(t)}scene.add(d);
  return{led}}
