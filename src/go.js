// GO Transit train: MP40 locomotive, BiLevel coaches (two liveries) and a crash-energy cab car. Estimated dimensions and paint. MP40 cab and livery reference: Nicholas Moreau, GO 635 at Brampton (see AUDIO.md). car lengths as published (the kit is in train_parts.js)
import{vestibule,slidingLeaves,withDoors}from'./go_leaves.js';
import{Kit,loft,face,bogie,ends,saloon,paintMat,carGroup,signPaint,C,INK,DARK,GREY,STEEL,ROOF,tab}from'./train_parts.js';
import{atlas,quad,win,poly,line,word,rows,signBoxes}from'./train_parts_art.js';
const TEAL='#2f8a6b',CREAM='#ecebe0',GREEN='#4f9a3c',LIME='#8cc63f',WHITE='#eef0ee',DTEAL='#1b6b4f',BLK='#15181a',GL='#121a20';
const LC=25.9,LL=20.7,L=LC/2,LH=LL/2;
/** the GO mark: a disc split into a "G" and an "O" half */
function logo(g,x,y,r,col,bg){g.fillStyle=col;for(const s of[-1,1]){g.beginPath();g.ellipse(x+s*r*1.02,y,r*.98,r,0,0,7);g.fill()}g.fillStyle=bg;g.fillRect(x-r*.09,y-r*1.1,r*.18,r*2.2);g.fillRect(x-r*1.02,y-r*.09,r*.95,r*.18);g.fillRect(x+r*.55,y-r*.09,r*.95,r*.18)}
// ---------- BiLevel openings: upper and lower deck rows, three end windows at the intermediate level, two wide double doors
const UPPER=rows(9,-5.62,1.3,1.08,3.38,4.06),LOWER=rows(5,-3.1,1.28,1.06,1.38,2.08);
const INTER=s=>[0,1.3,2.6].map(d=>{const a=s*(8.3+d),b=s*(9.25+d);return{z0:Math.min(a,b),z1:Math.max(a,b),y0:2.34,y1:2.98}});
const DZ=[-5.1,5.1],DOORS=DZ.map(z=>({z0:z-.82,z1:z+.82,y0:.55,y1:2.72,door:true})),DW=DZ.flatMap(z=>[-.38,.38].map(k=>({z0:z+k-.23,z1:z+k+.23,y0:1.3,y1:2.42,r:.09})));
/** the cab end has its own two windows in place of the end row */
const CABW=[{z0:-10.72,z1:-10.18,y0:2.62,y1:3.42},{z0:-9.3,z1:-8.45,y0:2.34,y1:2.98}];
const coachHoles=cab=>[...UPPER,...LOWER,...DOORS,...DW,...INTER(1),...cab?CABW:INTER(-1)];
function coachArt(kind,em){const lime=kind!=='teal',cab=kind==='cab',up=lime?GREEN:TEAL,lo=lime?LIME:TEAL,ba=lime?WHITE:CREAM;
  return atlas(LC,(g,X,Y,right)=>{
    if(!em){quad(g,X,Y,-13,13,0,5,ba);
      if(lime){poly(g,X,Y,cab?[[-8.2,4.9],[13,4.9],[13,3.14],[-4.2,3.14],[-6.6,3.6]]:[[-13,4.9],[13,4.9],[13,3.14],[-13,3.14]],up);
        poly(g,X,Y,cab?[[-9.4,.3],[-8.2,1.35],[-6,2.0],[-3.6,2.22],[13,2.22],[13,.3]]:[[-13,2.22],[13,2.22],[13,.3],[-13,.3]],lo);quad(g,X,Y,-13,13,4.5,4.9,'#c9cfcb')}
      else{poly(g,X,Y,[[-13,3.72],[-7,4.45],[7,4.45],[13,3.72],[13,3.12],[-13,3.12]],up);poly(g,X,Y,[[-13,2.24],[13,2.24],[13,1.2],[7.2,.8],[-7.2,.8],[-13,1.2]],lo);quad(g,X,Y,-13,13,4.55,4.9,'#c6c9c4')}
      quad(g,X,Y,-13,13,0,.66,'#2b2e30');
      // panel joints, belt rails, roof gutter and rivet rows along the floor frames
      for(let z=-12.4;z<13;z+=1.3)if(Math.abs(Math.abs(z)-5.1)>1)line(g,X,Y,z,.66,z,4.5,'rgba(0,0,0,.10)',1);
      for(const[y,c]of[[3.12,'rgba(0,0,0,.3)'],[2.24,'rgba(0,0,0,.3)'],[4.5,'rgba(0,0,0,.42)'],[1.18,'rgba(0,0,0,.18)'],[3.17,'rgba(255,255,255,.35)']])line(g,X,Y,-13,y,13,y,c,2);
      g.fillStyle='rgba(0,0,0,.25)';for(let z=-12.8;z<13;z+=.17){g.fillRect(X(z),Y(3.08),2,2);g.fillRect(X(z),Y(1.1),2,2)}}
    for(const h of[...UPPER,...LOWER,...INTER(1),...cab?CABW:INTER(-1)]){if(em){win(g,X,Y,h.z0,h.z1,h.y0,h.y1,h===CABW[0]?'#554c38':'#c9a368');continue}win(g,X,Y,h.z0-.06,h.z1+.06,h.y0-.06,h.y1+.06,'#23282a',12);win(g,X,Y,h.z0,h.z1,h.y0,h.y1,GL,9);quad(g,X,Y,h.z0+.07,h.z1-.07,h.y1-.2,h.y1-.06,'rgba(150,185,205,.3)')}
    if(em){for(const h of DW)win(g,X,Y,h.z0,h.z1,h.y0,h.y1,'#8d744c');return}
    for(const z of DZ){quad(g,X,Y,z-.82,z+.82,.55,2.72,lime?'#d9ddda':'#245f4c');for(const k of[-.38,.38]){win(g,X,Y,z+k-.29,z+k+.29,1.24,2.48,'#23282a',10);win(g,X,Y,z+k-.23,z+k+.23,1.3,2.42,GL,8)}line(g,X,Y,z,.55,z,2.72,'#1c1f20',4);line(g,X,Y,z-.76,.55,z-.76,2.72);line(g,X,Y,z+.76,.55,z+.76,2.72);
      win(g,X,Y,z+1.0,z+1.28,1.7,1.98,'#1d5fae',3);word(g,X,Y,'♿',z+1.14,1.75,20,'#fff')}
    quad(g,X,Y,-1.75,1.75,2.48,3.02,ba);const d=right?-1:1;logo(g,X(-.92*d),Y(2.75),18,lime?GREEN:TEAL,ba);word(g,X,Y,'GO Transit',.53*d,2.64,26,lime?'#2c4a30':TEAL);
    if(cab){
      // Fixed triangular quarter light in the CEM cheek, ahead of the crew window.
      poly(g,X,Y,[[-12.58,2.87],[-12.13,3.98],[-11.94,3.98],[-11.94,2.87]],BLK);
      poly(g,X,Y,[[-12.5,2.95],[-12.09,3.90],[-12.01,3.90],[-12.01,2.95]],'#283d46');
      line(g,X,Y,-11.84,1.18,-11.84,4.37,'#9ea6a7',1.5);
    }
    for(const s of cab?[1]:[-1,1]){win(g,X,Y,s*7.55-.6,s*7.55+.6,3.3,3.62,'#10161a',4)}},
  (g,X,Y)=>{if(!cab||em)return;g.fillStyle=WHITE;g.fillRect(0,0,384,2000);
    // Flat visor with a white roof cap and two individual number boards.
    poly(g,X,Y,[[-1.27,3.99],[-1.21,4.32],[-1.08,4.40],[0,4.46],[1.08,4.40],[1.21,4.32],[1.27,3.99],[1.26,3.44],[1.17,2.76],[1.09,2.70],[-1.09,2.70],[-1.17,2.76],[-1.26,3.44]],'#10161b');
    for(const s of[-1,1]){
      const pane=[[.025,2.94],[1.115,2.94],[1.16,3.5],[1.114,3.91],[.025,3.91]];
      poly(g,X,Y,pane.map(([x,y])=>[s*x,y]),'#20313a');
      poly(g,X,Y,[[.03,3.75],[1.12,3.52],[1.11,3.9],[.03,3.9]].map(([x,y])=>[s*x,y]),'#304653');
      win(g,X,Y,s*.73-.255,s*.73+.255,4.00,4.29,'#1f282e',3);
      // Inset diagonal lamp pocket. Outboard lens is the red marker.
      poly(g,X,Y,[[.73,2.16],[.83,2.07],[.97,2.07],[1.22,2.22],[1.28,2.34],[1.23,2.45],[1.12,2.47],[.83,2.39],[.73,2.30]].map(([x,y])=>[s*x,y]),'#b8bfbd');
      line(g,X,Y,0,1.99,s*1.1,1.94,'#adb3b0',4);
      line(g,X,Y,s*1.1,1.94,s*1.36,1.33,'#adb3b0',3);
      poly(g,X,Y,[[1.05,1.33],[1.17,1.33],[1.11,1.46]].map(([x,y])=>[s*x,y]),'#c72b1f');
      line(g,X,Y,s*.45,1.36,s*.99,1.36,'#5d6565',3);
      line(g,X,Y,s*.45,1.38,s*.99,1.38,'#e7eceb',1);
    }
    win(g,X,Y,-.30,.30,2.30,2.63,'#b3bab9',12);
    win(g,X,Y,-.74,.74,2.76,2.88,'#5c6364',4);
    // The atlas has different pixels per metre on each axis.
    g.save();g.translate(X(0),Y(1.63));g.scale(1,.615);logo(g,0,0,23,GREEN,WHITE);g.restore()},em)}
const GRILLES=[[-5.7,-4.3],[-4.05,-2.65],[-2.4,-1.0],[2.0,3.4],[3.65,5.05],[5.3,6.7],[6.95,8.35],[8.6,10.0]];
function locoArt(em){return atlas(LL,(g,X,Y)=>{
  if(em){win(g,X,Y,-8.04,-7.42,3.09,3.61,'#332f25');return}
  quad(g,X,Y,-11,11,0,5,DTEAL)
  // The stripe dives toward the pilot, then widens into the GO band aft.
  poly(g,X,Y,[[-10.3,1.46],[-9.64,1.61],[-8.25,2.02],[-7.02,2.24],[-5.9,2.32],[11,2.32],[11,1.53],[-6.2,1.53],[-7.39,1.47],[-9.2,1.37],[-10.3,1.39]],CREAM)
  poly(g,X,Y,[[-10.35,2.63],[-9.45,3.04],[-8.26,4.07],[-7.1,4.58],[-6.18,4.88],[-11,5]],CREAM)
  quad(g,X,Y,-11,11,0,1.37,'#222529')
  for(const z of[-6.16,-4.4,-2.62,-.84,.94,2.72,4.5,6.28,8.06,9.84]){
    line(g,X,Y,z,1.4,z,3.37,'rgba(0,0,0,.3)',1.2)
    for(const y of[1.48,2.94])quad(g,X,Y,z+.02,z+.09,y,y+.03,'#10231f')
  }
  for(const[a,b]of GRILLES){
    quad(g,X,Y,a-.035,b+.035,3.23,4.21,'#57907a')
    quad(g,X,Y,a,b,3.27,4.17,'#122e25')
    for(let y=3.3;y<4.15;y+=.062)quad(g,X,Y,a,b,y,y+.025,'#447763')
  }
  for(const z of[-6.81,9.68]){
    win(g,X,Y,z-.345,z+.345,1.39,3.88,'#123c30',5)
    win(g,X,Y,z-.325,z+.325,1.41,3.86,DTEAL,4)
    quad(g,X,Y,z-.325,z+.325,1.54,z<0?2.25:2.32,CREAM)
    win(g,X,Y,z-.205,z+.205,3.02,3.72,BLK,6)
    win(g,X,Y,z-.166,z+.166,3.07,3.67,'#23333a',4)
    quad(g,X,Y,z+.18,z+.25,2.61,2.83,'#9daca2')
  }
  // Cab quarter light, sliding pane, and flush equipment hatch.
  poly(g,X,Y,[[-8.98,3.015],[-8.34,3.65],[-7.94,3.83],[-7.29,3.83],[-7.29,3.015]],BLK)
  poly(g,X,Y,[[-8.82,3.085],[-8.28,3.595],[-8.12,3.68],[-8.12,3.085]],'#243b44')
  win(g,X,Y,-8.05,-7.365,3.085,3.75,GL,3)
  line(g,X,Y,-7.68,3.085,-7.68,3.75,'#465458',3)
  win(g,X,Y,-8.44,-7.31,1.44,1.99,'#445f55',4)
  win(g,X,Y,-8.42,-7.33,1.46,1.97,CREAM,4)
  for(let y=1.52;y<1.92;y+=.08)for(const z of[-8.34,-7.99,-7.64])line(g,X,Y,z,y,z+.22,y,'#68756d',2)
  word(g,X,Y,'Ontario',-7.77,2.43,23,CREAM)
  g.save();g.translate(X(6.5),Y(1.925));g.scale(1,.79);logo(g,0,0,33,DTEAL,CREAM);g.restore()
  for(const y of[1.425,3.15,4.27])for(let z=-6.18;z<10.3;z+=.23){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(X(z),Y(y),2,2)}
},(g,X,Y)=>{
  if(em)return
  quad(g,X,Y,-1.8,1.8,0,5,DTEAL)
  poly(g,X,Y,[[-1.7,4.85],[1.7,4.85],[1.7,2.93],[1.25,2.45],[.63,1.93],[0,1.46],[-.63,1.93],[-1.25,2.45],[-1.7,2.93]],CREAM)
  poly(g,X,Y,[[-.73,4.87],[.73,4.87],[0,3.96]],DTEAL)
  for(const s of[-1,1]){
    // Black seals follow the four individual raked windscreen lights.
    for(const [a,b,c,d]of[[.04,.696,.684,.038],[.768,1.424,1.343,.755]]){
      const pane=(off,col)=>poly(g,X,Y,[[s*(a+off),3.045+off],[s*(b-off),3.045+off],[s*(b-off),3.125+off],[s*(c-off),3.735-off],[s*(c-.055-off),3.804-off],[s*(d+.046+off),3.804-off],[s*(d+off),3.747-off]],col)
      pane(0,BLK);pane(.036,'#23323a')
      line(g,X,Y,s*(a+.105),3.14,s*(c-.14),3.76,'#0e1416',3)
    }
    win(g,X,Y,s*.403,s*.971,2.635,2.926,'#686e65',12)
    win(g,X,Y,s*.42,s*.955,2.65,2.91,BLK,11)
    win(g,X,Y,s*.69,s*1.387,1.645,1.994,'#0f382f',12)
    win(g,X,Y,s*.716,s*1.36,1.674,1.966,'#151c1c',11)
  }
  win(g,X,Y,-.345,.345,2.58,2.957,'#737970',4)
  win(g,X,Y,-.31,.31,2.61,2.93,'#162126',2)
  g.save();g.translate(X(0),Y(2.136));g.scale(1,.615);logo(g,0,0,27,DTEAL,CREAM);g.restore()
  line(g,X,Y,0,1.46,0,2.56,'rgba(38,48,37,.42)',1.5)
},em)}
let M=null;const mats=()=>M??={...Object.fromEntries(['teal','lime','cab'].map(k=>[k,signPaint(coachArt(k),coachArt(k,1),signBoxes(LC,(k==='cab'?[1]:[-1,1]).map(s=>[s*7.55,3.32,3.6,1.12])))('UNION STN')])),loco:paintMat(locoArt(),locoArt(1))};
export function goNight(v){if(M)for(const k in M){const t=M[k].userData.to;t?t.night(1.85*v):M[k].emissiveIntensity=v}}
// ---------- coach and cab car
// BiLevel coach. Retain the original section at the CEM cab transition.
const HALF=[[.42,1.27],[.62,1.34],[2.12,1.5],[3.12,1.5],[4.22,1.34],[4.57,1.10],[4.79,.92],[4.85,0]],
  FHALF=[[.42,1.28],[2.12,1.5],[3.12,1.5],[4.22,1.34],[4.79,.92],[4.85,0]];
// GO 2200: the straight upper wall meets a short bevel under a broad
// crown. The lower roof over each truck has squarer corner panels.
// Half widths are estimates. Keep the middle window and door bands fixed.
const CROWN=[[4.22,1.34],[4.57,1.265],[4.79,1.08],[4.85,0]],
  FLATEND=[[.42,1.36],[.62,1.39],[2.12,1.5],[3.12,1.5],[4.22,1.41],[4.57,1.355],[4.79,1.22],[4.85,0]];
// GO 300 at Agincourt and GO 322. Vertical lower face, planar windshield rake,
// clipped top corners and a short, nearly flat white cap.
const NOSE=2.4,CRAKE=[[.42,.06],[2.12,0],[2.62,0],[4.58,.59],[4.85,.63]];
const CEMWIDTH=[[.42,1.37],[.62,1.42],[2.12,1.49],[3.12,1.49],[4.22,1.41],[4.57,1.32],[4.79,1.08],[4.85,0]];
const cabLights=s=>[[s*.124,2.465,.098],[s*.90,2.235,.096],[s*1.137,2.342,.079]];
function coachBody(cab,lv){const yb=z=>cab&&z<-6.9?tab([[-L,1.26],[-L+1.5,1.04],[-7.9,1.04],[-6.9,.42]],z):tab([[-L,1.04],[-7.9,1.04],[-6.9,.42],[6.9,.42],[7.9,1.04],[L,1.04]],z),
   yt=z=>tab([[-L,cab?4.65:4.3],[-L+1.6,cab?4.66:4.42],[-7.2,4.85],[7.2,4.85],[L,4.3]],z),k=z=>cab?Math.max(0,(-L+NOSE-z)/NOSE):0;
  return{len:LC,half:lv===2?FHALF:HALF,stations:[-L,...cab?[-L+1.6,-L+NOSE]:[-L+1.6],-7.9,-7.2,-6.9,6.9,7.2,7.9,L].sort((a,b)=>a-b),
    hy:(z,t)=>t<1.8?yb(z)+(t-.42)/1.38*(1.8-yb(z)):t>3.05?3.05+(t-3.05)/1.8*(yt(z)-3.05):t,wx:(z,t)=>{
      const w=tab(lv===2?FHALF:HALF,t);
      if(!w)return 1;
      if(cab&&z<-7.2)return z>=-L+1.6?1:1+(tab(CEMWIDTH,t)/w-1)*(1-(z+L)/1.6);
      const side=t>4.22?tab(CROWN,t):w,run=Math.max(0,Math.abs(z)-7.2)/(L-7.2);
      return (side+(tab(FLATEND,t)-side)*run)/w;
    },dz:(z,t)=>cab?(tab(CRAKE,t)+.115)*k(z):0,
    holes:lv?[]:coachHoles(cab),ceil:4.3,lining:C('#a99f87'),glassCol:[.015,.05,.045,.42]}}
/** a roof air conditioning unit */
function roofUnit(k,z,len,y,w,h,lv){k.plate([[z-len/2,y],[z-len/2+.25,y+h],[z+len/2-.25,y+h],[z+len/2,y]],-w/2,w/2,ROOF);if(lv)return;for(const e of[-len/4,len/4]){k.rod([0,y+h,z+e],[0,y+h+.03,z+e],.36,DARK,10,1);k.box(0,y+h+.05,z+e,.64,.02,.04,GREY,'y');k.box(0,y+h+.05,z+e,.04,.02,.64,GREY,'y')}
  for(const s of[-1,1])for(let e=-len/2+.5;e<len/2-.4;e+=.4)k.poly([[s*(w/2+.008),y+.03,z+e],[s*(w/2+.008),y+h*.8,z+e],[s*(w/2+.008),y+h*.8,z+e+.18],[s*(w/2+.008),y+.03,z+e+.18]],[s,0,0],GREY)}
// BiLevel 2200 end: cream corner panels, recessed gangway and exposed hoses.
// Each rubber surround occupies half the 0.50 m joint in Consist.place.
function coachEnd(o,body,g,dir,lv,paint){
  const z=dir*L;
  face(o,z,dir,body,null,{col:paint,tex:false,cols:[-1,0,1]});
  ends(g,z,dir,{y:.95,gang:false,depth:.25},lv);
  const panel=(x0,x1,y0,y1,d,c)=>g.poly([[x0,y0,z+dir*d],[x1,y0,z+dir*d],[x1,y1,z+dir*d],[x0,y1,z+dir*d]],[0,0,dir],c);
  const ring=(d,r)=>[[-r,1.29,z+dir*d],[r,1.29,z+dir*d],[r,3.52,z+dir*d],[-r,3.52,z+dir*d]];
  const outs=[[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]];
  let last=ring(0,.64);
  const n=lv?1:6;
  for(let i=1;i<=n;i++){
    const r=ring(.25*i/n,!lv&&i%2?.592:.64);
    for(let j=0;j<4;j++){const t=(j+1)%4;g.poly([last[j],last[t],r[t],r[j]],outs[j],i%2?INK:DARK)}
    last=r;
  }
  panel(-.64,.64,1.29,3.52,.17,INK);
  if(!lv){
    panel(-.64,-.45,1.29,3.52,.25,INK);
    panel(.45,.64,1.29,3.52,.25,INK);
    panel(-.45,.45,3.35,3.52,.25,INK);
    panel(-.45,.45,1.29,1.43,.25,DARK);
    panel(-.46,.46,1.43,3.35,.184,GREY);
    panel(-.30,.30,2.23,3.12,.193,C(GL));
    for(const s of[-1,1]){
      panel(.76*s,1.15*s,1.23,3.97,.012,C('#c7cbc7'));
      panel(.78*s,1.13*s,1.25,3.95,.015,paint);
      g.rod([s*.78,1.35,z+.05*dir],[s*1.15,1.35,z+.05*dir],.018,STEEL,4);
      panel(.95*s,1.12*s,1.09,1.21,.019,s*dir<0?C('#b41a1a'):C('#efb530'));
    }
  }
}
// Brampton side views of GO 655 (2017) and 325 with 2200 (2025).
// Estimated transverse bolsters above the spring seats. The close model
// follows each truck pivot. Overlap the body for roll and vertical curves.
// GO BiLevel wheels have 33 inch treads. Metro review of MxV reports,
// NTSB docket document 15068426, p. 47. Use the same radius at every LOD.
const COACH_RADIUS=33*.0254/2
function goBogies(k,lv,z,r,wb,mp=false){
  for(const s of[-1,1]){
    bogie(k,s*z,{r,wb},lv)
    if(lv)k.box(0,mp?1:.93,s*z,2.24,mp?.48:.4,.78,DARK,'Y')
  }
  // Side-bearing channels are outboard of the wheel flanges. The top
  // rail follows the body. Sloping cheeks, dampers and axle seats turn
  // with the truck. Heights estimated from GO 655 and 2200 at Brampton.
  const seat=mp?1.075:.895,top=mp?1.22:1.075
  for(const end of [-1,1])for(const side of [-1,1]){
    const x=side*1.09
    k.box(x,(seat+top)/2,end*z,.30,top-seat,2*wb+1.05,INK,'Y')
    if(lv)k.box(x,seat-.125,end*z,.21,.27,2*wb+.52,DARK,'Y')
  }
  if(!lv){
    const t=k.truck
    for(const side of [-1,1]){
      const x=side*1.055
      t.box(x,seat-.054,0,.19,.132,2*wb+.58,DARK,'Y')
      for(const d of [-1,1]){
        t.box(x,(seat+r+.25)/2,d*wb,.24,seat-r-.25,.56,INK,'Y')
        t.box(x,seat-.114,d*(wb-.39),.21,.18,.19,GREY,'Y')
        t.rod([side*1.18,r+.13,d*.62],[side*1.18,seat-.05,d*.90],.055,GREY,5)
        if(mp)t.rod([side*1.14,r+.30,d*wb],[side*1.14,seat-.02,d*wb],.108,DARK,7)
      }
    } // one shared frame, instanced on both pivots
    t.box(0,mp?.974:.949,0,2.28,mp?.346:.406,.72,DARK,'Y')
    if(mp)t.box(0,1.194,0,2.42,.204,.97,INK,'Y')
  }
}
function coachBuild(kind,moving=false){const cab=kind==='cab';return lv=>{const body=new Kit(),glass=new Kit(.42),inside=new Kit(),gear=new Kit(),o=coachBody(cab,lv),g=lv?body:gear,endPaint=C(kind==='teal'?CREAM:WHITE);
  if(moving)o.holes=[...o.holes.filter(h=>!DW.includes(h)&&!h.door),...DOORS.map(h=>lv?{...h,y0:.62,y1:3.12,open:true}:{...h,open:true})];
  loft(o,body,glass,lv?null:inside);
  if(cab){
    face(o,-L,-1,body,lv?null:glass,{bow:.115,wins:[{u0:-.8,u1:-.018,y0:2.94,y1:4.015},{u0:.018,u1:.8,y0:2.94,y1:4.015}],cols:[-1,-.8,.8,1],ys:[2.62]});
    // Broad black pilot with a recess under the coupler. Retain the coupler notch at every distance.
    g.box(0,.945,-L+.29,2.43,.62,.42,INK);
    if(!lv)g.box(0,.63,-L+.17,.94,.16,.17,DARK,'yY');
    for(const s of[-1,1]){
      // GO 300 and 322: the white corners drop past the centre sill, then
      // meet the side shell over the truck. Follow the lower loft seam at each LOD.
      const sill=(x,z)=>[s*x,1.26,-L+z],edge=sill(1.37,.175),tip=[s*1.33,1.025,-L+.215];
      const inner=sill(1.23,.06+.115*(1.23-1.096)/.274),end=-L+1.6;
      const aft=[s*tab(o.half,.42),o.hy(end,.42),end+o.dz(end,.42)];
      body.poly([inner,edge,tip],[s*.4,0,-1],endPaint);
      body.poly([edge,aft,tip],[s,0,0],endPaint);
      body.poly([inner,tip,aft,sill(1.23,.175)],[-s,-.2,0],DARK);
      // Close the underside where the flat end and clipped cheeks lead the loft.
      body.poly([sill(0,.06),sill(1.096,.06),edge,sill(0,.175)],[0,-1,0],INK);
      const pt=(x,y)=>[s*x,y,-L-.055+.13*x];
      if(!lv){
        g.path([pt(0,.58),pt(.42,.58),pt(.42,.80),pt(1.31,.80)],.015,GREY,3);
        for(const x of[.77,.945]){
          g.rod([s*x,1.115,-L+.15],[s*x,1.115,-L+.006],.057,STEEL,5,1);
          g.path([[s*x,1.115,-L+.004],[s*(x+.04),1.01,-L-.036],[s*x,.90,-L+.019]],.032,DARK,3);
        }
      }
      // Clip each lower corner of the V plow clear of the railside equipment.
      g.poly([pt(0,.27),pt(1.11,.32),pt(1.31,.50),pt(0,.58)],[s*.13,0,-1],DARK);
      g.poly([pt(0,.58),pt(1.31,.50),pt(1.31,.58)],[s*.13,0,-1],DARK);
      g.poly([pt(.42,.58),pt(1.31,.58),pt(1.31,.80),pt(.42,.80)],[s*.13,0,-1],DARK);
    }
    ends(g,-L+.12,-1,{y:.92,gang:false,depth:.45},lv);
    if(lv<2){
      for(const s of[-1,1]){
        // Parallel sweep arms on the raked windscreen.
        for(const offset of lv?[0]:[-.024,.024]){
          const a=(x,y)=>[s*x+offset,y,-L+.335*(y-2.62)-.033];
          body.path([a(.66,2.815),a(.08,3.47)],.015,INK,3);
        }
        body.path([[s*.065,3.00,-L+.102],[s*.065,3.87,-L+.384]],.018,INK,3);
      }
      body.box(0,4.68,-L+1.04,.55,.09,.28,STEEL,'y');
      for(const j of[-2,-1,0,1,2]){
        const x=j*.14,y=4.83-Math.abs(j)*.042,z=-L+.84+.04*Math.abs(j);
        body.rod([x,y,z+.29],[x,y,z],.073,C(WHITE),lv?4:6,1);
        if(!lv){
          const rim=Array.from({length:6},(_,i)=>[x+.055*Math.cos(i*Math.PI/3),y+.055*Math.sin(i*Math.PI/3),z-.005]);
          body.poly(rim.slice(0,4),[0,0,-1],DARK);
          body.poly([rim[0],...rim.slice(3)],[0,0,-1],DARK);
        }
      }
    }
    if(!lv)for(const s of[-1,1]){
      for(const [x,y,r]of cabLights(s))body.rod([x,y,-L+.03],[x,y,-L-.018],r*1.23,STEEL,7);
      for(const y of[1.61,2.18])body.path([[s*1.45,y,-L+.26],[s*1.51,y,-L+.31],[s*1.51,y,-L+.72],[s*1.44,y,-L+.76]],.016,STEEL,3);
      body.path([[s*.46,1.36,-L+.04],[s*.46,1.36,-L-.025],[s*.99,1.36,-L-.025],[s*.99,1.36,-L+.04]],.016,STEEL,4);
      body.box(s*1.12,1.13,-L+.05,.145,.13,.12,C(s>0?'#e9ba27':'#a91d18'));
      body.box(s*1.48,3.35,-L+1.23,.07,.65,.14,INK);
      body.box(s*1.516,3.35,-L+1.23,.012,.58,.11,STEEL);
    }}
  else coachEnd(o,body,g,-1,lv,endPaint);
  coachEnd(o,body,g,1,lv,endPaint);
  goBogies(g,lv,L-2.9,COACH_RADIUS,1.28)
  if(lv<2){roofUnit(body,-4.0,3.2,4.82,1.5,.13,lv);roofUnit(body,4.0,3.2,4.82,1.5,.13,lv);
    // underframe: air tanks and equipment boxes under the raised ends
    g.rod([-.95,.62,6.0],[-.95,.62,7.0],.19,DARK,lv?6:10,2);for(const s of[-1,1])g.box(s*.9,.74,s*7.4,.6,.46,.9,GREY);g.box(.95,.66,-6.5,.5,.4,.7,DARK)}
  else for(const z of[-4,4])body.box(0,4.88,z,1.5,.1,3,ROOF,'y');
  if(!lv){for(const s of[-1,1]){ // end grab irons, door sills, step edges, grab rails and marker lamps
      for(const z of cab?[L]:[-L,L])body.path([[s*1.3,1.3,z+Math.sign(z)*.06],[s*1.3,2.8,z+Math.sign(z)*.06]],.02,STEEL,4);
      for(const z of DZ){body.box(s*1.3,.57,z,.14,.05,1.66,STEEL);body.box(s*1.375,.57,z,.02,.05,1.66,C('#e0b81e'));for(const e of[-.9,.9])body.path([[s*1.441,1.15,z+e],[s*1.527,1.95,z+e]],.018,C('#d9c23c'),4);body.box(s*1.44,2.86,z,.05,.07,.1,C('#d86a1c'))}
      for(const z of cab?[12.4]:[-12.4,12.4])body.box(s*1.5,2.6,z,.04,.09,.12,C('#d86a1c'))}
    // inside: low floor between the doors, upper deck above it, intermediate decks over the bogies
    const seat=C('#1f6b52'),v=cab?3:kind==='teal'?5:7;
    saloon(inside,{z0:-4.2,z1:4.2,y:.64,h:2.05,w:1.22,seed:v,poles:false,seat});saloon(inside,{z0:-6.3,z1:6.3,y:2.76,h:1.7,w:1.3,seed:v+6,poles:false,seat});
    for(const s of[-1,1]){saloon(inside,{z0:s>0?6.4:cab?-9.8:-12.4,z1:s>0?12.4:-6.4,y:1.75,h:1.55,w:1.3,seed:s+4,seat,pitch:1.15});vestibule(inside,s*5.1)}}
  if(moving&&lv)for(const z of DZ)vestibule(body,z,true);
  const spans=moving?slidingLeaves(o,DZ,body,glass,lv):null;
  return{body,spans,glass:lv?null:glass,inside:lv?null:inside,gear:lv?null:gear,wheels:lv?null:{r:COACH_RADIUS,z:[-L+2.9-1.28,-L+2.9+1.28,L-2.9-1.28,L-2.9+1.28]}}}}
const num={cab:300,teal:2400,lime:2100},W=[1,.96,.86],RED=[.95,.04,.02];
export function coach(kind){const cab=kind==='cab',n=num[kind]++,t=mats();if(num[kind]%100>80)num[kind]-=80;const ink=C('#1d2a22');
  const car=carGroup('go-'+kind,t[kind],coachBuild(kind),{type:cab?'cab':'coach',cab:[0,.62,-.1],number:String(n),
    spots:[{x:1.497,y:1.86,z:cab?11.6:-11.6,h:.26},...cab?[...[-.73,.73].map(x=>({face:true,x,y:4.025,z:-L+.454,h:.216,col:C(WHITE)}))]:[]],
    lamps:cab?{white:[-1,1].flatMap(s=>cabLights(s).slice(0,2).map(([x,y,r])=>({p:[x,y,-L-.012],c:W,r}))),
      red:[-1,1].map(s=>{const [x,y,r]=cabLights(s)[2];return {p:[x,y,-L-.012],c:RED,r}})}:null});
  return withDoors(car,kind,coachBuild(kind,true))}
// ---------- locomotive: MP40PH-3C, classic two-tone green
import{faceUV}from'./train_parts.js'
// Each contour is [height, run back from the nose, half breadth].
// The two broad planes meet at a shallow ridge. Outer lights turn into the cheeks.
const PROFILE=[[1.37,.09,1.52],[1.82,.104,1.52],[2.38,.238,1.52],[2.59,.35,1.52],[2.97,.464,1.52],[3.01,.53,1.52],[3.84,1.46,1.51],[4.18,1.95,1.34],[4.632,2.49,.94],[4.66,2.82,0]]
const LHALF=PROFILE.map(([y,z,w])=>[y,w]),hood=(x,y)=>-LH+tab(PROFILE,y)+.058*Math.abs(x)+.24*Math.max(0,Math.abs(x)-.73)
function locoBody(lv){
  // Station the flat side immediately behind the windshield. Loft samples side
  // artwork at real z, so the window frame and the stripe never shear forward.
  const dz=(z,t)=>Math.max(0,(-7.28-z)/(LH-7.28))*(hood(tab(LHALF,t),t)+LH)
  return{len:LL,half:LHALF,stations:[-LH,-7.28,LH],dz,holes:lv?[]:[{z0:-8.69,z1:-7.44,y0:3.12,y1:3.604}],ceil:0,glassCol:[.015,.027,.033,.96]}
}
function mpFace(body,glass,lv){
  const rows=PROFILE.map(r=>r[0])
  for(let j=1;j<rows.length;j++){
    const y=rows[j-1],h=rows[j],wind=y===3.01
    const cols=wind&&!lv?[0,.077,.66,.73,.804,1.346,1.52]:[0,.73,1.52]
    for(const sign of[-1,1])for(let i=1;i<cols.length;i++){
      const a=cols[i-1],b=cols[i]
      const at=(x,t)=>{const u=sign*x*tab(LHALF,t)/1.52;return[u,t,hood(u,t)]}
      const Q=[at(a,y),at(b,y),at(b,h),at(a,h)],normal=[sign*.1,.3,-1]
      if(!lv&&wind&&(i===2||i===5)){
        // Recess the glass behind a dark rubber lip, keeping the painted gasket.
        const pane=Q.map(([x,y,z],k)=>[x*(i===5&&k>1?.969:1),y+(k>1?-.084:.078),z+(k>1?-.056:.12)])
        for(let t=0;t<4;t++){const n=(t+1)%4;body.poly([Q[t],Q[n],pane[n],pane[t]],normal,INK)}
        glass.poly(pane,normal,[.012,.024,.032,.97])
      }else{
        if(h===4.66)Q.pop()
        body.poly(Q,normal,[1,1,1],Q.map(p=>faceUV(-p[0],p[1])))
      }
    }
  }
  if(!lv)for(const s of[-1,1])for(const base of[0,.718]){
    const at=(x,y)=>[s*(x+base),y,hood(x+base,y)-.046]
    body.path([at(.47,3.82),at(.20,3.25)],.016,INK,3)
    body.path([at(.064,3.131),at(.416,3.441)],.012,DARK,3)
    body.box(s*(base+.47),3.835,hood(base+.47,3.835)-.046,.09,.04,.066,INK)
  }
}
function locoBuild(lv){
  const body=new Kit(),glass=new Kit(.42),gear=new Kit(),o=locoBody(lv),g=lv?body:gear,yellow=C('#d9c23c'),frame=C('#8d938f')
  loft(o,body,glass,null)
  mpFace(body,glass,lv)
  // Flat rear cowl: keep the coupled end clear of the coach diaphragm.
  const green=C(DTEAL),cream=C(CREAM)
  for(const[y,h,w,r,c]of[[1.37,1.53,1.52,1.52,green],[1.53,2.32,1.52,1.52,cream],[2.32,3.84,1.52,1.51,green],[3.84,4.18,1.51,1.34,green],[4.18,4.632,1.34,.94,green],[4.632,4.66,.94,0,green]]){
    const q=[[-w,y,LH],[w,y,LH],[r,h,LH],[-r,h,LH]]
    if(!r)q.pop()
    body.poly(q,[0,0,1],c)
  }
  body.box(0,3.91,LH+.026,1.13,.35,.073,DARK,'z')
  for(const x of[-.138,.138])body.rod([x,3.91,LH+.064],[x,3.91,LH+.091],.098,GREY,lv?4:8,1)
  body.box(0,2.41,LH+.017,.978,2.08,.05,INK,'z')
  body.box(0,2.43,LH+.052,.84,1.95,.05,green,'z')
  body.box(0,2.98,LH+.087,.61,.58,.03,DARK,'z')
  body.box(0,1.35,LH+.092,2.96,.14,.24,GREY)
  ends(g,LH,1,{y:.95,gang:false,depth:.3},lv)
  ends(g,-LH+.05,-1,{y:.95,gang:false,depth:.5},lv)
  g.box(0,1.14,LH-.24,2.77,.42,.46,INK)
  g.box(0,1.1,-LH+.63,2.63,.52,.76,INK)
  body.box(0,1.414,-LH+.085,1.83,.117,.106,frame,'Z')
  // Back plate and horizontal kicker behind the pilot. The coupler floats on its drawbar.
  g.box(0,.72,-LH+.303,2.58,.79,.18,INK,'Z')
  g.box(0,1.248,-LH+.32,2.82,.25,.32,DARK,'Z')
  if(lv<2){
    const recess=(x,y,z,w,h,depth,bevel)=>{
      const a=w/2,b=h/2,k=bevel
      const ring=[[-a,-b+k],[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k]]
      const Q=ring.map(([u,v])=>[x+u,y+v,-LH+z])
      for(let i=0;i<8;i++){
        const p=Q[i],q=Q[(i+1)%8],dir=[p[0]+q[0]-2*x,p[1]+q[1]-2*y,0]
        body.poly([[x,y,-LH+z],p,q],[0,0,-1],INK)
        body.poly([p,q,[q[0],q[1],q[2]+depth],[p[0],p[1],p[2]+depth]],dir,DARK)
      }
    }
    if(!lv)recess(0,2.77,.34,.644,.324,.16,.02)
    else body.box(0,2.77,-LH+.42,.644,.324,.16,INK,'Z')
    for(const s of[-1,1]){
      if(!lv){
        recess(s*.686,2.778,.38,.545,.263,.19,.071)
        recess(s*1.04,1.82,.144,.66,.29,.24,.098)
      }else{
        body.box(s*.686,2.778,-LH+.474,.533,.244,.19,INK,'Z')
        body.box(s*1.04,1.82,-LH+.254,.66,.279,.22,INK,'Z')
      }
    }
    body.box(0,1.924,LH+.082,.839,.758,.016,cream,'z')
    body.box(0,3.517,LH+.071,1.18,.074,.18,frame,'z')
    body.box(-.303,2.43,LH+.109,.157,.043,.052,frame)
    // Flush ventilator on each side of the service door.
    for(const s of[-1,1])body.box(s*.86,1.01,LH+.04,.42,.23,.13,DARK,'z')
  }
  // Split steel pilot, kicker plates, anti-climber and recessed hose connections.
  for(const s of[-1,1]){
    const blade=(y0,y1,z0,z1,w,col)=>g.poly([[0,y0,-LH+z0],[s*w,y0,-LH+z0+.4],[s*w,y1,-LH+z1+.4],[0,y1,-LH+z1]],[s*.35,.1,-1],col)
    blade(.11,.402,-.38,-.305,1.36,C('#747979'))
    blade(.402,.537,-.305,-.29,1.4,INK)
    g.poly([[s*.18,.536,-LH-.24],[s*1.34,.536,-LH+.14],[s*1.31,1.08,-LH+.296],[s*.37,.77,-LH+.04]],[s*.35,.2,-1],DARK)
    if(lv<2){
      body.box(s*1.168,1.24,-LH+.284,.47,.275,.11,DARK)
      for(const[x,col]of[[.995,yellow],[1.23,C('#963525')]])body.rod([s*x,1.207,-LH+.255],[s*x,1.207,-LH+.184],.071,col,lv?5:9,1)
      body.box(s*1.08,2.83,LH+.035,.51,.83,.085,DARK,'z')
      if(!lv)for(const x of[.55,1.38])body.path([[s*x,1.49,LH],[s*x,1.63,LH+.14],[s*x,2.53,LH+.14],[s*x,2.64,LH]],.021,frame,4)
    }
    if(!lv){
      body.box(s*.78,3.824,LH+.014,.024,.91,.038,frame)
      body.box(s*1.056,3.622,LH+.025,.31,.069,.038,C('#ecdeaa'))
      body.box(s*1.056,3.696,LH+.025,.31,.075,.038,C('#9d4e38'))
      for(let j=0;j<6;j++)body.box(s*1.08,2.51+j*.128,LH+.078,.47,.018,.052,GREY,'z')
      if(s===1)for(const y of[1.68,2.53,3.21])body.box(.429,y,LH+.086,.063,.14,.039,frame)
      for(const x of[.75,.93])body.rod([s*x,1.036,LH+.09],[s*x,1.036,LH+.142],.065,x<.8?yellow:C('#982a20'),6,1)
      g.path([[s*.75,1.02,LH+.145],[s*.65,.69,LH+.221],[s*.49,.58,LH+.22],[s*.38,.79,LH+.13]],.032,INK,4)
      for(const [x,y]of[[1.08,1.04],[1.24,.959],[.85,.995]]){
        g.rod([x*s,y,-LH+.23],[x*s,y,-LH+.089],.046,STEEL,6,1)
        g.path([[x*s,y,-LH+.095],[(x-.1)*s,y-.17,-LH-.006],[.43*s,.63,-LH-.199],[.23*s,.62,-LH-.158]],.025,INK,4)
      }
      g.path([[s*1.29,.55,-LH+.12],[s*1.29,.963,-LH+.156],[s*.32,.637,-LH-.224]],.024,GREY,4)
      body.path([[s*1.3,1.448,LH+.18],[s*1.3,1.54,LH+.225],[s*.52,1.54,LH+.225],[s*.52,1.448,LH+.18]],.02,STEEL,4)
    }
  }

  // Recessed steel underframe below the 1.37 m shell, with space
  // above both wheel flanges and a saddle down to the tank.
  body.box(0,1.279,.14,2.94,.238,20.16,INK,'Y')
  body.box(0,1.065,0,2.42,.264,5.7,DARK,'yY')
  goBogies(g,lv,LH-4,.51,1.38,true)
  // fuel tank slung between the trucks, main air reservoirs behind it
  g.plate([[-3.0,1.02],[-3.0,.55],[-2.7,.3],[2.7,.3],[3.0,.55],[3.0,1.02]],-1.3,1.3,C('#2c2f31'));
  if(!lv)for(const s of[-1,1]){for(const z of[-2.2,0,2.2])g.box(s*1.31,.68,z,.03,.66,.09,GREY);g.rod([s*1.31,.86,1.2],[s*1.36,.86,1.2],.09,STEEL,8,1);g.path([[s*1.33,.95,-2.9],[s*1.33,.95,2.9]],.035,GREY,4);g.rod([s*.85,.62,3.3],[s*.85,.62,4.2],.17,STEEL,10,2)}
  if(lv<2){ // roof: cab hump, dynamic brake, exhaust, radiator fans
    body.plate([[-4.6,4.62],[-4.2,4.86],[-2.0,4.86],[-1.6,4.62]],-.9,.9,C('#6d7270'));
    body.plate([[-.9,4.62],[-.75,4.84],[.75,4.84],[.9,4.62]],-.6,.6,DARK);body.box(0,4.87,0,.7,.07,.9,INK,'y');
    for(const z of[4.4,6.5,8.6]){body.box(0,4.681,z,1.90,.18,1.85,C('#737875'),'y');body.rod([0,4.76,z],[0,4.89,z],.74,GREY,lv?8:14);
      for(let i=0,n=lv?8:14;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;body.poly([[0,4.8,z],[Math.cos(a)*.73,4.8,z+Math.sin(a)*.73],[Math.cos(b)*.73,4.8,z+Math.sin(b)*.73]],[0,1,0],INK)}
      if(!lv){for(const a of[0,.785,1.57,2.355])body.path([[-Math.cos(a)*.74,4.9,z-Math.sin(a)*.74],[Math.cos(a)*.74,4.9,z+Math.sin(a)*.74]],.018,STEEL,3);body.rod([0,4.82,z],[0,4.92,z],.16,DARK,8,1)}}}
  if(!lv){
    for(const s of[-1,1]){ // grille lip highlights
      for(const[a,b]of GRILLES.slice(0,-1))for(const y of[3.24,3.82])
        body.poly([[s*1.52,y,a],[s*1.52,y,b],[s*1.546,y+.022,b],[s*1.546,y+.022,a]],[s,-.6,0],C('#2b5949'))
      // handrails at the cab door and rear, corner steps, mirror
      for(const z of[-7.19,-6.43,9.29,10.05])body.path([[s*1.52,1.3,z],[s*1.62,1.4,z],[s*1.62,2.6,z],[s*1.52,2.7,z]],.02,frame,4);
      for(const[z,w]of[[-6.81,.7],[9.68,.57]])for(let i=0;i<3;i++){body.box(s*(1.46-i*.015),1.02-i*.3,z,.24,.04,w,STEEL);for(const e of[-w/2,w/2])body.box(s*1.37,(i?.93:1)-i*.3,z+e,.08,i?.3:.44,.04,DARK,'y')}
    }
    // Cantilevered cab mirrors.
    for(const s of[-1,1]){
      body.path([[s*1.36,3.67,-8.06],[s*1.614,3.67,-8.08],[s*1.614,3.385,-8.08]],.018,DARK,4)
      body.box(s*1.633,3.362,-8.08,.055,.264,.128,frame)
    }
    // horn cluster and antennas
    for(const[x,l]of[[-.16,.42],[0,.55],[.16,.36]]){body.rod([x,4.82,-6.3],[x,4.82,-6.3-l],.035,STEEL,6);body.rod([x,4.82,-6.3-l],[x,4.82,-6.42-l],.075,STEEL,8,1)}body.box(0,4.72,-6.2,.5,.1,.2,DARK);
    for(const x of[-.6,.6])body.rod([x,4.6,-5.4],[x,4.9,-5.4],.015,INK,4,1)}
  return{body,glass:lv?null:glass,gear:lv?null:gear,wheels:lv?null:{r:.51,z:[-LH+4-1.38,-LH+4+1.38,LH-4-1.38,LH-4+1.38]}}}
let nLoco=635;
export function loco(){const t=mats(),n=String(nLoco++);if(nLoco>666)nLoco=647
  return carGroup('go-loco',t.loco,locoBuild,{type:'loco',cab:[0,.9,2.95],number:n,
    spots:[{x:1.526,y:2.425,z:-8.655,h:.352,col:C(CREAM)},...[-.686,.686].map(x=>({face:true,x,y:2.683,z:-LH+.377,h:.193}))],
    lamps:{white:[...[-.138,.138].map(x=>({p:[x,2.768,-LH+.307],c:W,r:.094})),...[-1.19,1.19].map(x=>({p:[x,1.816,-LH+.135],c:W,r:.106}))],red:[-.868,.868].map(x=>({p:[x,1.816,-LH+.135],c:RED,r:.105}))}})
}
/** cars in order with the cab car leading and the locomotive pushing */
export function goCars(n){const c=[coach('cab')],l=[LC],P=['lime','teal','teal','lime','lime','teal','lime','lime','teal','lime','teal'];for(let i=0;i<n-1;i++){c.push(coach(P[i%P.length]));l.push(LC)}const k=loco();k.userData.flip=true;c.push(k);l.push(LL);return[c,l]}
