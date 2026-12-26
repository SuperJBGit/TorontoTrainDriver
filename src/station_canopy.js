// Platform canopies, one 8 m bay at a time, in the styles of the two operators, Mount Dennis, Kennedy and Danforth.
import{STEEL,DARK,WOOD,PALE,GREEN,ORANGE,WHITE,LAMP,pool}from'./station_kit.js';
export function canopyBay(B,F,a,c,w,top,style,previous=null,L=8,stairs=null,post=0){const m=B.m,d=B.d,h=w/2,a0=a-L/2,a1=a+L/2,box=(l,b,y,sa,sy,sb,col,M=m)=>F.box(M,a+l,c+b,top+y,sa,sy,sb,col);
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
  if(style==='up'){ // black steel, forked posts, warm timber soffit
    if(head)span(DARK,3.22)
    else{box(post,0,1.45,.2,2.9,.2,DARK);for(const s of[-1,1]){const P=(l,b,y)=>F.P(a+post+l,c+b,top+y),e=s*Math.min(h*.6,1.4);m.quad(P(-.07,0,2.5),P(.07,0,2.5),P(.07,e,3.4),P(-.07,e,3.4),DARK);m.quad(P(-.07,e,3.4),P(.07,e,3.4),P(.07,0,2.5),P(-.07,0,2.5),DARK);box(post,e/2,2.95,.12,.12,Math.abs(e),DARK,d)}}
    const n=Math.max(3,Math.round(w/.55));for(let i=0;i<n;i++){const k=1+[0,.22,-.16,.1,-.06][i%5];F.down(m,a0,a1,c-h+w*i/n,c-h+w*(i+1)/n-.025,top+3.42,WOOD.map(v=>v*k))}
    F.down(d,a0,a1,c-h,c+h,top+3.445,DARK);F.up(m,a0,a1,c-h,c+h,top+3.68,[.16,.17,.18]);for(const s of[-1,1]){box(0,s*h,3.53,L,.34,.07,DARK);box(0,s*(h-.5),3.405,L-1.2,.025,.09,LAMP,B.lamps)}
    frames(3.53,.07,.34,DARK);box(0,0,3.3,L,.16,.18,DARK)}
  else if(style==='md'){ // white steel V posts, roof rising to both sides, orange edge
    if(head)span(WHITE,3.22)
    else for(const s of[-1,1]){const P=(l,b,y)=>F.P(a+post+l,c+b,top+y);for(const k of[1,-1])m.quad(P(-.09,0,k>0?.2:.05),P(.09,0,k>0?.2:.05),P(.09,s*Math.min(.9,h*.6),3.4),P(-.09,s*Math.min(.9,h*.6),3.4),WHITE),k>0&&m.quad(P(.09,0,.2),P(-.09,0,.2),P(-.09,s*Math.min(.9,h*.6),3.4),P(.09,s*Math.min(.9,h*.6),3.4),WHITE)}
    if(!head)box(post,0,.2,.5,.4,.5,[.4,.39,.37]);for(const s of[-1,1]){F.down(m,a0,a1,c,c+s*h,top+3.34,[.70,.70,.68],top+3.78);F.up(m,a0,a1,c,c+s*h,top+3.5,[.55,.57,.58],top+3.94);
      box(0,s*h,3.86,L,.2,.08,ORANGE)}
    box(0,0,3.3,L,.16,.22,WHITE);for(const l of[-2.7,0,2.7])box(l,0,3.38,.1,.1,w*.9,WHITE,d);// Split the strip either side of the new bearing.
    if(head)for(const [u,v] of [[1-L/2,lintel-.17],[lintel+.17,L/2-1]])box((u+v)/2,.16,3.2,v-u,.03,.1,LAMP,B.lamps)
    else box(0,.16,3.2,L-2,.03,.1,LAMP,B.lamps)}
  else if(style==='appleby'){ // blue fascia, green tile belt on buff masonry bases
    const blue=[.045,.265,.515],tile=[.025,.305,.075],stone=[.57,.45,.285],steel=[.43,.48,.47]
    if(head){
      span(steel,3.43)
      box(lintel,0,3.465,.42,.07,.34,steel)
    }
    else{
      box(post,0,.375,.57,.75,.57,stone)
      box(post,0,.8,.58,.1,.58,tile)
      box(post,0,.91,.63,.12,.63,[.68,.58,.39])
      box(post,0,2.235,.205,2.53,.205,steel)
    }
    F.down(m,a0,a1,c-h,c+h,top+3.5,[.65,.66,.61])
    F.up(m,a0,a1,c-h,c+h,top+3.98,[.12,.31,.47])
    for(const s of [-1,1]){
      box(0,s*h,3.74,L,.5,.1,blue)
      box(0,s*(h+.055),3.84,L,.028,.025,[.019,.082,.17])
      box(0,s*h*.55,3.485,5.6,.03,.12,LAMP,B.lamps)
    }
    frames(3.74,.08,.48,blue)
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
  else if(style==='whitby'){ // shallow pale roof with green steel supports and edge rails
    const green=[.042,.195,.117],pale=[.62,.655,.634],rise=.14*h
    if(head)span(green,3.28)
    else box(post,0,1.64,.255,3.28,.255,green)
    box(0,0,3.37+rise/2,L,.18+rise,.18,green)
    const P=(u,v,y)=>F.P(u,v,top+y)
    for(const s of [-1,1]){
      const b=c+s*h
      const lo=s<0?b:c,hi=s<0?c:b,y0=3.46+(s<0?0:rise),y1=3.46+(s<0?rise:0)
      F.down(m,a0,a1,lo,hi,top+y0,pale,top+y1)
      F.up(m,a0,a1,lo,hi,top+y0+.19,pale,top+y1+.19)
      box(0,s*h,3.55,L,.21,.07,green)
      box(0,s*h*.6,3.44+.4*rise,3.3,.04,.15,LAMP,B.lamps)
      const edge=(u,left)=>{
        const q=[P(u,lo,y0),P(u,lo,y0+.19),P(u,hi,y1+.19),P(u,hi,y1)]
        m.quad(...(left?q.reverse():q),green)
      }
      if(!previous||Math.abs(previous[2]-w)>.01||Math.abs(previous[1]-c)>.01)edge(a0,true)
      edge(a1,false)
    }
  }

  else if(style==='black'){ // Danforth: a dark flat roof on pairs of black posts
    if(head)span(DARK,3.33)
    const R=[.115,.12,.125];for(const s of[-1,1]){if(!head)box(post,s*h*.5,1.7,.16,3.4,.16,DARK);box(0,s*h,3.56,L,.24,.07,DARK);box(0,s*h*.5,3.4,L,.14,.12,DARK)}
    box(post,0,3.42,.14,.18,w-.1,DARK);F.down(m,a0,a1,c-h,c+h,top+3.5,[.30,.31,.31]);F.up(m,a0,a1,c-h,c+h,top+3.68,R);box(0,0,3.44,2.4,.04,.16,LAMP,B.lamps);frames(3.56,.06,.24,DARK)}
  else if(style==='pale'){ // Kennedy: square pale posts, a flat pale soffit with strip lights, a deep pale edge
    const S=[.80,.80,.77],E=[.72,.73,.71];
    if(head){
      span(S,3.43)
      box(lintel,0,3.465,.42,.07,.34,S)
    }else box(post,0,1.75,.42,3.5,.42,S)
    F.down(m,a0,a1,c-h,c+h,top+3.5,S);F.up(m,a0,a1,c-h,c+h,top+3.98,[.50,.52,.53]);
    for(const s of[-1,1]){box(0,s*h,3.74,L,.5,.1,E);box(0,s*(h+.03),3.96,L,.06,.12,[.36,.38,.39]);box(0,s*h*.55,3.485,5.6,.03,.12,LAMP,B.lamps)}frames(3.74,.08,.48,E)}
  else{ // GO: grey steel column, cantilever arms, ribbed metal soffit, green fascia
    if(head)span(STEEL,3.26)
    else{box(post,0,1.7,.26,3.4,.26,STEEL);box(post,0,.45,.4,.9,.4,[.42,.41,.39])}
    F.down(m,a0,a1,c-h,c+h,top+3.5,[.72,.72,.69]);F.up(m,a0,a1,c-h,c+h,top+3.7,[.33,.35,.36]);for(const l of[-3,-1,1,3])box(l,0,3.45,.09,.11,w-.2,PALE,d);box(0,0,3.37,L,.22,.18,STEEL);
    for(const s of[-1,1]){box(lintel,s*Math.max(.2,h*.4),3.34,.14,.2,h*.8,STEEL);box(0,s*h,3.6,L,.3,.07,[.45,.47,.48]);box(0,s*(h+.005),3.49,L,.08,.07,GREEN);if(w>2.6)box(0,s*h*.55,3.44,2.4,.04,.16,LAMP,B.lamps)}
    if(w<=2.6)box(0,.3,3.4,2.4,.04,.16,LAMP,B.lamps);frames(3.6,.06,.3,[.45,.47,.48])}   // (a bay that carries on from the last leaves that end frame to it)
  pool(B,F,a,c,top,6,w)}
