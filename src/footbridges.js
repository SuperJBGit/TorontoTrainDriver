// Draws the foot and cycle bridges of footbridge_data.js into the bridge meshes of the tile where their middle lies.
import{unionWest}from'./union_west.js';import{CON,CON2,GALV,STEEL,panel,column,beam}from'./bridge_kit.js';import{FOOT}from'./footbridge_data.js';
const YELLOW=[.86,.74,.36],SAND=[.62,.54,.42],TUBE=[.62,.64,.65],WHITE=[.78,.79,.78],BLACK=[.075,.075,.08],WOOD=[.36,.32,.27],GREEN=[.10,.36,.22],PANE=[.30,.38,.41],ROOF=[.17,.18,.19];
const LOOK={pape:{deck:CON2,edge:CON,thick:.36,rail:GALV},ribs:{deck:SAND,edge:GALV,thick:.45,h:2.2},arch:{deck:SAND,edge:STEEL,thick:.5,h:1.4},hall:{deck:CON2,edge:WHITE,thick:.35},old:{deck:WOOD,edge:BLACK,thick:.4,h:1.35,rail:BLACK},girder:{deck:CON2,edge:CON2,thick:.75,h:1.3,rail:GREEN},vault:{deck:CON2,edge:[.50,.49,.46],thick:.8},wide:{deck:[.50,.49,.47],edge:CON,thick:1.15,h:1.35},tara:{deck:CON2,edge:STEEL,thick:.45,h:1.2,rail:GALV},plain:{deck:CON2,edge:STEEL,thick:.45,h:2.0}};
/** a path in plan: at(s,b) is the point s metres along it and b to its left; corners are mitred */
export class Way{
  constructor(p){this.p=p;this.s=[0];this.d=[];for(let i=1;i<p.length;i++){const e=p[i][0]-p[i-1][0],n=p[i][1]-p[i-1][1],l=Math.hypot(e,n);this.d.push([e/l,n/l]);this.s.push(this.s[i-1]+l)}this.len=this.s.at(-1)}
  dir(s){let i=0;while(i<this.d.length-1&&s>this.s[i+1])i++;return this.d[i]}
  at(s,b=0){let i=0;while(i<this.d.length-1&&s>this.s[i+1])i++;const d=this.d[i],k=s-this.s[i];
    for(const j of[i,i+1])if(j>0&&j<this.d.length&&Math.abs(s-this.s[j])<1e-3){const a=this.d[j-1],c=this.d[j],n=[-a[1]-c[1],a[0]+c[0]],l=Math.hypot(...n),m=b/Math.max(.35,(n[0]*-a[1]+n[1]*a[0])/l);return[this.p[j][0]+n[0]/l*m,this.p[j][1]+n[1]/l*m]}
    return[this.p[i][0]+d[0]*k-d[1]*b,this.p[i][1]+d[1]*k+d[0]*b]}
}
export const height=(deck,s)=>{for(let i=1;i<deck.length;i++)if(s<=deck[i][0]||i===deck.length-1){const[a,y]=deck[i-1],[b,z]=deck[i];return y+(z-y)*Math.max(0,Math.min(1,(s-a)/(b-a)))}};
export const middle=f=>{const w=new Way(f.path);return w.at(f.over?(f.over[0]+f.over[1])/2:w.len/2)};
const inTile=(f,i,j)=>{const m=middle(f);return Math.floor(m[0]/500)===i&&Math.floor(m[1]/500)===j};
export const hasFoot=(i,j)=>FOOT.some(f=>inTile(f,i,j));
export function footbridges(O,[ox,oz]){const i=Math.round(ox/500),j=Math.round(-oz/500);for(const f of FOOT)if(inTile(f,i,j))bridge(O,f,ox,oz);unionWest(O,[ox,oz])}
export function bridge(O,f,ox,oz){
  const L=LOOK[f.look],W=new Way(f.path),w=f.w,at=(p,y)=>[p[0]-ox,y,-p[1]-oz],P=(s,b,y)=>at(W.at(s,b),height(f.deck,s)+y),rail=L.rail??STEEL;
  // a face that looks along v, whichever way round its corners are given
  const face=(M,a,b,c,d,v,col)=>{const g=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],h=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];(g[1]*h[2]-g[2]*h[1])*v[0]+(g[2]*h[0]-g[0]*h[2])*v[1]+(g[0]*h[1]-g[1]*h[0])*v[2]<0?M.quad(d,c,b,a,col):M.quad(a,b,c,d,col)};
  const away=(a,b)=>[a[0]-b[0],0,a[2]-b[2]];
  /** a piece of deck between two cross-sections [left, right] of points, t thick */
  const slab=([a,b],[c,d],t,top,edge)=>{const dn=(p,k=t)=>[p[0],p[1]-k,p[2]];face(O.S,a,b,d,c,[0,1,0],top);face(O.S,dn(a),dn(b),dn(d),dn(c),[0,-1,0],CON);face(O.S,dn(a),dn(c),dn(c,-.1),dn(a,-.1),away(a,b),edge);face(O.S,dn(b),dn(d),dn(d,-.1),dn(b,-.1),away(b,a),edge)};
  const fence=(a,b,h,col=rail)=>{panel(O.F,a,b,.12,h,col===STEEL?GALV:col);const up=(p,y)=>[p[0],p[1]+y,p[2]];beam(O.D,up(a,h),up(b,h),.07,.07,col);if(h>1.5)beam(O.D,up(a,1.05),up(b,1.05),.05,.05,col);beam(O.D,a,up(a,h),.06,.06,col)};
  if(f.underpass){
    // Only the two stair mouths can be seen from the train. Keep the
    // terrain intact and shade the treads into the opening at grade.
    for(const [k,end] of f.underpass.entries()){
      const s=k?W.len:0,dir=k?1:-1,base=end.level;
      const q=(a,b,h)=>at(W.at(s+dir*a,b),base+h);
      const strip=(a,b,h,z,col,r=w)=>face(O.S,q(a,-r,h),q(a,r,h),q(b,r,z),q(b,-r,z),[0,1,0],col);
      const span=6.6,lip=.19;
      for(let i=0;i<18;i++){
        const a=i*span/18,b=(i+1)*span/18,v=.035+.35*(i/18)**2;
        strip(a,b-.045,lip,lip,[v,v,v]);
        strip(b-.045,b,lip,lip,[v*1.32,v*1.32,v*1.32]);
      }
      // Smooth lip outside the stair, then continue to the local curb.
      strip(span,span+2,lip,.12,CON2,w+.2);
      strip(span+2,end.run,.12,end.curb-base,CON2,w+.2);
      const edge=(a,b,c,d)=>{
        const rail=(t,h)=>q(a+(c-a)*t,b+(d-b)*t,h);
        beam(O.S,rail(0,-.045),rail(1,-.045),.27,.99,CON,true);
        for(const h of [.48,.89,1.36])beam(O.S,rail(0,h),rail(1,h),.075,.075,WHITE,true);
        const n=Math.ceil(Math.hypot(c-a,d-b)/.22);
        for(let i=0;i<n;i++){
          const size=i%6?.033:.066;
          beam(O.D,rail(i/n,.45),rail(i/n,1.36),size,size,GALV);
        }
      };
      edge(0,-w,0,w);
      for(const side of [-1,1]){
        edge(0,side*w,span,side*w);
        beam(O.S,q(span,side*w,.44),q(span,side*w,1.36),.075,.075,WHITE,true);
        for(const t of [0,span/2,span])
          beam(O.D,q(t,side*(w-.2),.2),q(t,side*(w-.2),1),.055,.055,STEEL);
        beam(O.D,q(0,side*(w-.2),1),q(span,side*(w-.2),1),.065,.065,STEEL);
      }
    }
    return;
  }
  // stations: every bend of path and deck, and no more than 4 m apart
  const cut=[...new Set([...W.s,...f.deck.map(d=>Math.min(d[0],W.len))])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.05),S=[cut[0]];for(let i=1;i<cut.length;i++){const n=Math.ceil((cut[i]-cut[i-1])/4);for(let k=1;k<=n;k++)S.push(k===n?cut[i]:cut[i-1]+(cut[i]-cut[i-1])*k/n)}
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];slab([P(a,w,0),P(a,-w,0)],[P(b,w,0),P(b,-w,0)],L.thick,L.deck,L.edge);if(L.h)for(const s of[1,-1])fence(P(a,s*(w-.08),0),P(b,s*(w-.08),0),L.h)}
  for(const[s,k]of[[0,-1],[W.len,1]]){const a=P(s,w,0),b=P(s,-w,0),d=W.dir(s);face(O.S,a,b,[b[0],b[1]-L.thick,b[2]],[a[0],a[1]-L.thick,a[2]],[d[0]*k,0,-d[1]*k],L.edge)}
  // piers: two columns and a crosshead, down to well under the ground
  for(const at0 of f.piers??[]){const[s,legs]=Array.isArray(at0)?at0:[at0];const y=height(f.deck,s)-L.thick,d=W.dir(s),c=W.at(s),low=y-14;const ang=Math.atan2(d[1],d[0]);
    if(f.look==='old'){trestle(s,y);continue}
    const wide=f.look==='girder'||f.look==='pape',x=at(c,0);O.S.box(x[0],y-.25,x[2],wide?1:.6,.5,w*2-.1,wide?CON:L.edge===WHITE?CON:L.edge,ang);
    for(const b of legs??(wide?[0]:w>4?[w-.8,w/3,-w/3,.8-w]:[w-.5,.5-w])){const q=at(W.at(s,b),0);wide?O.S.box(q[0],(y+low)/2-.25,q[2],.9,y-low-.4,w*1.5,CON,ang):column(O.S,q[0],q[2],low,y-.45,.24,.24,f.look==='ribs'||w>3?CON:STEEL,8)}}
  /** riveted trestle of the old bridge: two leaning legs, ties and crosses */
  function trestle(s,y){const y0=y-7.6,l=b=>P(s,b,0),leg=(b,h)=>{const t=(y-h)/(y-y0),q=W.at(s,b*(w+.9*t));return at(q,h)};for(const b of[1,-1])beam(O.S,leg(b,y0),leg(b,y),.32,.32,BLACK);
    for(const h of[y-.2,y-3.4,y-6.6])beam(O.S,leg(1,h),leg(-1,h),.18,.26,BLACK);for(const[h,g]of[[y-.2,y-3.4],[y-3.4,y-6.6]]){beam(O.D,leg(1,h),leg(-1,g),.1,.1,BLACK);beam(O.D,leg(-1,h),leg(1,g),.1,.1,BLACK)}}
  if(f.look==='ribs'){ // curved ribs, leaning one way and the other, from the deck's edge to nodes over its middle
    const[a,b]=f.over,n=Math.round((b-a)/3.6),e=(b-a)/n,TOP=4.5,rib=(k,m,s)=>{let p=null;for(let i=0;i<=6;i++){const t=i/6*1.95,q=P(a+e*(k+(m-k)*i/6),s*(w+.55)*Math.sin(t)/Math.sin(1.57),-.35+(TOP+.35)*(Math.cos(t)-Math.cos(1.95))/(1-Math.cos(1.95)));if(p)beam(O.S,p,q,.26,.34,YELLOW);p=q}};
    for(let k=1;k<n;k+=2){for(const s of[1,-1]){rib(k,k-1,s);rib(k,k+1,s)}if(k+2<n)beam(O.S,P(a+e*k,0,TOP),P(a+e*(k+2),0,TOP),.26,.26,YELLOW)}
    for(const s of[1,-1])for(let k=0;k<n;k+=4)beam(O.S,P(a+e*k,s*(w+.1),-.4),P(a+e*Math.min(n,k+4),s*(w+.1),-.4),.36,.42,YELLOW);
    // tubes from the ridge to the middle of each rib
    for(let k=1;k<n;k+=2)for(const o of[.5,-.5])if(k+o>1&&k+o<n-1)for(const s of[1,-1])beam(O.D,P(a+e*(k+o),0,TOP),P(a+e*(k+o),s*(w+.55)*Math.sin(.975)/Math.sin(1.57),-.35+(TOP+.35)*(Math.cos(.975)-Math.cos(1.95))/(1-Math.cos(1.95))),.2,.2,YELLOW)}
  if(f.look==='arch'){ // one tube on one side, leaning over the deck, with rods down to its edge
    const[a,b]=f.over,l=b-a,s=f.lean,R=t=>P(a+l*t,s*(w+.2+Math.sin(Math.PI*t)*1.5),-.3+7.6*4*t*(1-t));let p=R(0);for(let i=1;i<=20;i++){const q=R(i/20);beam(O.S,p,q,.55,.55,TUBE);p=q}
    for(let i=2;i<19;i++)beam(O.D,R(i/20),P(a+l*i/20,s*w,0),.05,.05,TUBE)}
  /** the straight pieces of a stretch: cut at every bend */
  const runs=([a,b])=>{const c=[a,...W.s.filter(s=>s>a+.1&&s<b-.1),b];return c.slice(1).map((s,i)=>[c[i],s])};
  if(f.look==='hall'){ // covered, trusses on both sides with glass behind them
    for(const[a,b]of runs(f.over)){const n=Math.round((b-a)/3.4),e=(b-a)/n,H=3.5,col=f.plain||f.grey?GALV:WHITE,top=f.grey?[.52,.53,.53]:ROOF;
    for(const s of[1,-1]){for(const y of[.05,H])beam(O.S,P(a,s*w,y),P(b,s*w,y),.3,.34,col);
      for(let k=0;k<n;k++){const u=a+e*k,v=u+e;beam(O.S,P(u,s*w,0),P(u,s*w,H),.2,.2,col);beam(O.S,P(u,s*w,k%2?H:.1),P(v,s*w,k%2?.1:H),.2,.2,col)}beam(O.S,P(b,s*w,0),P(b,s*w,H),.2,.2,col);
      const g=[P(a,s*(w-.2),.3),P(b,s*(w-.2),.3),P(b,s*(w-.2),H-.5),P(a,s*(w-.2),H-.5)];O.S.quad(...g,PANE);O.S.quad(g[3],g[2],g[1],g[0],PANE)}
    slab([P(a,w+.5,H+.4),P(a,-w-.5,H+.4)],[P(b,w+.5,H+.4),P(b,-w-.5,H+.4)],.22,top,top)}
    // concrete stair towers: closed below, open at the half landings, a flat roof on struts
    for(const[s,g,l]of f.towers??[]){const d=W.dir(s),ang=Math.atan2(d[1],d[0]),y=height(f.deck,s),bx=(h0,h1,k,o,m,c)=>{const q=at(W.at(s,o),0);O.S.box(q[0],(h0+h1)/2,q[2],l*k,h1-h0,m,c,ang)};
      bx(g-2,g+(y-g)*.45,1,0,w*2+1.6,CON);bx(g,y+2.6,.96,0,w*.9,CON2);bx(g+(y-g)*.62,y+.1,1,0,w*2+1.6,CON);bx(y+1,y+4.2,.12,w+.5,.4,CON);bx(y+1,y+4.2,.12,-w-.5,.4,CON);bx(y+4.2,y+4.5,1.25,0,w*2+2.6,ROOF)}}
  if(f.pickering){
    // OSM plan and surveyed landing arms. Rounded metal screens with actual oval cuts.
    const K=f.pickering,glass=[.055,.175,.205],silver=[.64,.66,.67],trim=[.39,.43,.45]
    const u=(s,b,y)=>P(s,b,y),windows=K.openings
    const gap=s=>{for(const [mid,len] of windows){
      const r=(s-mid)*2/len
      if(Math.abs(r)<1)return 1.22*Math.sqrt(1-r*r)
    }return 0}
    // Two half shells. Keep the steel frame and recessed glass visible inside the apertures.
    const cuts=[...W.s,...windows.flatMap(([a,l])=>Array.from({length:15},(_,i)=>a-l*.5*Math.cos(i*Math.PI/14)))].sort((a,b)=>a-b)
    const stations=[0]
    for(const s of cuts){
      const a=stations.at(-1),n=Math.ceil((s-a)/1.45)
      if(s-a>.012)for(let i=1;i<=n;i++)stations.push(a+(s-a)*i/n)
    }
    for(const side of [-1,1]){
      const surf=(s,h,k,lip=0)=>{
        const g=gap(s),y=2.03+h*(g+(2.62-g)*k)
        // The upper quarter closes over the crown. Lower corners meet the edge beam.
        const r=h<0?3.2-.19*k*k:3.2*Math.sqrt(Math.max(0,1-((y-2.03)/2.62)**2))
        return u(s,side*(r+lip),y)
      }
      for(let i=1;i<stations.length;i++){
        const a=stations[i-1],b=stations[i],d=W.dir((a+b)/2)
        for(const h of [-1,1]){
          const count=h<0?2:5
          for(let k=0;k<count;k++){
            const r=k/count,t=(k+1)/count,v=[-d[1]*side,h*(r+t)/2,-d[0]*side]
            face(O.S,surf(a,h,r),surf(b,h,r),surf(b,h,t),surf(a,h,t),v,silver)
            if(i%2===0&&b-a>.2)face(O.D,surf(a,h,r,.02),surf(a+.075,h,r,.02),surf(a+.075,h,t,.02),surf(a,h,t,.02),v,trim)
          }
        }
      }
      for(const [mid,l] of windows){
        const n=Math.ceil(l/2.5),step=l/n
        for(let i=0;i<n;i++){
          const a=mid-l/2+i*step,b=a+step,d=W.dir((a+b)/2),p=(s,y)=>u(s,side*2.43,y)
          face(O.S,p(a,.55),p(b,.55),p(b,3.46),p(a,3.46),[-d[1]*side,0,-d[0]*side],glass)
          beam(O.S,p(a,i%2?.68:3.36),p(b,i%2?3.36:.68),.15,.14,WHITE)
          beam(O.D,p(a,.61),p(a,3.42),.1,.1,STEEL)
        }
      }
    }
    // Branch corridors use their own surveyed axes. Paths run from low end to landing.
    const enclosed=(path,low,high,r,steps)=>{
      const T=new Way(path),n=Math.max(2,Math.ceil(T.len/3)),q=(s,b,h)=>at(T.at(s,b),low+(high-low)*s/T.len+h)
      const cuts=[...T.s,...Array.from({length:n-1},(_,i)=>T.len*(i+1)/n)].sort((a,b)=>a-b)
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],b=cuts[i],d=T.dir((a+b)/2)
        if(b-a<.001)continue
        slab([q(a,-r,0),q(a,r,0)],[q(b,-r,0),q(b,r,0)],.38,CON2,CON)
        for(const side of [-1,1]){
          const p=(s,y)=>q(s,side*r,y)
          face(O.S,p(a,0),p(b,0),p(b,2.85),p(a,2.85),[-d[1]*side,0,-d[0]*side],glass)
          beam(O.D,p(a,0),p(a,2.85),.13,.13,WHITE)
          beam(O.S,p(a,.22),p(b,.22),.14,.45,CON)
        }
        face(O.S,q(a,r,2.86),q(a,-r,2.86),q(b,-r,2.86),q(b,r,2.86),[0,1,0],silver)
      }
      if(steps)for(const v of [.31,.68]){
        const s=v*T.len,p=q(s,0,-.35)
        column(O.S,p[0],p[2],low-1.3,p[1],.45,.66,CON,8)
      }
    }
    for(const e of K.stairs)enclosed(e.path,e.foot,e.top,1.48,true)
    // Turn the final bay perpendicular to the baked office wall.
    enclosed([[23798.58,20931.77],[23801.76,20933.65],...K.office.path.slice(1)],K.office.top,K.office.top,1.7,false)
    for(const e of K.lifts){
      const [x,,z]=at(e.path.at(-1),0),h=e.top-e.foot+3.65
      enclosed(e.path,e.top,e.top,1.34,false)
      O.S.box(x,e.foot+h/2-.25,z,3.4,h,3.4,glass)
      O.S.box(x,e.top+3.51,z,3.7,.35,3.7,silver)
      for(const a of [-1,1])for(const b of [-1,1])O.D.box(x+1.69*a,e.foot+h/2-.25,z+1.69*b,.18,h,.18,WHITE)
    }
  }
  else if(f.look==='vault'){ // glass barrel roof on low walls: white ribs, panes between them, closed at the ends
    const N=10,R=w-.1,y0=1.3,q=(u,i,k=1)=>{const t=Math.PI*i/N;return P(u,Math.cos(t)*R*k,y0+Math.sin(t)*R*k*.95)},SKY=[.50,.60,.64];
    for(const[a,b]of runs(f.over)){for(const s of[1,-1]){const c=[P(a,s*R,0),P(b,s*R,0),P(b,s*R,y0),P(a,s*R,y0)],m=P((a+b)/2,0,0);face(O.S,...c,[c[0][0]-m[0],0,c[0][2]-m[2]].map((v,i)=>i===1?0:v),L.edge);beam(O.S,P(a,s*R,y0),P(b,s*R,y0),.2,.2,WHITE)}
      const n=Math.max(1,Math.round((b-a)/3)),e=(b-a)/n,o=P(a,0,0);for(let i=0;i<N;i++){const c=[q(a,i),q(b,i),q(b,i+1),q(a,i+1)],h=q(a,i+.5);face(O.S,...c,[h[0]-o[0],h[1]-o[1]-y0,h[2]-o[2]],i%3===1?[.42,.52,.57]:SKY)}
      for(let k=0;k<=n;k++)for(let i=0;i<N;i++)beam(O.S,q(a+e*k,i,1.02),q(a+e*k,i+1,1.02),.16,.16,WHITE);for(const i of[2,5,8])beam(O.D,q(a,i,1.02),q(b,i,1.02),.1,.1,WHITE)}
    for(const[u,k]of[[f.over[0],-1],[f.over[1],1]]){const d=W.dir(u),v=[d[0]*k,0,-d[1]*k];for(let i=0;i<N/2;i++)face(O.S,q(u,i),q(u,i+1),q(u,N-i-1),q(u,N-i),v,PANE);face(O.S,P(u,R,0),P(u,-R,0),P(u,-R,y0),P(u,R,y0),v,L.edge)}}
  if(f.look==='tara'){
    // The west approach has an open railing. The taller enclosure is
    // confined to the rail and former RT span, up to the first bend.
    const inset=w-.08,H=2.85,sheet=[.48,.50,.51];
    for(let i=1;i<S.length;i++){
      const a=S[i-1],b=S[i];
      if(b>W.s[1]+.01)break;
      for(const sign of [-1,1]){
        const edge=sign*inset;
        beam(O.S,P(a,edge,.52),P(b,edge,.52),.055,.91,sheet);
        beam(O.S,P(a,edge,-.19),P(b,edge,-.19),.14,.42,STEEL);
        panel(O.F,P(a,edge,0),P(b,edge,0),1.2,H);
        beam(O.S,P(a,edge,H),P(b,edge,H),.08,.08,GALV);
        beam(O.S,P(a,edge,0),P(a,edge,H),.10,.10,STEEL);
        if(b===W.s[1])beam(O.S,P(b,edge,0),P(b,edge,H),.10,.10,STEEL);
      }
      // Horizontal wire screen uses the same mesh scale as the sides.
      O.F.quad(P(a,inset,H),P(b,inset,H),P(b,-inset,H),P(a,-inset,H),GALV);
      O.F.u.push(0,0,2*(b-a),0,2*(b-a),4*inset,0,4*inset);
      beam(O.S,P(a,inset,H),P(a,-inset,H),.08,.08,STEEL);
      if(b===W.s[1])beam(O.S,P(b,inset,H),P(b,-inset,H),.08,.08,STEEL);
    }
    // A short lamp arm over the open sloping deck.
    const s=W.s[1]+9;
    beam(O.S,P(s,-inset,0),P(s,-inset,5.2),.11,.11,GALV);
    beam(O.S,P(s,-inset,5.15),P(s,-.22,5.15),.07,.07,GALV);
    beam(O.S,P(s,-.6,5.1),P(s,-.12,5.1),.25,.14,WHITE,true);
  }
  if(f.look==='old')for(const[a,b]of f.spans){ // pony trusses: inclined ends, a sloping top chord, posts and ties
    const n=Math.max(4,2*Math.round((b-a)/5)),e=(b-a)/n,H=k=>k===0||k===n?0:2.5;for(const s of[1,-1]){const N=k=>P(a+e*k,s*(w+.18),H(k));for(let k=1;k<=n;k++)beam(O.S,N(k-1),N(k),.24,.24,BLACK);
      for(let k=1;k<n;k++){beam(O.S,P(a+e*k,s*(w+.18),0),N(k),.14,.14,BLACK);if(k<n-1)beam(O.D,k<n/2?N(k):P(a+e*k,s*(w+.18),0),k<n/2?P(a+e*(k+1),s*(w+.18),0):N(k+1),.09,.09,BLACK)}}}
  if(f.look==='girder')for(let i=1;i<S.length;i++)for(const s of[1,-1]){const b=s*(w-.35),a=S[i-1],c=S[i];beam(O.S,P(a,b,-.85),P(c,b,-.85),.34,1,GREEN)}
  if(f.look==='pape'){
    // Open wire sides with a Warren truss and a shallow curved canopy.
    const len=W.len,H=2.85,bays=14,roof=(s,t)=>P(s,w*t,H+.48*(1-t*t));
    for(const side of [-1,1]){
      fence(P(0,side*(w-.15),0),P(len,side*(w-.15),0),H);
      for(const h of [.1,H])beam(O.S,P(0,side*w,h),P(len,side*w,h),.22,.25,STEEL);
      for(let j=0;j<bays;j++)
        beam(O.S,P(len*j/bays,side*w,j%2?H:0),P(len*(j+1)/bays,side*w,j%2?0:H),.21,.22,STEEL);
      for(const s of [0,len])beam(O.S,P(s,side*w,0),P(s,side*w,H),.2,.2,STEEL);
    }
    for(let j=0;j<8;j++){
      const a=j/4-1,b=a+.25;
      const row=[roof(0,a),roof(0,b),roof(len,b),roof(len,a)];
      for(const up of [1,-1])face(O.S,...row,[0,up,0],WHITE);
      for(let k=0;k<=bays;k+=2)beam(O.D,roof(len*k/bays,a),roof(len*k/bays,b),.13,.21,GALV);
    }
    for(let j=0;j<bays;j+=2){
      const a=j*len/bays,b=(j+2)*len/bays;
      beam(O.S,P(a,-w,H),P(a,w,H),.12,.15,STEEL);
      beam(O.D,P(a,-w,H),P(b,w,H),.08,.1,STEEL);
    }
    // The third run passes below the first. Keep columns at the outer
    // edges of the landings so the lower walkway stays open.
    f.ends.forEach((end,k)=>{
      const {d,side,foot,turns:[far,near,exit],manor}=end,c=f.path[k];
      const q=(t,o,y)=>at([c[0]+d[0]*t-d[1]*side*o,c[1]+d[1]*t+d[0]*side*o],y);
      const r=1.47,gap=3.15,pad=2.1,top=height(f.deck,k?len:0),drop=(top-foot)/3;
      const lane=(a,b,l,h,y,z=y)=>slab([q(a,l,y),q(a,h,y)],[q(b,l,z),q(b,h,z)],.24,CON2,CON);
      // Estimated walks over the baked ground to the two nearest curbs.
      let previous=exit,level=foot;
      for(const [t,h] of end.walk){
        face(O.S,q(previous,-1.15,level),q(previous,1.15,level),q(t,1.15,h),q(t,-1.15,h),[0,1,0],CON2);
        previous=t;level=h;
      }
      const railAt=(a,b,o,y,z=y)=>{
        fence(q(a,o,y),q(b,o,z),1.23);
        for(let i=1;i<8;i++){
          const t=a+(b-a)*i/8,v=y+(z-y)*i/8;
          beam(O.D,q(t,o,v),q(t,o,v+1.23),.055,.055,GALV);
        }
      };
      for(const [i,a,b,o] of [[0,0,far,0],[1,far,near,gap],[2,near,exit,0]]){
        const y=top-drop*i,z=y-drop;
        lane(a,b,o-r,o+r,y,z);
        for(const edge of [o-r,o+r])railAt(a,b,edge,y,z);
        if(i===2)break;
        const t=b+(i?-pad:pad),mid=(b+t)/2;
        lane(b,t,-r,gap+r,z);
        fence(q(t,-r,z),q(t,gap+r,z),1.23);
        fence(q(b,-r,z),q(t,-r,z),1.23);
        if(!i&&manor){
          // Stop at the baked wall of Francis Beavis Manor.
          lane(b,t,gap+r,manor,z);
          for(const u of [b,t])fence(q(u,gap+r,z),q(u,manor,z),1.23);
          // The generic apartment facade has no opening here. Estimate
          // a pair of glazed doors, flush with the end of the spur.
          const door=(u,h)=>q(mid+u,manor-.07,z+h);
          face(O.S,door(-.92,0),door(.92,0),door(.92,2.18),door(-.92,2.18),
            away(q(mid,0,z),door(0,0)),PANE);
          for(const u of [-.92,0,.92])beam(O.S,door(u,0),door(u,2.18),.09,.09,WHITE);
          for(const h of [.15,1,2.18])beam(O.S,door(-.92,h),door(.92,h),.09,.09,WHITE);
        }else fence(q(b,gap+r,z),q(t,gap+r,z),1.23);
        for(const o of [-r+.12,gap+r-.12]){
          const x=q(mid,o,0);
          column(O.S,x[0],x[2],foot-1.5,z-.24,.24,.24,CON,8);
        }
        const lamp=(o,h)=>q(mid,i?gap-o:o,z+h);
        beam(O.D,lamp(-r,0),lamp(-r,2.95),.08,.08,BLACK);
        beam(O.D,lamp(-r,2.95),lamp(-r+.4,3.12),.075,.075,BLACK);
        beam(O.D,lamp(-r+.4,3.12),lamp(-r+.65,2.92),.075,.075,BLACK);
        beam(O.D,lamp(-r+.65,2.92),lamp(-r+.65,2.8),.32,.32,BLACK);
      }
    });
    return;
  }

  // stairs or a folded ramp at each end
  (f.ends??[]).forEach((e,k)=>{const s=k&&f.ends.length>1?W.len:0,c=W.at(s),y1=height(f.deck,s),h=(y1-e.foot)/e.n,d=e.d,l=[-d[1]*e.side,d[0]*e.side],r=e.r??(e.ramp?1.2:1.05),q=(t,o,y)=>at([c[0]+d[0]*t+l[0]*o,c[1]+d[1]*t+l[1]*o],y),T=.24,pad=1.5,gap=2*r+.15,t0=w>r?w*Math.abs(d[0]*W.dir(s)[1]-d[1]*W.dir(s)[0])<.5*w?.0:w-.1:0;
    for(let i=0;i<e.n;i++){const out=i%2===0,a=t0+(out?pad:pad+e.run),b=t0+(out?pad+e.run:pad),o=out?0:gap,y=y1-h*i,z=y-h;
      // the landing before this flight
      const g0=t0+(i===0?0:out?0:pad+e.run),g1=g0+pad,o0=i===0?-r:-r,o1=i===0?r:gap+r;slab([q(g0,o1,y),q(g0,o0,y)],[q(g1,o1,y),q(g1,o0,y)],T,CON2,CON);
      const end=i===0?null:out?g0:g1;if(end!==null){fence(q(end,o0,y),q(end,o1,y),1.1);fence(q(g0,o0,y),q(g1,o0,y),1.1);fence(q(g0,o1,y),q(g1,o1,y),1.1)}else for(const m of[o0,o1])fence(q(g0,m,y),q(g1,m,y),1.1);
      slab([q(a,o+r,y),q(a,o-r,y)],[q(b,o+r,z),q(b,o-r,z)],T,CON2,CON);for(const m of[r,-r])fence(q(a,o+m,y),q(b,o+m,z),e.ramp?1.3:1.1);
      if(f.look==='tara'){
        // Split the long handrail into bays on each flight.
        for(const m of [-r,r])for(let k=1;k<=7;k++){
          const t=a+(b-a)*k/7,h0=y+(z-y)*k/7;
          beam(O.D,q(t,o+m,h0),q(t,o+m,h0+1.3),.055,.055,GALV);
        }
        // AECOM photograph 4 shows the paved approach at Tara Avenue.
        // Fit a short turning path to the local grade and the street edge.
        if(i===e.n-1){
          const rows=[[[b,r],[b,-r],z],[[24.3,1.1],[24.3,-1.1],88.36],
            [[25.3,1.36],[26.4,-.54],88.29],[[25.9,2.1],[27.93,1.25],88.24],
            [[26,4.7],[28.2,4.7],88.18]]
          let previous
          for(const [left,right,y] of rows){
            const row=[q(...left,y),q(...right,y)]
            if(previous)slab(previous,row,.14,CON2,CON)
            previous=row
          }
        }
        // Cross-brace the low return landing. Leave the exit at the
        // opposite end clear for the last ramp to meet the footpath.
        if(i===2){
          const t=(g0+g1)/2,A=o0+.25,B=o1-.25;
          for(const [u,v] of [[A,B],[B,A]])
            beam(O.S,q(t,u,e.foot+.3),q(t,v,y-T),.10,.10,STEEL);
        }
      }
      if(!e.ramp){const m=Math.round(h/.17),R=[.42,.42,.40];for(let v=0;v<m;v++){const u0=a+(b-a)*v/m,yy=y-h*v/m,p=[q(u0,o+r-.1,yy+.16),q(u0,o-r+.1,yy+.16),q(u0,o-r+.1,yy-.01),q(u0,o+r-.1,yy-.01)],u1=a+(b-a)*(v+1)/m;face(O.D,...p,[d[0]*(b-a),0,-d[1]*(b-a)],R);face(O.D,p[0],p[1],q(u1,o-r+.1,yy+.16),q(u1,o+r-.1,yy+.16),[0,1,0],CON2)}}
      if(i)for(const m of[o0+.25,o1-.25]){const x=q((g0+g1)/2,m,0);column(O.S,x[0],x[2],e.foot-1.2,y-T,.16,.16,f.look==='old'?BLACK:STEEL,8)}
      if(i===0)for(const m of[-r+.2,r-.2]){const x=q(g1-.2,m,0);column(O.S,x[0],x[2],e.foot-1.2,y-T,.16,.16,f.look==='old'?BLACK:STEEL,8)}}})
}
