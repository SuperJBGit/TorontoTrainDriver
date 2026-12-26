// One owner for every bit of platform. The bake pads each mapped platform, so neighbours can lie on each other, and a
// platform can be mapped twice. The higher deck (else the bigger one) owns shared ground: the other is cut back along one of
// its edges, or, if it lies inside, not drawn at all. Plain geometry, so tools/owners.mjs checks the same outlines.
import{east,south}from'./corridor_tile.js';
const STEP=.2;
const area=q=>Math.abs(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2;
const box=q=>[Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))];
/** where the line z crosses q, in order: q is inside between the 1st and 2nd, the 3rd and 4th, and so on */
const spans=(q,z)=>{const x=[];for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if(a[1]>z!==b[1]>z)x.push((b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])}return x.sort((u,v)=>u-v)};
/** m2 that two outlines [[x,z,..],..] share: points of a STEP grid, counted a row at a time (a point by point test took seconds) */
export function shared(a,b){const A=box(a),B=box(b),x0=Math.max(A[0],B[0])+STEP/2,x1=Math.min(A[2],B[2]),z1=Math.min(A[3],B[3]);let n=0;
  if(x0<x1)for(let z=Math.max(A[1],B[1])+STEP/2;z<z1;z+=STEP){const P=spans(a,z),Q=spans(b,z);
    for(let i=0;i<P.length;i+=2)for(let j=0;j<Q.length;j+=2){const l=Math.max(P[i],Q[j],x0),h=Math.min(P[i+1],Q[j+1],x1);if(h>l)n+=Math.max(0,Math.ceil((h-x0)/STEP-1e-6)-Math.ceil((l-x0)/STEP-1e-6))}}
  return n*STEP*STEP}
/** what is left of q on the outer side of the line through u along (nx,nz); each point keeps the number of the edge it starts */
function cut(q,u,nx,nz){const out=[],d=p=>(p[0]-u[0])*nx+(p[1]-u[1])*nz;
  for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],da=d(a),db=d(b);if(da>=0)out.push(a);
    if(da>=0!==db>=0){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,da>=0?-1:a[2]])}}
  return out}
/** B without what it shares with A, and the line it was cut at; null when A has nearly all of it */
function without(B,A,over){const full=area(B);if(over>.8*full)return null;const turn=A.reduce((s,a,i)=>{const b=A[(i+1)%A.length];return s+a[0]*b[1]-b[0]*a[1]},0)>0?1:-1;let best=B,least=over*2+6,line;
  for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;
    const n=[(b[1]-a[1])/l*turn,(a[0]-b[0])/l*turn],q=cut(B,a,...n),lost=full-area(q);if(q.length>2&&lost<least&&!shared(q,A)){best=q;least=lost;line=[a[0],a[1],...n]}}
  return{q:best,line}}
/** route.json platforms -> for each, null if it is not drawn, else {q: drawn outline [[x,z,edge],..] in world metres,
 *  cuts: [[x,z,nx,nz],..] lines the mapped outline was cut back to, keeping the side n points to} */
export function outlines(platforms){const P=platforms.map(p=>{const q=[];for(let i=0;i<p[4].length;i+=2)q.push([east(p[4][i],100),south(p[4][i+1],100),i/2]);return{q,cuts:[],z:p[3],top:p[3]+(p[1]?1.22:.3),area:area(q)}});
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){let a=P[i],b=P[j];if(!a.q||!b.q||Math.abs(a.z-b.z)>1.5)continue;const over=shared(a.q,b.q);if(!over)continue;
    if(b.top-a.top>.1||Math.abs(b.top-a.top)<=.1&&b.area>a.area)[a,b]=[b,a];const w=without(b.q,a.q,over);b.q=w&&w.q;if(w?.line)b.cuts.push(w.line)}
  return P.map(p=>p.q&&{q:p.q,cuts:p.cuts})}

// The mapped polygon fixes the station frame, grade and platform furniture.
// Only the deck uses the closer fit to the rails. The third value on each
// point is its old edge number, keeping fences on the back of the platform.
export function deckOutline(pf,points,cuts){
  if(!points)return pf;
  let q=points.map(([x,y,i])=>[east(x,1000),south(y,1000),i]);
  // Reuse the same boundaries that remove overlap between adjacent decks.
  for(const [x,z,nx,nz] of cuts){
    const side=p=>(p[0]-x)*nx+(p[1]-z)*nz,next=[];
    for(let i=0;i<q.length;i++){
      const a=q[i],b=q[(i+1)%q.length],u=side(a),v=side(b);
      if(u>=0)next.push(a);
      if((u>=0)!==(v>=0)){
        const t=u/(u-v);
        next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),u>=0?-1:a[2]]);
      }
    }
    q=next;
  }
  const P=q.map(([x,z])=>[x-pf.ox,z-pf.oz]),edge=q.map(p=>p[2]);
  return {...pf,P,n:P.length,edge,refined:true};
}
