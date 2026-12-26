// Garage footbridges. Coordinates are east / north. Heights above the actual platform.
// Frame is the existing class from station_kit.js. Invoke draw after tilt().
const sites={
 Cooksville:{xy:[-19628.95968,-6847.22635],axis:[.75075939,-.66057576],deck:-1.65,span:34.95,panels:28,width:3.72,run:20.4},
 Erindale:{xy:[-23143.75224,-8621.79659],axis:[.25377453,.96726340],deck:-.24,span:46.28,panels:13,width:3.38,run:22.35}
};
const dark=[.10,.13,.15],frame=[.53,.59,.62],edge=[.76,.79,.80],white=[1,1,1],base=[.39,.40,.40],lamp=[1,.935,.79];
export function reserveMilton(name,pf,cfg,Frame) {
 const s=sites[name];if(!s||pf.gone||pf.hi)return null;
 const co=name==='Cooksville',F=new Frame(s.axis[0],-s.axis[1],s.xy[0]-pf.ox,-s.xy[1]-pf.oz);
 // In both stations, positive F.b points down the stairs. F.a points to the garage.
 const stairsEnd=s.run,lo=-5.32,hi=stairsEnd+.45;
 const coords=(t,r)=>{const[x,z]=F.W(s.deck+r,t);return [x*pf.F.ax+z*pf.F.az,-x*pf.F.az+z*pf.F.ax]};
 const hull=[coords(lo,-1.82),coords(lo,1.82),coords(hi,-1.82),coords(hi,1.82)];
 const [a,b]=coords((lo+hi)/2,0);
 const ha=Math.max(...hull.map(p=>Math.abs(p[0]-a))),hb=Math.max(...hull.map(p=>Math.abs(p[1]-b)));
 if(!pf.free(a,b,ha,hb,.60))return null;
 pf.claim(a,b,ha,hb);
 // Retain tunnel stairs and lifts. Only remove proxies once the bridge fits.
 Object.assign(cfg,co?{stairs:[.27,.73],lifts:[.77],liftH:4.7}:{stairs:[.023,.499,.54],lifts:[]});
 cfg.linkBay=[a-ha,a+ha];
 const floor=(t,r=0)=>{const[x,z]=F.W(s.deck+r,t);return pf.top+(x-pf.cx)*pf.gr[0]-(z-pf.cz)*pf.gr[1]};
 return {draw(B,highestRail=floor(0)-.30,entranceRoof=highestRail+4.48){
  if(!Number.isFinite(highestRail))throw Error('Milton link requires local rail height');
  // Nominal floor is 8.6 m over rail. Keep the lowest cross beam 7.75 m clear.
  const y=Math.max(floor(0)+8.30,highestRail+8.6),top=y+3.22;
  const box=(a,b,z,w,d,h,c,M=B.m)=>F.box(M,a,b,z,w,h,d,c);
  function quad(M,pts,c){const p=pts.map(([a,b,z])=>F.P(a,b,z));M.quad(...p,c);M.quad(...p.reverse(),c)}
  const w=s.width/2,end=s.span,start=s.deck+1.6,n=s.panels,step=(end-start)/n;
  const mid=(end+start)/2;
  box(mid,0,y-.32,end-start,2*w,.64,dark);
  box(mid,0,top+.13,end-start,2*w+.17,.26,frame);
  for(const sign of [-1,1]){
   const b=sign*w;
   box(mid,b,y+1.41,end-start,.025,2.72,white,B.glass);
   box(mid,b,top-.22,end-start,.13,.48,co?frame:dark);
   for(let k=0;k<3;k++)box(mid,b+sign*.079,top-.41+k*.131,end-start,.047,.042,dark,B.d);
   box(mid,b,y+1.01,end-start,.058,.07,frame);
   for(let j=0;j<=n;j++){
    const a=start+step*j;
    box(a,b,y+1.5,.092,.135,3.03,co?frame:edge);
    if(j<n&&(!co||j%4===0)){
      const z0=j%2?y+2.84:y+.09,z1=j%2?y+.09:y+2.84,t=b-sign*.14;
      quad(B.m,[[a,t,z0],[a+.14,t,z0],[a+step,t,z1],[a+step-.14,t,z1]],co?dark:edge)
    }
   }
  }
  for(let j=0;j<n;j+=co?4:2){
    box(start+j*step,0,y-.728,.23,2*w+.1,.175,frame);
    box(start+(j+.48)*step,0,top-.04,.94,.14,.065,lamp,B.lamps)
  }
  // Lift and landing. In the local frame the landing connects to the span at +a.
  const z0=floor(0),a=s.deck;
  box(a,-1.65,y-.26,3.2,6.7,.52,base);
  box(a,-1.65,top+.135,3.58,6.98,.27,frame);
  for(const t of [-4.98,-1.82,1.69]){
    for(const side of [-1,1])box(a+side*1.59,t,(z0+top)/2,.19,.19,top-z0+.27,frame)
  }
  for(const sign of [-1,1]){
    box(a+sign*1.59,-3.43,(z0+top)/2,.03,3.10,top-z0,white,B.glass);
    box(a+sign*1.49,-3.43,z0+.26,.23,3.13,.65,base);
    for(let k=1;k<=4;k++)box(a+sign*1.59,-3.43,z0+(top-z0)*k/5,.12,3.16,.08,frame)
  }
  box(a,-4.98,(z0+top)/2,3.18,.04,top-z0,white,B.glass);
  box(a-1.59,0,y+1.58,.04,3.4,3.17,white,B.glass);
  for(const z of [z0,y]){
    box(a,-1.85,z+1.2,1.74,.17,2.4,dark);
    for(const sign of [-1,1])box(a+sign*.405,-1.746,z+1.13,.78,.048,2.22,frame)
  }
  box(a,-3.43,z0+.02,3.32,3.32,.4,base);
  // Two flights and a level landing. Both endpoints account for platform slope.
  const low=floor(stairsEnd),rise=y-low,count=2*Math.ceil(rise/.364),half=count/2;
  const rest=2.02,begin=1.7,going=(stairsEnd-begin-rest)/count;
  function section(t0,t1,h0,h1){
    for(const sign of [-1,1]){
      const x=a+sign*1.34;
      for(const[delta,width,c]of [[-.08,.35,dark],[1.0,.08,edge],[2.98,.18,frame]]){
        quad(B.m,[[x,t0,h0+delta],[x,t1,h1+delta],[x,t1,h1+delta+width],[x,t0,h0+delta+width]],c)
      }
      quad(B.glass,[[x,t0,h0],[x,t1,h1],[x,t1,h1+3],[x,t0,h0+3]],white);
      const bars=Math.ceil((t1-t0)/2.1);
      for(let j=0;j<bars;j++)box(x,t0+(t1-t0)*j/bars,h0+(h1-h0)*j/bars+1.5,.11,.11,3.2,frame)
    }
    quad(B.m,[[a-1.43,t0,h0+3.12],[a+1.43,t0,h0+3.12],[a+1.43,t1,h1+3.12],[a-1.43,t1,h1+3.12]],frame);
  }
  const t=begin+half*going,h=(y+low)/2;
  section(begin,t,y,h);section(t,t+rest,h,h);section(t+rest,stairsEnd,h,low);
  box(a,t+rest/2,h-.14,2.72,rest,.28,base);
  for(let i=0;i<count;i++)box(a,begin+(i+.5)*going+(i>=half?rest:0),y-(i+.5)*rise/count-.15,2.61,going+.012,.30,base);
  for(const sign of [-1,1]){
    const local=floor(t+rest/2,sign*1.12);
    box(a+sign*1.12,t+rest/2,(local+h)/2,.29,.46,h-local,frame)
  }
  // Erindale's span meets an enclosed stair core on top of the station entrance.
  if(!co){
    const x=34.735,z=entranceRoof-.18;
    if(!Number.isFinite(z)||z>=y-.7)throw Error("Check Erindale entrance roof against elevated walkway");
    box(x,0,z+.15,4.12,4.18,.3,base);
    for(const side of [-1,1]){
      box(x,side*2.01,(z+y)/2,4.06,.03,y-z,white,B.glass);
      for(const j of [-1,1])box(x+j*2.04,side*2.01,(z+top)/2,.17,.17,top-z,edge)
    }
  }
  return {floor:y,underside:y-.8155,rise,going,count,low};
 }};
}
