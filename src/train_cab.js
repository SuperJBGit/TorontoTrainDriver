import {glass} from './rainglass.js'
// The driver's cab: desk, instruments, windscreen frame, wipers, side windows and back wall, for the UP Express DMU, the GO cab car and the MP40.
// Laid out around the camera of main.js, at (.9, 2.98, -10.75) in cab space. Layout and colours are estimates of North American practice, not a drawing of the real desks.
// Which desk is shown follows the car the cab is mounted on: userData.type 'cab' or 'loco' for GO, anything else is the UP unit.
import * as THREE from 'three';import{MB,canvasTex}from'./util.js';import{U,vcMat,cabShade}from'./materials.js';
const AX={x:[0,1,2],y:[1,2,0],z:[2,0,1]};
/** closed cylinder along an axis */
function cyl(m,c,r,len,ax,n,col){const[a,u,v]=AX[ax],P=(t,h)=>{const p=[c[0],c[1],c[2]];p[a]+=h;p[u]+=Math.cos(t)*r;p[v]+=Math.sin(t)*r;return p};
  for(let i=0;i<n;i++){const t=i/n*6.2832,s=(i+1)/n*6.2832;m.quad(P(t,-len/2),P(s,-len/2),P(s,len/2),P(t,len/2),col);
    for(const h of[-1,1]){const N=[0,0,0];N[a]=h;const q=c.slice();q[a]+=h*len/2;const o=[q,P(h>0?t:s,h*len/2),P(h>0?s:t,h*len/2)].map(p=>m.v(p[0],p[1],p[2],N[0],N[1],N[2],col));m.i.push(o[0],o[1],o[2])}}}
/** a square bar between two points */
function rod(m,a,b,t,col){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,u=Math.abs(d[1])>l*.9?[1,0,0]:[0,1,0];
  let s=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];const sl=Math.hypot(...s);s=s.map(x=>x/sl*t/2);const w=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]].map(x=>x/l);
  const C=(p,i)=>{const k=[[1,1],[-1,1],[-1,-1],[1,-1]][i];return[p[0]+s[0]*k[0]+w[0]*k[1],p[1]+s[1]*k[0]+w[1]*k[1],p[2]+s[2]*k[0]+w[2]*k[1]]};for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(C(a,i),C(a,j),C(b,j),C(b,i),col)}}
const STYLE={
  up:{glass:true,desk:[.45,.47,.5],top:[.17,.18,.2],trim:[.62,.64,.66],edge:[.5,.5,.08],frame:[.07,.075,.08],wall:[.6,.62,.62],mull:[[.24,.045]],post:1.52,name:'UP EXPRESS  A-CAB'},
  cab:{desk:[.42,.38,.29],top:[.16,.15,.12],trim:[.12,.33,.21],edge:[.06,.06,.065],frame:[.08,.085,.085],wall:[.56,.54,.46],mull:[],post:1.44,name:'GO BILEVEL CAB CAR'},
  loco:{desk:[.17,.27,.23],top:[.07,.1,.09],trim:[.42,.45,.42],edge:[.06,.06,.065],frame:[.09,.1,.1],wall:[.33,.42,.38],mull:[[-.02,.1]],post:1.46,name:'MP40PH-3C'}};
const Z=-12.12,LAMP=[[.1,.85,.3],[1,.6,.08],[.9,.12,.08],[.85,.88,.9],[.15,.45,.95]];
// ---------- static faces share one canvas: three dials, a train status screen, button legends
const ATLAS=1024;
// Repaint only on a door or emergency transition, never on speed changes.
function drawStatus(g,door,emergency){
  g.save();g.textBaseline='middle';g.fillStyle='#08141c';g.fillRect(0,300,384,212);
  for(let i=0;i<3;i++){const x=22+i*118;g.strokeStyle='#7fa6b4';g.lineWidth=3;g.strokeRect(x,320,104,44);g.fillStyle=door?'#ffbb4a':'#53c878';for(const k of[10,74])g.fillRect(x+k,328,20,28)}
  g.font='19px Arial';[['DOORS',door||'CLOSED'],['EMERGENCY',emergency?'APPLIED':'OFF'],['HEAD END POWER','ON'],['ALERTER','SET']].forEach(([a,b],i)=>{g.textAlign='left';g.fillStyle='#9fc0cc';g.fillText(a,22,394+i*28);g.textAlign='right';g.fillStyle=i===0&&door?'#ffbb4a':i===1&&emergency?'#ff6248':'#6fe08f';g.fillText(b,362,394+i*28)});
  g.restore()
}
function atlas(style){return canvasTex(ATLAS,512,g=>{
  const gl=style.glass,dial=(cx,max,step,title,unit)=>{if(gl){g.fillStyle='#06121c';g.fillRect(cx-128,0,256,256);g.strokeStyle='#1f6f96';g.lineWidth=7;g.beginPath();g.arc(cx,128,114,.75*Math.PI,2.25*Math.PI);g.stroke()}else{g.fillStyle='#b9bdbd';g.beginPath();g.arc(cx,128,126,0,7);g.fill();g.fillStyle='#e9e6da';g.beginPath();g.arc(cx,128,115,0,7);g.fill()}g.strokeStyle=g.fillStyle=gl?'#d6f2ff':'#15181a';g.textAlign='center';g.textBaseline='middle';
    for(let v=0;v<=max;v+=step/2){const a=(.75+1.5*v/max)*Math.PI,big=v%step<.1;g.lineWidth=big?5:2;g.beginPath();g.moveTo(cx+Math.cos(a)*(big?88:97),128+Math.sin(a)*(big?88:97));g.lineTo(cx+Math.cos(a)*108,128+Math.sin(a)*108);g.stroke();if(big){g.font='bold 25px Arial';g.fillText(v,cx+Math.cos(a)*66,128+Math.sin(a)*66)}}
    g.font='bold 21px Arial';g.fillText(title,cx,198);g.font='18px Arial';g.fillText(unit,cx,221)};
  dial(128,100,20,'SPEED','mph');dial(384,160,40,'MR / BP','psi');dial(640,100,20,'BRAKE CYL','psi');
  // train status screen
  g.fillStyle='#08141c';g.fillRect(0,256,384,256);g.fillStyle='#1d3b4a';g.fillRect(0,256,384,40);g.fillStyle='#cfe8ee';g.font='bold 22px Arial';g.textAlign='center';g.fillText(style.name,192,277);
  drawStatus(g,'',false);
  // legends
  g.textAlign='center';['HEADLIGHT','WIPER','DEFOG','CAB LT','PA','HORN','BELL','SAND','DOORS L','DOORS R','OPEN','CLOSE'].forEach((t,i)=>{const x=384+(i%4)*128,y=262+Math.floor(i/4)*40;g.fillStyle='#1b1f22';g.fillRect(x+4,y,120,34);g.fillStyle='#e9ece6';g.font='bold 19px Arial';g.fillText(t,x+64,y+18)})},{aniso:4})}
/** a textured quad into builder arrays; px = [x,y,w,h] in the atlas */
function face(A,c,u,v,w,h,px){const o=A.p.length/3;for(const[i,j]of[[0,0],[1,0],[1,1],[0,1]]){for(let k=0;k<3;k++)A.p.push(c[k]+u[k]*(i-.5)*w+v[k]*(j-.5)*h);A.u.push((px[0]+px[2]*i)/ATLAS,1-(px[1]+px[3]*(1-j))/512)}A.i.push(o,o+1,o+2,o,o+2,o+3)}
function ring(m,c,u,v,r,t,col){const P=(a,k)=>[0,1,2].map(i=>c[i]+(u[i]*Math.cos(a)+v[i]*Math.sin(a))*(r+k));for(let i=0;i<20;i++){const a=i/20*6.2832,b=(i+1)/20*6.2832;m.quad(P(a,0),P(a,t),P(b,t),P(b,0),col)}}
// the instrument panel is a face leaning back from the driver
const TILT=.56,PC=[.95,2.55,-11.86],PU=[1,0,0],PV=[0,Math.cos(TILT),-Math.sin(TILT)],PN=[0,Math.sin(TILT),Math.cos(TILT)];
const pt=(x,y,n=0)=>[0,1,2].map(k=>PC[k]+PU[k]*x+PV[k]*y+PN[k]*n);
const DIALS=[[.075,0],[.205,0],[.335,0]],DR=.061;
function build(kind){const S=STYLE[kind],m=new MB(),lit=new MB(),A={p:[],u:[],i:[]},{desk,top,trim,edge,frame,wall}=S,P=S.post,black=[.02,.02,.022];
  const q=(a,b,c,d,col)=>m.quad(a,b,c,d,col),slab=(x0,x1,y0,z0,y1,z1,col)=>q([x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1],col);
  // ----- desk: top sloping to the driver, padded front edge, kick panel, floor
  slab(-1.55,1.55,2.425,-11.46,2.49,-12.02,top);slab(-1.55,1.55,2.49,-12.02,2.505,Z,desk);m.box(0,2.41,-11.45,3.1,.045,.05,trim);rod(m,[-1.55,2.437,-11.43],[1.55,2.437,-11.43],.05,edge);
  slab(-1.55,1.55,1.25,-11.6,2.39,-11.47,desk);slab(-1.55,1.55,1.2,-9.8,1.2,-11.62,[.12,.12,.13]);for(const x of[-.6,.35,1.3])m.box(x,1.9,-11.52,.02,.7,.04,top);m.box(.95,1.27,-11.45,.3,.05,.18,[.2,.2,.21]);
  // ----- instrument binnacle and its glare hood
  const w=.47,h=.092;q(pt(-w,-h),pt(w,-h),pt(w,h),pt(-w,h),desk);for(const s of[-1,1])q(pt(s*w,-h),pt(s*w,h),[PC[0]+s*w,2.49,-11.99],[PC[0]+s*w,2.45,-11.8],top);
  q(pt(-w,h),pt(w,h),[PC[0]+w,2.49,-12.0],[PC[0]-w,2.49,-12.0],top);rod(m,pt(-w,h+.004,.012),pt(w,h+.004,.012),.022,frame);for(const x of[-w,-.002,.145,.275,w])rod(m,pt(x,-h+.012,.003),pt(x,h-.012,.003),.004,trim);
  // screen bezel, dials, lamp strip
  q(pt(-.445,-.074,.003),pt(-.015,-.074,.003),pt(-.015,.074,.003),pt(-.445,.074,.003),black);
  DIALS.forEach(([x,y],i)=>{face(A,pt(x,y,.005),PU,PV,DR*2,DR*2,[i*256,0,256,256]);if(!S.glass)ring(m,pt(x,y,.008),PU,PV,DR*.95,.01,[.7,.72,.72])});
  const lamps=[];
  for(let i=0;i<5;i++){lamps.push(lit.c.length/3);const c=pt(.43,.06-i*.03,.008);lit.box(c[0],c[1],c[2],.022,.016,.012,LAMP[i].map(v=>v*(i===0||i===3?1:.35)))}
  lamps.push(lit.c.length/3);
  // ----- left of the desk: status screen and switch panel, a legend over each round control
  const flat=[0,Math.cos(1),-Math.sin(1)];m.box(.29,2.45,-11.84,.36,.05,.26,desk);
  // Mount the status screen parallel to its bezel, clear of the desk.
  q(pt(-.84,-.081),pt(-.48,-.081),pt(-.48,.081),pt(-.84,.081),black);
  face(A,pt(-.66,0,.005),PU,PV,.33,.15,[0,256,384,256]);
  for(let i=0;i<8;i++){const x=-.62+(i%4)*.135,z=-11.82+Math.floor(i/4)*.17,y=2.49-(z+12.02)*.116;face(A,[x,y+.004,z+.06],PU,flat,.11,.034,[384+(i%4)*128,262+Math.floor(i/4)*40,120,34]);
    cyl(m,[x,y+.008,z],.032,.016,'y',12,trim);(i%3?m:lit).box(x,y+.026,z,.03,.022,.03,i%3?[.05,.05,.055]:LAMP[i%5])}
  // ----- right hand console: controller quadrant, reverser, horn button
  m.box(1.43,2.425,-11.62,.19,.05,.4,desk);for(const s of[-1,1])m.box(1.43+s*.028,2.458,-11.62,.016,.018,.3,trim);m.box(1.43,2.455,-11.62,.028,.006,.3,black);
  for(let i=-8;i<=8;i++)lit.box(1.487,2.453,-11.62-i*.0165,i?.012:.022,.004,.005,i>0?[.2,.7,.3]:i<0?[.8,.3,.2]:[.9,.9,.9]);
  cyl(m,[1.25,2.45,-11.7],.035,.03,'y',12,trim);rod(m,[1.25,2.46,-11.7],[1.25,2.52,-11.74],.02,[.5,.5,.52]);m.box(1.25,2.525,-11.745,.05,.018,.022,[.05,.05,.05]);
  cyl(m,[1.21,2.45,-11.5],.045,.02,'y',14,[.8,.65,.1]);cyl(lit,[1.21,2.472,-11.5],.028,.026,'y',12,[.55,.45,.05]);
  face(A,[1.27,2.49,-11.8],PU,flat,.1,.034,[512,302,120,34]);
  if(!S.glass){for(const[x,z,l,c]of[[1.02,-11.57,.08,[.75,.1,.07]],[.84,-11.57,.055,[.05,.05,.055]]]){cyl(m,[x,2.475,z],.05,.06,'y',14,[.1,.1,.11]);cyl(m,[x,2.51,z],.028,.03,'y',12,[.6,.6,.62]);rod(m,[x,2.52,z],[x+l*.6,2.555,z+l],.02,[.6,.6,.62]);cyl(m,[x+l*.6,2.56,z+l],.022,.05,'y',10,c)}
    cyl(m,[1.53,2.455,-11.57],.048,.02,'y',16,[.85,.7,.1]);cyl(m,[1.53,2.48,-11.57],.018,.04,'y',10,[.3,.3,.3]);cyl(lit,[1.53,2.505,-11.57],.036,.028,'y',16,[.6,.06,.04])}
  // door station under the side window
  m.box(1.52,2.45,-11.82,.08,.1,.34,desk);for(let i=0;i<4;i++){const z=-11.95+i*.085;cyl(m,[1.475,2.47,z],.026,.02,'x',10,trim);cyl(lit,[1.462,2.47,z],.018,.014,'x',10,i%2?[.55,.08,.05]:[.08,.5,.18])}
  face(A,[1.474,2.425,-11.83],[0,0,1],[0,1,0],.2,.04,[384,342,256,34]);
  // ----- windscreen: thin mullions, corner posts, header, bottom seal
  const up=(x,t)=>{const y0=2.49,y1=3.62,z1=Z+.2;for(const[dx,dz,c]of[[t/2,0,frame],[t/2+.012,-.012,black]])q([x-dx,y0,Z+dz],[x+dx,y0,Z+dz],[x+dx,y1,z1+dz],[x-dx,y1,z1+dz],c);for(const s of[-1,1])q([x+s*t/2,y0,Z],[x+s*t/2,y1,z1],[x+s*t/2,y1,z1+.04],[x+s*t/2,y0,Z+.04],frame)};
  for(const[x,t]of S.mull)up(x,t);up(P,.075);up(-P,.075);rod(m,[-1.55,2.505,Z+.005],[1.55,2.505,Z+.005],.022,black);
  slab(-1.6,1.6,3.57,Z+.18,3.7,Z+.24,frame);slab(-1.6,1.6,3.7,Z+.24,3.82,Z+.75,wall);rod(m,[-1.55,3.565,Z+.19],[1.55,3.565,Z+.19],.018,black);
  // ----- side walls with windows, both sides
  for(const s of[-1,1]){const x=s*1.58,X=(z0,y0,z1,y1,col)=>q([x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],col);
    q([s*P,2.49,Z],[x,2.49,Z+.14],[x,3.62,Z+.34],[s*P,3.62,Z+.2],frame);
    X(Z+.14,1.2,-9.8,2.52,wall);X(Z+.34,3.48,-9.8,3.8,wall);X(-11.05,2.52,-10.93,3.48,frame);X(-10.35,2.52,-9.8,3.48,wall);
    // window frame, sliding pane bar, sill and arm rest
    for(const y of[2.53,3.47])rod(m,[x-s*.012,y,Z+.16],[x-s*.012,y,-10.35],.035,frame);rod(m,[x-s*.015,2.53,-11.5],[x-s*.015,3.47,-11.47],.022,black);rod(m,[x-s*.02,2.56,-11.5],[x-s*.02,2.56,-10.95],.018,trim);
    m.box(s*1.53,2.5,-10.8,.09,.035,1.1,top)}
  // radio on the right hand sill, its handset and coiled cord
  m.box(1.53,2.565,-11.84,.07,.09,.15,[.06,.06,.065]);lit.box(1.493,2.583,-11.84,.008,.026,.08,[.3,.75,.4]);for(let i=0;i<4;i++)m.box(1.493,2.545,-11.89+i*.033,.008,.016,.018,trim);
  m.box(1.53,2.63,-11.69,.04,.04,.11,[.03,.03,.033]);const cord=i=>[1.53+(i&1)*.016,2.615-i*.014,-11.63+Math.sin(i*.55)*.035];for(let i=0;i<9;i++)rod(m,cord(i),cord(i+1),.007,[.04,.04,.04]);
  // ----- behind the driver: ceiling, lamps, back wall with a door, second seat, extinguisher
  q([-1.58,3.82,Z+.75],[1.58,3.82,Z+.75],[1.58,3.82,-9.8],[-1.58,3.82,-9.8],wall);for(const x of[-.55,.75]){m.box(x,3.8,-10.6,.3,.03,.5,trim);lit.box(x,3.782,-10.6,.24,.008,.42,[.3,.28,.22])}
  const B=-9.8;slab(-1.58,-.45,1.2,B,3.82,B,wall);slab(.35,1.58,1.2,B,3.82,B,wall);slab(-.45,.35,3.35,B,3.82,B,wall);slab(-.45,.35,1.2,B,2.55,B,desk);slab(-.45,.35,3.2,B,3.35,B,desk);slab(-.45,-.33,2.55,B,3.2,B,desk);slab(.23,.35,2.55,B,3.2,B,desk);slab(-.33,.23,2.55,B,3.2,B,[.05,.07,.09]);
  for(const x of[-.45,.35])rod(m,[x,1.2,B-.02],[x,3.35,B-.02],.06,frame);rod(m,[.29,2.3,B-.05],[.29,2.55,B-.05],.03,trim);
  const seat=[.07,.09,.16];m.box(-.95,1.98,-10.75,.52,.1,.5,seat);m.box(-.95,2.4,-10.48,.5,.74,.1,seat);m.box(-.95,2.86,-10.46,.26,.18,.09,seat);cyl(m,[-.95,1.6,-10.75],.07,.7,'y',10,trim);
  cyl(m,[-.62,1.75,-9.92],.09,.55,'y',12,[.65,.08,.06]);m.box(-.62,2.08,-9.92,.06,.1,.06,[.1,.1,.1]);
  // electrical locker on the driver's side of the back wall: two doors with handles and louvres, a posted notice above
  m.box(.98,2.2,B-.07,.96,2,.12,desk);m.box(.98,2.2,B-.133,.012,1.96,.006,black);for(const x of[.9,1.06]){m.box(x,2.25,B-.15,.025,.14,.03,trim);for(let k=0;k<6;k++)m.box(x+(x<1?-.22:.22),1.4+k*.05,B-.133,.28,.014,.006,black)}
  m.box(.74,3.0,B-.135,.3,.22,.008,[.86,.85,.78]);for(let k=0;k<5;k++)m.box(.74,3.07-k*.036,B-.141,.23-(k%3)*.04,.008,.004,[.25,.25,.27]);lit.box(1.25,3.03,B-.14,.05,.03,.01,[.1,.6,.2]);lit.box(1.33,3.03,B-.14,.05,.03,.01,[.5,.3,.03])
  return{m,lit,A,lamps}}
export function cabInterior(){const G=new THREE.Group(),made={};let cur=null,V=null;
  const body=cabShade(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),{half:1.57,lo:1.2,desk:2.43,hi:3.82,front:Z,back:-9.8}),lampM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  // where the sun stands as seen from inside the cab, for cabShade
  let sun=null;const back=new THREE.Matrix4();function sunlight(_,scene){sun??=scene.getObjectByProperty('isDirectionalLight',true);const u=body.userData.sun,o=body.userData.above;if(o){const d=sun?.castShadow&&sun.shadow.map;o.map=d?d.depthTexture:null;o.on.value=d?1:0;if(d)o.at.copy(sun.shadow.matrix)}if(sun&&u)u.copy(sun.position).sub(sun.target.position).transformDirection(back.copy(this.matrixWorld).invert())}
  // controller: stem and cross grip, pivoting at the desk; main.js tips it with the notch
  const handle=new THREE.Group(),hm=new MB();rod(hm,[0,-.02,0],[0,.155,0],.026,[.55,.56,.58]);cyl(hm,[0,.175,0],.028,.14,'x',12,[.06,.06,.065]);for(const s of[-1,1])cyl(hm,[s*.076,.175,0],.031,.014,'x',12,[.6,.6,.62]);hm.box(0,.207,0,.04,.016,.026,[.8,.14,.08]);handle.add(new THREE.Mesh(hm.geo(),vcMat));handle.position.set(1.43,2.452,-11.62);G.add(handle);
  // speed and limit display
  const c=document.createElement('canvas');c.width=512;c.height=176;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(.41,.141),new THREE.MeshBasicMaterial({map:tex}));scr.position.set(...pt(-.23,0,.008));scr.rotation.x=-TILT;G.add(scr);
  // needles: speed, main reservoir, brake pipe, brake cylinder
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute([-.0028,-.012,0,.0028,-.012,0,.0007,DR*.82,0,-.0007,DR*.82,0],3));ng.setIndex([0,1,2,0,2,3]);
  const nd=new THREE.InstancedMesh(ng,new THREE.MeshBasicMaterial(),4);nd.frustumCulled=false;[0xff7a22,0xd8322a,0xf2f4f0,0xffb020].forEach((v,i)=>nd.setColorAt(i,new THREE.Color(v)));G.add(nd);
  const o=new THREE.Object3D();const needle=(i,d,f)=>{o.position.set(...pt(DIALS[d][0],DIALS[d][1],.0095+i*.0005));o.rotation.set(-TILT,0,(.75-1.5*Math.min(1,Math.max(0,f)))*Math.PI);o.updateMatrix();nd.setMatrixAt(i,o.matrix)};
  // wipers: arm and blade on a pivot below the glass
  const wm=new MB(),ink=[.03,.03,.03];rod(wm,[0,0,0],[.6,0,0],.014,ink);rod(wm,[.04,.035,0],[.5,.012,0],.008,ink);rod(wm,[.24,-.018,0],[.8,-.018,0],.022,[.015,.015,.015]);const wg=wm.geo();
  const wipers=[.55,-.55].map(x=>{const w=new THREE.Mesh(wg,vcMat);w.position.set(x,2.515,Z+.035);w.rotation.z=.04;G.add(w);return w});
  const pane=glass(G,Z+.012);
  function precipitation(q,wx,dt,night,covered,speed){
    // Sweep and remove beads in the same update, including slow frames.
    if(wx)sweep=(sweep+dt*(wx===1?4.6:2.8))%(2*Math.PI);
    else if(sweep)sweep=sweep+dt*3>2*Math.PI?0:sweep+dt*3;
    const angle=.04+(1-Math.cos(sweep))*1.02;
    wipers[0].rotation.z=wipers[1].rotation.z=angle;
    pane.tick(q,wx,dt,angle,night,STYLE[cur].post-.055,covered,speed);
  }
  // sun visor, folded half down over the driver's pane
  const visor=new THREE.Mesh(new THREE.PlaneGeometry(.36,.085),new THREE.MeshBasicMaterial({color:0x10140f,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));visor.position.set(1.32,3.535,Z+.21);visor.rotation.x=.15;G.add(visor);
  function use(kind){if(!made[kind]){const{m,lit,A,lamps}=build(kind),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setIndex(A.i);
      const v=new THREE.Group();const shell=new THREE.Mesh(m.geo(),body);shell.onBeforeRender=sunlight;v.add(shell,new THREE.Mesh(lit.geo(),lampM),new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:atlas(STYLE[kind]),side:THREE.DoubleSide})));for(const o of v.children)o.renderOrder=-1;   // first of all: what the desk and walls hide is then never worked out
      v.userData.lamps=lamps;made[kind]=v}
    if(V)G.remove(V);V=made[kind];G.add(V);cur=kind;dim=-1}
  let door='',emergency=false;
  function indicators(){
    const data=V.userData;
    if(data.door===door&&data.emergency===emergency)return;
    data.door=door;data.emergency=emergency;
    const map=V.children[2].material.map;
    drawStatus(map.image.getContext('2d'),door,emergency);map.needsUpdate=true;
    // Green door circuit, amber doors unsecured, red emergency.
    const color=V.children[1].geometry.attributes.color;
    for(let i=0;i<3;i++){
      const gain=(i===0?!door:i===1?door:emergency)?1:.045,[r,g,b]=LAMP[i];
      for(let j=data.lamps[i];j<data.lamps[i+1];j++)color.setXYZ(j,r*gain,g*gain,b*gain)
    }
    color.needsUpdate=true
  }
  // moving parts: target values come from screen(), eased here once a frame
  let v=0,tn=0,bc=0,bp=90,mr=135,sweep=0,last=0,dim=-1,prevMph,prevLim,prevNotch,prevOver,prevDoor,prevEmg;
  use('up');
  function tick(){const p=G.parent&&(STYLE[G.parent.userData.type]?G.parent.userData.type:'up');if(p&&p!==cur)use(p);indicators();
    const t=performance.now()/1000,dt=Math.min(.1,t-last);last=t;
    const k=Math.min(1,dt*2.2),b=Math.max(0,-tn);bc+=(b*9-bc)*k;bp+=(90-b*3.3-bp)*k;mr+=(135+Math.sin(t*.13)*4-bc*.12-mr)*k;
    needle(0,0,v/100);needle(1,1,mr/160);needle(2,1,bp/160);needle(3,2,bc/100);nd.instanceMatrix.needsUpdate=true;
    // instruments stay lit at night; a little warm task light on the rest
    const night=U.night.value;if(night!==dim){dim=night;const l=1-night*.28;V.children[2].material.color.setScalar(l);scr.material.color.setScalar(l);nd.material.color.setScalar(l);body.emissive.setRGB(.008*night,.006*night,.006*night);lampM.color.setScalar(1.15-night*.25)}}
  G.updateMatrixWorld=function(f){if(G.visible)tick();THREE.Group.prototype.updateMatrixWorld.call(this,f)};
  return{G,handle,precipitation,screen(mph,lim,n,doors=0,want=0,emg=false){
      door=doors===1?'OPEN':doors>0?(want?'OPENING':'CLOSING'):'';
      emergency=emg;v=mph;if(emergency)n=-8;tn=n;
      const speed=Math.round(mph),over=mph>lim+1.5;
      if(speed===prevMph&&lim===prevLim&&n===prevNotch&&over===prevOver&&door===prevDoor&&emergency===prevEmg)return;
      prevMph=speed;prevLim=lim;prevNotch=n;prevOver=over;prevDoor=door;prevEmg=emergency;
      const g=c.getContext('2d');
      g.fillStyle='#04090d';g.fillRect(0,0,512,176);g.fillStyle=over?'#ff6a4d':'#eef7fa';g.font='bold 118px Arial';g.textAlign='right';g.textBaseline='alphabetic';g.fillText(Math.round(mph),198,126);g.font='28px Arial';g.fillStyle='#8fb0bd';g.fillText('mph',196,163);
      g.textAlign='center';g.fillStyle='#f4f1e4';g.beginPath();g.roundRect(222,22,116,112,10);g.fill();g.fillStyle='#111';g.font='bold 70px Arial';g.fillText(lim,280,106);g.font='bold 19px Arial';g.fillText('LIMIT',280,45);
      g.fillStyle='#0f2a36';g.fillRect(356,14,140,148);g.fillStyle=n>0?'#48c862':n<0?'#e65a3e':'#9fb4bd';if(n)g.fillRect(364,n>0?88-n*8:88,30,Math.abs(n)*8);g.fillRect(360,86,38,4);g.font='bold 46px Arial';if(emergency)g.fillStyle='#ff634d';g.fillText(emergency?'EMG':n>0?'P'+n:n<0?'B'+-n:'N',447,88,92);g.font='22px Arial';g.fillText(emergency?'BRAKE':n>0?'POWER':n<0?'BRAKE':'COAST',447,126);
      g.fillStyle=emergency?'#ff634d':door?'#ffbc50':over?'#ff6a4d':'#5d7a86';g.font='bold 20px Arial';g.fillText(emergency?'EMERGENCY':door?'DOORS '+door:over?'OVERSPEED':'CAB SIGNAL',280,162,151);tex.needsUpdate=true}}}
