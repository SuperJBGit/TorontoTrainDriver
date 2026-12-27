import {approaches} from './bank_paint_data.js'
// Index only the narrow raised approaches. A deck in the next tile
// can cast a duplicate stripe on this tile's bank.
const decks=new Map()
for(const points of approaches)for(let j=4;j<points.length;j+=4){
 const [x,z,w,h,bx,bz,bw,bh]=points.slice(j-4,j+4).map(n=>n/100)
 const length=Math.hypot(bx-x,bz-z),u=(bx-x)/length,v=(bz-z)/length
 const pad=Math.max(w,bw)+1
 const piece={x,z,w,h,u,v,length,dw:(bw-w)/length,dh:(bh-h)/length}
 for(let i=Math.floor((Math.min(x,bx)-pad)/500);i<=Math.floor((Math.max(x,bx)+pad)/500);i++)
 for(let k=Math.floor((-Math.max(z,bz)-pad)/500);k<=Math.floor((-Math.min(z,bz)+pad)/500);k++){
  const key=i*65536+k
  if(!decks.has(key))decks.set(key,[])
  decks.get(key).push(piece)
 }
}
function covered(list,x,z,y,u,v,grade,offset){
 for(const t of list){
  if(Math.abs(u*t.u+v*t.v)<.969)continue
  const a=x-t.x,b=z-t.z,s=a*t.u+b*t.v
  if(s<-.12||s>t.length+.12||Math.abs(a*t.v-b*t.u)>t.w+s*t.dw+.1)continue
  const above=t.h+s*t.dh-y
  // Keep a lower parallel road if its centreline is distinct. Allow
  // for rounding of positions to decimetres in adjacent tiles.
  const centre=a*t.v-b*t.u-offset*(u*t.u+v*t.v)
  if(above>=4.5&&Math.abs(centre)>=.23)continue
  if(above>.05||grade>Math.abs(t.dh)+.025)return true
 }
 return false
}
import {freeway,laneWidth} from './freeway.js'
// How far before and after corner i of a road its curve starts (decimetres),
// or 0 where the corner stays: at a junction, nearly straight, or so sharp
// that the inner edge would fold over. The curve is a quadratic through the
// corner, so its middle passes half of t*sin(turn/2) inside it: at most .4 m.
export function bend(q,i,w,nodes){
  if(i<2||i>q.length-4)return 0;
  const at=i=>nodes.get(q[i]*16384+q[i+1]);
  if(at(i)?.n!==2)return 0;
  const ax=q[i]-q[i-2],ay=q[i+1]-q[i-1],bx=q[i+2]-q[i],by=q[i+3]-q[i+1];
  const A=Math.hypot(ax,ay),B=Math.hypot(bx,by);
  if(A<10||B<10)return 0;
  const half=Math.abs(Math.atan2(ax*by-ay*bx,ax*bx+ay*by))/2;
  if(half<.015||half>.6)return 0;
  // A piece is shared with the corner at its other end. Lines stop short of
  // a junction, and the curve has to start after that.
  const room=(L,j)=>{const n=at(j)?.n;return n===2?L/2:n>=3?L-at(j).w*.5-2:L-2};
  const t=Math.min(room(A,i-2),room(B,i+2),8/Math.sin(half),150);
  return t<10||t/Math.tan(half)<w*.5+20?0:t;
}
// Directed motorway pieces share the same keys as lane paint and traffic.
// Keep the tile-local paths so collector lanes are never treated as medians.
export function motorways(roads,i,j){
  const ways=new Map();
  for(const [kind,w,q] of roads){
    if(kind!=='M'||w<75||q.length<4)continue;
    const lanes=freeway(i*5000+q[0],j*5000+q[1],i*5000+q.at(-2),j*5000+q.at(-1));
    if(lanes)ways.set(q,{w,lanes});
  }
  return ways;
}

// In tile decimetres, reject trunks on a driving lane or on the paved
// shoulder (17 dm plus 4 dm trunk clearance). Keep the original tree seeds.
export function onMotorway(ways,x,y){
  for(const [q,{w}] of ways){
    const r=w/2+21;
    for(let i=2;i<q.length;i+=2){
      const a=q[i-2]-x,b=q[i-1]-y,c=q[i]-x,d=q[i+1]-y;
      if(Math.min(a,c)>r||Math.max(a,c)<-r||Math.min(b,d)>r||Math.max(b,d)<-r)continue;
      const u=c-a,v=d-b,t=Math.max(0,Math.min(1,-(a*u+b*v)/(u*u+v*v||1)));
      if((a+t*u)**2+(b+t*v)**2<r*r)return true;
    }
  }
  return false;
}

// Test both ends of the proposed barrier against opposing
// pavement. Avoid narrow overlaps, ramps, joins and parallel collector lanes.
function facesMedian(ways,q,w,lanes,p,r){
  const dx=r[0]-p[0],dy=p[2]-r[2],L=Math.hypot(dx,dy);
  if(L<.01)return false;
  const u=Math.sign(lanes)*dx/L,v=Math.sign(lanes)*dy/L;
  for(const t of [.12,.88]){
    const x=(p[0]+dx*t)*10+v*(w/2+2.4),y=(-p[2]+dy*t)*10-u*(w/2+2.4);
    if(x<Math.abs(v)*(w/2+5)||x>5000-Math.abs(v)*(w/2+5)||
       y<Math.abs(u)*(w/2+5)||y>5000-Math.abs(u)*(w/2+5))return false;
    let best=180,opposing=false;
    for(const [other,r] of ways){
      if(other===q)continue;
      for(let k=2;k<other.length;k+=2){
        const a=other[k-2]-x,b=other[k-1]-y,A=other[k]-other[k-2],B=other[k+1]-other[k-1];
        const den=A*u+B*v;
        if(Math.abs(den)<.01)continue;
        const f=-(a*u+b*v)/den;
        if(f<0||f>1)continue;
        const offset=(b+f*B)*u-(a+f*A)*v;
        if(offset<=0)continue;
        const gap=offset-(r.w+w)/2;
        if(gap>=best)continue;
        best=gap;
        opposing=gap>=13&&Math.abs(r.lanes)>=2&&Math.sign(r.lanes)*den<-.97*Math.hypot(A,B);
      }
    }
    if(!opposing)return false;
  }
  return true;
}

const sideConcrete=[.34,.33,.31],capConcrete=[.55,.53,.48];
function medianWall(m,a,b,c,d,previous){
  // Local ground can be banked. Bed each foot slightly into the pavement,
  // taper the sides to a narrow coping and keep the top level across it.
  const foot=p=>[p[0],p[1]-.085,p[2]];
  const head=(p,q)=>[p[0]*.72+q[0]*.28,(p[1]+q[1])*.5+.82,p[2]*.72+q[2]*.28];
  const A=head(a,d),B=head(b,c),C=head(c,b),D=head(d,a);
  m.quad(A,B,C,D,capConcrete);
  m.quad(foot(a),foot(b),B,A,sideConcrete);
  m.quad(foot(c),foot(d),D,C,sideConcrete);
  if(!previous)m.quad(foot(d),foot(a),A,D,sideConcrete);
  return [foot(b),foot(c),C,B,sideConcrete];
}

// Tile coordinates and widths are decimetres. Paint curbs into the terrain texture.
// Under lane paint, once per detailed tile. Keep repairs and tyre paths
// inside the original asphalt. No extra road mesh, alpha passes or lights.
export function roadWear(g,roads,S,nodes,highways){
  if(S<1024)return
  const scale=S/5000,wear=new Path2D(),patch=new Path2D()
  let worn=false,repaired=false
  for(const [type,w,q] of roads){
    if(type==='s'||type==='v'||w<67)continue
    const directed=highways?.get(q)?.lanes
    const count=directed?Math.abs(directed):w>=130?4:2
    const pitch=directed?10*laneWidth(w/10,directed):w*(count===4?.24:.48)
    if(pitch<27||pitch>50)continue
    for(let j=2;j<q.length;j+=2){
      const x=q[j-2],y=q[j-1],dx=q[j]-x,dy=q[j+1]-y,L=Math.hypot(dx,dy)
      if(L<90)continue
      const start=nodes.get(x*16384+y),end=nodes.get(q[j]*16384+q[j+1])
      // Clear intersections and the curves filleted by bend().
      const a=start?.n>2?start.w*.65:j>2?bend(q,j-2,w,nodes):0
      const b=L-(end?.n>2?end.w*.65:j+2<q.length?bend(q,j,w,nodes):0)
      if(b-a<80)continue
      const u=dx/L,v=dy/L
      const stroke=(p,o,s,t)=>{
        p.moveTo((x+u*s-v*o)*scale,S-(y+v*s+u*o)*scale)
        p.lineTo((x+u*t-v*o)*scale,S-(y+v*t+u*o)*scale)
      }
      const seed=Math.abs((x*73856093^y*19349663^q[j]*83492791^q[j+1])>>>0)
      for(let lane=0;lane<count;lane++){
        const centre=(lane+.5-count*.5)*pitch
        for(const side of [-1,1])stroke(wear,centre+side*7.6,a,b)
        worn=true
        if(lane===seed%count&&b-a>150&&(seed>>>7)%3===0){
          const s=a+20+(b-a-115)*((seed>>>12)%97)/96
          stroke(patch,centre+(seed%7-3),s,s+24+(seed>>>16)%45)
          repaired=true
        }
      }
    }
  }
  if(worn){g.lineWidth=4.6*scale;g.strokeStyle='rgba(28,28,30,.19)';g.stroke(wear)}
  if(repaired){
    const cap=g.lineCap
    g.lineCap='butt';g.lineWidth=19*scale;g.strokeStyle='rgba(32,33,36,.26)';g.stroke(patch);g.lineCap=cap
  }
}

export function paintRoads(g,roads,S,nodes,highways,wear=false){
  const k=S/5000, detail=S>=1024, groups=new Map();
  // Count the junctions first: a corner is rounded only where nothing joins.
  nodes??=new Map();
  for(const [type,w,q] of roads){
    if(type==='v'||type==='s'||q.length<4)continue;
    for(let i=0;i<q.length;i+=2){
      const x=q[i],y=q[i+1],id=x*16384+y;
      let node=nodes.get(id);
      if(!node){node={x,y,n:0,w};nodes.set(id,node)}
      node.n+=i===0||i===q.length-2?1:2;node.w=Math.max(node.w,w);
    }
  }
  for(const [type,w,q] of roads){
    if(type==='v'||q.length<4)continue;
    const freewayRoad=highways?.has(q),key=type+w+(freewayRoad?'motorway':'');
    let r=groups.get(key);
    if(!r){r={type,w,freewayRoad,path:new Path2D()};groups.set(key,r)}
    r.path.moveTo(q[0]*k,S-q[1]*k);
    for(let i=2;i<q.length;i+=2){
      const x=q[i],y=q[i+1],t=type==='s'?0:bend(q,i,w,nodes);
      if(!t){r.path.lineTo(x*k,S-y*k);continue}
      const a=t/Math.hypot(x-q[i-2],y-q[i-1]),b=t/Math.hypot(q[i+2]-x,q[i+3]-y);
      r.path.lineTo((x+(q[i-2]-x)*a)*k,S-(y+(q[i-1]-y)*a)*k);
      r.path.quadraticCurveTo(x*k,S-y*k,(x+(q[i+2]-x)*b)*k,S-(y+(q[i+3]-y)*b)*k);
    }
  }
  const stroke=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w*k;g.stroke(p)};
  // Outer layers first so side streets open cleanly into the main pavement.
  const batch=[...groups.values()].sort((a,b)=>a.w-b.w);
  for(const {type,w,path,freewayRoad} of batch)if(type!=='s'){
    // Use the existing roadside strip for asphalt on motorways. Keep the
    // footprint unchanged so this never extends paving towards the rails.
    if(freewayRoad){stroke(path,w+34,'#434449');continue}
    if(detail)stroke(path,w+40,'#77756c');
    stroke(path,w+34,'#bdb9ac');
    if(detail)stroke(path,w+7,'#ded9c9');
  }
  for(const {type,w,path,freewayRoad} of batch){
    if(freewayRoad){stroke(path,w-9,'#56575a');continue}
    const service=type==='s';
    if(detail&&!service)stroke(path,w,'#444446');
    stroke(path,detail&&!service?w-6:w,service?'#777571':type==='m'?'#656461':'#515154');
    if(detail&&!service&&w>=75)stroke(path,w-22,type==='m'?'#696866':'#58585a');
  }
  if(detail&&wear)roadWear(g,roads,S,nodes,highways)
}

// At a shallow fork the two paved widths overlap beyond the junction.
// Follow each arm through short shape segments, stopping at the next junction.
// Only consider connected roads, so an overpass cannot erase paint below.
function forks(roads,nodes){
  const graph=new Map(),cuts=new Map(),dividers=[];
  function link(a,b,q,i,w){
    let list=graph.get(a);if(!list)graph.set(a,list=[]);
    const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    list.push({a,b,q,i,r:w*.05,u:dx/L,v:dy/L,len:L*.1});
  }
  for(const [t,w,q] of roads)if(t==='M'&&w>=75){
    let a;
    for(let i=0;i<q.length;i+=2){
      const b=nodes.get(q[i]*16384+q[i+1]);
      if(a&&b&&a!==b){link(a,b,q,i,w);link(b,a,q,i,w)}
      a=b;
    }
  }
  function arm(e){
    const path=[];
    for(let d=0;e&&d<60&&path.length<12;){
      path.push(e);d+=e.len;
      const next=graph.get(e.b);
      if(e.b.n!==2||next.length!==2)break;
      e=next.find(n=>n.b!==e.a);
    }
    return path;
  }
  function pair(path,other){
    for(const e of path){
      let map=cuts.get(e.q);if(!map)cuts.set(e.q,map=new Map());
      let list=map.get(e.i);if(!list)map.set(e.i,list=[]);
      for(const f of other)if(!list.some(g=>g.q===f.q&&g.i===f.i))list.push(f);
    }
  }
  // A short split can be narrower than the drawn pavement. Use one
  // divider only when it stays inside both arms all the way to the join.
  function divider(p,q){
    const a=p[0].a,b=p.at(-1).b;
    if(b!==q.at(-1).b||b.n!==3||a.x>b.x||(a.x===b.x&&a.y>=b.y))return;
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<140||len>600)return;
    const side=n=>((n.x-a.x)*dy-(n.y-a.y)*dx)/len;
    const fits=(path,sign)=>path.every(e=>e.r<6.5&&e.u*dx+e.v*dy>.7*len&&
      [e.a,e.b].every(n=>sign*side(n)>=0&&Math.abs(side(n))<e.r*10-2));
    const sign=Math.sign(side(p[0].b));
    if(!sign||!fits(p,sign)||!fits(q,-sign))return;
    dividers.push(['divider',80,[a.x,a.y,b.x,b.y]]);
    for(const e of [...p,...q])cuts.get(e.q).get(e.i).divided=true;
  }
  for(const [node,arms] of graph)if(node.n>=3){
    for(let i=0;i<arms.length;i++)for(let j=0;j<i;j++){
      const a=arms[i],b=arms[j];
      if(a.u*b.u+a.v*b.v<.5)continue;
      const p=arm(a),q=arm(b);pair(p,q);pair(q,p);
      if(node.n===3)divider(p,q);
    }
  }
  return {cuts,dividers};
}

// Project the stripe onto the other road's along/across axes. Clip its
// parameter interval against both edges and ends of the pavement.
function overlap(f,x,y,u,v,width,lo,hi){
  x-=f.a.x*.1;y-=f.a.y*.1;
  const along=x*f.u+y*f.v,across=y*f.u-x*f.v;
  const a=u*f.u+v*f.v,b=v*f.u-u*f.v,r=f.r+width+.1;
  if(Math.abs(a)<1e-7){if(along<-.2||along>f.len+.2)return}
  else{
    const s=(-.2-along)/a,t=(f.len+.2-along)/a;
    lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));
  }
  if(Math.abs(b)<1e-7){if(Math.abs(across)>r)return}
  else{
    const s=(-r-across)/b,t=(r-across)/b;
    lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));
  }
  if(hi>lo)return [lo,hi];
}

// Follow the same two triangles per grid cell as World.build. Split each strip
// at grid lines and cell diagonals to avoid bridging over an underpass.
export function markRoads(m,d,nodes,iTile,jTile,highways,onlyMotorways=false){
  const {cuts,dividers}=forks(d.r,nodes);
  const n=d.n,step=500/(n-1),h=d.h,white=[.69,.68,.6],yellow=[.88,.54,.065];
  // A generous 30% bound keeps ordinary road crowns and local grades.
  // Check the two long edges only. A hillside may slope steeply across
  // the road while a stripe along the road still runs level.
  const ramps=decks.get(iTile*65536+jTile)
  const flat=(p,q)=>(q[1]-p[1])**2<=.09*((q[0]-p[0])**2+(q[2]-p[2])**2)+1e-12;
  const flipped=d.flip&&new Set(d.flip);
  const point=(x,y)=>{
    const u=x/step,v=y/step,i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v));
    const a=u-i,b=v-j,k=i+j*n;
    const z=flipped?.has(k)?(a+b<=1?(1-a-b)*h[k]+a*h[k+1]+b*h[k+n]
      :(a+b-1)*h[k+n+1]+(1-a)*h[k+n]+(1-b)*h[k+1]):(1-Math.max(a,b))*h[k]+Math.min(a,b)*h[k+n+1]+(a>b?(a-b)*h[k+1]:(b-a)*h[k+n]);
    return [x,z*.1+.035,-y];
  };
  if(iTile===45&&jTile===40&&highways?.size)pickeringMasts(m,point);
  for(const [type,w,q] of dividers.length?d.r.concat(dividers):d.r){
    if(onlyMotorways&&!highways?.has(q))continue;
    if(type!=='divider'&&(type!=='M'||w<75))continue;
    const x0=iTile*5000,y0=jTile*5000;
    const lanes=type==='M'&&Number.isFinite(x0)?freeway(x0+q[0],y0+q[1],x0+q.at(-2),y0+q.at(-1)):0;
    let phase=0;
    const gap=i=>{const node=nodes.get(q[i]*16384+q[i+1]);return node?.n>=3?node.w*.05:0};
    const curve=i=>type==='M'?bend(q,i,w,nodes):0;
    for(let i=2;i<q.length;i+=2){
      const x=q[i-2]/10,y=q[i-1]/10,dx=q[i]/10-x,dy=q[i+1]/10-y,L=Math.hypot(dx,dy);
      if(L<.05)continue;
      const u=dx/L,v=dy/L,cross=cuts.get(q)?.get(i);
      const from=curve(i-2)/10,to=curve(i)/10;
      const start=from||gap(i-2),end=L-(to||gap(i));
      const stripe=(offset,width,color,dashed=false,guard=false)=>{
        lay(x-v*offset,y+u*offset,u,v,start,end,cross);
        if(!to)return;
        // Join points on the curve at this offset, so every line stays whole.
        const nx=q[i+2]/10-x-dx,ny=q[i+3]/10-y-dy,l=Math.hypot(nx,ny),U=nx/l,V=ny/l;
        const both=[...cross??[],...cuts.get(q)?.get(i+2)??[]];
        const n=Math.max(2,Math.ceil(Math.acos(Math.min(1,u*U+v*V))/.09));
        let px,py,run=L-to;
        for(let j=0;j<=n;j++){
          const t=j/n;let tx=u*(1-t)+U*t,ty=v*(1-t)+V*t;const m=Math.hypot(tx,ty);tx/=m;ty/=m;
          const X=x+dx-u*to*(1-t)**2+U*to*t*t-ty*offset,Y=y+dy-v*to*(1-t)**2+V*to*t*t+tx*offset;
          if(j){
            const ex=X-px,ey=Y-py,e=Math.hypot(ex,ey);
            // s keeps counting from the start of the piece for the dashes.
            if(e>.01)lay(px-ex/e*run,py-ey/e*run,ex/e,ey/e,run,run+e,both);
            run+=e;
          }
          px=X;py=Y;
        }
        function lay(X,Y,u,v,start,end,cross){
        // Keep paint off the skirts at tile edges.
        const at=(s,w)=>point(Math.min(500,Math.max(0,X+s*u-v*w)),Math.min(500,Math.max(0,Y+s*v+u*w)));
        const next=(x,v)=>Math.abs(v)<1e-7?Infinity:((v>0?Math.floor(x/step+1e-6)+1:Math.ceil(x/step-1e-6)-1)*step-x)/v;
        const blocked=cross?.map(f=>overlap(f,X,Y,u,v,width,start,end)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
        let s=start;
        for(let j=0;j<(blocked?.length??0);j++){
          const [lo,hi]=blocked[j];
          if(lo-s>.4)draw(s,lo);
          s=Math.max(s,hi);
        }
        if(!blocked?.length||end-s>.4)draw(s,end);
        function draw(s,end){
         // Only cap exposed ends, never internal terrain subdivisions.
         let cap=null;
         while(s<end-1e-5){
          const r=(s+phase)%10;
          if(dashed&&r>=3){s+=10-r+1e-6;continue}
          const a=X+s*u,b=Y+s*v;
          const len=Math.min(end-s,next(a,u),next(b,v),next(a-b,u-v),flipped?next(a+b,u+v):Infinity,dashed?3-r:Infinity);
          if(len<1e-5){s+=1e-5;continue}
          // A mapped road can cross a cut on a separate deck. Its paint
          // belongs to bridge_road on that span. Do not drape a second
          // stripe down the bank. Keep the dash phase across skipped faces.
          const p0=at(s,-width),p1=at(s+len,-width),p2=at(s+len,width),p3=at(s,width);
          const duplicate=ramps&&covered(ramps,iTile*500+a+u*len/2,-jTile*500-b-v*len/2,
           (p0[1]+p1[1]+p2[1]+p3[1])/4,u,-v,Math.abs(p0[1]+p3[1]-p1[1]-p2[1])/(2*len),offset)
          // A stripe outside the tile can collapse onto its edge when
          // clamped. Skip only zero-area quads, preserving the dash phase.
          const collapsed=(p0[0]===p1[0]&&p0[0]===p2[0]&&p0[0]===p3[0])||
            (p0[2]===p1[2]&&p0[2]===p2[2]&&p0[2]===p3[2])
          if(!collapsed&&!duplicate&&flat(p0,p1)&&flat(p2,p3)){
            if(!guard)m.quad(p0,p1,p2,p3,color);
            else if(len>.001&&Math.abs(p0[1]-p3[1])<.16&&Math.abs(p1[1]-p2[1])<.16&&
                    Math.hypot(p0[0]-p3[0],p0[2]-p3[2])>.455&&
                    Math.hypot(p1[0]-p2[0],p1[2]-p2[2])>.455&&
                    facesMedian(highways,q,w,lanes,at(s,0),at(s+len,0)))
              cap=medianWall(m,p0,p1,p2,p3,cap);
            else if(cap){m.quad(...cap);cap=null}
          }else if(cap){m.quad(...cap);cap=null}
          s+=len;
         }
         if(cap)m.quad(...cap);
        }
        }
      };
      if(type==='divider'){stripe(0,.095,yellow);continue}
      if(lanes){
        // Positive offsets point left in east/north coordinates.
        if(highways?.has(q)&&Math.abs(lanes)>=2)
          stripe(Math.sign(lanes)*(w*.05+.24),.23,null,false,true);
        const count=Math.abs(lanes),pitch=laneWidth(w/10,lanes);
        for(let k=1;k<count;k++)stripe((k-count/2)*pitch,.09,white,true);
        for(const sign of [-1,1])stripe(sign*(w*.05-.52),.075,sign*lanes>0?yellow:white);
        phase=(phase+L)%10;
        continue;
      }
      if(w>=130){
        stripe(-.14,.075,yellow);stripe(.14,.075,yellow);
        for(const sign of [-1,1])stripe(sign*w*.024,.09,white,true);
      }else if(!cross?.divided)stripe(0,.095,yellow);
      for(const sign of [-1,1])stripe(sign*(w*.05-.52),.075,white);
      phase=(phase+L)%10;
    }
  }
}
// MTO Pickering collector expansion and CN crossing, October 1993 design
// notice, p.4. Mast locations and height estimated in the mapped separator.
// Keep clear of the existing lamp footprints and the adjacent travel lanes.
function pickeringMasts(m,point){
  const steel=[.34,.36,.38],frame=[.18,.19,.21],lens=[.79,.8,.76];
  for(const [x,y] of [[93,19.7],[228,107.3],[334,176.1],[431,238]]){
    const [,base,z]=point(x,y),h=base+27;
    m.box(x,base+.36,z,.95,1.02,.95,sideConcrete);
    const rim=(a,r,H)=>[x+Math.cos(a)*r,H,z+Math.sin(a)*r];
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,b=(k+1)*Math.PI/3;
      m.quad(rim(b,.28,base+.8),rim(a,.28,base+.8),rim(a,.105,h),rim(b,.105,h),steel);
      const [u,,v]=rim(a,1.04,h);
      m.box(u,h-.09,v,.71,.22,.45,frame,-a);
      m.box(u,h-.215,v,.6,.04,.36,lens,-a);
      if(k<3)m.box(x,h,z,2.1,.13,.12,steel,-a);
    }
    m.box(x,h+.17,z,.29,.24,.29,frame);
  }
}
