import{shortRoom,hallBay,hallStyles}from'./station_hall.js'
import{glazedBay,stairHouses}from'./station_glazed.js'
import{median,medianGlass,screened}from'./station_median.js';
import{waitingBay}from'./station_waiting.js';
import{rearRuns,rearRailClear}from'./station_rear.js';
import{pickeringRooms}from'./station_pickering.js';
import{exterior,lampCells,lampReach}from'./station_walls.js';
import {kiplingHall} from './kipling_hall.js'
import {registerRainPoles} from './lights.js'
import {deckGrade,bendDeck} from './deck_grade.js';
import {reserveMilton} from './milton_links.mjs';
import{panel,fenceMat}from'./bridge_kit.js';
// Every platform: deck, edges, furniture, canopies and people, merged per station. Station-specific structures are in station_sites.js.
import*as THREE from 'three';import{MB,rnd}from'./util.js';import{vcMat2,U}from'./materials.js';
import {unionDetail} from './union_detail.js';
import {unionCrowd} from './union_crowd.js';
import{underShed}from'./union.js';import{toUV,C as shedCos,S as shedSin}from'./union_common.js';import{SHED,ATR}from'./union_shed.js';
import{structMat,deckMat,glassMat,pickeringGlass,lampMat,poolMat,signAtlas,Frame,builders,pool,bench,bins,ticket,reader,lampPole,nameBoard,board,shelter,stairHead,liftTower,fence,STEEL,DARK,WHITE,PALE,CONC,UV}from'./station_kit.js';
import{canopyBay}from'./station_canopy.js';import{outlines,deckOutline}from'./station_outline.js';export{deckOutline};import{east,south}from'./corridor_tile.js';import{crowd}from'./station_people.js';import{bramptonSouth,site,landmarksOf}from'./station_sites.js';import{house}from'./station_house.js';import{hall}from'./station_pearson.js';import{shelterRoof,gableSign}from'./station_shelter.js';import{housesOf,housesOn}from'./station_house_data.js';import{kiplingFoot}from'./kipling_terminal.js';
// Shared with union.js so the wearing course changes at the actual shed ends.
deckMat.userData.shed=[shedCos,-shedSin,SHED.u0,SHED.u1]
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
// Older platform photos show an inset stripe. Kitchener's hatching is
// approximated by the stripe. Bronte has a mix, use the modern edge there.
const insetEdges=new Set(['Oriole','Georgetown','Milton','Clarkson','Appleby','Aldershot','Kitchener'])
// Wear course, independent of warning tile age or platform heating.
// Keep unverified platforms and high UP boarding faces in concrete.
const asphaltStops=new Set(['Guildwood','Scarborough','Clarkson','Whitby','Mimico','Acton','Ajax','Appleby','Bloomington','Bramalea','Burlington','Dixie','Eglinton','Erindale','Kitchener','Pickering','Lisgar','Malton','Milton','Mount Joy','Old Elm','Stouffville'])
function deckColour(name,pf){
  if(pf.hi)return [.55,.54,.51]
  // Low GO faces at Union switch to asphalt beyond the shed in the shader.
  if(pf.st===0)return [.29,.30,.31]
  const len=pf.a1-pf.a0
  const paved=asphaltStops.has(name)||name==='Brampton'&&bramptonSouth(pf)||
    name==='Guelph Central'&&len<350|| // north platform only
    name==='Oshawa'&&len>280|| // GO 1/2, not the two VIA platforms
    name==='Georgetown'&&len>300||
    name==='Niagara Falls'&&len>240 // depot end, not the concrete extension
  if(name==='Danforth')return [.278,.264,.256] // warm asphalt
  if(name==='Streetsville')return [.33,.309,.29] // pale rough finish, aggregate estimated
  if(name==='Port Credit')return [.33,.302,.274]
  if(name==='Pickering')return [.265,.254,.259]
  return paved?[.265,.27,.28]:[.33,.33,.34]
}
/** deck, edge walls with a pale coping, tactile strips, and a fence on edges that face away from the tracks */
function deck(B,pf,backs,high,probe,name){const rear=rearRuns(pf),{P,n,top,hi,F}=pf,con=deckColour(name,pf),V=P.map(p=>new THREE.Vector2(p[0],-p[1])),T=THREE.ShapeUtils.triangulateShape(V,[]),m=B.deck;
  const flat=(y,up,c,M)=>{const o=V.map(v=>M.v(v.x,y,-v.y,0,up,0,c));for(const[a,b,d]of T)up>0?M.i.push(o[a],o[b],o[d]):M.i.push(o[a],o[d],o[b])};flat(top,1,con,m);
  if(high){flat(top-1.7,-1,[.30,.30,.29],B.m)}
  let area=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}
  for(let i=0;i<n;i++){const A=P[i],Z=P[(i+1)%n],l=Math.hypot(Z[0]-A[0],Z[1]-A[1]);if(l<.05)continue;
    // walk the edge so that the outward side is the same whichever way the outline was drawn
    const[a,b]=area>0?[Z,A]:[A,Z],nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,W=(p,d,y)=>[p[0]+nx*d,y,p[1]+nz*d],wall=(y0,y1,c)=>B.m.quad(W(a,0,y0),W(b,0,y0),W(b,0,y1),W(a,0,y1),c);
    wall(top-(pf.rec[7]==="agincourt-east"?2.25:pf.depth??1.7),top-.62,[.27,.26,.25]);wall(top-.62,top-.16,[.19,.185,.18]);wall(top-.16,top,[.62,.61,.57]);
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
    // Pickering platform 1 has a grass verge on the southeast. The
    // nearest parallel rail there is over 10 m from the edge.
    const verge=name==='Pickering'&&Math.hypot(pf.cx+pf.ox-23884,pf.cz+pf.oz+20773)<4&&nx*F.az-nz*F.ax>.9
    const edge=pf.edge?pf.edge[i]:i,back=rear?.[1].includes(edge)
    // North face of the wall-side Union deck. It is marked as a back
    // in the shared survey. No fence through the headhouse.
    if(pf.st===0&&edge===0&&pf.rec[4][0]===19561&&pf.rec[4][1]===9612)continue
    if(back&&!rear[2]?.includes(edge))continue
    if(back||verge||backs.includes(edge)){fence(B,a,b,top,-.22,(x,z)=>{
      const u=x*F.ax+z*F.az
      if(back&&!rearRailClear(name,pf,u))return false
      const s=pf.span(u);if(pf.halls){const v=-x*F.az+z*F.ax;if(pf.halls.some(h=>u>h[0]&&u<h[1]&&v>h[2]&&v<h[3]))return false}return u>pf.a0+9&&u<pf.a1-9&&!!s&&s[1]-s[0]>2.4});continue} // not on the pointed ends, which run in among the tracks // b of the fence frame points outward
    // Retain the historical inset warning line on older platform faces.
    // Raised UP platforms already carry a 600 mm band.
    if(!hi&&name==='Pickering'){
      // Estimate from the October 2026 view, 305 mm of concrete before the tiles.
      band(0,.305,[.70,.67,.61]);band(.305,.915,[.96,.438,.019],true)
      continue
    }
    if(name==='Brampton'&&bramptonSouth(pf)){
      band(0,.25,[.61,.6,.56]);band(.62,.78,[.735,.708,.63],true)
      continue
    }
    if(!hi&&!insetEdges.has(name)){
      // GO DS-04 R02 p73. Follow the exposed lip on curved sections too.
      // Limit the back edge to the original keep-clear envelope where
      // a curve was refined under existing fixed furniture.
      const end=p=>.635-Math.max(0,inset(p)),x=end(a),z=end(b),y=top+.012
      const strip=[W(a,.025,y),W(b,.025,y),W(b,z,y),W(a,x,y)]
      if(probe)probe.strip(strip)
      band(0,.025,[.72,.71,.66])
      m.quad(...strip,[.96,.438,.019])
      m.quad(W(a,x,y),W(b,z,y),W(b,z+.025,y),W(a,x+.025,y),[.20,.20,.20])
      continue
    }
    band(0,.14,[.72,.71,.66]);if(hi){band(.2,.8,[.96,.438,.019]);band(.8,.86,[.12,.12,.12])}else{band(.62,.78,name==='Clarkson'?[.94,.62,.09]:[.96,.438,.019],true);band(.14,.2,[.20,.20,.20])}}}
const YD=[.7,-.7,0];
function furnish(B,pf,cfg,go,people,r){const{F,top,a0,a1,hi}=pf,len=a1-a0,fx=f=>a0+len*f,shedded=pf.shed(a0+len/2)||pf.shed(a0+len*.3),style=cfg.style??(go?'go':'up'),waits=[];
  const put=(a,ha,hb,f,off,m)=>{if(shedded&&!pf.colFree(a,ha))return false;const b=pf.spot(a,ha,hb,off,m);if(b===null)return false;f(b);return true};
  const stairs=[],lifts=[],gaps=[];   // where a stair has a roof of its own the long roof leaves room for it
  // ways in and out first: they need the most room
  for(const f of cfg.lifts??[])for(let k=0;k<9;k++)if(put(fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3,1.2,1.2,b=>{const a=fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3;lifts.push([a,b]);liftTower(B,F,a,b,top,cfg.liftH??6.2,cfg.liftC??DARK,2.2,style==='credit');waits.push([fx(f)+(k%2?1:-1)*Math.ceil(k/2)*3+2.6,b])},[0,.8,-.8],.7))break;
  for(const f of shedded?[.18,.34,.5,.66,.82]:cfg.stairs??[])for(let k=0;k<13;k++){const a=fx(f)+(k%2?1:-1)*Math.ceil(k/2)*(shedded?1.5:4),w=pf.span(a);if(!w)continue;const sw=Math.min(2.6,w[1]-w[0]-2.3);if(sw<1.3)continue;
    if(put(a,3.1,sw/2,b=>{stairHead(B,F,a,b,top,go,6,sw,!cfg.stairRoof&&!cfg.pickering&&!cfg.houses&&style!=='bloor'&&style!=='burlington');if(!shedded)stairs.push([a,b,sw]);if(cfg.stairRoof){gaps.push(a);shelterRoof(B,F,a,b,top,6,sw,cfg.stairRoof,2.92);gableSign(B,F,a,b,top,6.3,3.3)}waits.push([a+5,b])},[0,.6,-.6],.6))break}
  // Square panelled lift houses between the stairs and footbridge.
  // Face the solid ends down the platform, leaving both doors clear.
  if(style==='aldershot')for(const [a,b] of lifts){
    // Square cap above the low island roof, proportions estimated from ald2.
    const P=(x,z,y)=>F.P(a+x,b+z,top+y)
    const dark=[.105,.125,.13]
    F.box(B.m,a,b,top+5.24,2.86,.15,2.86,dark)
    for(const s of [-1,1]){
      for(const turn of [false,true]){
        const edge=(x,z,y)=>turn?P(-s*z,x,y):P(x,s*z,y)
        const q=[edge(-1.43,1.43,5.31),edge(1.43,1.43,5.31),edge(.15,.15,5.74),edge(-.15,.15,5.74)]
        B.m.quad(...(s<0?q.reverse():q),dark)
      }
    }
    F.box(B.m,a,b,top+5.74,.32,.055,.32,STEEL)
  }
  if(style==='exhibition')for(const [a,b] of lifts){
    for(const side of [-1,1]){
      const u=a+side*1.128
      F.box(B.m,u,b,top+1.71,.032,3.42,2.2,[.47,.49,.5])
      F.box(B.m,a,b+side*1.13,top+2.97,2.2,.92,.042,[.4,.43,.45])
      for(const l of [-.54,.54])F.box(B.d,u+side*.02,b+l,top+1.71,.02,3.42,.028,STEEL)
      for(const v of [.32,2.51])F.box(B.d,u+side*.025,b,top+v,.02,.032,2.2,STEEL)
    }
  }
  if(style==='exhibition')for(const [a,b,w] of stairs){
    const ramp=cfg.ramp&&a<fx(.3)
    for(const s of [-1,1]){
      const v=b+s*w/2
      if(!ramp){
        F.box(B.m,a,v,top+1.55,6,2.73,.1,[.52,.54,.55])
        for(const u of [-2,-1,0,1,2])F.box(B.d,a+u,v,top+1.55,.027,2.73,.12,STEEL)
      }
      F.box(B.m,a,v,top+3.025,6.5,.25,.48,[.49,.51,.52])
    }
  }
  if(cfg.houses)stairHouses(B,pf,fx)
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
  // The Exhibition bridge lifts are drawn after platform furniture.
  // Reserve their actual crossings, including space to exit on either side.
  if(style==='exhibition'){
    const a=a0+(cfg.ramp?95.9:109.7),s=pf.span(a)
    if(s){
      const b=(s[0]+s[1])/2
      pf.claim(a,b,2.25,(s[1]-s[0])/2)
      // Enclosed stair from platform 1 up to the bridge. The photos
      // show the outside of its pale metal hood, not the interior.
      if(cfg.ramp&&pf.fits(a-8,b-.56,6.5,1.08,.46)){
        const b=(s[0]+s[1])/2-.56
        pf.claim(a-8,b,7.1,1.17)
        const m=B.m,skin=[.68,.7,.71],point=(u,v,h)=>F.P(a+u,b+v,top+h)
        const ends=[[-14.5,2.8],[-8.8,6.16],[-7.4,6.16],[-1.56,9.65]]
        for(let i=1;i<ends.length;i++){
          const [l,h]=ends[i-1],[r,k]=ends[i]
          m.quad(point(l,-1.08,h),point(l,1.08,h),point(r,1.08,k),point(r,-1.08,k),WHITE)
          for(const t of [-1,1]){
            const v=t*1.08
            const q=[point(l,v,0),point(r,v,0),point(r,v,k),point(l,v,h)]
            m.quad(...(t<0?q.reverse():q),skin)
            F.box(m,a+l,b+v,top+h/2,.08,h,.07,STEEL)
          }
        }
        F.box(m,a-14.5,b,top+1.37,.045,2.74,2.15,DARK)
        F.box(m,a-14.58,b,top+2.57,.10,.14,1.4,WHITE)
        F.box(m,a-1.57,b,top+4.8,.10,9.6,2.16,skin)
      }
    }
  }
  // Keep wind screens, lamp posts and other furniture off the landing.
  for(const [a,b,w] of stairs)pf.claim(a+3.8,b,.7,w/2)
  // canopy bays
  const ends=[],bays=cfg.pickering&&!shedded?pickeringRooms(B,pf,fx(.08)):[];if(!shedded)for(const [f0,f1] of cfg.canopies??(cfg.canopy?[cfg.canopy]:[])){let last=null;const s=fx(f0),e=fx(f1);for(let a=s+4;a<=e-3.5;a+=8){const S=[pf.span(a-3.9),pf.span(a),pf.span(a+3.9)];if((cfg.linkBay&&a+4>cfg.linkBay[0]&&a-4<cfg.linkBay[1])||S.some(x=>!x)||gaps.some(x=>Math.abs(x-a)<7.6))continue;
      let lo=Math.max(...S.map(x=>x[0]))+.3,h=Math.min(...S.map(x=>x[1]))-.3;if(h-lo<1.9)continue;const w=Math.min(h-lo,cfg.maxW??7),c=cfg.roofCentre??(lo+h)/2;if(!pf.fits(a,c,4,w/2,.22))continue;
      const p=cfg.waiting?a:column(a,c,w)
      if(p!==a)pf.claim(p,c,.35,.35)
      const columnB=style==='elm'?c+Math.min(.87,w/2-.47):c
      if(style==='gormley'){
        // Reserve all four feet before seats, ticket readers and waiting passengers.
        const off=Math.min(1.08,w/2-.27)
        for(const x of [-2,2])for(const v of [-off,off])pf.claim(a+x,c+v,.28,.28)
      }
      // Two rows on the high UP platforms. Keep every shaft and stair
      // approach clear before reserving the four-metre support rhythm.
      let posts
      if(style==='lisgar'){
        posts=[]
        const reach=Math.min(1.32,w/2-.36)
        for(const v of [-reach,reach])if(pf.free(a,c+v,.23,.23,.36)){
          posts.push([0,v])
          pf.claim(a,c+v,.23,.23)
        }
      }
      if(style==='ajax'){
        // Paired footings from the open end view, May 2025. Check each
        // against stairwells, lift doors and the two walking strips.
        posts=[]
        for(const side of [-1,1]){
          const v=side*w*.258
          for(const u of [0,-1.55,1.55]){
            if(!pf.free(a+u,c+v,.32,.32,.52))continue
            pf.claim(a+u,c+v,.34,.34)
            posts.push([u,v])
            break
          }
        }
      }
      if(style==='mdUp'){
        posts=[]
        const reach=Math.min(w*.28,w/2-.6)
        for(const u of [-2,2])for(const v of [-reach,reach]){
          if(!pf.free(a+u,c+v,.24,.24,.36))continue
          pf.claim(a+u,c+v,.24,.24)
          posts.push([u,v])
        }
      }
      const treatment=hallStyles[style]
      // Leave a transverse way through each long corridor.
      const hall=treatment?bays.length%5!==4&&hallBay(B,pf,a,c,w,style,treatment,ends,bays.length):(style==='whitby'||style==='clarkson'&&a<fx(.56))&&hallBay(B,pf,a,c,w,style)
      const startM=B.m.p.length,startD=B.d.p.length,startI=B.d.i.length
      if(cfg.waiting)(style==='bloor'||style==='eglinton'||style==='burlington'?glazedBay:waitingBay)(B,pf,a,c,w,last,style,bays.length)
      else if(cfg.bay)cfg.bay(B,pf,a,c,w,last,bays.length)
      else canopyBay(B,F,a,c,w,top,style,last&&Math.abs(a-last[0]-8)<1e-6?last:null,8,stairs,p-a,posts,{hall,end:a+8>e-3.5,index:bays.length});
      // Keep small canopy parts at the end of the detail mesh. Light can
      // skip their indices without losing seats or rebuilding the station.
      if(cfg.waiting||style==='brampton'||style==='lisgar'||style==='agmil'||style==='rutherford'||style==='gormley'||style==='guelph'||style==='elm'||style==='mdUp'||style==='unionville'||style==='oak'){
        const detail=B.d.roofDetail??=[]
        for(let j=startI;j<B.d.i.length;j++)detail.push(B.d.i[j])
        B.d.i.length=startI
      }
      // Mark only bay geometry, including the custom station roofs. The
      // upper part of a post or beam can pick up a little light too.
      for(const m of [B.m,B.d])(m.bayRanges??=[]).push([m===B.m?startM:startD,m.p.length,top,F,c,w,a,style])
      last=[a,c,w];bays.push(last)
      const i=bays.length
      // Room groupings inferred from the views. Use only complete spans.
      const room=cfg.glazed&&!cfg.inactive&&pf.rec[7]!=='agincourt-east'&&(
        style==='elm'&&i%6===2||
        style==='agmil'&&(cfg.milliken?i%6===2||i%6===3:[5,6,8,9,23,24,26,27].includes(i))||
        style==='guelph'&&i%3!==1&&i>2||
        style==='brampton'&&[9,10,11,16,17].includes(i)||
        style==='lisgar'&&i%5===3)
      if(room&&shortRoom(B,pf,bays,style,cfg.milliken)){
        // Replaces the flat windscreen at this joint.
      }else if(style==='elm'&&cfg.glazed){
        // Place each glazed run between two supports. Leave landings open.
        const prev=bays.at(-2),u=a-4,b=columnB
        if(prev&&Math.abs(prev[0]-a+8)<.001&&Math.abs(prev[1]-c)<.24&&
           bays.length%3!==0&&pf.free(u,b,3.39,.09,.3)){
          const frame=DARK,Y=3.19
          pf.claim(u,b,3.44,.12)
          // The pane material already draws both faces.
          const pane=(l,y)=>F.P(u+l,b,top+y)
          B.glass.quad(pane(-3.34,.07),pane(3.34,.07),pane(3.34,Y-.07),pane(-3.34,Y-.07),[1,1,1])
          for(const end of [-3.34,3.34])F.box(B.m,u+end,b,top+Y/2,.08,Y,.085,frame)
          for(const x of [-1.11,1.11])F.box(B.d,u+x,b,top+Y/2,.04,Y,.05,frame)
          for(const k of [.1,Y-.06])F.box(B.d,u,b,top+k,6.68,.106,.079,frame)
        }
      }else if((style==='agmil'||style==='unionville'||style==='westonSide'||style==='kennedy')&&cfg.glazed){
        // Pair two complete roof bays before taking the pane to the soffit.
        // Longer panels at Unionville. Keep the clear third bay for access.
        const prev=bays.at(-2),u=a-4
        const tall=style==='unionville'||style==='westonSide',r=tall?3.45:2.5
        const Y=style==='kennedy'?3.49:tall?3.57:3.55
        // Leave the John Street lift landing and its search corridor open.
        const landing=style==='westonSide'&&Math.abs(u-((-10590-pf.ox)*F.ax+(-6150-pf.oz)*F.az))<17
        if(!landing&&prev&&Math.abs(prev[0]-a+8)<.001&&(bays.length-1)%3!==0&&Math.abs(c-prev[1])+.20<prev[2]/2&&pf.free(u,c,r+.1,.05,.3)){
          pf.claim(u,c,r+.2,.12)
          F.box(B.m,u,c,top+.14,2*r,.28,.17,[.53,.54,.52])
          F.box(B.glass,u,c,top+(Y+.28)/2,2*r,Y-.28,.022,[1,1,1])
          for(const x of [-r,r])F.box(B.m,u+x,c,top+(Y+.28)/2,.065,Y-.28,.083,DARK)
          F.box(B.d,u,c,top+(Y+.28)/2,.035,Y-.28,.043,STEEL)
          F.box(B.d,u,c,top+Y-.045,2*r,.09,.075,DARK)
          F.box(B.d,u,c,top+1.16,2*r,.085,.036,[.15,.43,.034])
        }
      }else if(!treatment&&style!=='guelph'&&style!=='lisgar'&&style!=='brampton'&&style!=='whitby'&&style!=='clarkson'&&cfg.glazed&&bays.length%3!==0&&pf.free(a+4,c,2.6,.05,.3)){pf.claim(a+4,c,2.7,.12);F.box(B.glass,a+4,c,top+1.3,5,2,.02,[1,1,1]);for(const l of[-2.5,0,2.5])F.box(B.d,a+4+l,c,top+1.2,.07,2.4,.07,DARK);for(const y of[.28,2.32])F.box(B.d,a+4,c,top+y,5,.06,.06,DARK)}
      if(!cfg.waiting&&style!=='ajax'&&style!=='mdUp'&&!pf.used.some(u=>Math.abs(u[0]-a)<u[2]+.3&&Math.abs(u[1]-columnB)<u[3]+.3))pf.claim(a,columnB,.35,.35)}}
  for(let i=0;i<ends.length;i++)for(const side of [-1,1]){
    const t=ends[i],q=ends[i+side]
    if(!q||Math.abs(t.a+side*8-q.a)>.01||Math.abs(t.c-q.c)+Math.abs(t.v-q.v)>.06)t.door(side)
  }
  // A closed deck has no passenger facilities, departure boards or crowd.
  if(pf.rec[7]==='agincourt-east')return;
  // Keep the diffuse lighting unchanged. Only the rain lobe stops
  // at the nearest roof or platform end on each side of its pole.
  const poles=[],dry=pf.dryBays=cfg.pickering?bays.filter(x=>x[3]).map(([a,b,w,h])=>[a,b,h,w/2]):bays.map(([a,b,w])=>[a,b,4.3,w/2+.2])
  if(pf.accessRoofs)dry.push(...pf.accessRoofs)
  for(const [a,b,w] of stairs)dry.push([a,b,3.45,w/2+.35])
  for(const [a,b] of lifts)dry.push([a,b,1.45,1.45])
  if(cfg.linkBay){const [l,h]=cfg.linkBay;dry.push([(l+h)/2,0,(h-l)/2+.4,Infinity])}
  const under=a=>bays.some(([x])=>Math.abs(x-a)<4.1);
  // the rest, on a 4 m rhythm
  // Mapped shelters take priority over the regular spacing of poles and benches.
  const stationShelter=a=>{const s=pf.span(a);if(s){const K=cfg.shelter,L=style==='exhibition'?10:6,D=Math.min(K==='hip'?2.6:style==='exhibition'?1.52:1.8,s[1]-s[0]-2);if(D>=1.1)put(a,L/2+.2,D/2,b=>{dry.push([a,b,L/2+.45,D/2+.35]);shelter(B,F,a,b,top,go,L,D,!K,cfg.shelterTrim);if(K)shelterRoof(B,F,a,b,top,6,D,K);if(cfg.badge)gableSign(B,F,a,b,top,L+.2,2.68);if(K==='bloor')gableSign(B,F,a,b,top,6.24,2.74);if(K==='hip')gableSign(B,F,a,b,top,6);waits.push([a,b+D/2+.7],[a+L/2+1,b]);pool(B,F,a,b,top,L/2+1,D+1.5)},[0,.5,-.5],.5)}};
  if(cfg.shelterAt&&!shedded)for(const f of cfg.shelterAt){
    const a=fx(f);
    if(!under(a)&&!bays.some(([x])=>Math.abs(a-x)<7.6))stationShelter(a);
  }
  let k=0;for(let a=a0+6;a<a1-5;a+=4,k++){const sh=shedded;
    if(under(a)){if(k%4===1)put(a,.95,.35,b=>{bench(B,F,a,b,top,go&&style!=='bloor');waits.push([a,b+1])},YD);
      if(k%8===3)put(a,.75,.3,b=>bins(B,F,a,b,top),YD);if(k%10===5)put(a,.45,.35,b=>ticket(B,F,a,b,top,go),YD);
      if((k%8===6||k%8===2)&&!cfg.pickering){
        // Appleby's island signs otherwise line up with alternate uprights.
        let u=style==='appleby'&&bays.some(([x])=>Math.abs(x-a)<1.1)?a+1.75:a
        // The regular board spacing can put a display inside a stair
        // head or lift on a short UP platform. Stay under the roof, away
        // from the bay cross beams, shaft and both ends of the stairs.
        if(hi&&k%8===2){
          const clear=x=>bays.some(([p])=>Math.abs(x-p)<=3.1)
            &&bays.every(([p])=>Math.abs(x-p)>=1.25)
            &&stairs.every(([p])=>Math.abs(x-p)>=5.25)
            &&lifts.every(([p])=>Math.abs(x-p)>=2.65)
          for(const offset of [0,4,-4,8,-8,12,-12]){
            if(clear(a+offset)){u=a+offset;break}
          }
        }
        // Suspend signs beside the glazed rooms, off the post line
        // and clear of the stair and lift heads. Leave narrow ends open.
        if(style==='brampton'||style==='lisgar'||style==='agmil'||style==='elm'||style==='guelph'){
          const bay=bays.find(([x])=>Math.abs(x-a)<4.1)
          if(bay){
            const [x,c,w]=bay,b=c+(style==='elm'?-1.32:1.28)
            const v=x+(a>x?2:-2)
            if(w>=3.38&&pf.fits(v,b,1.04,.13,.42)&&stairs.every(([p])=>Math.abs(p-v)>5.25)&&lifts.every(([p])=>Math.abs(p-v)>2.65))
              (k%8===6?nameSign:board)(B,F,v,b,top,k%8===6?3:2.75)
          }
        }else{
          const s=pf.span(u)
          if(s)(k%8===6?nameSign:board)(B,F,u,(s[0]+s[1])/2,top,k%8===6?3:2.75)
        }
      }}
    else if(sh){if(k%7===2)put(a,.95,.4,b=>{bench(B,F,a,b,top,go&&style!=='bloor');waits.push([a,b+1])});if(k%7===5)put(a,.75,.3,b=>bins(B,F,a,b,top));
      if(k%9===4)put(a,1.35,.1,b=>nameBoard(B,F,a,b,top));if(k%12===7)put(a,.8,.15,b=>{F.box(B.m,a,b,top+1.5,.1,3,.1,STEEL);board(B,F,a,b,top,2.7)})}
    else{if(k%6===0)put(a,.3,.3,b=>{const s=pf.span(a);poles.push([a,b,s[1]-s[0]-.2,B.pools.c.length]);lampPole(B,F,a,b,top,s[1]-s[0],style==='credit'||cfg.mimico||cfg.blackPoles)
        if(cfg.mimico){
          const plate=(s,i)=>F.cross(B.signs,a+s*.09,b,top+2.92,.36,.48,[320+i*48,224,48,64],-s)
          for(const s of [-1,1])plate(s,pf.i===13?0:2)
        }
      },[0,.5,-.5],.3);
      if(!cfg.shelterAt&&k%11===4&&(!cfg.pickering||a>fx(.48)))stationShelter(a);
      if(k%8===2)put(a,1.35,.1,b=>nameBoard(B,F,a,b,top),[0,.6,-.6]);if(k%7===5)put(a,.95,.35,b=>bench(B,F,a,b,top,go&&style!=='bloor'),YD);if(k%13===6)put(a,.75,.3,b=>bins(B,F,a,b,top),YD);
      if(k%14===9)put(a,.45,.35,b=>ticket(B,F,a,b,top,go),YD)}
    if(k%9===7)put(a,.15,.15,b=>reader(B,F,a,b,top),cfg.readerOffsets??[1,-1,0])}
  pf.wetPoles=[]
  for(const [a,b,w,i] of poles){
    let l=Math.min(7,a-a0),r=Math.min(7,a1-a)
    for(const [u,v,h,k] of dry){
      if(Math.abs(b-v)>k+w*.465)continue
      if(u+h<a)l=Math.min(l,a-u-h)
      else if(u-h>a)r=Math.min(r,u-a-h)
      else l=r=0
    }
    // Pool material doesn't use vertex colour. Store two limits on
    // its four existing vertices. UV.x increases along the platform.
    for(let j=i;j<i+12;j+=3){B.pools.c[j]=l/7;B.pools.c[j+1]=r/7}
    pf.wetPoles.push([a,b,l,r,w])
  }
  // people: clusters by the doors at the edges, and by shelters, benches and stairs
  const want=Math.min(shedded?36:60,Math.round(len/(shedded?11:hi?5:8)));let got=0;
  // Use the actual bay width and lateral position, including gaps between roofs.
  pf.covered=(a,b,x,z)=>underShed(x+pf.ox,z+pf.oz)||bays.some(([u,v,w,half=4])=>half>0&&Math.abs(a-u)<=half&&Math.abs(b-v)<=w/2)
  const stand=(a,b,yaw)=>{if(got>=want||shedded&&!pf.colFree(a,.3)||!pf.free(a,b,.25,.25,.6))return;pf.claim(a,b,.25,.25);const p=F.W(a,b);people.push([p[0],top+(pf.rise?pf.rise(...p):(p[0]-pf.cx)*pf.gr[0]-(p[1]-pf.cz)*pf.gr[1]),p[1],yaw,pf.covered(a,b,p[0],p[1])]);got++};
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
      const dx=q[0]-x,dz=q[2]-z,d2=dx*dx+dz*dz
      if(d2<r*r)return true
      if(d2>2.4)continue
      // A roller case extends beyond the coat on the rider's right.
      // Reserve its footprint without consuming the crowd's random stream.
      const a=people[n][3],b=q[3],c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
      const px=.45*c+.08*s,pz=.08*c-.45*s,qx=.45*u+.08*v,qz=.08*u-.45*v
      if((dx+qx-px)**2+(dz+qz-pz)**2<.59**2||
         (dx-px)**2+(dz-pz)**2<.73**2||(dx+qx)**2+(dz+qz)**2<.73**2)return true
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
        p[0]=x;p[2]=z;p[1]=top+(pf.covered?0:.03)+(pf.rise?pf.rise(x,z):(x-cx)*gr[0]-(z-cz)*gr[1])
        p[4]=pf.covered?.(u,v,x,z)??true
        break search
      }
    }
  }
}
function nameSign(B,F,a,b,top,y){for(const s of[-1,1])F.sign(B.signs,a,b+s*.11,top+y,1.9,.36,UV.name,s);F.box(B.d,a,b,top+y,1.96,.4,.19,DARK)}
/** shift the vertices added since `from` to follow the platform's grade */
// A deck triangle can span several roof bays. Use constant open intervals
// instead of interpolating wet/dry vertex colours through a covered area.
// A float holds 24 exact bits. Four of them cover 384 m at 4 m per bin.
// Any partial cover makes the entire bin dry, including a shelter margin.
function openDeck(pf,enabled){
  const bits=[0,0,0,0]
  if(!enabled||!pf.wetPoles?.length||!pf.dryBays)return bits
  for(let i=0;i<96&&pf.a0+4*i<pf.a1;i++){
    const a=pf.a0+4*i+2
    if(!pf.dryBays.some(([x,,h])=>Math.abs(x-a)<=h+2.5))bits[Math.floor(i/24)]|=1<<(i%24)
  }
  return bits
}
function tilt(B,from,pf){const{gr,cx,cz}=pf;for(const k in B){const p=B[k].p;for(let i=from[k];i<p.length;i+=3)p[i+1]+=pf.rise?pf.rise(p[i],p[i+2]):(p[i]-cx)*gr[0]-(p[i+2]-cz)*gr[1]}}
// The map already carries these platform groups, but the trains on the
// visiting line pass without stopping. Match only their nearby deck centres
// (east/north metres). Leave distant stations and yard platforms alone.
const passing={
  mil:[[-5664,1527,'Bloor','kit',401]],
  up:[[-14636,6879,'Etobicoke North','kit',402]],
  sto:[[6577,4672,'Danforth','lse',403],[10156,8042,'Scarborough','lse',404]]
};
export function buildStations(scene,R,probe){const serviceRandom=rnd(11),go=R.line.train==='go',line=R.line.id;signMats.length=extras.length=0;
  const by=new Map(),cells=[];/* platforms of no station of this line: one group per kilometre square, so that each is dropped when it is far */R.platforms.forEach((p,i)=>{let k=p[0];if(k<=0){let x=0,y=0;const n=p[4].length/2;for(let j=0;j<n*2;j+=2){x+=p[4][j]/100/n;y+=p[4][j+1]/100/n}if(Math.abs(x)<900)k=0;else{const c=Math.floor(x/1000)+','+Math.floor(y/1000);if(!cells.includes(c))cells.push(c);k=-1-cells.indexOf(c)}}(by.get(k)??by.set(k,[]).get(k)).push([p,i])});
  const own=outlines(R.platforms),mid=list=>{let x=0,z=0,c=0;for(const[p]of list)for(let j=0;j<p[4].length;j+=2){x+=p[4][j]/100;z-=p[4][j+1]/100;c++}return[x/c,z/c]},mids=[...by.values()].map(mid);
  for(const[k,list]of by){const[ox,oz]=mid(list);
    // Furnish the existing decks in place. Give each passing station its
    // own random stream to keep every served platform and passenger stable.
    const host=k<0&&passing[line]?.find(([x,y,n])=>Math.hypot(x-ox,y+oz)<60&&!R.line.stations.includes(n));
    const active=k>=0||!!host,owner=host?host[3]:line,r=host?rnd(host[4]):serviceRandom;
    const name=k<0?(host?host[2]:''):R.line.stations[k],S=site(owner,name),B=builders(),people=[],groups=[],high=name.startsWith('Pearson');
    B.glass=medianGlass(name)??B.glass;
    const pfs=list.map(([p,i])=>Object.assign(platform(p,ox,oz,S?.out,own[i]),{i,gone:!own[i]}));
    const shared=['Bloor','Mount Dennis','Weston'].includes(name)&&pfs.some(p=>p.hi&&!p.gone)&&pfs.some(p=>!p.hi&&!p.gone);
    for(const pf of pfs){
      // Choose signage by the platform being furnished, including on a Milton pass.
      if(shared)B.signs.panel=pf.hi?2:1;
      const closed=pf.rec[7]==='kennedy-west';
      const east=pf.rec[7]==='agincourt-east',works=pf.rec[7]==='works';
      if((east||works)&&!B.divider)B.divider=new MB();
      const from={};for(const n in B)from[n]=B[n].p.length;const cfg=S?S.pf(pf):{};
      const walkers=!!host||go&&k>0||(!!S&&!pf.hi&&line==='up');
      // one that another platform has all of is furnished into a bin: the shared random run, and so everyone else, stays put
      if(pf.gone){if(active&&!works)furnish(builders(),pf,cfg,walkers,[],r);continue}
      const link=owner==='mil'&&S?reserveMilton(name,pf,cfg,Frame):null;
      let outline=R.platformEdges?.[pf.i];
      // The mapped back edge at Rouge Hill runs under the arched pavilion.
      // Extend the slab and rear fence around both door landings, retaining
      // the untouched track face and all original train and stop references.
      if(line==='lse'&&name==='Rouge Hill'&&outline?.[9]?.[0]===20164640&&outline[14]?.[0]===20186570){
        const corner=(s,t)=>[Math.round(20166500+568*s+823*t),Math.round(14978600+823*s-568*t),7];
        outline=[...outline.slice(0,9),corner(-4,-1.31),corner(-4,2.25),corner(34,2.25),corner(34,1.36),...outline.slice(14)]
      }
      const draw=deckOutline(pf,outline,own[pf.i].cuts);
      const profile=deckGrade(name,pf,line),first=profile&&[B.deck.i.length,B.m.i.length];
      if(profile)draw.depth=profile.depth;
      deck(B,draw,k===0?[]:pf.rec[6]??[],high,probe,name);
      if(profile){
        pf.rise=profile.height
        if(profile.knots){bendDeck(B.deck,first[0],profile);bendDeck(B.m,first[1],profile.skirt??profile)}
        if(profile.road||profile.skirt){
          const p=B.m.p
          for(let j=from.m;j<p.length;j+=3)if(p[j+1]<pf.top-.62){
            const x=p[j],z=p[j+2]
            const fraction=(pf.top-.62-p[j+1])/(profile.depth-.62)
            const lift=profile.skirt?profile.skirt.lift(profile.along(x,z)):(x-pf.cx)*pf.gr[0]-(z-pf.cz)*pf.gr[1]-pf.rise(x,z)
            p[j+1]+=fraction*lift
          }
        }
      }
      // Existing deck triangles include the tactile edge and all profile
      // splits. Give every open platform a continuous lamp phase, aligned
      // with the 24 m pole spacing. The existing lamp and canopy decals
      // remain the local hotspots. Closed works get no added illumination.
      for(let j=from.deck;j<B.deck.p.length;j+=3){
        const a=pf.F.ax*B.deck.p[j]+pf.F.az*B.deck.p[j+2]
        B.deck.u.push((a-pf.a0-6)/24,works||closed||east?0:1)
      }
      // A mesh-only test can compare the placement of all fixtures before and after.
      const start=people.length;probe?.start(B,people);
      if(cfg.hall&&!works)hall(B,pf,people,r);else if(active&&!works)furnish(east?{...B,signs:new MB()}:B,pf,cfg,walkers,closed||cfg.inactive?[]:people,line==='rh'&&k===0&&pf.rec[0]<0?rnd(31+pf.i):r);

      const spans=openDeck(pf,active&&k!==0&&!high&&!cfg.hall&&!closed&&!works&&!east)
      for(let j=from.deck;j<B.deck.p.length;j+=3)B.deck.a.push(...spans)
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
      // Keep heights above the deck from before the tilt, which moves the
      // ends of a long canopy by metres. Used once, when the mesh is built.
      for(const m of [B.m,B.d])for(const range of m.bayRanges??[]){
        const [a,b,top]=range
        if(range.height)continue
        const h=range.height=new Float32Array((b-a)/3)
        for(let j=a;j<b;j+=3)h[(j-a)/3]=m.p[j+1]-top
      }
      tilt(B,from,pf)
      // Replace the trial rail and station roof datums with the bake's verified values.
      if(link)exterior(B,()=>link.draw(B,name==='Cooksville'?55.46:71.97,76.35))}
    if(shared)B.signs.panel=1; // shared street entrance
    if(active)exterior(B,()=>landmarksOf(owner,name,B,{ox,oz,pfs:pfs.filter(p=>!p.gone),z0:list[0][0][3]}));
    clearEntrances(B.m,groups,people);
    exterior(B,()=>{for(const h of housesOf(ox,oz,mids))house(B,h,ox,oz,h.stop===name)});
    median(B.glass,name,ox,oz);
    if(!probe)emit(scene,B,ox,oz,name,go||!!host,people,host?host[4]:31+k,host?undefined:R.line.stations.at(-1))}
  stationNight(dark)}
export function roofAttributes(m){
  const bounce=new Uint8Array(m.p.length/3)
  const cross=new Int8Array(bounce.length*2)
  for(const [a,b] of m.hutLids??[])for(let j=a;j<b;j+=3)if(m.n[j+1]<-.55)bounce[j/3]=255
  for(const range of m.bayRanges??[]){
    const [a,b,,F,c,w,axis,style]=range
    for(let j=a;j<b;j+=3){
    const h=range.height[(j-a)/3]
    // Negative codes carry the along-track distance on Pickering's
    // sloping roof faces. The positive range belongs to timber.
    // Keep fascia ribs off the smooth piers sharing the same top edge.
    if(style==='unionville'&&m.c[j]<.14&&h>3.56&&Math.abs(m.n[j+1])<.1){
      const u=(m.p[j]-F.ox)*F.ax+(m.p[j+2]-F.oz)*F.az
      cross[j/3*2+1]=-64-Math.round((u-axis)*8)
    }
    if(style==='pickering'&&h>3.4&&m.n[j+1]>.8&&m.n[j+1]<.98||style==='street'&&h>=3.11&&m.n[j+1]>-.01){
      const u=(m.p[j]-F.ox)*F.ax+(m.p[j+2]-F.oz)*F.az
      cross[j/3*2+1]=-64-Math.round((u-axis)*2.5)
    }
    if(h>2.75&&m.n[j+1]<-.55){
      bounce[j/3]=255
      // Signed distance from the bay axis. Interpolate through the centre
      // even on flat soffits that are a single quad.
      const v=(m.p[j+2]-F.oz)*F.ax-(m.p[j]-F.ox)*F.az
      // The second signed byte holds the slat coordinate on wood only.
      // Zero skips the pattern. An eight-metre bay spans 96 or 32 boards.
      if(style==='burlington'&&m.c[j]>.04&&m.c[j]<.05)cross[j/3*2+1]=1+Math.round(Math.max(0,Math.min(1,(v-c)/w+.5))*63)
      if((style==='elm'||style==='mdUp')&&m.c[j]>1.45*m.c[j+1]){
        const along=(m.p[j]-F.ox)*F.ax+(m.p[j+2]-F.oz)*F.az
        cross[j/3*2+1]=1+Math.round(Math.max(0,Math.min(1,(along-axis+4)/8))*(style==='elm'?126:42))
      }
      cross[j/3*2]=Math.round(127*Math.max(-1,Math.min(1,(v-c)*2/w)))
    }
  }
  }
  // Non-soffit surfaces with positive UVs carry the masonry grid.
  for(let i=0;i<(m.blockUV?.length??0);i+=3){
    const j=m.blockUV[i]*2
    cross[j]=m.blockUV[i+1]
    cross[j+1]=m.blockUV[i+2]
  }
  return {bounce,cross}
}
function stationStructure(m,cells){
  const geo=m.geo(),{bounce,cross}=roofAttributes(m)
  const reach=lampReach(m,cells)
  for(const [first,end] of m.covered??[])reach.fill(255,first,end)
  geo.setAttribute('lampReach',new THREE.BufferAttribute(reach,1,true))
  const parking=new Uint8Array(bounce.length)
  for(const [first,end] of m.parking??[])parking.fill(255,first,end)
  geo.setAttribute('parking',new THREE.BufferAttribute(parking,1,true))
  geo.setAttribute('roofSide',new THREE.BufferAttribute(cross,2,true))
  geo.setAttribute('soffit',new THREE.BufferAttribute(bounce,1,true))
  return geo
}
const greenWire=screened(pickeringGlass.clone(),pickeringGlass)
greenWire.color.setHex(0x5b7e76)
greenWire.opacity=.54
const whitbyGlass=pickeringGlass.clone()
whitbyGlass.color.setHex(0x375548)
whitbyGlass.opacity=.53
whitbyGlass.onBeforeCompile=pickeringGlass.onBeforeCompile
whitbyGlass.customProgramCacheKey=pickeringGlass.customProgramCacheKey
const wireGlass=screened(glassMat.clone(),glassMat);
const exhibitionGlass=screened(glassMat.clone(),glassMat)
exhibitionGlass.color.setHex(0x788a89)
exhibitionGlass.opacity=.44
function emit(scene,B,ox,oz,name,go,people,seed,terminal){const cells=lampCells(B),g=new THREE.Group();g.position.set(ox,0,oz);const add=(mb,mat,o={})=>{if(mb.empty)return null;const q=new THREE.Mesh(mat===structMat?stationStructure(mb,cells):mb.geo(),mat);Object.assign(q,o);g.add(q);return q};
  if(B.divider)add(B.divider,fenceMat);
  if(name==='Kipling')scene.userData.kiplingQuality=kiplingHall(B,g,ox,oz,U.rich.value)
  registerRainPoles(scene,B.pools,ox,oz)
  B.deck.k=1;add(B.deck,deckMat,{receiveShadow:true});add(B.m,structMat,{castShadow:true,receiveShadow:true});add(B.glass,name==='Pickering'||name==='Port Credit'||name==='Streetsville'?pickeringGlass:name==='Whitby'?whitbyGlass:name==='Unionville'||name==='Kennedy'?greenWire:['Exhibition','Oriole','Centennial'].includes(name)?exhibitionGlass:B.glass.u.length?wireGlass:glassMat);add(B.lamps,lampMat);add(B.pools,poolMat,{renderOrder:2});
  if(!B.signs.empty){const map=signAtlas(name,go,terminal,!!B.signs.panel),m=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:0x444444});signMats.push(m);add(B.signs,m)}
  // small things and people are only drawn from near by
  const near=(o,c,d)=>{const lod=new THREE.LOD();lod.position.copy(c);o.position.copy(c).negate();lod.addLevel(o,0);lod.addLevel(new THREE.Object3D(),d);g.add(lod);return lod};
  const basic=B.d.i.length,detail=B.d.roofDetail
  if(detail)for(const i of detail)B.d.i.push(i)
  if(!B.d.empty){
    const q=new THREE.Mesh(stationStructure(B.d,cells),structMat)
    if(detail?.length){
      const count=q.geometry.index.count
      q.onBeforeRender=function canopyQuality(){q.geometry.drawRange.count=U.rich.value?count:basic}
    }
    q.receiveShadow=true;q.geometry.computeBoundingSphere();const S=q.geometry.boundingSphere;near(q,S.center.clone(),260+S.radius);if(name==='Union'||name==='Union Station')unionDetail(q)}
  if(people.length){const h=new THREE.Group(),c=new THREE.Vector3();for(const p of people)c.x+=p[0]/people.length,c.y+=p[1]/people.length,c.z+=p[2]/people.length;let R=0;for(const p of people)R=Math.max(R,Math.hypot(p[0]-c.x,p[2]-c.z));extras.push(...crowd(h,people,seed));const lod=near(h,c,280+R)
    if(name==='Union'||name==='Union Station')unionCrowd(lod,h)}
  // and the whole station not at all from a long way off, as the buildings round it are
  const all=new THREE.LOD();all.position.set(ox,0,oz);g.position.set(0,0,0);let R=0;for(const o of g.children){const s=o.geometry?.boundingSphere??(o.geometry&&(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));if(s)R=Math.max(R,Math.hypot(s.center.x,s.center.z)+s.radius)}
  all.addLevel(g,0);all.addLevel(new THREE.Object3D(),1400+R);scene.add(all)}
// Each landmark uses opaque double-sided Lambert paint, including the
// stadium pieces that share the tower materials. Store their linear colours
// and transformed normals as floats. Keep the two culling volumes separate.
function batchLandmark(group){
  const p=[],n=[],c=[],indices=[],v=new THREE.Vector3(),normal=new THREE.Matrix3();
  for(const part of group.children){
    part.updateMatrix();normal.getNormalMatrix(part.matrix);
    const {attributes:a,index}=part.geometry,base=p.length/3,tint=part.material.color;
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(part.matrix).toArray(p,p.length);
      v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).toArray(n,n.length);
      if(a.color)v.fromBufferAttribute(a.color,i).toArray(c,c.length);
      else tint.toArray(c,c.length);
    }
    for(let i=0;i<index.count;i++)indices.push(base+index.getX(i));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(indices);
  group.clear().add(new THREE.Mesh(g,vcMat2));
}
export function landmarks(scene,R){ // CN Tower and stadium dome, plus Union's train shed
  const[x,n,y]=R.cn,g=new THREE.Group();g.position.set(x,y,-n);const con=new THREE.MeshLambertMaterial({color:0xb9b6ae}),dk=new THREE.MeshLambertMaterial({color:0x4c545c}),wh=new THREE.MeshLambertMaterial({color:0xe4e6e8});
  const lathe=(p,m,s=28)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),s),m);o.material.side=THREE.DoubleSide;g.add(o);return o};
  lathe([[7.5,0],[6.6,120],[5.6,330],[5.2,446]],con,6);const leg=new MB();for(let k=0;k<3;k++){const a=k*2.094,c=Math.cos(a),s=Math.sin(a);let p=null;for(let i=0;i<=16;i++){const h=i/16*335,r=5+27*Math.pow(1-i/16,1.75),w=3.4-1.2*i/16;const q=[r,h,w];if(p){const P=(r,h,w)=>[r*c-w*s,h,r*s+w*c];const C=[.70,.69,.66];leg.quad(P(p[0],p[1],p[2]),P(q[0],q[1],q[2]),P(q[0],q[1],-q[2]),P(p[0],p[1],-p[2]),C);leg.quad(P(0,p[1],p[2]),P(0,q[1],q[2]),P(q[0],q[1],q[2]),P(p[0],p[1],p[2]),C);leg.quad(P(p[0],p[1],-p[2]),P(q[0],q[1],-q[2]),P(0,q[1],-q[2]),P(0,p[1],-p[2]),C)}p=q}}g.add(new THREE.Mesh(leg.geo(),vcMat2));
  lathe([[6,330],[13,336],[20,340],[21.5,343],[20,346]],wh);lathe([[20,346],[20,352],[18.5,352],[18.5,357],[16,357],[16,361]],dk);lathe([[16,361],[14,364],[6,368]],con);lathe([[5.2,440],[8.5,446],[8.5,451],[4,456]],wh);lathe([[2.6,456],[2.2,490],[1.2,520],[.5,553]],wh,8);
  batchLandmark(g);
  const led=new THREE.Mesh(new THREE.CylinderGeometry(20.4,21.6,2.4,28,1,true),new THREE.MeshBasicMaterial({color:0xff3b30}));led.position.y=343;led.visible=false;g.add(led);scene.add(g);
  const[dx,dn,dy]=R.dome,d=new THREE.Group();d.position.set(dx,dy,-dn);const wall=new THREE.Mesh(new THREE.CylinderGeometry(98,100,34,40,1,true),con);wall.position.y=17;d.add(wall);const cap=new THREE.Mesh(new THREE.SphereGeometry(118,40,12,0,6.284,0,.98),wh);cap.scale.y=.92;cap.position.y=34-118*.92*Math.cos(.98);d.add(cap);for(let i=-1;i<2;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(112-Math.abs(i)*9,.7,5,40,2.3),dk);t.scale.y=.92;t.rotation.z=.42;t.rotation.order='YXZ';t.position.set(0,cap.position.y+4,i*36);d.add(t)}batchLandmark(d);scene.add(d);
  return{led}}
