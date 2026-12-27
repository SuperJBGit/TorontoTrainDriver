// Platform canopies, one 8 m bay at a time, in the styles of the two operators, Mount Dennis, Kennedy and Danforth.
import{STEEL,DARK,WOOD,PALE,GREEN,ORANGE,WHITE,LAMP,pool}from'./station_kit.js';
export function canopyBay(B,F,a,c,w,top,style,previous=null,L=8,stairs=null,post=0,posts=null,opts={}){const m=B.m,d=B.d,h=w/2,a0=a-L/2,a1=a+L/2,box=(l,b,y,sa,sy,sb,col,M=m)=>F.box(M,a+l,c+b,top+y,sa,sy,sb,col);
  // A platform can widen by one strip between adjacent bays. The prior
  // end beam already covers the common part of the next starting edge.
  function frames(y,depth,height,color){
    const beam=(lo,hi)=>{if(hi-lo>.002)F.box(m,a0,(lo+hi)/2,top+y,depth,height,hi-lo,color)}
    if(!previous)beam(c-h,c+h)
    else{
      const [,mid,width]=previous
      beam(c-h,Math.min(c+h,mid-width/2))
      beam(Math.max(c-h,mid+width/2),c+h)
    }
    F.box(m,a1,c,top+y,depth,height,w,color)
  }
  // A standard six-metre stair (station_kit.js) opens toward +a.
  // Span the existing jambs when the bay would plant a support in the
  // well or its approach. Keep the nearest upright on the same roof bay.
  const head=stairs?.find(([u,v,sw])=>a-u> -3.5&&a-u<4.5&&Math.abs(c-v)<sw/2+.44+((style==='black'||style==='confederation')?h/2:0))
  const delta=head?a-head[0]:0,lintel=head?Math.sign(delta||1)*(Math.abs(delta)>2?2.96:1)-delta:post
  function span(col,bottom){
    const [,v,sw]=head
    // Wrap the uprights from the concrete curb to the stair roof.
    for(const side of [-sw/2,sw/2])box(lintel,v-c+side,1.595,.18,2.63,.14,col)
    // The stair roof cap tops out at 3.15 m. Bridge to the underside
    // of each style's longitudinal members or directly to the soffit.
    const width=(style==='black'||style==='confederation')?Math.max(sw+.24,h+.14+2*Math.abs(v-c)):sw+.24
    box(lintel,v-c,(bottom+3.15)/2,.28,bottom-3.15,width,col)
  }
  // A longitudinal member transfers the roof load onto the stair lintel.
  function stairBeam(col,y,depth=.14){
    span(col,y-depth)
    box(0,head[1]-c,y-depth/2,L,depth,.18,col)
  }
  if(style==='up'){ // black steel, forked posts, warm timber soffit
    if(head)span(DARK,3.22)
    else{box(post,0,1.45,.2,2.9,.2,DARK);for(const s of[-1,1]){const P=(l,b,y)=>F.P(a+post+l,c+b,top+y),e=s*Math.min(h*.6,1.4);m.quad(P(-.07,0,2.5),P(.07,0,2.5),P(.07,e,3.4),P(-.07,e,3.4),DARK);m.quad(P(-.07,e,3.4),P(.07,e,3.4),P(.07,0,2.5),P(-.07,0,2.5),DARK);box(post,e/2,2.95,.12,.12,Math.abs(e),DARK,d)}}
    const n=Math.max(3,Math.round(w/.55));for(let i=0;i<n;i++){const k=1+[0,.22,-.16,.1,-.06][i%5];F.down(m,a0,a1,c-h+w*i/n,c-h+w*(i+1)/n-.025,top+3.42,WOOD.map(v=>v*k))}
    F.down(d,a0,a1,c-h,c+h,top+3.445,DARK);F.up(m,a0,a1,c-h,c+h,top+3.68,[.16,.17,.18]);for(const s of[-1,1]){box(0,s*h,3.53,L,.34,.07,DARK);box(0,s*(h-.5),3.405,L-1.2,.025,.09,LAMP,B.lamps)}
    frames(3.53,.07,.34,DARK);box(0,0,3.3,L,.16,.18,DARK)}
  else if(style==='md'){ // white steel V posts, roof rising to both sides, orange edge
    if(head)span(WHITE,3.22)
    else box(post,0,.2,.5,.4,.5,[.4,.39,.37])
    box(0,0,3.3,L,.16,.22,WHITE)
    for(const side of [-1,1]){
      // Both halves face the platform. Follow the fold with the V support
      // and the cross ribs so their tips meet the rising soffit.
      const left=side<0,lo=left?c-h:c,hi=left?c:c+h,y=left?3.78:3.34,z=left?3.34:3.78
      F.down(m,a0,a1,lo,hi,top+y,[.70,.70,.68],top+z)
      F.up(m,a0,a1,lo,hi,top+y+.16,[.55,.57,.58],top+z+.16)
      box(0,side*h,3.86,L,.2,.08,[.78,.79,.77])
      if(!head){
        const b=side*Math.min(.9,h*.6),end=3.36+.44*Math.abs(b)/h
        const P=(x,v,Y)=>F.P(a+post+x,c+v,top+Y)
        const leg=[P(-.09,0,.2),P(.09,0,.2),P(.09,b,end),P(-.09,b,end)]
        m.quad(...leg,WHITE);m.quad(...leg.reverse(),WHITE)
      }
      for(const x of [-2.7,0,2.7]){
        const u=a+x-.05,v=u+.1
        F.down(d,u,v,lo,hi,top+y-.105,WHITE,top+z-.105)
        for(const t of [u,v]){
          const pts=[F.P(t,lo,top+y),F.P(t,hi,top+z),F.P(t,hi,top+z-.105),F.P(t,lo,top+y-.105)]
          d.quad(...(t===u?pts:pts.reverse()),WHITE)
        }
      }
    }
    if(head)for(const [u,v] of [[1-L/2,lintel-.17],[lintel+.17,L/2-1]])box((u+v)/2,.16,3.2,v-u,.03,.1,LAMP,B.lamps)
    else box(0,.16,3.2,L-2,.03,.1,LAMP,B.lamps)}
  else if(style==='appleby'){
    const edge=[.59,.625,.605],tile=[.045,.263,.127],stone=[.63,.65,.635]
    if(head)stairBeam(edge,3.5)
    else if(!opts.hall){
      box(post,0,.51,.47,1.02,.47,stone)
      box(post,0,1.02,.5,.15,.5,tile)
      box(post,0,2.27,.21,2.46,.21,edge)
    }
    F.down(m,a0,a1,c-h,c+h,top+3.5,[.79,.8,.76])
    F.up(m,a0,a1,c-h,c+h,top+3.78,[.33,.35,.33])
    for(let u=-3.75;u<4;u+=.5)F.down(d,a+u,a+u+.048,c-h,c+h,top+3.487,edge)
    for(const s of [-1,1]){
      box(0,s*h,3.63,L,.3,.09,edge)
      box(0,s*(h-.46),3.455,1.6,.05,.18,LAMP,B.lamps)
    }
    frames(3.63,.08,.3,edge)
  }
  else if(style==='confederation'){ // black paired uprights and a warm slatted underside
    const ink=[.025,.029,.033]
    if(head)span(ink,3.33)
    for(const s of [-1,1]){
      if(!head)box(post,s*h*.5,1.665,.18,3.33,.14,ink)
      box(0,s*h*.5,3.415,L,.17,.14,ink)
      box(0,s*h,3.64,L,.32,.085,ink)
      box(0,s*h*.75,3.465,5.6,.03,.22,LAMP,B.lamps)
    }
    F.up(m,a0,a1,c-h,c+h,top+3.8,[.11,.12,.125])
    const n=Math.round(w/.17)
    for(let j=0;j<n;j++)F.down(m,a0,a1,c-h+w*j/n,c-h+w*(j+1)/n,top+3.5,
      j%2?[.53,.355,.175]:[.66,.475,.26])
    frames(3.64,.06,.32,ink)
  }
  else if(style==='whitby'){
    // April 2025 footbridge view. Hips at the two ends, shallow cross
    // gables at intervals. Roof pitch and bay spacing are estimates.
    const green=[.042,.195,.117],mint=[.34,.56,.44],metal=[.48,.51,.51],deck=[.27,.248,.223]
    const y=3.46,rise=.25*h,Y=y+rise,l=previous?0:h,r=opts.end?h:0
    if(head)span(mint,3.28)
    else if(!opts.hall)box(post,0,1.64,.255,3.28,.255,mint)
    // Keep the ridge beam beneath the two sloping hips.
    if(l||r){
      box(0,0,3.37,L,.18,.18,green)
      box((l-r)/2,0,3.46+rise/2,L-l-r,rise,.18,mint)
    }else box(0,0,3.37+rise/2,L,.18+rise,.18,green)
    const P=(u,v,t)=>F.P(u,c+v,top+t)
    function sheet(q){
      const [p,b,z]=q
      if((b[0]-p[0])*(z[2]-p[2])>(b[2]-p[2])*(z[0]-p[0]))q.reverse()
      m.quad(...q.slice().reverse(),deck)
      m.quad(...q.map(([x,y,z])=>[x,y+.16,z]),metal)
    }
    for(const s of [-1,1]){
      sheet([P(a0,s*h,y),P(a1,s*h,y),P(a1-r,0,Y),P(a0+l,0,Y)])
      box(0,s*h,3.51,L,.11,.065,green)
      box(0,s*(h-.08),3.39,L,.14,.11,mint)
      box(0,s*h*.6,3.44+.4*rise,3.3,.04,.15,LAMP,B.lamps)
      if(!l&&!r&&opts.index%4===2){
        const f=s*(h+.14),H=Y+.2
        for(const t of [-1,1])sheet([P(a+t*2.6,f,y),P(a,f,H),P(a,0,H),P(a+t*2.6,0,Y)])
        const q=[P(a-2.6,f,y),P(a+2.6,f,y),P(a+.01,f,H+.16),P(a-.01,f,H+.16)]
        m.quad(...(s<0?q.reverse():q),metal)
      }
    }
    for(const [u,v] of [[a0,l],[a1,-r]])if(v){
      sheet([P(u,-h,y),P(u,h,y),P(u+v,.01,Y),P(u+v,-.01,Y)])
      box(u-a,0,3.45,.08,.27,w,mint)
    }
  }

  else if(style==='gormley'){ // Commons, Gormley GO station platform.jpg: silver pairs and a timber ceiling
    const silver=[.48,.50,.51],stone=[.43,.405,.36],edge=[.18,.176,.17],oak=[.415,.232,.13]
    const offset=Math.min(1.08,h-.27),n=Math.round(w/.16)
    F.down(m,a0,a1,c-h,c+h,top+3.45,oak)
    F.up(m,a0,a1,c-h,c+h,top+3.70,[.27,.27,.26])
    for(const s of [-1,1])box(0,s*h,3.575,L,.25,.07,edge)
    frames(3.575,.07,.25,edge)
    // The boards run with the tracks. Keep a solid ceiling under the joints on Light.
    for(let i=1;i<n;i++){
      const v=c-h+w*i/n
      F.down(d,a0,a1,v-.005,v+.005,top+3.442,[.19,.092,.046])
    }
    for(const x of [-L/4,L/4])for(const s of [-1,1]){
      const b=s*offset
      box(x,b,1.725,.16,3.45,.16,silver)
      // Octagonal cast base round the foot of the full-height upright.
      const ring=y=>Array.from({length:8},(_,j)=>{
        const t=j*Math.PI/4
        return F.P(a+x+.17*Math.cos(t),c+b+.17*Math.sin(t),top+y)
      })
      const lo=ring(0),hi=ring(.47)
      for(let i=0;i<8;i++){
        const j=(i+1)%8
        d.quad(lo[i],hi[i],hi[j],lo[j],stone)
      }
      for(let i=7;i>1;i-=2)d.quad(hi[0],hi[i],hi[i-1],hi[i-2],stone)
    }
    // A surface-mounted centre lamp in a square housing.
    box(0,0,3.39,.35,.12,.35,DARK)
    const lens=Array.from({length:8},(_,j)=>F.P(a+.144*Math.cos(j*Math.PI/4),c+.144*Math.sin(j*Math.PI/4),top+3.327))
    for(let i=1;i<7;i+=2)B.lamps.quad(lens[0],lens[i],lens[i+1],lens[i+2],LAMP)
    box(L*.36,0,3.428,.28,.044,.22,PALE,d)
  }

  else if(style==='lisgar'||style==='brampton'){
    const lis=style==='lisgar',edge=lis?[.615,.635,.654]:[.68,.621,.52]
    const steel=lis?[.719,.733,.726]:[.364,.293,.234],base=[.47,.46,.43]
    F.down(m,a0,a1,c-h,c+h,top+3.35,lis?[.7,.718,.73]:[.698,.65,.57])
    F.up(m,a0,a1,c-h,c+h,top+3.69,STEEL)
    frames(3.52,.09,.34,edge)
    for(const s of [-1,1]){
      box(0,s*h,3.52,L,.34,.083,edge)
      box(0,s*(h-.38),3.325,1.04,.05,.28,LAMP,B.lamps)
      box(0,s*h,3.694,L,.048,.104,steel,d)
    }
    if(!lis)for(let i=0;i<24;i++){
      const x=a0+(i+.5)/3
      F.down(d,x-.018,x+.018,c-h,c+h,top+3.338,[.43,.392,.32])
    }
    if(head)stairBeam(steel,3.35)
    else if(lis){
      for(const [x,z] of posts){
        box(x,z,1.68,.2,3.36,.2,steel)
        box(x,z,.35,.38,.7,.38,base)
        box(x,z,.72,.43,.06,.43,PALE,d)
      }
    }else{
      box(post,0,1.68,.236,3.36,.236,steel)
      box(post,0,.28,.36,.56,.36,base)
      box(post,0,3.245,.29,.21,w,edge)
      // Solid knee braces meet the crossbeam just inside the eaves.
      for(const s of [-1,1]){
        const reach=Math.min(1.25,h-.23)
        const P=(x,y,z)=>F.P(a+post+x,c+s*z,top+y)
        const q=x=>[P(x,2.22,.08),P(x,2.48,.08),P(x,3.16,reach-.29),P(x,3.16,reach)]
        const A=q(-.087),C=q(.087)
        m.quad(...(s>0?A:A.slice().reverse()),steel)
        m.quad(...(s<0?C:C.slice().reverse()),steel)
        for(const i of [1,3]){
          const j=(i+1)%4,v=[A[i],C[i],C[j],A[j]]
          m.quad(...(s>0?v:v.reverse()),steel)
        }
      }
    }
  }
  else if(style==='guelph'){ // South platform. Paired rows under a panelled silver box fascia.
    const grey=[.31,.34,.37],edge=[.505,.535,.565],lining=[.64,.665,.67]
    const reach=Math.min(1.5,h-.47)
    F.down(m,a0,a1,c-h,c+h,top+3.35,lining)
    F.up(m,a0,a1,c-h,c+h,top+3.94,[.34,.36,.37])
    frames(3.645,.065,.59,edge)
    for(const side of [-1,1]){
      const b=side*reach
      box(post,b,1.675,.38,3.35,.38,grey)
      box(post,b,.36,.402,.72,.402,[.425,.445,.455],d)
      box(0,side*h,3.645,L,.59,.084,edge)
      box(0,side*h,3.92,L,.049,.105,STEEL,d)
      for(const x of [-3,-1,1,3])box(x,side*(h+.043),3.625,.028,.545,.014,DARK,d)
      box(0,side*(h-.21),3.331,L-.54,.038,.106,LAMP,B.lamps)
    }
    // Panel reveals stop short of the lights. Keep the clear centre for the suspended boards.
    for(const x of [-3,-1,1,3])box(x,0,3.344,.019,.012,w-.6,[.33,.35,.36],d)
  }

  else if(style==='agmil'){ // Agincourt and Milliken: smooth pale panels in a deep grey metal edge
    const column=[.65,.66,.65],edge=[.176,.194,.22],joint=[.285,.295,.30]
    if(head){span(column,3.45);box(0,0,3.5,L,.1,.22,column)}
    else{
      // The larger round piers alternate with jacketed posts on plinths.
      // Keep the entire foundation inside the reserved 0.7 m square.
      const round=Math.floor(a/L)%3===0
      const pier=(r,b,t,col)=>{
        const p=(i,y)=>F.P(a+post+r*Math.cos(i*Math.PI/5),c+r*Math.sin(i*Math.PI/5),top+y)
        for(let i=0;i<10;i++){
          m.quad(p(i,b),p(i,t),p(i+1,t),p(i+1,b),col)
        }
        if(!round)for(let i=1;i<=7;i+=2)m.quad(p(0,t),p(i+2,t),p(i+1,t),p(i,t),col)
      }
      if(round){
        pier(.26,0,.48,[.44,.44,.41])
        pier(.26,.48,3.55,column)
      }else{
        pier(.345,0,.43,[.45,.44,.42])
        box(post,0,.58,.46,.30,.46,PALE)
        box(post,0,2.14,.32,2.82,.32,column)
      }
    }
    F.down(m,a0,a1,c-h+.055,c+h-.055,top+3.55,[.78,.78,.74])
    F.up(m,a0,a1,c-h+.055,c+h-.055,top+4.17,[.28,.30,.32])
    frames(3.86,.06,.61,edge)
    for(const s of [-1,1]){
      box(0,s*(h-.0275),3.86,L,.62,.055,edge)
      const u=c+s*(h-.245)
      for(const f of [.125,.375,.625,.875]){
        const x=a0+L*f
        F.down(B.lamps,x-.093*L,x+.093*L,u-.061,u+.061,top+3.521,LAMP)
      }
      box(0,s*(h-.106),3.537,L,.022,.063,DARK,d)
      box(0,s*(h-.018),4.154,L,.032,.065,STEEL,d)
      for(let j=0;j<4;j++){
        const x=a0+j*L/4,P=(u,y)=>F.P(x+u,c+s*(h+.006),top+y)
        const q=[P(0,3.56),P(.019,3.56),P(.019,4.125),P(0,4.125)]
        d.quad(...(s>0?q:q.reverse()),DARK)
      }
    }
    for(let j=0;j<8;j++){
      const u=a0+j*L/8
      F.down(d,u,u+.015,c-h+.16,c+h-.16,top+3.539,joint)
    }
    for(const s of [-1,1]){
      const u=c+s*h*.51
      F.down(d,a0,a1,u-.009,u+.009,top+3.536,joint)
    }
  }
  else if(style==='rutherford'){ // light metal fascia, timber across the platform, flush edge luminaires
    const edge=[.56,.59,.62],timber=[.53,.298,.143],posts=[.6,.615,.61]
    if(head){span(posts,3.45);box(0,0,3.5,L,.1,.22,posts)}
    else{
      box(post,0,.33,.56,.66,.56,[.40,.405,.39])
      box(post,0,2.09,.51,2.86,.51,posts)
      box(post,0,3.535,.65,.03,.65,[.19,.13,.09])
    }
    F.down(m,a0,a1,c-h+.06,c+h-.06,top+3.55,timber)
    F.up(m,a0,a1,c-h+.06,c+h-.06,top+4.12,[.36,.37,.38])
    frames(3.835,.06,.56,edge)
    for(const s of [-1,1]){
      box(0,s*(h-.03),3.835,L,.57,.06,edge)
      box(0,s*(h-.088),3.537,L,.022,.056,[.18,.153,.132],d)
      const u=c+s*(h-.33)
      for(const f of [1/6,.5,5/6]){
        const x=a0+L*f
        F.down(B.lamps,x-L*.115,x+L*.115,u-.066,u+.066,top+3.518,LAMP)
      }
    }
    // Narrow butt joints and variations in the timber are close-view detail.
    for(let j=0;j<24;j++){
      const x=a0+j*L/24
      F.down(d,x,x+.013,c-h+.12,c+h-.12,top+3.54,[.22,.113,.047])
      if(j%3===1)F.down(d,x+.013,x+L/24,c-h+.12,c+h-.12,top+3.54,j%2?[.48,.26,.121]:[.585,.34,.165])
    }
  }


  else if(style==='unionville'||style==='westonSide'){
    // October 2025 platform views. The far face has pale supports and a
    // deep dark metal edge. Post diameter estimated from the platform photographs.
    const pier=[.72,.73,.71],rim=style==='westonSide'?[.72,.74,.75]:[.093,.115,.126],panel=[.64,.665,.66]
    if(head){span(pier,3.45);box(0,0,3.515,L,.13,.22,pier)}
    else{
      const P=(i,y)=>F.P(a+post+.21*Math.cos(i*Math.PI/5),c+.21*Math.sin(i*Math.PI/5),top+y)
      for(let i=0;i<10;i++)m.quad(P(i,0),P(i,3.58),P(i+1,3.58),P(i+1,0),pier)
      box(post,0,.23,.5,.46,.43,[.43,.46,.46],d)
    }
    F.down(m,a0,a1,c-h,c+h,top+3.58,panel)
    F.up(m,a0,a1,c-h,c+h,top+4.17,[.37,.39,.4])
    frames(3.875,.064,.59,rim)
    for(const side of [-1,1]){
      box(0,side*h,3.875,L,.59,.066,rim)
      box(0,side*h,4.14,L,.05,.105,STEEL,d)
      const b=c+side*(h-.29)
      for(const l of [-2.7,0,2.7])F.down(B.lamps,a+l-.96,a+l+.96,b-.063,b+.063,top+3.558,LAMP)
    }
    for(const l of [-3,-2,-1,0,1,2,3])F.down(d,a+l-.009,a+l+.009,c-h,c+h,top+3.574,STEEL)
  }
  else if(style==='mdUp'){
    // UP platform 4. Dark paired posts, silver sides and a dark end face.
    const ink=[.035,.039,.045],cap=[.11,.124,.136],silver=[.58,.605,.61]
    F.down(m,a0,a1,c-h,c+h,top+3.46,[.30,.16,.092])
    F.up(m,a0,a1,c-h,c+h,top+4.12,[.31,.33,.34])
    for(const [x,v] of posts??[[-2,-w*.28],[-2,w*.28],[2,-w*.28],[2,w*.28]]){
      // The caps are buried in the base and roof. Only four sides show.
      const upright=(b,y)=>F.P(a+x+b[0],c+v+b[1],top+y)
      const ring=[[-.085,-.085],[-.085,.085],[.085,.085],[.085,-.085]]
      for(let i=0;i<4;i++){
        const p=ring[i],q=ring[(i+1)%4]
        m.quad(upright(q,.26),upright(q,3.46),upright(p,3.46),upright(p,.26),ink)
      }
      box(x,v,.14,.35,.28,.35,cap)
    }
    for(const side of [-1,1]){
      const b=c+side*h,P=(u,y)=>F.P(u,b,top+y)
      const q=[P(a0,3.46),P(a1,3.46),P(a1,4.12),P(a0,4.12)]
      m.quad(...(side<0?q.reverse():q),silver)
      const x=a+side*1.18
      F.down(d,x-.105,x+.105,c-h*.58,c+h*.58,top+3.44,ink)
      F.down(B.lamps,x-.065,x+.065,c-h*.54,c+h*.54,top+3.43,LAMP)
    }
    frames(3.79,.055,.66,cap)
  }
  else if(style==='elm'){
    const b=Math.min(.87,h-.47),steel=[.045,.052,.056]
    box(post,b,1.61,.61,3.22,.57,steel)
    box(post,b,.26,.65,.52,.61,[.023,.03,.032],d)
    F.down(m,a0,a1,c-h,c+h,top+3.22,[.235,.092,.047])
    F.up(m,a0,a1,c-h,c+h,top+3.71,[.28,.31,.32])
    frames(3.465,.06,.49,steel)
    for(const side of [-1,1]){
      box(0,side*h,3.465,L,.49,.064,steel)
      const x=a+side*2
      F.down(B.lamps,x-.065,x+.065,c-h+.14,c-h+w*.43,top+3.195,LAMP)
    }
  }
  else if(style==='guildwood'||style==='scarborough'){
    // The length of the brown cover beyond the black hut is estimated.
    const brown=style==='scarborough',edge=brown?[.265,.15,.088]:[.81,.82,.806]
    if(!opts.hall)box(post,0,1.55,.17,3.1,.17,edge)
    F.down(m,a0,a1,c-h,c+h,top+3.1,brown?[.45,.38,.27]:[.75,.755,.73])
    F.up(m,a0,a1,c-h,c+h,top+3.36,[.38,.4,.4])
    for(const s of [-1,1]){
      box(0,s*h,3.23,L,.26,.07,edge)
      box(0,s*(h-.31),3.08,2.3,.04,.115,LAMP,B.lamps)
    }
    frames(3.23,.07,.26,edge)
  }
  else if(style==='oak'){
    const pale=[.76,.748,.69],warm=[.77,.67,.49]
    if(head)stairBeam(pale,3.24,.06)
    else if(!opts.hall)box(post,0,1.62,.22,3.24,.22,pale)
    F.down(m,a0,a1,c-h,c+h,top+3.24,warm)
    F.up(m,a0,a1,c-h,c+h,top+3.45,[.335,.36,.365])
    for(const s of [-1,1]){
      box(0,s*h,3.34,L,.22,.08,pale)
      box(0,s*(h-.42),3.22,4.25,.04,.11,LAMP,B.lamps)
    }
    frames(3.34,.08,.22,pale)
  }
  else if(style==='aldershot'||style==='cooksville'||style==='malton'){
    const mast=style==='malton',steel=mast?[.69,.68,.61]:[.135,.16,.155]
    const Y=mast?3.54:3.5,rise=mast?.115*h:.27*h
    const roof=mast?[.51,.55,.53]:[.105,.125,.13]
    const soffit=mast?[.52,.51,.45]:[.46,.395,.305]
    if(head)stairBeam(steel,Y)
    else if(!opts.hall)box(post,0,Y/2,.205,Y,.205,steel)
    const P=(u,v,y)=>F.P(a+u,c+v,top+y)
    const left=!mast&&!previous?h:0,right=!mast&&opts.end?h:0
    function sheet(q){
      const [p,b,z]=q
      if((b[0]-p[0])*(z[2]-p[2])>(b[2]-p[2])*(z[0]-p[0]))q.reverse()
      m.quad(...q.slice().reverse(),soffit)
      m.quad(...q.map(([x,y,z])=>[x,y+.14,z]),roof)
    }
    const y=Y+(mast?rise:0),ridge=Y+(mast?0:rise)
    for(const s of [-1,1]){
      sheet([P(-4,s*h,y),P(4,s*h,y),P(4-right,0,ridge),P(-4+left,0,ridge)])
      box(0,s*h,y+.05,L,.19,.075,steel)
      const lampY=Y+rise*(mast?.7:.3)
      F.down(B.lamps,a-1.5,a+1.5,c+s*h*.7-.075,c+s*h*.7+.075,top+lampY-.023,LAMP)
    }
    for(const [u,v] of [[-4,left],[4,-right]])if(v){
      sheet([P(u,-h,Y),P(u,h,Y),P(u+v,.01,ridge),P(u+v,-.01,ridge)])
      box(u,0,Y+.04,.075,.2,w,steel)
    }
    if(mast){
      // Tension rods fan out from a short mast to the two eaves.
      const u=head?lintel:post
      box(u,0,Y+.66,.165,1.32,.165,steel)
      box(u,0,Y-.055,.105,.11,w,steel)
      for(const s of [-1,1]){
        const q=[P(u,0,Y+1.17),P(u,0,Y+1.206),P(u,s*h,y+.17),P(u,s*h,y+.134)]
        m.quad(...q,STEEL)
        m.quad(...q.reverse(),STEEL)
      }
    }
  }
  else if(style==='black'){ // Danforth: a dark flat roof on pairs of black posts
    if(head)span(DARK,3.33)
    const R=[.115,.12,.125];for(const s of[-1,1]){if(!head)box(post,s*h*.5,1.7,.16,3.4,.16,DARK);box(0,s*h,3.56,L,.24,.07,DARK);box(0,s*h*.5,3.4,L,.14,.12,DARK)}
    box(post,0,3.42,.14,.18,w-.1,DARK);F.down(m,a0,a1,c-h,c+h,top+3.5,[.30,.31,.31]);F.up(m,a0,a1,c-h,c+h,top+3.68,R);box(0,0,3.44,2.4,.04,.16,LAMP,B.lamps);frames(3.56,.06,.24,DARK)}
  else if(style==='ajax'){
    const band=[.47,.66,.71],recess=[.24,.36,.39]
    F.down(m,a0,a1,c-h,c+h,top+3.55,[.33,.31,.29])
    F.up(m,a0,a1,c-h,c+h,top+4.66,[.44,.46,.46])
    for(const [u,v] of posts){
      box(u,v,.38,.53,.76,.53,[.55,.52,.49])
      box(u,v,.84,.60,.18,.60,PALE)
      box(u,v,2.235,.20,2.63,.20,[.40,.42,.43])
    }
    for(const [z,depth,col] of [[3.91,.72,band],[4.33,.12,recess],[4.525,.27,band]]){
      frames(z,.08,depth,col)
      for(const s of [-1,1])box(0,s*h,z,L,depth,.08,col)
    }
    for(const v of [-1,1])F.down(B.lamps,a-.47,a+.47,c+v*.98-.08,c+v*.98+.08,top+3.53,LAMP)
  }
  else if(style==='kennedy'){
    // September 2026. Low bevel on the outer edges and diagonal light strips.
    if(head){span(WHITE,3.37);box(0,0,3.435,L,.13,.22,WHITE)}
    else box(post,0,1.75,.36,3.5,.36,WHITE)
    F.down(m,a0,a1,c-h+.24,c+h-.24,top+3.5,WHITE)
    F.up(m,a0,a1,c-h,c+h,top+3.98,PALE)
    for(const s of [-1,1]){
      const p=(l,b,y)=>F.P(a+s*l,c+s*b,top+y)
      m.quad(p(-4,h-.24,3.5),p(4,h-.24,3.5),p(4,h,3.7),p(-4,h,3.7),WHITE)
      box(0,s*h,3.84,L,.28,.055,WHITE)
      for(const u of [-2,0,2]){
        const q=(x,z)=>p(u+x,h*.57+z+x*.65,3.48)
        B.lamps.quad(q(-.36,-.066),q(.36,-.066),q(.36,.066),q(-.36,.066),LAMP)
      }
    }
    frames(3.74,.055,.48,[1,1,1])
  }
  else if(style==='pale'||style==='clarkson'){ // square pale posts, a flat pale soffit with strip lights, a deep pale edge
    const cut=style==='clarkson',S=cut?[.45,.47,.48]:[.80,.80,.77],E=[.72,.73,.71];
    if(head){
      span(S,3.43)
      box(lintel,0,3.465,.42,.07,.34,S)
    }else if(!opts.hall)box(post,0,1.75,.42,3.5,.42,S)
    F.down(m,a0,a1,c-h,c+h,top+3.5,S);F.up(m,a0,a1,c-h,c+h,top+3.98,[.50,.52,.53]);
    if(cut)for(const s of [-1,1]){
      const q=(x,z,v)=>F.P(a+s*x,c+s*v,top+z)
      m.quad(q(-4,3.5,h),q(4,3.5,h),q(4,3.98,h+.17),q(-4,3.98,h+.17),E)
      box(0,s*(h+.09),3.98,L,.07,.2,STEEL)
      box(0,s*h*.55,3.485,1.1,.03,.16,LAMP,B.lamps)
    }
    // Retain square end returns over stair bearings.
    for(const s of[-1,1]){if(cut&&!head)continue;box(0,s*h,3.74,L,.5,.1,E);box(0,s*(h+.03),3.96,L,.06,.12,[.36,.38,.39]);box(0,s*h*.55,3.485,5.6,.03,.12,LAMP,B.lamps)}frames(3.74,.08,.48,E)}
  else{ // GO: grey steel column, cantilever arms, ribbed metal soffit, green fascia
    if(head)span(STEEL,3.26)
    else{box(post,0,1.7,.26,3.4,.26,STEEL);box(post,0,.45,.4,.9,.4,[.42,.41,.39])}
    F.down(m,a0,a1,c-h,c+h,top+3.5,[.72,.72,.69]);F.up(m,a0,a1,c-h,c+h,top+3.7,[.33,.35,.36]);for(const l of[-3,-1,1,3])box(l,0,3.45,.09,.11,w-.2,PALE,d);box(0,0,3.37,L,.22,.18,STEEL);
    for(const s of[-1,1]){box(lintel,s*Math.max(.2,h*.4),3.34,.14,.2,h*.8,STEEL);box(0,s*h,3.6,L,.3,.07,[.45,.47,.48]);if(style!=='weston')box(0,s*(h+.005),3.49,L,.08,.07,GREEN);if(w>2.6)box(0,s*h*.55,3.44,2.4,.04,.16,LAMP,B.lamps)}
    if(w<=2.6)box(0,.3,3.4,2.4,.04,.16,LAMP,B.lamps);frames(3.6,.06,.3,[.45,.47,.48])}   // (a bay that carries on from the last leaves that end frame to it)
  pool(B,F,a,c,top,6,w)}
