// UP Express: Nippon Sharyo diesel multiple unit. 25.6 m body, floor 1.22 m (published 48 in); paint follows photos of the real cars on Wikimedia Commons; shapes and equipment are estimates
import{Kit,loft,face,bogie,ends,saloon,paintMat,carGroup,signPaint,C,INK,DARK,GREY,STEEL,ROOF}from'./train_parts.js';
import{tab}from'./train_parts.js';
import{atlas,quad,win,poly,line,word,rows,signBoxes}from'./train_parts_art.js';
const LEN=25.6,L=LEN/2,WH='#cfd3d5',CHAR='#17191c',LIME='#a5a43a',SILL='#7f7f2e',OR='#cf6a28',GL='#121a21';
const HALF=[[.66,1.45],[.92,1.6],[3.55,1.6],[3.77,1.52],[4.16,1.17],[4.24,1.02],[4.27,0]],FHALF=[[.66,1.45],[.92,1.6],[3.62,1.6],[4.23,1.04],[4.27,0]];
const RAKE=[[.66,.22],[1.0,0],[1.55,.02],[2.05,.08],[2.45,.16],[2.75,.22],[3.72,.46],[4.05,.55],[4.27,.72]],NOSE=3.7,BOW=.13;
const DOORS=z=>({z0:z-.72,z1:z+.72,y0:1.24,y1:3.2,door:true}),DW=z=>[-.34,.34].map(k=>({z0:z+k-.21,z1:z+k+.21,y0:1.95,y1:2.98,r:.09}));
const doorZ=cab=>cab?[-5.2,6.4]:[-6.4,6.4];
/** openings of a car; cab = has a driving nose at -z */
function holes(cab){const w=(a,n,step)=>rows(n,a,step,step-.2,2.1,3.04);
  return[...cab?[...w(-4.15,6,1.5),...w(-7.95,1,1.55),...w(7.45,3,1.6)]:[...w(-12.0,3,1.6),...w(-5.3,7,1.52),...w(7.45,3,1.6)],...doorZ(cab).map(DOORS),...doorZ(cab).flatMap(DW),
    ...cab?[{z0:-9.45,z1:-8.55,y0:2.3,y1:3.05,r:.14},{z0:-10.5,z1:-9.75,y0:2.45,y1:3.0,r:.16}]:[]]}
function art(cab,em){return atlas(LEN,(g,X,Y)=>{const H=holes(cab),doors=H.filter(h=>h.door);
    if(!em){quad(g,X,Y,-13,13,0,5,WH);
      // black mask wrapping round from the windscreen; silver body
      if(cab)poly(g,X,Y,[[-13,4.1],[-11.3,3.36],[-9.55,3.36],[-9.85,2.32],[-13,2.32]],CHAR);
      // olive along the roofline, darker olive along the sill, orange pinstripes
      quad(g,X,Y,-13,13,1.18,1.66,SILL);line(g,X,Y,-13,1.72,13,1.72,OR,5);quad(g,X,Y,-13,13,3.36,3.66,LIME);line(g,X,Y,-13,3.33,13,3.33,OR,4);quad(g,X,Y,-13,13,3.74,5,'#a3a8ab');quad(g,X,Y,-13,13,0,1.12,'#5a5f63');
      for(let z=-12.4;z<13;z+=1.55)line(g,X,Y,z,1.14,z,1.9,'rgba(0,0,0,.14)',1);for(const y of[1.14,3.73,4.0])line(g,X,Y,-13,y,13,y,'rgba(0,0,0,.3)',2)}
    for(const h of H.filter(h=>!h.door)){if(!em){win(g,X,Y,h.z0-.06,h.z1+.06,h.y0-.06,h.y1+.06,'#08090a',14);win(g,X,Y,h.z0,h.z1,h.y0,h.y1,GL,11);quad(g,X,Y,h.z0+.08,h.z1-.08,h.y1-.24,h.y1-.08,'rgba(150,185,205,.3)')}else if(h.z0>-8.2)win(g,X,Y,h.z0,h.z1,h.y0,h.y1,'#caa870',11)}
    if(!em){for(const d of doors){const z=(d.z0+d.z1)/2;quad(g,X,Y,d.z0-.07,d.z1+.07,1.2,3.27,'#7d8386');quad(g,X,Y,d.z0,d.z1,1.24,3.2,'#c2c6c8');for(const w of DW(z)){win(g,X,Y,w.z0-.05,w.z1+.05,w.y0-.05,w.y1+.05,'#08090a',10);win(g,X,Y,w.z0,w.z1,w.y0,w.y1,GL,8)}line(g,X,Y,z,1.24,z,3.2,'#17191b',4);word(g,X,Y,'♿',d.z1+.3,1.34,22,'#20333f')}
      word(g,X,Y,'UP',cab?-6.26:-8.1,cab?2.3:1.79,cab?24:26,'#6a6f72');if(cab)quad(g,X,Y,-8.3,-8.28,1.2,3.3,'#222')}},
  (g,X,Y)=>{if(em||!cab)return;g.fillStyle=WH;g.fillRect(0,0,384,2000);
    // black mask over the whole windscreen with the big headlight at its top, silver chin, lamp clusters at the corners
    poly(g,X,Y,[[-1.8,4.12],[1.8,4.12],[1.8,2.42],[1.3,2.3],[0,2.24],[-1.3,2.3],[-1.8,2.42]],CHAR);quad(g,X,Y,-1.8,1.8,4.12,4.5,LIME);quad(g,X,Y,-1.8,1.8,.4,1.1,'#2a2e31');line(g,X,Y,-1.5,1.16,1.5,1.16,SILL,6);
    word(g,X,Y,'UP',0,1.5,46,'#74797c');for(const x of[-.95,.95]){win(g,X,Y,x-.3,x+.3,1.56,2.06,'#1b1e21',12);line(g,X,Y,x*1.4,1.2,x*1.4,2.3,OR,6)}},em)}
let M=null;const mats=()=>M??={a:signPaint(art(true),art(true,1),signBoxes(LEN,[],[3.84,4.08,.96]))('UNION'),c:paintMat(art(false),art(false,1))};
export function upNight(v){if(M){M.a.userData.to.night(v);M.c.emissiveIntensity=v}}
function shape(cab,lv){const k=z=>cab?Math.max(0,(-L+NOSE-z)/NOSE):0;
  return{len:LEN,half:lv===2?FHALF:HALF,stations:[-L,...cab?(lv===2?[1.2,2.4,NOSE]:[.45,.9,1.5,2.1,2.8,NOSE]).map(d=>-L+d):[],L],
    dz:(z,t)=>(tab(RAKE,t)+BOW)*k(z)**1.25,wx:z=>1-.085*k(z)**2,hy:(z,t)=>t>3?t-(t-3)*.16*k(z)**2:t,holes:lv?[]:holes(cab),ceil:3.5,lining:C('#c3c4bd'),glassCol:[.012,.035,.055,.44]}}
function build(cab){return lv=>{const body=new Kit(),glass=new Kit(.44),inside=new Kit(),gear=new Kit(),o=shape(cab,lv),g=lv?body:gear,endCol=C('#565b60');
  loft(o,body,glass,lv?null:inside);
  if(cab){face(o,-L,-1,body,lv?null:glass,{bow:BOW,ys:RAKE.map(r=>r[0]).concat(1.3,2.3),wins:[{u0:-.86,u1:-.31,y0:2.62,y1:3.74},{u0:-.27,u1:.27,y0:2.62,y1:3.78},{u0:.31,u1:.86,y0:2.62,y1:3.74}],cols:[-1,-.86,-.62,-.31,-.27,0,.27,.31,.62,.86,1]});
    if(!lv){for(const x of[-.55,.3])body.path([[x,2.64,-L+.16],[x+.42,3.2,-L+.30]],.016,INK,3);
      // coupler cover split down the middle, grab rails, steps and mirrors by the cab door
      for(const s of[-1,1]){body.plate([[-L-.03,.62],[-L+.3,.62],[-L+.34,1.0],[-L+.02,1.04]],s*.02,s*.5,C('#3b4044'));body.path([[s*1.12,1.1,-L+.2],[s*1.12,1.55,-L+.14]],.02,STEEL,5);
        for(let i=0;i<2;i++)body.box(s*1.55,.95-i*.3,-8.9,.16,.04,.6,STEEL);for(const z of[-9.55,-8.45])body.path([[s*1.6,1.3,z],[s*1.66,1.45,z],[s*1.66,2.2,z],[s*1.6,2.35,z]],.018,STEEL,4);
        body.path([[s*1.5,2.75,-10.75],[s*1.64,2.85,-10.85]],.02,INK,4);body.box(s*1.65,2.85,-10.88,.05,.3,.16,INK)}}
    // ploughshare pilot and the coupler head behind its cover
    for(const s of[-1,1])g.poly([[0,.22,-L+.02],[s*1.2,.3,-L+.62],[s*1.28,.68,-L+.55],[0,.68,-L+.1]],[s*.4,0,-1],INK);g.box(0,.82,-L+.05,.3,.22,.5,DARK)}
  else{face(o,-L,-1,body,null,{col:endCol,tex:false,cols:[-1,0,1]});ends(g,-L,-1,{y:.95,w:1.7,y0:1.2,y1:3.55,depth:.34},lv)}
  face(o,L,1,body,null,{col:endCol,tex:false,cols:[-1,0,1]});ends(g,L,1,{y:.95,w:1.7,y0:1.2,y1:3.55,depth:.34},lv);
  for(const s of[-1,1])bogie(lv?body:gear,s*8.9,{r:.43,wb:1.2},lv);
  // underfloor: engine, radiator, transmission and fuel tank between the bogies
  if(lv<2)g.box(0,.8,0,2.5,.14,13.6,DARK);
  g.box(0,.56,-3.6,2.7,.5,3.0,GREY);g.box(0,.55,.2,2.5,.48,2.2,DARK);g.plate([[2.0,.75],[2.0,.45],[2.25,.3],[4.75,.3],[5.0,.45],[5.0,.75]],-1.3,1.3,C('#3a3e41'));
  if(!lv){for(const s of[-1,1]){for(let z=-4.9;z<-2.2;z+=.22)g.poly([[s*1.36,.38,z],[s*1.36,.74,z],[s*1.36,.74,z+.08],[s*1.36,.38,z+.08]],[s,0,0],INK);g.path([[s*1.32,.72,-6.2],[s*1.32,.72,-5.2],[s*1.2,.45,-5.2]],.045,STEEL,5);g.rod([s*.95,.42,5.6],[s*.95,.42,6.7],.16,STEEL,8,2);g.box(s*1.3,.62,1.7,.2,.3,.4,STEEL)}g.rod([.6,.4,-1.9],[.6,.4,-1.0],.2,INK,8,2)}
  // roof: air conditioning pods with fans, exhaust silencer, antennas
  if(lv<2){const pod=(z,len)=>{body.plate([[z-len/2,4.2],[z-len/2+.35,4.48],[z+len/2-.35,4.48],[z+len/2,4.2]],-.98,.98,ROOF);if(!lv)for(const e of[-len*.22,len*.22]){body.rod([0,4.47,z+e],[0,4.52,z+e],.42,DARK,10,1);body.box(0,4.54,z+e,.8,.02,.04,GREY);body.box(0,4.54,z+e,.04,.02,.8,GREY)}};
    pod(-3.2,4.6);pod(4.2,4.6);body.box(0,4.3,.5,1.5,.14,2.4,C('#7c8184'));body.box(.55,4.45,9.6,.5,.3,1.0,DARK);
    if(!lv){body.rod([.55,4.6,9.9],[.55,4.78,9.9],.11,INK,8,1);for(const s of[-1,1])body.path([[s*1.02,4.24,-6],[s*1.02,4.24,7]],.03,GREY,4);if(cab){body.box(0,4.27,-8.4,.3,.1,.4,DARK);body.rod([0,4.3,-7.6],[0,4.62,-7.6],.015,INK,4,1)}}}
  else body.box(0,4.36,.5,1.9,.2,12,ROOF,'y');
  if(!lv){for(const s of[-1,1])for(const z of doorZ(cab)){body.box(s*1.57,1.21,z,.12,.05,1.5,STEEL);body.box(s*1.6,3.3,z,.04,.06,.12,C('#d86a1c'));for(const e of[-.86,.86])body.path([[s*1.6,1.55,z+e],[s*1.64,1.65,z+e],[s*1.64,2.5,z+e],[s*1.6,2.6,z+e]],.016,STEEL,3)}
    // inside: one level, facing seats and screens by the doors
    saloon(inside,{z0:cab?-8.4:-12.5,z1:12.5,y:1.22,h:2.25,w:1.45,seed:cab?21:23,seat:C('#666b2b'),pitch:1.05});
    for(const z of doorZ(cab))for(const s of[-1,1])for(const e of[-1.15,1.15])inside.box(s*1.05,1.9,z+e,.7,1.35,.08,C('#5d6164'),'y')}
  return{body,glass:lv?null:glass,inside:lv?null:inside,gear:lv?null:gear,wheels:lv?null:{r:.43,z:[-10.1,-7.7,7.7,10.1]}}}}
let n=1001;
export function upCar(cab){const t=mats(),w=[1,.96,.86],red=[.95,.04,.02],num=String(n++);if(n>1018)n=1001;
  return carGroup(cab?'up-a':'up-c',cab?t.a:t.c,build(cab),{number:num,
    spots:[{x:1.615,y:1.3,z:cab?10.9:-10.9,h:.24,col:C('#2a2f33')},...cab?[{face:true,x:0,y:1.2,z:-L-.03,h:.1,col:C('#20252a')}]:[]],
    lamps:cab?{white:[-1,1].flatMap(s=>[{p:[s*.95,1.93,-L+.036],c:w,r:.084},{p:[s*.95,1.73,-L+.012],c:w,r:.071},{p:[s*.102,3.8,-L+.465],c:w,r:.082}]),red:[-1,1].map(s=>({p:[s*1.14,1.72,-L+.014],c:red,r:.056}))}:null})}
