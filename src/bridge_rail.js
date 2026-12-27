// the line over roads, rivers and other track: plate girders, abutments, piers, the Pearson guideway, covered cuts
import{rnd}from'./util.js';import{ownsSpan}from'./corridor_tile.js';import{CON,CON2,OLD,DARK,GALV,shade,hash,two,beam,column,clamp}from'./bridge_kit.js';
const PAINT=[[.19,.24,.22],[.27,.31,.33],[.29,.19,.14],[.17,.19,.2]],HALF=4.15;   // the ballast shoulder reaches 3.95 m
export function railTile(t,runs,T,G,O,origin,roads,isSpur){
  const{S,D}=O;
  for(const r of runs){const q=r.q;
    // one style from end to end: a concrete guideway where most of a long bridge is high up, plate girders otherwise, and one colour
    const look=[];for(let i=0;i<q.length;i++){if(!(q[i].f&1))continue;let e=i,n=0;while(e+1<q.length&&q[e+1].f&1)e++;for(let k=i;k<=e;k++)n+=isSpur(q[k])?1:0;
      const cut=r.a&&i<2||r.b&&e>q.length-3,m=q[(i+e)>>1],o={spur:n>(e-i+1)/2&&(cut||q[e].s-q[i].s>70),x:m.x+origin[0],z:m.z+origin[1]};while(i<=e)look[i++]=o}
    // how far the deck reaches each side: half way to a parallel track beside it, else its own edge
    const E=q.map((v,i)=>{if(!(v.f&1))return null;const e={};for(const s of[-1,1]){let L=10.5;T.near(v.x,v.z,10.5,(g,d,y)=>{if(!g.br&&d>8.2||d<1.2||Math.abs(y-v.y)>.7)return;/* one still on the ground beside it has its ballast up against ours: no kerb between them */const lat=(g.ax+g.bx)/2-v.x,lz=(g.az+g.bz)/2-v.z,gx=g.bx-g.ax,gz=g.bz-g.az,gl=Math.hypot(gx,gz)||1;if(Math.abs(gx*v.tx+gz*v.tz)/gl<.9)return;
            const off=(lat*-gz+lz*gx)/gl,side=(v.x+-v.tz*s*d-g.ax)*-gz+(v.z+v.tx*s*d-g.az)*gx;if(Math.abs(side/gl)<.6&&d<L)L=d});
        e[s]=L<10.5?{w:L/2+.03,out:false}:{w:HALF,out:true}}
      // bottom of the structure, kept clear of anything running underneath
      let h=99;T.near(v.x,v.z,6,(g,d,y)=>{if(y<v.y-3)h=Math.min(h,v.y-y)});const spur=look[i].spur;e.spur=spur;
      e.D=clamp(Math.min(spur?3.5:2.1,h-5.65,spur?Math.max(2.1,v.y-G(v.x,v.z)-2.5):9,roads(v.x,v.z,9)?v.y-G(v.x,v.z)-4.6:9),1.45,3.5);return e});
    // a tunnel is one box over all its tracks: each track roofs its own share, the outermost ones carry the walls
    const V=q.map(v=>{if(!(v.f&2))return null;const e={};for(const s of[-1,1]){let L=11;T.near(v.x,v.z,11,(g,d,y)=>{if(d<1.2||!g.cv&&d>6.4||Math.abs(y-v.y)>1.5)return;/* a close track that leaves the tunnel a little earlier still leaves no room for a wall */const gx=g.bx-g.ax,gz=g.bz-g.az,gl=Math.hypot(gx,gz)||1;if(Math.abs(gx*v.tx+gz*v.tz)/gl<.9)return;
            const side=(v.x-v.tz*s*d-g.ax)*-gz+(v.z+v.tx*s*d-g.az)*gx;if(Math.abs(side/gl)<.6&&d<L)L=d});e[s]=L<11?{w:L/2+.03,out:false}:{w:TW,out:true}}return e});
    for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],A=E[i-1],B=E[i];
      if(V[i-1]&&V[i]&&ownsSpan(r,i))covered(S,a,b,V[i-1],V[i],Math.floor(a.s/7)!==Math.floor(b.s/7),origin);if(!V[i-1]!==!V[i]&&ownsSpan(r,i))portal(S,V[i]?b:a,V[i]||V[i-1],T,origin);
      if(!A||!B||!ownsSpan(r,i))continue;
      const R=rnd(hash(look[i].x/260,look[i].z/260)),spur=B.spur,tpg=!spur&&R()<.55,paint=PAINT[R()*PAINT.length|0],con=R()<.5?CON:OLD,
        P=(k,l,y)=>[k.x-k.tz*l,k.y+y,k.z+k.tx*l],len=Math.hypot(b.x-a.x,b.z-a.z),ym=(a.y+b.y)/2,
        along=(la,lb,y0,y1,c)=>two(S,P(a,la,y0),P(b,lb,y0),P(b,lb,y1),P(a,la,y1),c),
        flat=(la0,la1,lb0,lb1,y,c,up)=>up?S.quad(P(a,la0,y),P(a,la1,y),P(b,lb1,y),P(b,lb0,y),c):S.quad(P(a,la0,y),P(b,lb0,y),P(b,lb1,y),P(a,la1,y),c);
      const slab=-1.6,bot=-Math.min(A.D,B.D),web=spur?CON2:paint;
      flat(-A[-1].w,A[1].w,-B[-1].w,B[1].w,-1.27,shade(con,.9),true);flat(-A[-1].w,A[1].w,-B[-1].w,B[1].w,slab,shade(con,.62),false);
      // girders under the track. Only the Pearson ones show from afar; the rest sit between the fascias, so they are close-up detail
      for(const l of spur?[-2.7,-.9,.9,2.7]:[-1.25,1.25]){
        if(spur){const hw=.24,f=.34;S.quad(P(b,l-hw,bot),P(a,l-hw,bot),P(a,l-hw,slab),P(b,l-hw,slab),web);S.quad(P(a,l+hw,bot),P(b,l+hw,bot),P(b,l+hw,slab),P(a,l+hw,slab),web);flat(l-f,l+f,l-f,l+f,bot,shade(web,.85),false)}
        else{two(D,P(a,l,bot),P(b,l,bot),P(b,l,slab),P(a,l,slab),web);D.quad(P(a,l-.24,bot),P(b,l-.24,bot),P(b,l+.24,bot),P(a,l+.24,bot),shade(web,.85))}}
      // cross-frames
      for(let n=Math.round(len/5),j=0;j<n;j++){const u=(j+.5)/n,p={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,tx:b.tx,tz:b.tz};
        if(spur)beam(D,P(p,-2.7,(bot+slab)/2),P(p,2.7,(bot+slab)/2),.25,(slab-bot)*.6,shade(CON,.85));
        else{beam(D,P(p,-1.25,slab-.05),P(p,1.25,bot+.12),.09,.09,web);beam(D,P(p,-1.25,bot+.12),P(p,1.25,slab-.05),.09,.09,web);beam(D,P(p,-1.25,bot+.12),P(p,1.25,bot+.12),.1,.1,web)}}
      for(const s of[-1,1]){if(!A[s].out&&!B[s].out){flat(s*A[s].w,s*(A[s].w+.02),s*B[s].w,s*(B[s].w+.02),slab,DARK,false);continue}
        const la=s*A[s].w,lb=s*B[s].w,bar=(y0,y1,w,c,dx=0)=>beam(S,P(a,la+s*dx,(y0+y1)/2),P(b,lb+s*dx,(y0+y1)/2),w,y1-y0,c),n=Math.max(1,Math.round(len/(tpg?1.5:2.4))),
          each=f=>{for(let j=0;j<n;j++){const u=(j+.5)/n;f({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,tx:b.tx,tz:b.tz},la+(lb-la)*u)}};
        // another track close by at this height: nothing may stand above the rail there
        const by=([x,,z])=>{let m=3;T.near(x,z,3,(g,d,y)=>{if(Math.abs(y-ym)<4&&d<m)m=d});return m},tight=by(P(b,lb,0))<2.3||by(P(a,la,0))<2.3;   // not one passing underneath
        if(tpg&&!tight){along(la+s*.06,lb+s*.06,bot,.55,paint);bar(.55,.67,.42,shade(paint,1.15),.06);bar(bot,bot+.1,.36,paint,.06);bar(-1.34,-1.24,.24,paint,.1);
          each((p,l)=>{beam(D,P(p,l+s*.14,bot+.1),P(p,l+s*.14,.55),.09,.16,paint)})}
        else if(spur){bar(slab,-1.2,.34,CON2);bar(-1.2,.12,.24,CON2,-.05);bar(.12,.22,.36,shade(CON2,1.08),-.05);
          each((p,l)=>{beam(D,P(p,l+s*.1,-1.2),P(p,l+s*.1,.1),.03,.03,DARK)})}
        else{bar(slab,-1.2,.3,con);bar(-1.2,-.82,.22,CON2,-.06);                 // fascia and ballast kerb
          along(la-s*.45,lb-s*.45,bot,slab,paint);bar(bot,bot+.1,.34,paint,-.45);
          each((p,l)=>{beam(D,P(p,l-s*.38,bot+.1),P(p,l-s*.38,slab),.09,.14,paint);if(!tight)beam(D,P(p,l,-.82),P(p,l,.3),.07,.07,GALV)});
          if(!tight){beam(D,P(a,la,.3),P(b,lb,.3),.06,.06,GALV);beam(D,P(a,la,-.25),P(b,lb,-.25),.05,.05,GALV)}}}
      }
    // piers, laid out along each stretch of bridge
    for(let i=1;i<q.length;i++){const has=k=>k<q.length&&E[k-1]&&E[k]&&ownsSpan(r,k);if(!has(i))continue;const spur=E[i].spur;let e=i;while(has(e+1)&&E[e+1].spur===spur)e++;
      const s0=q[i-1].s,L=q[e].s-s0,span=spur?32:19;let k=i;
      const R=rnd(hash(look[i].x/260,look[i].z/260)),con=(R(),R(),R()<.5?CON:OLD);   // the same draw as the deck's
      const at=d=>{while(k<e&&q[k].s-s0<d)k++;while(k>i&&q[k-1].s-s0>d)k--;const a=q[k-1],b=q[k],l=b.s-a.s||1,u=(d-(a.s-s0))/l,f=v=>a[v]+(b[v]-a[v])*u;return{x:f('x'),y:f('y'),z:f('z'),tx:(b.x-a.x)/l,tz:(b.z-a.z)/l,A:E[k-1],B:E[k]}};
      /** the pier at d metres along, or null where none can stand: too low, a road, or a track underneath */
      const spot=(d,wide,slim)=>{const c=at(d),{B,tx,tz}=c,top=c.y-Math.min(c.A.D,B.D);let x=c.x,z=c.z,off=0;
        // Whirlpool carries this rail over its own private road deck.
        if(T.whirlpool&&x+origin[0]>25900&&x+origin[0]<26146)return null;
        if(top-G(x,z)<=2.6||T.dist(x,z,c.y-4,6)<=3.2)return null;
        if(spur){const o=B[1].out,n=B[-1].out;if(!o&&!n)return null;   // one column under a track, or between a pair of them; the tile it stands in puts it up
          if(o!==n){off=o?-B[-1].w:B[1].w;x-=tz*off;z+=tx*off;if(x<0||x>=500||z>0||z<=-500)return null;if(T.dist(x,z,c.y-4,6)<=3.2)return null}}
        const here={...c,x,z,off,top,gy:G(x,z),con};if(!roads(x,z,spur?.5:0))return here;if(slim)return roads(x,z,-.6)?null:{...here,slim};if(!wide||top-.6-here.gy<4.6)return null;
        // a road right underneath: a frame astride it, its beam let in between the girders to leave room for lorries, its two columns as close in as they can stand
        const leg=s=>{for(let l=3;l<=15;l+=.5){const u=x-tz*l*s,v=z+tx*l*s;if(!roads(u,v,.3)&&T.dist(u,v,c.y-4,6)>3.2)return l*s}};
        const p=leg(1),m=leg(-1);if(p&&m)for(let l=m;l<=p;l+=.7)if(T.dist(x-tz*l,z+tx*l,c.y-3.5,6)<3.4)return null;   // no beam low over a track
        return p&&m?{...here,legs:[m,p]}:null};
      if(globalThis.__stands)for(let d=0;d<=L;d+=2){const c=at(d);if(roads(c.x,c.z))note('head',c.x+origin[0],c.z+origin[1],0,c.y-Math.max(1.6,Math.min(c.A.D,c.B.D))-G(c.x,c.z))}   // headroom over roads, for the counter
      const put=[];
      if(spur){   // even spans, shorter ones before a road and one long one over it. A stretch cut at a tile's edge leaves half a span for each side
        const h0=E[i-2]||r.a&&i===2?.5:0,h1=E[e+1]||r.b&&e===q.length-2?.5:0,n=Math.max(1,Math.round(L/span+h0+h1)),w=L/(n-h0-h1);
        const there=[];if(T.piers)for(let d=0;d<=L;d+=2){const c=at(d);if(T.piers.some(p=>Math.hypot(p[0]-c.x,p[1]-c.z)<7))there.push(d)}   // the other track of the pair came first: only fill what it left
        for(let last=-h0*w;;){const o=there.findLast(d=>d>last+4&&d<=last+w+4);if(o!==undefined){last=o;continue}let d=last+w,c=null;for(let t=d;t>=Math.max(0,last+w*.4)&&!c;t-=1.5)if(t<=L-(h1?0:w*.4)&&(c=spot(t)))d=t;const end=L-(h1?0:w*.4),far=last+w*1.45;for(let t=d+1.5;!c&&t<Math.min(end,far);t+=1.5)if(c=spot(t))d=t;
          for(let o=0;!c&&o<w*.6;o=o>0?-o:1.5-o){const t=last+w+o;if(t>0&&t<end&&(c=spot(t,true)))d=t}
          for(let o=0;!c&&o<w*.8;o=o>0?-o:.5-o){const t=last+w+o;if(t>last+8&&t<end&&(c=spot(t,false,true)))d=t}   // a slim one in the strip between two carriageways
          for(let t=far;!c&&t<end;t+=1.5)if(c=spot(t))d=t;if(!c)break;put.push(c);last=d}}
      else{   // neighbouring tracks share the cross lines of a grid square to the bridge (its direction to the nearest 5 degrees); each steps aside if it must
        const a=q[i-1],b=q[e],g=Math.PI/36,th=Math.round(Math.atan2(b.x-a.x,b.z-a.z)/g)*g%Math.PI,ux=Math.sin(th),uz=Math.cos(th),on=d=>{const c=at(d);return((c.x+origin[0])*ux+(c.z+origin[1])*uz)/span};
        for(let d=.5,f=on(0),t;d<=L;d+=.5,f=t){t=on(d);if(Math.floor(t)===Math.floor(f))continue;for(let o=0,c=null;o<span*.45&&!c;o=o>0?-o:1.5-o){const m=d+o;if(m>=0&&m<=L&&(c=spot(m)))put.push(c)}}}
      for(const{x,y,z,tx,tz,B,off,top,gy,con,legs,slim}of put){const nx=-tz,nz=tx,ang=Math.atan2(tx,tz);
        if(legs){(T.piers??=[]).push([x,z]);const[l0,l1]=legs,m=(l0+l1)/2;S.box(x+nx*m,top-.1,z+nz*m,l1-l0+2.2,1,1.7,CON2,ang);
          for(const l of legs){const u=x+nx*l,v=z+nz*l,g=G(u,v);column(S,u,v,g-1,top-.6,.75,.75,CON,10);note('pier',u+origin[0],v+origin[1],.75,top-g)}note('frame',x+origin[0],z+origin[1],0,top-.6-gy)}
        else if(spur){(T.piers??=[]).push([x,z]);const cy=top-1.5,reach=Math.abs(off)+3.1;const w=slim?.4:1.35;column(S,x,z,gy-1,cy,w,slim?.4:1.0,CON,10);note('pier',x+origin[0],z+origin[1],w,cy-gy);
          for(const s of[-1,1]){const p=(l,y,o)=>[x+nx*l+tx*o,y,z+nz*l+tz*o];for(const o of[-1,1])two(S,p(0,cy,o),p(s,cy,o),p(s*reach,top-.55,o),p(0,top-.55,o),CON);
            two(S,p(s,cy,-1),p(s,cy,1),p(s*reach,top-.55,1),p(s*reach,top-.55,-1),shade(CON,.75))}
          S.box(x,top-.36,z,2*reach+.2,.4,2.1,CON2,ang)}
        else{const cl=-B[-1].w,cr=B[1].w,m=(cl+cr)/2;S.box(x+nx*m,top-.65,z+nz*m,cr-cl,.9,1.5,con,ang);column(S,x,z,gy-1,top-1.1,.55,.5,con);note('pier',x+origin[0],z+origin[1],.55,top-gy)}
        for(const o of off?[-off,off]:[0])for(const l of[-1.25,1.25])D.box(x+nx*(l+o),top-.1,z+nz*(l+o),.5,.2,.5,DARK,ang)}   // bearings under each track
      i=e}
    // abutments where the bridge meets the ground, with wingwalls either side
    for(let i=0;i<q.length;i++){const e=E[i];if(!e)continue;for(const dir of[-1,1]){const o=q[i-dir];if(!o||o.f&1||!ownsSpan(r,dir>0?i+1:i))continue;const v=q[i];   // dir points onto the bridge; it stands with that span's owner
        const P=(l,y,f=0)=>[v.x-v.tz*l+v.tx*dir*f,y,v.z+v.tx*l+v.tz*dir*f],g=P(0,0,3),gy=Math.min(G(g[0],g[2]),G(v.x,v.z)),top=v.y-e.D,base=gy-1;
        if(top-gy<.8||T.dist(v.x,v.z,v.y-4,7)<4.5||roads(v.x,v.z))continue;const l0=-e[-1].w,l1=e[1].w,stone=[.47,.45,.41],n=Math.max(1,Math.ceil((top-base)/.9));note('abutment',v.x+origin[0],v.z+origin[1],.5,top-gy);
        for(let j=0;j<n;j++){const y0=base+(top-base)*j/n,y1=base+(top-base)*(j+1)/n;two(S,P(l0,y0),P(l1,y0),P(l1,y1-.05),P(l0,y1-.05),shade(stone,.93+.14*((j*5+i)%3)/2));two(S,P(l0,y1-.05),P(l1,y1-.05),P(l1,y1),P(l0,y1),shade(stone,.6))}
        beam(S,P(l0,top+.1),P(l1,top+.1),.9,.22,CON2,true);two(S,P(l0,top,-.45),P(l1,top,-.45),P(l1,v.y-1.27,-.45),P(l0,v.y-1.27,-.45),shade(stone,.9));
        for(const s of[-1,1])if(e[s].out){const l=s*e[s].w,tip=P(l+s*2.6,0,-4.5);
            // The positive tangent goes onto the span. Flare back into
            // the approach bank instead, clear of a neighbouring road.
            if(T.dist(tip[0],tip[2],v.y+4)<3||roads(tip[0],tip[2],.3))continue;const g1=Math.min(G(tip[0],tip[2]),gy+1);
            two(S,P(l,base),[tip[0],g1-1,tip[2]],[tip[0],g1+.7,tip[2]],P(l,v.y-1.0),shade(stone,.95));beam(S,P(l,v.y-.94),[tip[0],g1+.76,tip[2]],.6,.16,CON2,true)
            // cheek between deck and bank
            ;two(S,P(l,base,-1.4),P(l,base),P(l,v.y-1.0),P(l,v.y-1.0,-1.4),shade(stone,.9))}}}
  }
}
/** tools/view_underpass.mjs counts what stands where */
const note=(...a)=>globalThis.__stands?.push(a);
const covP=(k,l,y)=>[k.x-k.tz*l,k.y+y,k.z+k.tx*l];
// tunnel box, sizes my estimate: walls 3.3 m from the outer track's centre, 5.9 m of headroom, half a metre of roof; soil reaches out to the bank beyond the wall
const TW=3.3,HD=5.9,TOP=6.4,SOIL=[.27,.25,.215];
// Old Weston Road crosses the tunnel mouth. Keep the roof under
// the surface crossing panels, with the same clearance inside.
function lip(v,o){return Math.hypot(v.x+o[0]+6528,v.z+o[1]+2758)<24}
function covered(S,a,b,A,B,rib,origin){const P=covP;
  S.quad(P(a,-A[-1].w,HD),P(b,-B[-1].w,HD),P(b,B[1].w,HD),P(a,A[1].w,HD),shade(OLD,.62));
  const ta=lip(a,origin)?6.1:TOP,tb=lip(b,origin)?6.1:TOP,l0=A[-1].out&&B[-1].out?9:0,l1=A[1].out&&B[1].out?9:0;
  // At the West Toronto Diamond, the east apron runs underneath the
  // surface track beside the cut. Slope the earth outside the wall only.
  const bank=l0&&a.x+origin[0]>-6530&&a.x+origin[0]<-6480&&a.z+origin[1]>-2760&&a.z+origin[1]<-2690&&a.tz>.75;
  S.quad(P(a,-A[-1].w-(bank?0:l0),ta),P(a,A[1].w+l1,ta),P(b,B[1].w+l1,tb),P(b,-B[-1].w-(bank?0:l0),tb),SOIL);
  if(bank)S.quad(P(a,-A[-1].w-l0,ta-1.55),P(a,-A[-1].w,ta),P(b,-B[-1].w,tb),P(b,-B[-1].w-l0,tb-1.55),SOIL);
  for(const s of[-1,1])if(A[s].out&&B[s].out){two(S,P(a,s*TW,-1.4),P(b,s*TW,-1.4),P(b,s*TW,HD),P(a,s*TW,HD),shade(CON,.8));beam(S,P(a,s*(TW-.12),.35),P(b,s*(TW-.12),.35),.24,.3,shade(CON2,.8))}
  if(rib){beam(S,P(b,-B[-1].w,HD-.12),P(b,B[1].w,HD-.12),.5,.24,shade(OLD,.75));for(const s of[-1,1])if(B[s].out)beam(S,P(b,s*(TW-.1),-1),P(b,s*(TW-.1),HD),.5,.2,shade(CON,.72))}}
/** the mouth: a headwall over the tracks and a wing beside each outer one, stopping short of any other track at that level */
function portal(S,e,V,T,origin){const cap=lip(e,origin)?6.1:TOP+.15,P=covP,w0=V[-1].w,w1=V[1].w;two(S,P(e,-w0,HD),P(e,w1,HD),P(e,w1,cap),P(e,-w0,cap),CON);if(cap>TOP)beam(S,P(e,-w0,TOP+.2),P(e,w1,TOP+.2),.6,.2,CON2,true);beam(S,P(e,-w0,HD+.1),P(e,w1,HD+.1),.5,.2,OLD,true);
  for(const s of[-1,1])if(V[s].out){let w=TW+.5;for(;w<TW+9;w+=.5){const p=P(e,s*(w+.5),0);if(T.dist(p[0],p[2],e.y+TOP-1)<Math.min(3,w-.2))break}
    two(S,P(e,s*TW,-1.4),P(e,s*w,-1.4),P(e,s*w,cap),P(e,s*TW,cap),shade(CON,.95));if(cap>TOP)beam(S,P(e,s*TW,TOP+.2),P(e,s*w,TOP+.2),.6,.2,CON2,true)}}
