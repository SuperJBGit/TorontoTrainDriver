import {isDonViaduct,viaductFrame,donSurface,luminousVeil,donWalkEnds} from './viaduct_frame.js'
import {freeway,laneWidth} from './freeway.js'
// roads over the railway: deck, girders, parapets and fences, abutments with wingwalls, piers. One truss: Bathurst Street
import{rnd}from'./util.js';import{CON,CON2,OLD,DARK,STEEL,GALV,shade,hash,panel,two,beam,column,clamp}from'./bridge_kit.js';import{point,TS}from'./corridor_tile.js';
// plate-girder paints and concrete tones (my picks; the real colours were not surveyed)
const PAINT=[[.20,.29,.25],[.29,.33,.36],[.31,.20,.15],[.24,.28,.28],[.36,.37,.35]],TONE=[CON,CON2,OLD,[.58,.55,.49]];
const outlying=p=>(p.x-TS/2)**2+(p.z+TS/2)**2>370**2
const TRUSS=[-1633,460];   // Sir Isaac Brock bridge, the Bathurst Street through truss (world x,z)
export function deckList(all){const out=[];for(const[d,ox,oz,own]of all)for(const[w0,q,fl]of d.d){const P=[],c=[0];for(let i=0;i<q.length;i+=3){P.push(point(q,i,10,ox,oz));const n=P.length-1;if(n)c.push(c[n-1]+Math.hypot(P[n][0]-P[n-1][0],P[n][2]-P[n-1][2]))}out.push({w:w0/20+.8,P,c,len:c.at(-1),fl,own})}return out}
function at(k,u){const{P,c}=k;let i=1;while(i<P.length-1&&c[i]<u)i++;const a=P[i-1],b=P[i],l=c[i]-c[i-1]||1,t=(u-c[i-1])/l;return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,z:a[2]+(b[2]-a[2])*t,dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l}}
/** another deck carries on from this end */
function joined(k,p,all){for(const o of all)if(o!==k)for(let i=0;i<o.P.length;i++){const q=o.P[i];if(Math.abs(q[0]-p[0])<2.5&&Math.abs(q[2]-p[2])<2.5&&Math.abs(q[1]-p[1])<1.5)return true}return false}
// Index the deck centrelines once per tile, including neighbours. Clip paint
// in road coordinates so a ramp opening can't cut a road on another level.
const paintIndex=new WeakMap();
function nearPaint(k,all){
  let grid=paintIndex.get(all);
  if(!grid){
    grid=new Map();paintIndex.set(all,grid);
    // At equal widths, prefer the arm that continues straight across the fork.
    const ends=[];
    for(const o of all)if(o.len>.1){
      for(const end of [0,1]){
        const p=o.P[end?o.P.length-1:0],v=at(o,end?o.len:0),sign=end?-1:1;
        ends.push({o,p,x:v.dx*sign,z:v.dz*sign,end});
      }
    }
    for(const a of ends){
      let alignment=0;
      for(const b of ends)if(a.o!==b.o&&Math.abs(a.p[0]-b.p[0])<.5&&Math.abs(a.p[2]-b.p[2])<.5&&Math.abs(a.p[1]-b.p[1])<1.6)
        alignment=Math.max(alignment,-a.x*b.x-a.z*b.z);
      (a.o.straight??=[0,0])[a.end]=alignment;
    }
    for(const o of all)for(let i=1;i<o.P.length;i++){
      const a=o.P[i-1],b=o.P[i],len=o.c[i]-o.c[i-1];
      if(len<.01)continue;
      const r=o.w+.15,f={o,a,len,start:i===1?0:-.45,end:i===o.P.length-1?len:len+.45,x:(b[0]-a[0])/len,z:(b[2]-a[2])/len,grade:(b[1]-a[1])/len};
      const x0=Math.floor((Math.min(a[0],b[0])-r)/32),x1=Math.floor((Math.max(a[0],b[0])+r)/32);
      const z0=Math.floor((Math.min(a[2],b[2])-r)/32),z1=Math.floor((Math.max(a[2],b[2])+r)/32);
      for(let j=x0;j<=x1;j++)for(let h=z0;h<=z1;h++){
        const id=j*65536+h;
        let list=grid.get(id);if(!list)grid.set(id,list=[]);
        list.push(f);
      }
    }
  }
  return (a,b,centre)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1],L=Math.hypot(dx,dz);
    const x0=Math.floor(Math.min(a[0],b[0])/32),x1=Math.floor(Math.max(a[0],b[0])/32);
    const z0=Math.floor(Math.min(a[2],b[2])/32),z1=Math.floor(Math.max(a[2],b[2])/32);
    let blocks;
    for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
      const list=grid.get(i*65536+j);if(!list)continue;
      for(const f of list){
        const {o,x,z}=f;if(o===k)continue;
        const along=dx*x+dz*z;
        // Keep the through divider at a fork. Stop both at a crossroad.
        if(centre&&Math.abs(along)>.65*L){
          if(k.w>o.w)continue;
          if(k.w===o.w){
            const score=d=>{
              const u=d.P[0],v=d.P.at(-1);
              return d.straight?.[(a[0]-u[0])**2+(a[2]-u[2])**2<(a[0]-v[0])**2+(a[2]-v[2])**2?0:1]||0;
            };
            const diff=score(k)-score(o);
            if(diff>.001||Math.abs(diff)<=.001&&k.len>o.len)continue;
          }
        }
        const X=a[0]-f.a[0],Z=a[2]-f.a[2],u=X*x+Z*z;
        let lo=0,hi=1;
        const clip=(p,v,min,max)=>{
          if(Math.abs(v)<1e-8)return min<=p&&p<=max;
          const t=(min-p)/v,s=(max-p)/v;
          lo=Math.max(lo,Math.min(t,s));hi=Math.min(hi,Math.max(t,s));
          return hi>lo;
        };
        const r=o.w-.65;
        if(!clip(u,along,f.start,f.end)||!clip(Z*x-X*z,dz*x-dx*z,-r,r))continue;
        if(!clip(a[1]-f.a[1]-u*f.grade,dy-along*f.grade,-1.6,1.6))continue;
        (blocks??=[]).push([lo,hi]);
      }
    }
    return blocks;
  };
}
// Project nearby road segments onto the pier axes. Clip to the footprint
// expanded by the road half-width (including the shoulder allowance).
function blocksLanes(f,roads){
  const {p,tx,tz,half}=f;
  for(let i=0;i<roads.length;i++){
    const r=roads[i],w=r[4],reach=half+w+1;
    if(Math.min(r[0],r[2])>p.x+reach||Math.max(r[0],r[2])<p.x-reach||
       Math.min(r[1],r[3])>p.z+reach||Math.max(r[1],r[3])<p.z-reach)continue;
    const x=r[0]-p.x,z=r[1]-p.z,dx=r[2]-r[0],dz=r[3]-r[1];
    let lo=0,hi=1;
    for(let a=0;a<2;a++){
      const b=a?x*tz-z*tx:x*tx+z*tz,v=a?dx*tz-dz*tx:dx*tx+dz*tz,h=w+(a?.56:half);
      if(Math.abs(v)<1e-8){if(Math.abs(b)>h){lo=2;break}continue}
      const u=(-h-b)/v,t=(h-b)/v;
      lo=Math.max(lo,Math.min(u,t));hi=Math.min(hi,Math.max(u,t));
      if(lo>hi)break;
    }
    if(lo<=hi)return true;
  }
  return false;
}
export function* roadDeck(k,all,T,G,O,origin,approach,streets=[]){
  const{w,P,len,fl}=k,{S,D,F}=O;if(len<.5)return;
  const mid=at(k,len/2),wx=mid.x+origin[0],wz=mid.z+origin[1],R=rnd(hash(wx/110,wz/110));
  const truss=len>50&&Math.hypot(wx-TRUSS[0],wz-TRUSS[1])<45;
  // tracks under it, and the depth the girders may hang
  let hmin=99,low=1e9,under=false,high=0;const N=Math.max(1,Math.ceil(len/4));
  for(let i=0;i<=N;i++){const p=at(k,len*i/N),g=G(p.x,p.z);low=Math.min(low,g);high=Math.max(high,p.y-g);T.near(p.x,p.z,w+2.5,(s,d,y)=>{if(y<p.y-2){under=true;hmin=Math.min(hmin,p.y-y);low=Math.min(low,y-.7)}})}
  const depth=clamp(hmin-5.68,.22,1.5),slab=Math.min(.3,depth),steel=truss||R()<.5,paint=truss?[.09,.12,.11]:PAINT[R()*PAINT.length|0],tone=TONE[R()*TONE.length|0],wallPier=R()<.35;
  const pt=(p,l,y)=>[p.x-p.dz*l,p.y+y,p.z+p.dx*l];
  // The deck is local to its owner. Restore east/north decimetres.
  const end=P.at(-1),east=p=>Math.round(10*(p[0]+origin[0])),north=p=>Math.round(-10*(p[2]+origin[1]));
  const lanes=freeway(east(P[0]),north(P[0]),east(end),north(end));
  const mask=nearPaint(k,all);
  const road=(a,b,wa,wb,direction=1,centreWidth=Math.min(wa,wb))=>{
    // Some elevated carriageways extend over a kilometre beyond their
    // owner. Keep outlying stripes in the non-shadow wall mesh so a
    // nearby driver still sees them after the 520 m detail cut in bridges.js.
    const markings=lanes&&k.own&&(outlying(a)||outlying(b))?(O.W??D):D
    // Only two non-junction approaches have a varying shoulder or
    // crossfall. Interpolate the actual eleven-point pavement section.
    const paintPt=(v,l,h)=>{
      if(!v.join)return pt(v,l,h);
      // A narrower shoulder at Millwood must not bend the centreline.
      const lo=v.paintLeft??-v.w,offset=l<0?l*(-lo)/v.w:l;
      const t=clamp((offset-lo)*10/(v.w-lo),0,10),i=Math.min(9,Math.floor(t)),f=t-i;
      return v.join[i].map((x,j)=>x+(v.join[i+1][j]-x)*f+(j===1?h:0));
    };
    const strip=(u,v,r,col,h,dashed=false)=>{
      const p=paintPt(a,u-r,h),q=paintPt(a,u+r,h),s=paintPt(b,v+r,h),t=paintPt(b,v-r,h);
      const blocks=mask(pt(a,u,0),pt(b,v,0),lanes?dashed:col===yellow);
      if(!blocks&&!dashed){markings.quad(p,q,s,t,col);return}
      const lerp=(A,B,f)=>A.map((x,i)=>x+(B[i]-x)*f);
      const paint=(l,h)=>markings.quad(lerp(p,t,l),lerp(q,s,l),lerp(q,s,h),lerp(p,t,h),col);
      // Keep the 3 m dash and 7 m gap continuous through the small
      // approach panels, including the end built in reverse order.
      const draw=(l,h)=>{
        if(h<=l)return;
        if(!dashed){if((h-l)*Math.hypot(t[0]-p[0],t[2]-p[2])>1.15)paint(l,h);return}
        const start=a.u??(direction>0?len+a.d:-a.d),span=(b.u??b.d)-(a.u??a.d);
        if(span<.001)return;
        const low=direction>0?start+l*span:start-h*span,high=direction>0?start+h*span:start-l*span;
        for(let at=Math.floor(low/10)*10;at<high;at+=10){
          const x=Math.max(low,at),y=Math.min(high,at+3);
          if(y-x>.01)paint(direction>0?(x-start)/span:(start-y)/span,direction>0?(y-start)/span:(start-x)/span);
        }
      };
      let left=0;
      for(const [lo,hi] of (blocks||[]).sort((a,b)=>a[0]-b[0])){draw(left,lo);left=Math.max(left,hi)}
      draw(left,1);
    };
    if(Math.min(wa,wb)<3.7)return;
    const white=[.69,.68,.60],yellow=[.88,.54,.065];
    if(lanes){
      // In local x/z coordinates the positive edge is on the right.
      const n=Math.abs(lanes),da=laneWidth(wa*2,n),db=laneWidth(wb*2,n);
      for(let i=1;i<n;i++)strip((i-n/2)*da,(i-n/2)*db,.09,white,.025,true);
      for(const s of [-1,1])strip(s*(wa-.52),s*(wb-.52),.075,s*lanes*direction<0?yellow:white,.025);
      return;
    }
    if(centreWidth>=6.5)for(const l of [-.14,.14])strip(l,l,.075,yellow,.025);
    else strip(0,0,.095,yellow,.025);
    for(const sign of [-1,1])strip(sign*(wa-.52),sign*(wb-.52),.075,white,.025);
  };
  // the deck in pieces of at most 7 m
  const us=[0],turn=i=>{const a=P[i-1],b=P[i],c=P[i+1];return Math.abs(Math.atan2((b[0]-a[0])*(c[2]-b[2])-(b[2]-a[2])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2])))+Math.abs((c[1]-b[1])/(k.c[i+1]-k.c[i]||1)-(b[1]-a[1])/(k.c[i]-k.c[i-1]||1))};
  let bend=0;for(let i=1;i<P.length;i++){if(i<P.length-1){bend+=turn(i);if(bend<.05&&k.c[i+1]-us.at(-1)<15)continue}bend=0;const a=us.at(-1),b=k.c[i],n=Math.max(1,Math.ceil((b-a)/15));for(let j=1;j<=n;j++)us.push(a+(b-a)*j/n)}
  const pts=us.map((u,i)=>{const p=at(k,u),a=at(k,us[Math.max(0,i-1)]),b=at(k,us[Math.min(us.length-1,i+1)]),l=Math.hypot(b.x-a.x,b.z-a.z)||1;p.dx=(b.x-a.x)/l;p.dz=(b.z-a.z)/l;p.u=u;p.over=under&&T.dist(p.x,p.z,p.y-2,w+6)<w+4;return p});
  // A closed deck has a single transverse joint. Share the tangent at
  // both ends so the pavement and parapets meet across their full width.
  const closed=pts.length>3&&P[0].every((value,i)=>value===P.at(-1)[i]);
  if(closed){
    const a=pts.at(-2),b=pts[1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    if(l>.01)for(const p of [pts[0],pts.at(-1)]){p.dx=dx/l;p.dz=dz/l}
  }
  const ng=Math.max(2,Math.round((2*w-.9)/2.5)+1),gl=[...Array(ng)].map((_,i)=>-w+.45+(2*w-.9)*i/(ng-1)),girders=depth-slab>.25&&high>2.5&&!truss;
  // road nowhere near the railway is only ever seen from far off, so it is drawn plainly there
  const far=pts.map(p=>!p.over&&T.dist(p.x,p.z,1e9,32)>=32);
  // Beams are left out there, so the supports rise to the slab instead.
  const hang=f=>{const i=pts.findIndex(p=>p.u>=f.u);return girders&&(f.far??=far[Math.max(0,i-1)]&&far[Math.max(0,i)])?slab-.16:depth};
  const side=(l,u)=>{const i=Math.min(P.length-2,Math.max(0,k.c.findIndex(c=>c>=u)-1));return fl[l>0?1:0][i]||fl[l>0?1:0][i+1]};
  const don=isDonViaduct(k,origin);
  if(don){
    yield* donSurface(k,O,at);
    yield* luminousVeil(k,O,at,beam);
    yield* viaductFrame(k,O,origin);
  }else{
  const soffit=shade(tone,.66),web=steel?paint:shade(tone,.93);
  for(let i=1;i<pts.length;i++){if(i%12===0)yield;const a=pts[i-1],b=pts[i],um=(a.u+b.u)/2,plain=far[i-1]&&far[i];
    S.quad(pt(a,-w,0),pt(a,w,0),pt(b,w,0),pt(b,-w,0),[.093,.093,.10]);road(a,b,w-.8,w-.8);S.quad(pt(a,-w,-slab),pt(b,-w,-slab),pt(b,w,-slab),pt(a,w,-slab),soffit);
    // The short elevated Union link has no parapets. Its adjoining decks
    // differ in height by up to 20 cm, leaving the slab edges open.
    if(origin[0]===-1000&&origin[1]===500&&P.length===2&&
       P[0][0]===236.5&&P[0][2]===-268&&P[1][0]===238.5&&P[1][2]===-261.1){
      const face=(u,l,v,r)=>S.quad(pt(u,l,0),pt(u,l,-slab),pt(v,r,-slab),pt(v,r,0),tone);
      face(a,-w,a,w);face(a,w,b,w);face(b,w,b,-w);face(b,-w,a,-w);
    }
    for(const s of[-1,1]){const join=side(s,um),q=(A,l,y0,y1,C)=>s>0?S.quad(pt(B0,l,y0),pt(B1,l,y0),pt(B1,l,y1),pt(B0,l,y1),C):S.quad(pt(B1,-l,y0),pt(B0,-l,y0),pt(B0,-l,y1),pt(B1,-l,y1),C),B0=a,B1=b,e=w*s;
      if(join)continue;
      const cap=(l0,l1,y,c)=>s>0?S.quad(pt(a,l0,y),pt(b,l0,y),pt(b,l1,y),pt(a,l1,y),c):S.quad(pt(b,-l0,y),pt(a,-l0,y),pt(a,-l1,y),pt(b,-l1,y),c);
      if(plain){
        // A single-sided surface needs an upward winding on both caps.
        // The carriageway side also needs its own face above the asphalt.
        const top=lanes?1.08:.9
        q(0,w,-slab-.3,top,tone);cap(w,w-.3,top,CON2)
        if(lanes)q(0,w-.3,top,0,tone)
        continue
      }
      // slab edge, then the parapet as outer face, coping and inner face only: half the triangles of two bars
      q(0,w+.08,-slab,.14,tone);q(0,w,.14,.95,shade(tone,1.04));q(0,w+.11,.95,1.08,CON2);
      cap(w+.11,w-.36,1.08,CON2);
      const i0=w-.3;s>0?S.quad(pt(b,i0,.02),pt(a,i0,.02),pt(a,i0,1.08),pt(b,i0,1.08),tone):S.quad(pt(a,-i0,.02),pt(b,-i0,.02),pt(b,-i0,1.08),pt(a,-i0,1.08),tone);
      if(a.over||b.over){panel(F,pt(a,e-.14*s,1.07),pt(b,e-.14*s,1.07),0,1.55);beam(D,pt(a,e-.14*s,2.62),pt(b,e-.14*s,2.62),.07,.07,GALV);
        const n=Math.max(1,Math.round((b.u-a.u)/2.4));for(let j=0;j<n;j++){const p=at(k,a.u+(b.u-a.u)*j/n),c=pt(p,e-.14*s,1.05);beam(D,c,[c[0],c[1]+1.62,c[2]],.09,.09,GALV)}
        if(under)S.quad(pt(a,e+.11*s,.02),pt(b,e+.11*s,.02),pt(b,e+.11*s,.035),pt(a,e+.11*s,.035),DARK)}
      else{beam(D,pt(a,e-.14*s,1.3),pt(b,e-.14*s,1.3),.09,.09,GALV);const c=pt(a,e-.14*s,1.05);beam(D,c,[c[0],c[1]+.28,c[2]],.09,.09,GALV)}}
    if(girders)for(let j=0;j<ng;j++){const l=gl[j],hw=steel?.05:.42,bot=-depth;
      if(plain)continue;const f=steel?.22:hw,edge=j===0||j===ng-1,M=D;   // girders are a pixel or two from far off, so they are close-up detail
      if(!edge&&!under)continue;M.quad(pt(a,l-f,bot),pt(b,l-f,bot),pt(b,l+f,bot),pt(a,l+f,bot),shade(web,.9));
      if(steel)two(M,pt(a,l,bot),pt(b,l,bot),pt(b,l,-slab),pt(a,l,-slab),web);
      else{M.quad(pt(b,l-hw,bot),pt(a,l-hw,bot),pt(a,l-hw,-slab),pt(b,l-hw,-slab),web);M.quad(pt(a,l+hw,bot),pt(b,l+hw,bot),pt(b,l+hw,-slab),pt(a,l+hw,-slab),web)}
      if(steel&&edge){for(const s of[-1,1]){two(D,pt(a,l+s*f,bot),pt(b,l+s*f,bot),pt(b,l+s*f,bot+.09),pt(a,l+s*f,bot+.09),web)}
        {const o=j?1:-1,n=Math.floor((b.u-a.u)/1.4);for(let m=0;m<n;m++){const p=at(k,a.u+(b.u-a.u)*(m+.5)/n);beam(D,pt(p,l+o*.11,bot+.08),pt(p,l+o*.11,-slab),.07,.11,web)}}}}}
  yield;
  // cross-frames
  if(girders&&under){const n=Math.round(len/7);for(let i=1;i<n;i++){const p=at(k,len*i/n);for(let j=1;j<ng;j++){const a=gl[j-1],b=gl[j],hi=-slab-.08,lo=-depth+.14;
        if(steel){beam(D,pt(p,a,hi),pt(p,b,lo),.09,.09,shade(web,.8));beam(D,pt(p,a,lo),pt(p,b,hi),.09,.09,shade(web,.8));beam(D,pt(p,a,lo),pt(p,b,lo),.11,.11,web)}
        else if(i%2)beam(D,pt(p,a,(hi+lo)/2+.1),pt(p,b,(hi+lo)/2+.1),.3,(hi-lo)*.75,shade(tone,.8))}}}
  yield;
  }
  // Raised Gardiner banks at Ellis. Follow the outside shoulder in local
  // east/north metres, including the eastbound taper into the wider road.
  if(origin[0]===-7000&&origin[1]===1000&&w===6.7){
    const bank=(p,knots)=>{
      const [x,y,z]=pt(p,w-.15,0),path=[[x,-z],...knots]
      let last
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],dx=path[j][0]-a,dn=path[j][1]-b,len=Math.hypot(dx,dn),n=Math.ceil(len/3)
        for(let i=j===1?0:1;i<=n;i++){
          const X=a+dx*i/n,Z=-b-dn*i/n,Y=i?G(X,Z):y
          const section=(r,h)=>[X+r*dn/len,Y+h,Z+r*dx/len]
          const P=section(-.19,-.28),Q=section(.19,-.28),U=section(-.105,i?.88:1.08),V=section(.105,i?.88:1.08)
          if(last){
            const [L,R,A,B]=last
            S.quad(L,A,U,P,CON);S.quad(R,Q,V,B,CON);S.quad(A,B,V,U,CON2)
          }else S.quad(P,Q,V,U,CON)
          last=[P,Q,U,V]
        }
      }
      const [L,R,A,B]=last
      S.quad(L,A,B,R,CON)
    }
    if(east(P[0])===-68245&&north(P[0])===-8179&&east(end)===-68631&&north(end)===-8390){
      bank(pts[0],[[204.85,205.13],[233.86,219.04]])
      bank(pts.at(-1),[[48.94,117.37]])
    }
    if(east(P[0])===-68560&&north(P[0])===-8516&&east(end)===-68173&&north(end)===-8306){
      bank(pts[0],[[133.21,135.11],[118.49,124.59],[64.53,92.03]])
      bank(pts.at(-1),[[215.25,179.63],[247.91,196.4]])
    }
  }
  // supports, lined up with the tracks under them
  const frame=u=>{const p=at(k,u);let tx=-p.dz,tz=p.dx,best=60;if(under)T.near(p.x,p.z,22,(s,d,y)=>{if(y<p.y-2&&d<best){best=d;const l=Math.hypot(s.bx-s.ax,s.bz-s.az)||1;tx=(s.bx-s.ax)/l;tz=(s.bz-s.az)/l}});
    if(tx*-p.dz+tz*p.dx<0){tx=-tx;tz=-tz}const sin=Math.abs(tx*p.dz-tz*p.dx),half=(w-.2)/Math.max(sin,.55);
    let c=12;if(under)for(let a=-half;;a+=2.4){const l=Math.min(a,half);c=Math.min(c,T.dist(p.x+tx*l,p.z+tz*l,p.y-2,12));if(a>=half)break}return{p,u,tx,tz,half,c}};
  const off=(f,a,y,f2=0)=>[f.p.x+f.tx*a-f.tz*f2,y,f.p.z+f.tz*a+f.tx*f2];
  const bearings=(f,seat)=>{if(!girders||f.far)return;for(const l of gl){const sin=f.tx*-f.p.dz+f.tz*f.p.dx,a=l/Math.max(sin,.55),c=off(f,a,seat);D.box(c[0],seat+.09,c[2],.55,.18,.42,DARK,Math.atan2(f.p.dx,f.p.dz))}};
  const joint=f=>{const p=f.p;D.quad(pt(p,-w,.015),pt(p,w,.015),pt({...p,x:p.x+p.dx*.14,z:p.z+p.dz*.14},w,.015),pt({...p,x:p.x+p.dx*.14,z:p.z+p.dz*.14},-w,.015),DARK);
    for(const s of[-1,1])if(!side(s,f.u))beam(D,pt(p,s*(w+.11),-slab),pt(p,s*(w+.11),1.08),.07,.07,DARK)};
  const ends=[0,0];
  // Both decks carry traffic over Clarke Street (OSM 35300257). Measure
  // across the road and leave room for 8.2 m of pavement plus the caps.
  const clarke=origin[0]===-14000&&origin[1]===50000&&
    ((P[0][0]===6.5&&P[0][2]===-67.1)||(P[0][0]===20.1&&P[0][2]===-134.8));
  const overClarke=p=>clarke&&Math.abs(.31*(p.x-15.7)-.951*(p.z+109.8))<7;
  for(const e of[0,1]){const u0=e?len:0,dir=e?-1:1,pe=at(k,u0);ends[e]=u0;
    if(closed||joined(k,[pe.x,pe.y,pe.z],all))continue;
    const ramp=approach?.(e?pts.at(-1):pts[0],-dir,w,T);
    if(ramp){
      if(don)donWalkEnds(S,ramp,pe,-dir);
      const edge=(v,s,base=false)=>[v.x-s*v.w*v.dz,base?v.base:v.y,v.z+s*v.w*v.dx];
      const lane=v=>v.w-.8*(1-Math.min(1,v.d/10));
      for(let i=1;i<ramp.length;i++){
        const a=ramp[i-1],b=ramp[i];
        if(b.join){
          // Flush mouth at the side street, without a stripe or parapet
          // across the traffic lanes. Tie the first panel to the deck.
          const at=(v,j)=>v.join?v.join[j]:pt(v,(j-5)*v.w/5,0);
          for(let j=0;j<10;j++)S.quad(at(a,j),at(a,j+1),at(b,j+1),at(b,j),[.093,.093,.10]);
          if(ramp.paintJoin)road(a,b,lane(a),lane(b),-dir,w-.8);
          for(const j of [0,10]){
            const u=at(a,j),v=at(b,j),foot=(p,h)=>[p[0],Math.min(p[1]-.25,h),p[2]];
            const i=j?1:0;
            two(S,u,v,foot(v,b.foot[i]??b.base),foot(u,a.foot[i]??a.base),tone);
          }
          continue;
        }
        S.quad(edge(a,-1),edge(a,1),edge(b,1),edge(b,-1),[.093,.093,.10]);
          road(a,b,lane(a),lane(b),-dir);
        for(const s of [-1,1]){
          const l=s>0?a:b,r=s>0?b:a;
          // At a skew cut close the exposed side down to ground,
          // only between feet clear of every track.
          const iSide=s>0?1:0;
          if(s===ramp.skew){
            const top=v=>[v.x-s*(v.w-.18)*v.dz,v.y+.38,v.z+s*(v.w-.18)*v.dx];
            beam(S,top(l),top(r),.36,.78,tone,true);
          }
          if(s===ramp.skew&&l.foot[iSide]!=null&&r.foot[iSide]!=null){
            const a=edge(l,s,true),b=edge(r,s,true);
            if(l.foot[iSide]<a[1]||r.foot[iSide]<b[1])
              two(S,a,b,[b[0],r.foot[iSide],b[2]],[a[0],l.foot[iSide],a[2]],tone);
          }
          S.quad(edge(l,s,true),edge(r,s,true),edge(r,s),edge(l,s),tone);
        }
      }
    }
    if(don)continue;
    let f=null,u=u0;for(let i=0;i<=(under?Math.min(len,70):0);i+=1.5){const g=frame(u0+dir*Math.min(i,len));
      if(overClarke(g.p))break;
      if(i&&(g.c<5.6||G(g.p.x,g.p.z)<low+1)){break}f=g;u=g.u}
    if(!f||f.c<2.8)continue;const gy=G(f.p.x,f.p.z),seat=f.p.y-depth-.18;if(f.p.y-gy<3)continue;ends[e]=u;
    let base=1e9;for(const a of[-1,0,1]){const c=off(f,a*f.half,0);base=Math.min(base,G(c[0],c[2]))}base-=1;
    const c0=off(f,-f.half,0),c1=off(f,f.half,0),Q=(a,b,y0,y1,C)=>two(S,[a[0],y0,a[2]],[b[0],y0,b[2]],[b[0],y1,b[2]],[a[0],y1,a[2]],C),face=shade(tone,.95);
    // face in panels with dark joints
    const n=Math.max(1,Math.round(2*f.half/4.5));for(let i=0;i<n;i++){const a=-f.half+2*f.half*i/n,b=-f.half+2*f.half*(i+1)/n;Q(off(f,a+.04,0),off(f,b-.04,0),base,seat,shade(face,.95+.08*((i*7)%3)/2));Q(off(f,b-.04,0),off(f,b+.04,0),base,seat,shade(face,.55))}
    beam(S,off(f,-f.half,seat-.12),off(f,f.half,seat-.12),1.1,.24,CON2,true);bearings(f,seat);joint(f);
    // closed sides back to the end of the deck, and the backwall behind the girder ends
    for(const s of[-1,1]){const c=s<0?c0:c1,end=pt(pe,s*(w-.06),0);if(Math.abs(u-u0)>.3&&T.dist(end[0],end[2],pe.y-2)>2.6)Q(c,end,base,Math.min(pe.y,f.p.y)-slab,face);
      // wingwall along the track, stepping down into the bank
      const tip=off(f,s*(f.half+6),0);if(T.dist(tip[0],tip[2],f.p.y-2)>3.4&&T.dist((tip[0]+c[0])/2,(tip[2]+c[2])/2,f.p.y-2)>3.4){const g1=G(tip[0],tip[2]),y1=Math.min(seat,Math.max(g1+.9,low+1.6));
        two(S,[c[0],base,c[2]],[tip[0],Math.min(g1,base+1)-.5,tip[2]],[tip[0],y1,tip[2]],[c[0],seat+.3,c[2]],shade(tone,.9));beam(S,[c[0],seat+.36,c[2]],[tip[0],y1+.06,tip[2]],.55,.16,CON2,true)}}}
  yield;
  if(don)return;
  // piers
  if(whirlpool(k,T,G,S,origin))return;
  const ua=Math.min(ends[0],ends[1]),ub=Math.max(ends[0],ends[1]);
  // Limit repeated footprint tests to streets near this deck.
  let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
  for(const p of P){xmin=Math.min(xmin,p[0]);xmax=Math.max(xmax,p[0]);zmin=Math.min(zmin,p[2]);zmax=Math.max(zmax,p[2])}
  const reach=w/.55+17,roads=streets.filter(([x,z,X,Z,r])=>Math.max(x,X)>=xmin-reach-r&&Math.min(x,X)<=xmax+reach+r&&Math.max(z,Z)>=zmin-reach-r&&Math.min(z,Z)<=zmax+reach+r);
  const viable=f=>f.c>=2.9&&f.p.y-G(f.p.x,f.p.z)>3.2&&!overClarke(f.p);
  const ok=f=>viable(f)&&!blocksLanes(f,roads);
  // A centre column in the median or two columns outside the lanes.
  const portal=f=>{
    if(!viable(f))return false;
    const {p,tx,tz,half}=f;
    // Low decks carry a shallow crossbeam between the longitudinal
    // girders. Its underside stays level with the existing soffit.
    f.flush=p.y-hang(f)-G(p.x,p.z)<5.6;
    const cap=p.y-hang(f)-(f.flush?0:1.18);
    const free=a=>{
      const x=p.x+a*tx,z=p.z+a*tz;
      if(cap-G(x,z)<1||T.dist(x,z,p.y-2,12)<3.1)return false;
      for(let i=0;i<roads.length;i++){
        const r=roads[i],w=r[4]+.22;
        if(x<Math.min(r[0],r[2])-w||x>Math.max(r[0],r[2])+w||z<Math.min(r[1],r[3])-w||z>Math.max(r[1],r[3])+w)continue;
        const dx=r[2]-r[0],dz=r[3]-r[1],u=clamp(((x-r[0])*dx+(z-r[1])*dz)/(dx*dx+dz*dz||1),0,1);
        if((x-r[0]-u*dx)**2+(z-r[1]-u*dz)**2<w*w)return false;
      }
      return true;
    };
    const posts=[];
    for(const side of [-1,1]){
      for(let a=Math.max(1.5,half*.33);a<=half+15;a+=.6){
        const x=p.x+a*side*tx,z=p.z+a*side*tz;
        if(a>half&&T.dist(x,z,p.y-2,12)<3.1)break;
        if(free(a*side)){posts.push(a*side);break}
      }
    }
    if(posts.length===2&&posts[1]-posts[0]<=41)f.posts=posts;
    else if(half<=10){for(const a of [0,-.75,.75,-1.5,1.5,-2.25,2.25])if(free(a)){f.posts=[a];break}}
    return !!f.posts;
  };
  const pier=f=>{const gy=G(f.p.x,f.p.z)-1,seat=f.p.y-hang(f)-.18,capY=seat-1.05,h=Math.min(f.half,(w+.3)/.55),ang=Math.atan2(-f.tz,f.tx);
    if(globalThis.__roadSupports)globalThis.__roadSupports.push([origin[0]+f.p.x,origin[1]+f.p.z,f.tx,f.tz,h,f.posts,wallPier,f.c]);
    if(f.posts){
      const l=Math.min(-h,f.posts[0]-.9),r=Math.max(h,f.posts.at(-1)+.9),q=off(f,(l+r)*.5,0),bottom=f.flush?f.p.y-hang(f):seat-1;
      S.box(q[0],bottom+.5*Math.min(1,f.p.y-bottom-.1),q[2],r-l,Math.min(1,f.p.y-bottom-.1),1.4,tone,ang);
      for(const a of f.posts){const c=off(f,a,0);column(S,c[0],c[2],G(c[0],c[2])-1,bottom,.76,.7,tone,8)}
      if(!f.flush)bearings(f,seat);joint(f);return;
    }
    S.box(f.p.x,seat-.5,f.p.z,2*h,1.0,1.4,tone,ang);D.box(f.p.x,seat-1.08,f.p.z,2*h-1.2,.18,1.15,shade(tone,.8),ang);
    if(wallPier)S.box(f.p.x,(gy+capY)/2,f.p.z,2*h-2,capY-gy,.85,shade(tone,.95),ang);
    else{const n=Math.max(2,Math.round(2*h/5));for(let i=0;i<n;i++){const c=off(f,-h+1+(2*h-2)*i/(n-1),0);column(S,c[0],c[2],gy,capY,.56,.52,tone,6)}}
    if(f.c<8&&!wallPier){const top=Math.min(gy+4,capY);S.box(f.p.x,(gy+top)/2,f.p.z,2*h-.5,top-gy,.95,shade(tone,.88),ang);D.box(f.p.x,top+.07,f.p.z,2*h-.4,.14,1.05,CON2,ang)}
    bearings(f,seat);joint(f)};
  // Bartlett Avenue passes under all three QEW spans. Their 43 m clear
  // openings have no room for a pier in the paired carriageways.
  if(origin[0]===-12000){
    const exact=(x,z,X,Z)=>P[0][0]===x&&P[0][2]===-z&&P.at(-1)[0]===X&&P.at(-1)[2]===-Z;
    if(origin[1]===51000&&exact(454.7,495.1,496.7,485.3))return;
    if(origin[1]===50500&&(exact(502.7,2.7,460.7,12.8)||exact(506.7,15.5,464.2,23)))return;
  }
  // Airport Road passes under a clear span. Preserve the original
  // supports on either side of it as the two elevated ramps merge.
  // On the exit, support the newly exposed portion beyond the first post.
  const airport=origin[0]===-19000&&origin[1]===-4500;
  const first=airport?Math.round(P[0][0]*10):0;
  const airportSpan=(x,z,endX,endZ)=>first===x&&Math.round(-P[0][2]*10)===z&&
    Math.round(P.at(-1)[0]*10)===endX&&Math.round(-P.at(-1)[2]*10)===endZ;
  // Terminal 1 Departures crosses Arrivals obliquely. Leave the lower road clear.
  if(origin[0]===-19000&&origin[1]===-4000&&east(P[0])===-189736&&north(P[0])===45214&&
     east(end)===-189115&&north(end)===43979){
    for(const u of [12,44,112,136]){
      const f=frame(u);
      if(u===44)f.half=3.1;
      if(ok(f))pier(f);
    }
    return;
  }
  const mergeRamp=airportSpan(3718,872,3318,2125);
  const mainRamp=airportSpan(4896,-503,3318,2125);
  if(mergeRamp||airportSpan(3318,2125,3417,3319)){
    for(const s of mergeRamp?[22.5,45,114]:[15,45,67.5]){
      const f=frame(s);
      if(ok(f))pier(f);
    }
    return;
  }
  if(!truss){let u=ua,guard=0;const span=under?30:26;
    for(const e of[0,1])if(Math.abs(ends[e]-(e?len:0))<.1&&under){const f=frame(e?len-.6:.6);if(ok(f)&&joined(k,[at(k,e?len:0).x,at(k,0).y,at(k,e?len:0).z],all))pier(f)}
    while(ub-u>span+6&&guard++<Math.ceil(len/12)){
      if(mainRamp&&u===223){pier(frame(289));break}
      let best=null;for(let v=u+12;v<Math.min(ub-8,u+60);v+=1.5){if(best&&v>u+span+8)break;const f=frame(v);if((!best||Math.abs(v-u-span+4)<Math.abs(best.u-u-span+4))&&ok(f))best=f}
      if(!best||best.u-u>span+8){
        for(const shift of [0,-4,4,-8,8,12,16]){
          const v=u+span-4+shift;if(v>=ub-8)continue;
          const f=frame(v);if(portal(f)){best=f;break}
        }
      }
      if(!best){u+=24;yield;continue}pier(best);u=best.u;yield}}
  else bathurst(k,at,pt,S,D,w,depth,paint,ua,ub,frame,ok,pier);
}
/** through truss: polygonal top chord, verticals and alternating diagonals, portals and top bracing (shape is my estimate; type and 62.5 m span are recorded) */
function bathurst(k,at,pt,S,D,w,depth,col,ua,ub,frame,ok,pier){
  const u0=Math.max(0,(k.len-62.5)/2),L=Math.min(62.5,k.len),n=8,H=[0,6.3,7.5,8.2,8.4,8.2,7.5,6.3,0],l=w+.45,yb=-depth+.25;
  const node=(i,s,y)=>pt(at(k,u0+L*i/n),s*l,y);
  for(const s of[-1,1]){for(let i=0;i<n;i++){beam(S,node(i,s,yb),node(i+1,s,yb),.45,.5,col);beam(S,node(i,s,H[i]||yb),node(i+1,s,H[i+1]||yb),.5,.55,col,true)}
    for(let i=1;i<n;i++){beam(S,node(i,s,yb),node(i,s,H[i]),.3,.3,col);const j=i<n/2?i+1:i-1;if(i!==n/2)beam(S,node(i,s,H[i]),node(j,s,yb),.34,.26,col)}
    for(let i=1;i<n;i++){for(const y of[yb+.35,H[i]-.3])D.box(...node(i,s,y),.62,.85,.95,col,Math.atan2(at(k,u0+L*i/n).dx,at(k,u0+L*i/n).dz))}}
  for(let i=0;i<=n;i++)beam(S,node(i,-1,yb+.05),node(i,1,yb+.05),.4,Math.max(.3,depth-.55),col);
  for(const x of[-.55,0,.55])for(let i=0;i<n;i++)beam(D,pt(at(k,u0+L*i/n),x*w,yb+.2),pt(at(k,u0+L*(i+1)/n),x*w,yb+.2),.22,.3,col);
  for(let i=1;i<n;i++){beam(S,node(i,-1,H[i]),node(i,1,H[i]),.3,.4,col);if(i<n-1){beam(D,node(i,-1,H[i]),node(i+1,1,H[i+1]),.16,.16,col);beam(D,node(i,1,H[i]),node(i+1,-1,H[i+1]),.16,.16,col)}}
  for(const[i,j]of[[1,0],[n-1,n]]){const y=H[i]-1.4;beam(S,node(i,-1,y),node(i,1,y),.25,.35,col);for(const s of[-1,1])beam(D,node(i,s,y),node(i,0,H[i]),.14,.14,col)}
  // where the truss rests, short of the ends of the deck
  for(const u of[u0+.8,u0+L-.8])if(u>ua+4&&u<ub-4){const f=frame(u);if(ok(f))pier(f)}
}

// The two road halves of Whirlpool Rapids meet under a continuous railway.
// Use the mapped plan. The rib profile and steelwork are approximations.
function whirlpool(k,T,G,S,origin){
  const [ox,oz]=origin,first=k.P[0],last=k.P.at(-1);
  const border=p=>Math.hypot(ox+p[0]-26024.7,oz+p[2]-59468.4,p[1]-85.4)<.15;
  const west=border(first);
  if(!west&&!border(last))return false;
  const shore=west?last:first;
  if(Math.hypot(ox+shore[0]-(west?25906.3:26140.5),oz+shore[2]-(west?59490.1:59447.2))>.2)return false;
  T.whirlpool=true;
  const steel=[.14,.21,.20],dark=[.09,.14,.14],frame=[.19,.25,.23];
  // Two short approach bays, then eight trussed panels up to the shared crown.
  // Keep the west end frame clear of the customs building.
  const sample=i=>at(k,west?k.len*(1-i/10)-(i===0?5:0):k.len*i/10);
  const point=(i,l,y)=>{const p=sample(i);return [p.x+.18*l,y,p.z+.984*l]};
  const height=i=>sample(i).y;
  const rib=i=>height(i)-3.2-24*((10-i)/8)**2;
  const tie=(i,w,y,d,c)=>beam(S,point(i,-w,y),point(i,w,y),d,d,c);
  for(let i=0;i<=10;i++){
    const h=height(i),cross=i<10||west;
    if(cross){
      tie(i,7.75,h-1.45,.55,steel);
      tie(i,7.75,95.4,.82,frame);
      if(i>=2)tie(i,7.75,rib(i),.42,dark);
    }
    for(const side of [-1,1]){
      const pt=(j,y)=>point(j,7.7*side,y),bar=(a,b,w,c)=>beam(S,a,b,w,w,c);
      if(cross){
        bar(pt(i,h-1.6),pt(i,95.7),.43,frame);
        if(i<3){
          const [x,,z]=pt(i,0),low=G(x,z)-1,top=i===2?rib(i):h-1.4;
          if(top>low)column(S,x,z,low,top,1.2,1,CON,8);
        }
        if(i>=2)bar(pt(i,rib(i)-.15),pt(i,h-1.45),.44,steel);
      }
      if(!i)continue;
      bar(pt(i-1,95.4),pt(i,95.4),.48,steel);
      bar(pt(i-1,height(i-1)-1.45),pt(i,h-1.45),.54,steel);
      bar(pt(i-1,i%2?95.4:height(i-1)-1.45),pt(i,i%2?h-1.45:95.4),.23,frame);
      if(i<=2)continue;
      for(const dy of [0,-3.1])bar(pt(i-1,rib(i-1)+dy),pt(i,rib(i)+dy),.63,steel);
      if(cross)bar(pt(i,rib(i)),pt(i,rib(i)-3.1),.31,dark);
      bar(pt(i-1,rib(i-1)),pt(i,rib(i)-3.1),.29,frame);
      bar(pt(i-1,rib(i-1)-3.1),pt(i,rib(i)),.29,frame);
    }
  }
  return true;
}
