import{bloomingtonBay}from'./station_bloomington.js';
import{bayAccess,bayClaim}from'./west_bay.js';
import{hamiltonStation}from'./station_fronts_ham.js';
// What makes each station itself. Positions are world (east, north) metres read off the baked map; dimensions are estimates.
import{kipling}from'./kipling_terminal.js';import{Frame,builders,liftTower,STEEL,DARK,WOOD,CONC,PALE,GREEN,OLIVE,ORANGE,WHITE,BRICK,LAMP,HEAT,UV,pool}from'./station_kit.js';
export const bramptonSouth=p=>(p.cz+p.oz+4713)*.96+(p.cx+p.ox+30894)*.27>0
const GLS=[1,1,1];
/** canopy: [from,to] as fractions of the platform, from the Union end. */
const short=p=>!p.hi&&p.a1-p.a0<150;   // Mount Dennis has one short side platform beside its long ones
/** is this the platform whose middle is at east e, north n */
const beside=(p,e,n)=>Math.hypot(p.cx+p.ox-e,p.cz+p.oz+n)<14;
export function site(line,name){
  const S=(out,pf)=>({out,pf});
  if(!name)return null;
  if(/^Union\b/.test(name))return S([-.96,-.29],p=>({canopy:[0,1],style:line==='up'&&p.hi?'up':'go'}));
  switch(name){
    case'Downsview Park':return S([-.15,.99],()=>({}));
    case'Rutherford':return S([-.13,.99],rutherfordPlatform);
    case'Maple':return S([-.24,.97],()=>({shelterTrim:{stripe:ORANGE},shelter:'hip'}));
    case'King City':return S([-.18,.98],()=>({}));
    case'Aurora':return S([-.237,.971],()=>({shelter:'arch'}));
    case'Newmarket':return S([-.263,.965],()=>({}));
    case'East Gwillimbury':return S([-.166,.986],()=>({shelter:'arch'}));
    case'Bradford':return S([-.563,.826],()=>({shelter:'hip'}));
    case'Barrie South':return S([-.724,.690],()=>({shelterTrim:{stripe:GREEN},shelter:'hip'}));
    case'Allandale Waterfront':return S([-.988,.153],()=>({}));
    case'Bloor':return S([-.57,.82],p=>p.hi?{canopy:[0,1],style:'up',lifts:[.15],liftH:6.6,liftC:DARK,stairs:[.6]}:{canopy:[0,.36],style:'bloor',waiting:true,stairs:[.14,.6],shelter:'bloor',shelterAt:[.421,.54,.703,.867],shelterTrim:{stripe:GREEN,frame:PALE}});
    case'Mount Dennis':return S([-.82,.57],p=>({canopy:p.hi?[0,1]:short(p)?[0,1]:[.55,1],style:p.hi?'mdUp':'md',lifts:short(p)?[]:p.hi?[.2]:[.9],liftH:6.4,liftC:WHITE,stairs:p.hi?[.6]:short(p)?[.5]:[.4,.78]}));
    case'Weston':return S([-.82,.57],p=>{
      // Numbered 1/2 in the Aug 2026 view. The rear end is hidden, so
      // estimate 10 bays on the island. Retain the separate UP roofs.
      const cross=.568*(p.ox+p.cx)-.823*(p.oz+p.cz)
      const island=!p.hi&&cross> -961&&cross< -946
      return {canopy:p.hi?[0,1]:island?[.565,.83]:[.42,.92],style:island?'weston':'westonSide',glazed:!island,lifts:p.hi?[.2]:[],stairs:p.hi?[.65]:[.3,.8]}
    });
    case'Pearson':return S([.7,-.71],()=>({hall:true}));
    // Dec 2025 and Oct 2026 views from the bridge and platforms 1 and 4.
    // Estimate the spacing of the huts and short ramp cover.
    case'Exhibition':return S([-.96,-.29],p=>{
      const north=p.i===17
      return {style:'exhibition',lifts:north?[.221]:[.27],liftH:3.43,liftC:[.48,.49,.5],stairs:north?[.18,.68]:[.21,.66],shelterAt:north?[.1,.39,.56,.83]:[.075,.43,.55,.79,.91],
        shelterTrim:{frame:[.66,.67,.67],exhibition:true},ramp:north}
    });
    case'Mimico':return S([-.71,-.70],()=>({stairs:[.28,.7],mimico:true,shelterAt:[.22,.65],shelter:'smoke',shelterTrim:{stripe:GREEN,skirt:true}}));
    case'Long Branch':return S([-.82,-.57],()=>({stairs:[.5]})); // no canopies here, only glass shelters
    // roofs seen in photos (Wikimedia Commons, "<name> GO Station"); where they start and end is an estimate
    case'Danforth':return S([.95,.32],p=>p.i===1?{canopy:[.14,.6],style:'black',maxW:5,stairs:[.3],stairRoof:'arch'}:{canopy:[.415,.65],style:'black',maxW:3}); // seen from the Main Street bridge, April 2026
    case'Scarborough':return S([.43,.9],p=>beside(p,10146,8039)
      ?{canopy:[.35,.57],style:'scarborough',shelter:'smoke',shelterTrim:{stripe:ORANGE,handrail:true},shelterAt:[.24,.29,.64]}
      :{shelter:'pale',shelterTrim:{frame:PALE},shelterAt:[.28,.39,.57,.68]});
    case'Eglinton':return S([.76,.65],p=>({canopy:beside(p,12018,10549)?[.22,.63]:[.20,.705],style:'eglinton',waiting:true,lifts:[.30],liftH:5.15,liftC:DARK,shelter:'shed',shelterAt:[.12,.79]}));
    case'Guildwood':return S([.97,.26],p=>p.a1-p.a0<310
      ?{canopy:[.47,.54],style:'guildwood',shelterAt:[]}
      :{canopy:[.28,.61],style:'guildwood',shelterAt:[.225],shelter:'pale',badge:true,shelterTrim:{frame:PALE,stripe:GREEN,lime:true}});
    // North and south tunnel entrances. Positions estimated along the curved platforms.
    case'Agincourt':return S([-.29,.96],p=>({canopy:[.1,.86],style:'agmil',glazed:true,stairs:[.12,.88],lifts:[.16,.84],liftH:4.7,liftC:PALE}));
    case'Kennedy':return S([-.3,.95],p=>({canopy:[.12,.88],style:'kennedy',glazed:true,...p.b1-p.b0>5?{stairs:[.08,.55],lifts:[.3],liftH:4.7,liftC:PALE}:{}})); // as rebuilt: photos of 2025 and 2026
    case'Rouge Hill':return S([.56,.83],()=>({shelter:'arch'}));
    case'Etobicoke North':return S([-1,0],()=>({shelter:'pale'}));
    case'Kipling':return S([-.66,-.75],()=>({shelter:'hip'}));
    // the next ten from photos of 2025 and 2026 (Wikimedia Commons); lengths and tower places are estimates
    case'Unionville':return S([.098,.995],()=>({canopy:[.14,.9],style:'unionville',glazed:true,stairs:[.2,.84],lifts:[.24,.8],liftH:4.8,liftC:DARK}));
    case'Centennial':return S([.936,.351],()=>({canopy:[.4,.73],style:'black',maxW:3.2,shelter:'smoke',shelterTrim:{stripe:ORANGE}})); // the garage's overhang
    case'Markham':return S([.295,.955],()=>({shelter:'hip'}));
    case'Pickering':return S([.84,.54],p=>(p.cx+p.ox-23865)*.54+(p.cz+p.oz+20762)*.84>30?{}:{pickering:true,style:'pickering',stairs:[.13,.355,.43],lifts:[.395],liftH:4.7,liftC:PALE});
    case'Ajax':return S([.96,.29],()=>({canopy:[.212,.89],style:'ajax',maxW:7,shelterAt:[.068,.164],stairs:[.44,.54,.73,.83],lifts:[.49,.78],liftH:4.7,liftC:PALE}));
    case'Whitby':return S([.97,-.23],()=>({canopy:[.31,.8],style:'whitby',glazed:true,shelter:'dixie',shelterTrim:{frame:PALE,stripe:ORANGE,lime:true},stairs:[.44,.66],lifts:[.62],liftH:4.7,liftC:PALE}));
    case'Oriole':return S([-.496,.868],()=>({shelter:'smoke',shelterTrim:{stripe:ORANGE,handrail:true},shelterAt:[.406,.544,.807,.934]}));
    case'Old Cummer':return S([-.250,.968],()=>({shelterTrim:{frame:GREEN},shelterAt:[.08,.48,.718,.84]}));
    case'Langstaff':return S([-.535,.845],()=>({shelter:'arch'}));
    case'Richmond Hill':return S([-.196,.981],()=>({}));
    case'Gormley':return S([-.281,.960],()=>({canopy:[.5,.702],maxW:4,style:'gormley',shelter:'hip'}));
    case'Bloomington':return S([.066,.998],()=>({canopy:[.15,.85],bay:bloomingtonBay}));
    case'Oshawa':return S([.91,.42],p=>p.a1-p.a0>285?{shelter:'pale',shelterAt:[.38,.69],blackPoles:true}:{}); // not the two short VIA platforms
    case'Mount Joy':return S([.087,.996],()=>({shelter:'pale',badge:true,shelterTrim:{frame:PALE}}));
    case'Stouffville':return S([.048,.999],()=>({shelter:'smoke',shelterTrim:{stripe:ORANGE,handrail:true}}));
    case'Old Elm':return S([.382,.924],()=>({canopy:[.03,.98],style:'elm',glazed:true,maxW:4.2}));
    case'Malton':return S([-1,-.03],p=>p.a1-p.a0<100?{}:(p.cz+p.oz+6705)+.03*(p.cx+p.ox+20760)>0?{canopy:[.16,.73],style:'malton',glazed:true,stairs:[.30,.44,.52],lifts:[.48],liftH:4.7,liftC:PALE}:{canopy:[.30,.87],style:'malton',glazed:true,stairs:[.45,.59],lifts:[.63],liftH:4.7,liftC:PALE});
    case'Bramalea':return S([-.96,-.27],()=>({canopy:[.08,.94],style:'bramalea',waiting:true,stairs:[.27,.49,.85],lifts:[.23],liftH:4.7,liftC:PALE}));
    case'Brampton':return S([-.96,-.27],p=>bramptonSouth(p)?{canopy:[.18,.90],style:'brampton',glazed:true,stairs:[.33,.84],lifts:[.29],liftH:4.7,liftC:PALE}:{shelter:'arch',shelterAt:[.54],stairs:[.39],lifts:[.29],liftH:4.7,liftC:PALE});
    case'Mount Pleasant':return S([-.96,-.27],()=>({stairs:[.08,.75],lifts:[.04],liftH:4.7,liftC:PALE}));
    case'Georgetown':return S([-.963,-.270],()=>({shelter:'pale',stairs:[.61],stairRoof:'pale'}));
    case'Acton':return S([-.950,.311],()=>({shelterTrim:{stripe:ORANGE},shelter:'hip'}));
    case'Guelph Central':return S([-.614,-.789],p=>{
      const access={stairs:[.77],lifts:[.72],liftH:3.5,liftC:PALE}
      // Signed distance across the two tracks. Only the new south deck has this roof.
      if(.789*(p.cx+p.ox+69772)+.614*(p.cz+p.oz-11066)<8)return access
      const canopy=[.43,.706],len=p.a1-p.a0
      // A straight eave follows the track side of this flared deck.
      const edge=p.span(p.a0+len*.68)
      if(!edge)return access
      const roofCentre=edge[1]-3.2
      // Keep both rows free of benches, bins, readers and passengers.
      for(let a=p.a0+len*canopy[0]+4;a<=p.a0+len*canopy[1]-3.5;a+=8){
        for(const k of [-1,1])p.claim(a,roofCentre+1.5*k,.28,.28)
      }
      return {...access,canopy,roofCentre,maxW:4.7,style:'guelph',glazed:true}
    });
    case'Kitchener':return S([-.908,-.419],()=>({shelter:'hip'}));
    case'Dixie':return S([-.744,-.668],()=>({shelter:'dixie',blackPoles:true,shelterTrim:{frame:PALE,stripe:[.41,.73,.12],lime:true}}));
    case'Cooksville':return S([-.655,-.756],()=>({canopies:[[.13,.4],[.51,.87]],style:'cooksville',glazed:true,stairs:[.27,.51,.73],lifts:[.48,.77],liftH:6.3,liftC:PALE}));
    case'Erindale':return S([-.963,.270],()=>({shelter:'hip',stairs:[.023,.235,.499,.54],stairRoof:'hip',lifts:[.28],liftH:6.3,liftC:PALE}));
    case'Streetsville':return S([-.833,.553],()=>({shelter:'brown',stairs:[.262,.333,.76,.827],houses:true,shelterTrim:{stripe:GREEN},shelterAt:[.182,.50,.66]}));
    case'Meadowvale':return S([-.932,.363],()=>({canopy:[.12,.71],style:'black',glazed:true,stairs:[.30,.49,.55],lifts:[.52],liftH:4.7,liftC:DARK}));
    case'Lisgar':return S([-.626,-.780],()=>({canopy:[.11,.53],style:'lisgar',glazed:true}));
    case'Milton':return S([-.882,-.472],()=>({shelter:'hip'}));
    case'Port Credit':return S([-.620,-.784],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.784*(p.cx+p.ox+16665.5)+.620*(p.cz+p.oz-9871);
      return b>9?{canopies:[[.184,.335],[.459,.85]],style:'credit',waiting:true,stairs:[.493],lifts:[.458],liftH:5.2,liftC:PALE}
        :{canopy:[.165,.528],style:'credit',waiting:true,stairs:[.196],lifts:[.165],liftH:5.2,liftC:PALE};
    });

    case'Clarkson':return S([-.622,-.783],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.783*(p.cx+p.ox+20483.7)+.622*(p.cz+p.oz-14703.8);
      return b>13?{canopy:[.19,.661],style:'clarkson',shelter:'block',shelterAt:[.092,.73],glazed:true,stairs:[.014,.321,.591,.611],lifts:[.349],liftH:5.12,liftC:PALE}
        :{canopy:[.238,.647],style:'clarkson',shelter:'block',shelterAt:[.11,.73],glazed:true,stairs:[.295,.574,.599],lifts:[.327],liftH:5.12,liftC:PALE};
    });
    case'Oakville':return S([-.601,-.799],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.799*(p.cx+p.ox+24331.8)+.601*(p.cz+p.oz-21071.3);
      if(b<1)return {shelter:'pale'};
      if(b<13)return {canopy:[.22,.7],style:'oak',shelter:'pale',stairs:[.26,.46],stairRoof:'pale'};
      return {canopy:[.23,.76],style:'oak',glazed:true,shelter:'pale',stairs:[.22,.61],lifts:[.57],liftH:3.8,liftC:PALE};
    });
    case'Bronte':return S([-.603,-.798],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.798*(p.cx+p.ox+27551)+.603*(p.cz+p.oz-25325.9);
      return b>13?{canopies:[[.02,.16],[.35,.68]],style:'bronte',waiting:true,stairs:[.06,.54],lifts:[.50],liftH:3.8,liftC:PALE}
        :{canopies:[[.14,.34],[.64,.85]],style:'bronte',waiting:true,stairs:[.28,.80],lifts:[.24],liftH:3.8,liftC:PALE};
    });
    case'Appleby':return S([-.603,-.798],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.798*(p.cx+p.ox+30670.4)+.603*(p.cz+p.oz-29454.3);
      return {canopy:b>12?[.18,.76]:[.16,.82],style:'appleby',glazed:true,stairs:[.26,.325],lifts:[.39],liftH:3.9,liftC:PALE};
    });
    case'Burlington':return S([-.763,-.646],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.646*(p.cx+p.ox+34551.6)+.763*(p.cz+p.oz-33716.1);
      return b<0?{canopy:[.65,.92],style:'pale',glazed:true,stairs:[.51,.82],stairRoof:'pale',lifts:[.56],liftH:3.9,liftC:PALE}
        :{canopy:[.53,.90],style:'burlington',waiting:true,stairs:[.46,.82],lifts:[.50],liftH:3.9,liftC:PALE};
    });
    case'Aldershot':return S([-.763,-.647],p=>{
      if(p.a1-p.a0<180)return {};
      const b=.647*(p.cx+p.ox+38200.8)+.763*(p.cz+p.oz-36815.5);
      return b<0?{canopy:[.05,.71],style:'aldershot',glazed:true,stairs:[.14,.66],lifts:[.18],liftH:5.1,liftC:DARK}
        :{canopy:[.15,.77],style:'aldershot',glazed:true,stairs:[.28,.72],lifts:[.32],liftH:5.1,liftC:DARK};
    });
    case'Hamilton GO':return S([.950,-.313],p=>p.a1-p.a0<180?{}:{canopy:[.02,.74],style:'pale',glazed:true,stairs:[.20,.35],lifts:[.30],liftH:3.8,liftC:PALE});

case'West Harbour':return S([.956,-.293],pf=>{
    const start=pf?.used?.length
    bayClaim(pf)
    // Roofed access wings and the transverse James Street hall.
    if(start!=null)pf.accessRoofs=pf.used.slice(start)
    if(pf?.accessRoofs?.length)pf.accessRoofs.push([pf.accessRoofs[0][0],0,3.85,Infinity])
    // The first north-side roof bay clears the landing at Bay Street.
    return {canopy:[.33,.75],style:'black',glazed:true,maxW:4.2,readerOffsets:[.72,-.72,0]}
  })
  case'Confederation':return S([.950,-.312],()=>({
    canopy:[.31,.71],style:'confederation',maxW:6,glazed:true,
    stairs:[.50],lifts:[.54],liftH:4.8,liftC:DARK
  }))
  case'St. Catharines':return S([.978,-.210],()=>({}))
  case'Niagara Falls':return S([.999,-.032],()=>({shelterAt:[]}))
    // GO's station notice directs both services to the east platform.
    // Furnish the west deck, keeping the same random sequence for the east.
    case'Milliken':return S([-.32,.95],p=>({milliken:true,inactive:p.rec[4][0]===635495&&p.rec[4][1]===2000537,canopy:[.14,.84],style:'agmil',glazed:true}));
  }
  return null}
/** local frame for something placed in the world; h = heading as (east, north) */
const place=(ctx,e,n,h)=>new Frame(h[0],-h[1],e-ctx.ox,-n-ctx.oz);
/** glazed single-storey entrance: mullions, dark roof slab with a coloured edge, doors and a sign */
function pavilion(B,F,y,L,W,H,edge,wood){const m=B.m,d=B.d;F.box(m,0,0,y+.15,L+1,.3,W+1,CONC);for(const s of[-1,1]){F.box(B.glass,0,s*W/2,y+H/2,L,H-.3,.02,GLS);F.box(B.glass,s*L/2,0,y+H/2,.02,H-.3,W,GLS);
    for(let a=-L/2;a<=L/2+.1;a+=L/6)F.box(m,a,s*W/2,y+H/2,.14,H,.14,DARK);for(let b=-W/6;b<W/3;b+=W/3)F.box(m,s*L/2,b,y+H/2,.14,H,.14,DARK);/* (the corner posts are the long sides') */F.box(d,0,s*W/2,y+2.6,L,.1,.1,DARK)}
  F.box(m,0,0,y+H+.2,L+1.6,.4,W+1.6,[.15,.16,.17]);for(const s of[-1,1]){F.box(m,0,s*(W/2+.82),y+H+.2,L+1.6,.18,.04,edge);if(wood)F.down(m,-L/2-.75,L/2+.75,s>0?W/2:-W/2-.75,s>0?W/2+.75:-W/2,y+H-.02,WOOD)}
  F.box(m,0,0,y+H/2,L*.3,H-.5,W*.45,[.28,.29,.31]);F.box(B.lamps,0,0,y+H-.06,L*.7,.04,.3,LAMP);for(const s of[-1,1]){F.sign(B.signs,0,s*(W/2+.1),y+H-.55,3.6,.68,UV.name,s);for(const a of[-1,1])F.box(d,a*.55,s*(W/2+.04),y+1.2,.06,2.4,.04,PALE)}}
/** stair up from the ground to height y1: two flights with a landing, side rails; climbs along +a */
function flight(B,F,a,b,y0,y1,w){
  const m=B.m,n=Math.round((y1-y0)/.19),first=(n>>1)+1,run=.29,rise=(y1-y0)/n
  const mid=a+first*run,landing=mid+1.4,level=y0+first*rise,end=landing+(n-first)*run
  const left=b-w/2,right=b+w/2,P=(x,z,y)=>F.P(x,z,y)
  // Keep the tread profile and its underside together at both viewing distances.
  // The soffit follows the foot of each riser and stays level under the landing.
  const section=(x,u,y,v)=>{
    const face=(l,r,h,k,H,K,col)=>{
      m.quad(P(x,l,h),P(u,l,k),P(u,r,k),P(x,r,h),col)
      m.quad(P(x,l,H),P(x,r,H),P(u,r,K),P(u,l,K),col)
      m.quad(P(x,l,h),P(x,l,H),P(u,l,K),P(u,l,k),col)
      m.quad(P(x,r,h),P(u,r,k),P(u,r,K),P(x,r,H),col)
      if(x===a)m.quad(P(x,l,h),P(x,r,h),P(x,r,H),P(x,l,H),col)
      if(u===end)m.quad(P(u,l,k),P(u,l,K),P(u,r,K),P(u,r,k),col)
    }
    // The steps close the top. Steel channels enclose the sides.
    m.quad(P(x,left,y-.18),P(u,left,v-.18),P(u,right,v-.18),P(x,right,y-.18),CONC)
    if(y===v)F.up(m,x,u,left,right,y,CONC)
    for(const side of [-1,1]){
      const z=b+side*(w/2+.04)
      face(z-.04,z+.04,y-.22,v-.22,y+.21,v+.21,STEEL)
      face(z-.035,z+.035,y+1.05,v+1.05,y+1.12,v+1.12,STEEL)
      const count=Math.ceil((u-x)/1.5)
      for(let i=0;i<count+(u===end?1:0);i++){
        const t=i/count
        F.box(m,x+(u-x)*t,z,y+(v-y)*t+.63,.055,.9,.055,STEEL)
      }
    }
  }
  section(a,mid,y0,level)
  section(mid,landing,level,level)
  section(landing,end,level,y1)
  const riser=(x,h,H,col)=>m.quad(P(x,left,h),P(x,right,h),P(x,right,H),P(x,left,H),col)
  riser(a,y0-.18,y0,CONC)
  for(let i=0;i<n;i++){
    const x=a+run*i+(i>=first?1.4:0),y=y0+rise*i
    riser(x,y,y+rise,CONC)
    F.up(m,x,x+run,left,right,y+rise,i%2?CONC:[.40,.39,.37])
  }
  m.quad(P(end,left,y1-.18),P(end,left,y1),P(end,right,y1),P(end,right,y1-.18),CONC)
  // Seat both columns on the apron and against the actual soffit slope.
  for(const f of [.35,.7]){
    const x=a+(end-a)*f,top=y0+rise*(x-a-(x>landing?1.4:0))/run-.1
    F.box(m,x,b,(top+y0-.2)/2,.22,top-y0+.2,.22,STEEL)
  }
  return end
}
/** covered footbridge over the corridor, deck at y; runs along the frame's a from t0 to t1 */
function footbridge(B,F,t0,t1,y,ground,o){const m=B.m,d=B.d,L=t1-t0,c=(t0+t1)/2,W=3.4,fr=o.frame;
  F.box(m,c,0,y+.2,L,.4,W+.3,o.deck);F.box(m,c,0,y-.12,L,.24,.5,STEEL);
  for(const s of[-1,1]){
    const openings=(o.portals??[]).filter(p=>p.side===s).map(p=>p.t).sort((a,b)=>a-b);
    const wall=(a,b)=>{
      if(b<=a)return;
      const mid=(a+b)/2;
      F.box(B.glass,mid,s*W/2,y+1.75,b-a,2.6,.02,GLS);
      F.box(d,mid,s*W/2,y+1.45,b-a,.09,.09,fr);
    };
    let a=t0;
    for(const t of openings){
      wall(a,t-.96);
      for(const edge of[t-1.02,t+1.02])F.box(m,edge,s*W/2,y+1.75,.12,2.7,.12,fr);
      a=t+.96;
    }
    wall(a,t1);
    F.box(m,c,s*W/2,y+.02,L,.5,.14,o.edge);
    F.box(m,c,s*W/2,y+3.05,L,.18,.14,fr);
    // Pale steel web on the temporary Exhibition bridge. Reverse the
    // diagonals across the rail span and keep them outside the glazing.
    const count=Math.round(L/(o.truss?2.9:3.6)),pitch=L/count
    if(o.truss)for(let i=0;i<count;i++){
      const x=t0+i*pitch,h=i<10?2.96:.44
      const p=(u,v)=>F.P(x+u,s*(W/2+.044),y+v)
      const web=[p(-.115,h),p(.115,h),p(pitch+.115,3.4-h),p(pitch-.115,3.4-h)]
      m.quad(...web,fr);m.quad(...web.reverse(),fr)
    }
    for(let t=t0;t<=t1+.1;t+=pitch)if(openings.every(x=>Math.abs(x-t)>1.25))F.box(m,t,s*W/2,y+1.75,.12,2.7,.12,fr);
  }
  F.box(m,c,0,y+3.25,L+.4,.2,W+.6,o.roof);F.box(B.lamps,c,0,y+3.13,L-2,.03,.18,LAMP);
  for(const t of o.southLanding?[t1]:[t0,t1]){const s=t===t0?-1:1;liftTower(B,F,t+s*1.6,0,ground,y-ground+3.6,fr,3.2);flight(B,new Frame(-F.ax*s,-F.az*s,...F.W(t+s*((y-ground)*1.55+4.6),3.1)),0,0,ground,y+.3,1.9);F.box(m,t+s*2,2.3,y+.2,4,.3,3,o.deck)}}
/** Exhibition. The Gardiner is almost level with the bridge floor. Turn the
 * south stairs along the platform so the landing stays north of both decks.
 * Offsets are estimates using the mapped platform and motorway boundaries. */
function exhibitionBridge(B,ctx,g){
  const F=place(ctx,-2862,-900,[-.29,.96]),y=g+8.4
  const south=ctx.pfs.reduce((p,q)=>!p||q.cz>p.cz?q:p,null)
  const top=south?.top??g+1.25
  const a=10.3,end=3.8
  footbridge(B,F,a+1.6,84,y,g,{southLanding:true,truss:true,frame:[.13,.185,.152],deck:[.35,.38,.37],edge:[.20,.235,.217],roof:[.29,.34,.31]})
  liftTower(B,F,a,0,top,y-top+3.6,PALE,3.2)
  // The stairs climb toward the lift along the west side of the landing.
  const rise=y+.4-top,run=.29*Math.round(rise/.19)+1.4
  const stairs=new Frame(F.az,-F.ax,...F.W(a,end+run))
  flight(B,stairs,0,0,top,y+.4,2)
  F.box(B.m,a,2.7,y+.2,3.2,.4,2.2,CONC)
  for(const side of [-1,1]){
    F.box(B.m,a+side*1.55,2.7,y+.96,.09,1.12,2.2,PALE)
    F.box(B.m,a+side*1.55,2.7,y+1.55,.14,.09,2.2,STEEL)
  }
  // Apron to the south platform, with the barrier on the motorway side.
  const length=end+run+5
  F.box(B.m,10.9,length/2-2,top-1.01,6.2,2,length,CONC)
  F.box(B.m,7.9,length/2-2,top+.48,.22,1,length,PALE)
  F.box(B.m,7.9,length/2-2,top+1.02,.26,.08,length,STEEL)
  drops(B,F,12,80,y,ctx,PALE)
}
/** stair tower standing on each platform the bridge passes over */
function drops(B,F,t0,t1,y,ctx,c,weston=false){const portals=[];for(const p of ctx.pfs){let run=[];const end=()=>{if(run.length>5){const t=(run[0]+run.at(-1))/2,q=F.W(t,0),pa=q[0]*p.F.ax+q[1]*p.F.az,pb=-q[0]*p.F.az+q[1]*p.F.ax;
    // At Weston the bridge crosses the stairs and waiting areas. Slide the
    // three shafts along their platforms to the nearest unoccupied landing.
    const offsets=weston?Array.from({length:49},(_,i)=>(i%2?1:-1)*Math.ceil(i/2)*.5):[0,3,-3,6,-6,9,-9,12,-12];
    for(const o of offsets)if(weston?p.free(pa+o,pb,1.32,1.2,.3):p.fits(pa+o,pb,1.1,1.1,.3)){
      const span=p.span(pa+o),along=weston&&Math.min(pb-span[0],span[1]-pb)<2.1;
      if(along&&!p.free(pa+o,pb,2.1,.75,.3))continue;
      const [x,z]=p.F.W(pa+o,pb),top=p.top+(x-p.cx)*p.gr[0]-(z-p.cz)*p.gr[1];
      if(along)liftTower(B,new Frame(-p.F.az,p.F.ax,x,z),0,0,top,y-top+3,c);
      else liftTower(B,p.F,pa+o,pb,top,y-top+3,c);
      if(weston){
        const sign=Math.sign(o),l=Math.abs(o),out=l-1.1;
        // The bridge side wall meets the walkway 1.7 m off the centre line.
        // Keep the concrete level with the bridge and protect the exposed sides.
        portals.push({t,side:Math.sign(o*(p.F.az*F.ax-p.F.ax*F.az))});
        if(out>1.7){
          const a=pa+sign*(out+1.7)/2,d=out-1.7;
          p.F.box(B.m,a,pb,y+.2,d,.4,2.1,CONC);
          for(const hand of[-1,1]){
            const edge=pb+hand;
            p.F.box(B.glass,a,edge,y+.95,d,1.1,.04,GLS);
            p.F.box(B.m,a,edge,y+1.52,d,.08,.09,c);
            for(let n=0;n<Math.ceil(d/2);n++)p.F.box(B.m,pa+sign*(1.7+n*d/Math.ceil(d/2)),edge,y+.95,.08,1.1,.08,c);
          }
        }
      }else if(o)p.F.box(B.m,pa+o/2,pb,y+.2,Math.abs(o),.3,2,CONC);
      break}}run=[]};
    for(let t=t0;t<=t1;t+=.4){if(p.at(...(q=>[q[0]*p.F.ax+q[1]*p.F.az,-q[0]*p.F.az+q[1]*p.F.ax])(F.W(t,0))))run.push(t);else end()}end()}return portals}
/** rows of windows on the four faces of a block */
function windows(B,F,y,L,W,H,rows,c){for(let r=0;r<rows;r++){const yy=y+2+r*(H-2.4)/rows,h=(H-2.4)/rows*.66;for(const s of[-1,1]){
      for(let a=-L/2+2,i=0;a<L/2-1;a+=3.6,i++){F.box(B.d,a,s*(W/2+.02),yy,2.5,h,.06,c);if((i*7+r*3+s)%5<2)F.box(B.lamps,a,s*(W/2+.055),yy,2.2,h-.3,.02,[.55,.48,.30]);F.box(B.d,a,s*(W/2+.07),yy,.07,h,.03,PALE);F.box(B.d,a,s*(W/2+.12),yy-h/2-.08,2.8,.16,.22,CONC)}
      for(let b=-W/2+2,i=0;b<W/2-1;b+=3.6,i++){F.box(B.d,s*(L/2+.02),b,yy,.06,h,2.5,c);F.box(B.d,s*(L/2+.07),b,yy,.03,h,.07,PALE);F.box(B.d,s*(L/2+.12),b,yy-h/2-.08,.22,.16,2.8,CONC)}}}}
// Tower coordinates in the span frame, increasing towards the garage.
// Both landings use this frame for the canopy openings and occupied floor.
const ruthTowers=[-27.97,-7.74];
const ruthFrame=(ox,oz)=>new Frame(-.99268079,.12076772,-9464.35056-ox,-21475.98123-oz);
function rutherfordPlatform(p){
  const cfg={canopy:[.08,.92],style:'rutherford',glazed:true};
  if(p.gone||p.hi)return cfg;
  const F=ruthFrame(p.ox,p.oz),{ax,az}=p.F;
  for(const u of ruthTowers){
    const [x,z]=F.W(u,0),a=x*ax+z*az,b=-x*az+z*ax;
    if(!p.at(a,b))continue;
    p.claim(a,b,3.55,2.05);
    (p.halls??=[]).push([a-3.55,a+3.55,b-2.05,b+2.05]);
    cfg.linkBay=[a-3.2,a+3.2];
  }
  return cfg;
}
function rutherfordLink(B,railY,ox,oz){
 if(!Number.isFinite(railY))throw new Error('Rutherford footbridge needs rail level')
 const F=ruthFrame(ox,oz)
 const box=(u,v,z,w,d,t,c,M=B.m)=>F.box(M,u,v,railY+z,w,t,d,c)
 const light=[.58,.59,.57],slate=[.086,.09,.11],glass=[.054,.105,.139],steel=[.29,.32,.35]
 // Glass-sided walkway through the garage wall. West edge meets the
 // slightly skewed garage, using a short apron buried in the wall.
 box(.65,0,8.06,61.01,5.14,.92,steel)
 box(.65,0,10.02,60.62,4.84,3.03,glass)
 box(.65,0,11.63,61.25,5.57,.43,slate)
 for(const s of [-1,1]){
  for(const y of [8.46,9.15,11.48])box(.65,s*2.5,y,61.18,.15,.16,light)
  for(let i=-29.48;i<=30;i+=2.26)box(i,s*2.51,10,.107,.14,3.02,steel,B.d)
  for(let j=0;j<13;j++){
   const a=-29.45+j*4.52
   const P=(u,y)=>F.P(u,s*2.59,railY+y)
   const brace=[P(a,8.53),P(a+.21,8.53),P(a+4.56,11.46),P(a+4.35,11.46)]
   B.m.quad(...(s>0?brace:brace.reverse()),light)
  }
 }
 // Keep both railway ways free under the span.
 for(const u of ruthTowers){
  // A recessed plinth keeps the rear tactile strips clear. Above
  // the entrance the shaft returns to its full architectural width.
  box(u,0,.94,2.48,5.23,4.46,steel)
  box(u,0,7.06,3.37,5.23,7.78,steel)
  box(u,0,11.04,3.91,5.72,2.41,slate)
  for(const s of [-1,1]){
   // Glazed entrance, metal jambs and a high-contrast header at deck level.
   box(u,s*2.77,1.68,1.78,.08,2.54,glass)
   for(const dx of [-.9,0,.9])box(u+dx,s*2.83,1.68,.065,.06,2.54,light,B.d)
   box(u,s*2.83,3,1.89,.08,.17,GREEN)
   box(u,s*2.66,1.955,2.25,.14,2.43,glass)
   box(u,s*2.66,6.55,2.83,.14,6.76,glass)
   for(let i=0;i<5;i++)box(u,s*2.75,1.22+i*2.05,i?2.92:2.33,.09,.12,light)
  }
 }
 for(const u of [5.63,19.38]){
  for(const s of [-1,1])box(u,s*1.52,2.94,.68,.73,9.50,steel)
  box(u,0,7.44,1.31,4.96,.31,steel)
 }
}

export function landmarksOf(line,name,B,ctx){const g=ctx.z0-1; // the ground beside the tracks, about a metre under rail
  // These halls span the rails. Top-of-rail elevations sampled from the two western drives.
  if(name==='West Harbour')bayAccess(B,ctx.ox,ctx.oz);
  if(name==='Hamilton GO'||name==='West Harbour')hamiltonStation(B,name,name==='Hamilton GO'?25.93:3.18,ctx.ox,ctx.oz,Frame);
  else if(line==='bar'&&name==='Rutherford')rutherfordLink(B,142.95,ctx.ox,ctx.oz);
  else if(name==='Kipling'&&line==='mil')kipling(B,ctx);
  else if(name==='Bloor'){const F=place(ctx,-5622,1412,[-.57,.82]);pavilion(B,F,g,14,7,4.2,line==='up'?OLIVE:GREEN,true)} // street entrance; Bloor's UP side has black columns and timber
  else if(name==='Mount Dennis'){ // Kodak Building 9, brick, used as an entrance; glass main entrance across the corridor
    // 60 Photography Drive, west of the road inside sidewalk way
    // 1431743140. Fit the estimated footprint to the path, clear of Eglinton.
    const F=place(ctx,-8543,4841,[-.28,.96]);F.box(B.m,0,0,g+7.5,46,15,17,BRICK);F.box(B.m,0,0,g+.6,46.3,1.2,17.3,CONC);for(const y of[4.9,9.2])F.box(B.m,0,0,g+y,46.25,.2,17.25,CONC);F.box(B.m,0,0,g+15.15,46.8,.45,17.8,CONC);F.box(B.m,0,0,g+15.5,45,.5,16,[.16,.16,.17]);F.box(B.m,-12,0,g+17,7,3,7,BRICK);F.box(B.m,-12,0,g+18.6,7.4,.3,7.4,CONC);windows(B,F,g,46,17,15,3,[.05,.08,.11]);
    const E=place(ctx,-8680,4785,[.96,.28]);pavilion(B,E,g,18,10,6,ORANGE,false);for(let a=-8;a<=8;a+=2.7)E.box(B.m,a,5.4,g+3,.18,6,.55,ORANGE)}
  else if(name==='Weston'){ // the John Street footbridge
    const F=place(ctx,-10590,6150,[.57,.82]);const portals=drops(B,F,-22,27,g+7.9,ctx,DARK,true);footbridge(B,F,-25,30,g+7.9,g,{frame:DARK,deck:CONC,edge:[.30,.14,.06],roof:PALE,portals})}
  else if(name==='Exhibition'){ // the temporary footbridge of 2024 and the Ontario Line works beside it
    exhibitionBridge(B,ctx,g)
    const W=place(ctx,-2900,-810,[.96,.29])
    W.box(B.m,0,0,g+1.2,72,2.4,.12,[.07,.36,.55])}
  else if(name==='Long Branch'){ // the new stair and lift shafts going up behind hoarding (2026)
    for(const[e,n]of[[-13150,-5736],[-13163,-5744]]){const C=place(ctx,e,n,[.82,.57]);C.box(B.m,0,0,g+3.6,3.2,7.2,3.2,CONC);C.box(B.m,0,0,g+7.4,2.6,.4,2.6,[.3,.3,.3]);for(const i of[-2,2])for(const j of[-2,2])C.box(B.d,i,j,g+4,.08,8,.08,[.6,.6,.62]);for(const y of[2,4,6,8])for(const s of[-2,2]){C.box(B.d,0,s,g+y,4,.06,.06,[.6,.6,.62]);C.box(B.d,s,0,g+y,.06,.06,4,[.6,.6,.62])}}
    const H=place(ctx,-13156,-5732,[.82,.57]);for(let a=-14;a<14;a+=2.4)H.box(B.m,a,0,g+1.1,2.34,2.2,.1,(a/2.4&1)?[.75,.30,.03]:[.62,.62,.60])}}
