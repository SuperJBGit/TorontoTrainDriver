import {warmDoors} from './go_leaves.js'
import {fenceMat,bridgeMat} from './bridge_kit.js'
import {goLight} from './go_light.js'
import {warmCanopy} from './world.js'
import {trainShadows} from './train_shadows.js'
const trainShade=trainShadows()
import {updateRainLights} from './lights.js'
import {stepWet} from './wet_pools.js'
import {setSky} from './reflect.js'
import {trainLights} from './train_parts.js';
import {windEnabled,updateWind} from './wind.js'
import {moveDoors} from './go_doors.js';
import {axleOffsets} from './axlebeat.js';
import{level,keepLevel}from'./level.js';
import {cabLimit} from './cabLimit.js'
import {clearView} from './chase.js';
import{speedBlend,cabRide,bodyLean,LEAN_PER_ACCEL}from'./ride.js';
import * as THREE from 'three';import{Path,clamp,lerp,MB,canvasTex}from'./util.js';import{TOD,SKY,skyNoise,wallBounce}from'./daylight.js';import{World,treeCut}from'./world.js';import{warmShed}from'./union_shed.js';import{Oncoming}from'./oncoming.js';import{Beside}from'./beside.js';import{RoadCars,carShape,PAINT}from'./road_cars.js';import{Parked}from'./parked.js';import{StreetLamps}from'./street_lamps.js';import{Yards}from'./yards.js';import{Pylons}from'./pylons.js';import{Stabled}from'./stabled.js';import{Sim,MPH,GRIP,SPEC}from'./sim.js';import{upTrain,goTrain,cabInterior,nightTrains}from'./train.js';import{bound}from'./bound.js';import{buildStations,landmarks,stationNight}from'./stations.js';import{Audio}from'./audio.js';import{crossings}from'./crossings.js';import{Dust}from'./derail.js';import{pack,unpack,store,stored,boot,handOver}from'./save.js';import{Union}from'./union.js';import{MiniMap}from'./minimap.js';import{Switches,tieMat as switchTieMat}from'./switches.js';import{Corridor}from'./corridor.js';import{Weather,WX}from'./weather.js';import{updateWetSignal}from'./wet_signal.js';import{U,vcMat,fineBuildings,groundMat}from'./materials.js';
const $=i=>document.getElementById(i),Q=new URLSearchParams(location.search);
const QS=[{dpr:1,R:1300,sh:0,tex:512,ties:60,trees:0},{dpr:1.5,R:1900,sh:1536,tex:1024,ties:110},{dpr:2,R:2700,sh:3072,tex:2048,ties:150}];
const ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});ren.shadowMap.type=THREE.PCFShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.2,12000);scene.fog=new THREE.FogExp2(0xb7c6d2,.00016);
const hemi=new THREE.HemisphereLight(0xcfe0f2,0x6d6a58,1.5),sun=new THREE.DirectionalLight(0xfff1dc,2.6);scene.add(hemi,sun,sun.target);sun.shadow.camera.left=sun.shadow.camera.bottom=-190;sun.shadow.camera.right=sun.shadow.camera.top=190;sun.shadow.camera.near=10;sun.shadow.camera.far=900;sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;
const spot=new THREE.SpotLight(0xfff0d0,0,420,.3,.85,1.0);scene.add(spot,spot.target);
const sky=new THREE.Mesh(new THREE.SphereGeometry(9000,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},s:{value:new THREE.Vector3()},g:{value:new THREE.Color()},n:U.night,wet:U.wet,snow:U.snow,skT:{value:skyNoise()}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
fragmentShader:SKY+`varying vec3 d;uniform vec3 a,b,s,g;uniform float n,wet,snow;
void main(){vec3 v=normalize(d),c=skyAt(v,a,b,s,g,n);
if(n>.9&&wet+snow<.5&&v.y>0.){vec2 q=floor(v.xz/(v.y+.3)*220.);c+=step(.9985,skh(q))*.6;}gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sky.frustumCulled=false;sky.renderOrder=9/* after all that is solid, at the far end of the depth: only sky that shows is worked out */;scene.add(sky);
const LINES=[['up','UP Express'],['lsw','Lakeshore West'],['lse','Lakeshore East'],['sto','Stouffville'],['kit','Kitchener'],['mil','Milton'],['bar','Barrie']];
const firstPreview=LINES.length;
LINES.push(['lw','Lakeshore West'],['le','Lakeshore East'],['st','Stouffville'],['br','Barrie'],['mi','Milton'],['rh','Richmond Hill'],['ki','Kitchener'],['ha','Hamilton branch']);
// Numeric saves predate routeId. Keep all original entries, including previews, in place.
const endPreview=LINES.length,isPreview=i=>i>=firstPreview&&i<endPreview;
LINES.push(['rhi','Richmond Hill','rh'],['lwh','West Harbour'],['lni','Niagara Falls']);
const savedLine=d=>d.routeId?LINES.findIndex(l=>l[0]===d.routeId):d.line;

const S={line:Math.max(0,LINES.findIndex(l=>l[0]===Q.get('line'))),dir:+(Q.get('dir')||0),tod:+(Q.get('tod')||0),wx:+(Q.get('wx')||0),q:level(),cam:0,warp:1,paused:true,yaw:0,pitch:0};let root=null,road=null,lots=null,street=null,yards=null,pylons=null,stabled=null,kind='up',union,corridor,switches=null,W,R,paths,sim,me,cab=null,other,ways=[],beside=null,lead,aud,LM,todSun=new THREE.Vector3(),fps=60,sigs=[],signs=[],dark=0,ready=false,horn=false,orbit={d:46,y:.6,p:.22};
const rainfall=new Weather(scene),dust=new Dust(scene);
function setTod(){const t=TOD[S.tod],w=WX[S.wx],u=sky.material.uniforms,wa=w.a?w.a[S.tod]:t.a,wb=w.b?w.b[S.tod]:t.b;u.a.value.set(wa);u.b.value.set(wb);U.snow.value=S.wx===2?1:0;U.wet.value=S.wx===1?1:0;scene.fog.density=.00016*w.fog;u.g.value.set(S.wx?0:t.sun);todSun.set(Math.cos(t.el)*Math.sin(t.az),Math.sin(t.el),Math.cos(t.el)*Math.cos(t.az));u.s.value.copy(todSun);scene.fog.color.set(w.b?wb:t.f);sun.color.set(t.sun);hemi.color.set(t.hs);hemi.groundColor.set(t.hg);U.night.value=t.n;U.sky.value.set(wb);wallBounce(t,w,S.wx,U.bounce.value);ren.toneMappingExposure=t.ex;stationNight(t.n*.8);union?.night(t.n);nightTrains(t.n*.8);if(LM)LM.led.visible=t.n>0}
let scale=1,scT=0,scUp=0;
/** trade resolution for frame rate before touching detail */
function adapt(dt){if((scT+=dt)<1.5)return;scT=0;let n=scale;if(fps<53&&scale>.62)n=Math.max(.6,scale-(fps<42?.15:.08));else if(fps>58.5&&scale<1&&++scUp>8){scUp=0;n=Math.min(1,scale+.06)}if(n!==scale){scale=n;ren.setPixelRatio(Math.min(devicePixelRatio,QS[S.q].dpr)*scale);resize()}}
function setQ(){const q=QS[S.q];fineBuildings(S.q);root?.userData.kiplingQuality?.(S.q);ren.setPixelRatio(Math.min(devicePixelRatio,q.dpr)*scale);const on=q.sh>0;if(ren.shadowMap.enabled!==on){ren.shadowMap.enabled=on;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})}sun.castShadow=on;if(on&&sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);sun.shadow.needsUpdate=true;sun.shadow.map?.dispose();sun.shadow.map=null}if(W){W.opt.ties=q.ties;W.opt.R=q.R;W.opt.tex=q.tex}resize()}
function resize(){ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',resize);
// ---------- lineside: signals and speed boards, placed once their tile is loaded
const CO={R:0xff3a28,Y:0xffc02e,FY:0xffc02e,G:0x3dff7a},off=new THREE.MeshBasicMaterial({color:0x141414}),lampG=new THREE.CircleGeometry(.12,14),lampM={};for(const k in CO)lampM[k]=new THREE.MeshBasicMaterial({color:CO[k],fog:false});
const glow=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.25,'rgba(255,255,255,.28)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
function lineside(){for(const g of sigs){if(g.o||Math.abs(g.d.s-sim.tr.s)>1100)continue;const p=sim.path.at(g.d.s),t=[...W.tiles.values()].find(t=>t.i===Math.floor(p.x/500)&&t.j===Math.floor(-p.z/500));if(!t||t.state<2)continue;
   const f=sim.path.dir(g.d.s),rx=-f.z,rz=f.x,m=new MB(),o=new THREE.Group(),ang=Math.atan2(-f.x,-f.z),D=l=>W.trackDist(p.x+rx*l,p.z+rz*l),gr=[.42,.44,.45];let hx=0,hy=0;
   if(g.d.pos==='bridge'){let a=-3,b=3;while(a>-45&&D(a)<2.7)a-=.5;while(b<45&&D(b)<2.7)b+=.5;for(const l of[a,b])for(const k of[-.5,.5])m.box(l,3.2,k,.2,8.2,.2,gr);for(const k of[-.5,.5])for(const y of[6.5,7.4])m.box((a+b)/2,y,k,b-a,.12,.12,gr);for(let l=a;l<b;l+=1.6)m.box(l,6.95,.5,.08,.9,.08,gr);m.box((a+b)/2,6.55,0,b-a,.05,.9,[.35,.36,.36]);hx=0;hy=8.6;m.box(0,7.55,.55,.12,2.1,.12,gr)}
   else{const sd=g.d.pos==='left'?-1:1;let l=2.75*sd;if(D(l)<1.95){l=-l;if(D(l)<1.95)l=2.1*sd}const dwarf=D(l)<1.95;hx=l;hy=dwarf?.9:4.9;m.box(l,hy/2-.7,0,.14,hy+1,.14,gr);m.box(l,-.75,0,.6,.7,.6,[.55,.54,.5])}
   // Local +Z points at the approaching train in either direction. The
   // gantry rail ends at .56 and the mounting post at .61. Seat all three
   // housings on the front of that post, moving lenses and halos together.
   const shift=g.d.pos==='bridge' ? .67 : 0
   const heads=hy<2?1:3,L=[];for(let i=0;i<heads;i++){const y=hy-i*1.05;m.box(hx,y,shift+.02,.62,.92,.16,[.05,.05,.05]);const c=new THREE.Mesh(lampG,off);c.position.set(hx,y,shift+.13);o.add(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.position.set(hx,y,shift+.3);s.scale.setScalar(1.7);o.add(s);L.push([c,s])}
   const b=new THREE.Mesh(m.geo(),vcMat);b.castShadow=true;o.add(b);o.position.copy(p);o.rotation.y=ang;root.add(o);g.o=o;g.L=L}
  for(const g of signs){if(g.o||Math.abs(g.s-sim.tr.s)>900)continue;const p=sim.path.at(g.s),f=sim.path.dir(g.s),rx=-f.z,rz=f.x;let l=2.6;if(W.trackDist(p.x+rx*l,p.z+rz*l)<1.9)l=-2.6;if(W.trackDist(p.x+rx*l,p.z+rz*l)<1.9)l=2.0;const o=new THREE.Group(),m=new MB();m.box(l,.75,0,.08,3.6,.08,[.5,.5,.5]);o.add(new THREE.Mesh(m.geo(),vcMat));const q=new THREE.Mesh(new THREE.PlaneGeometry(.75,.75),new THREE.MeshLambertMaterial({map:canvasTex(128,128,(c,w,h)=>{c.fillStyle='#f4f1e4';c.fillRect(0,0,w,h);c.strokeStyle='#111';c.lineWidth=7;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#111';c.font='bold 74px Arial';c.textAlign='center';c.fillText(g.m,w/2,90)}),emissive:0x333333}));q.position.set(l,2.2,.06);o.add(q);o.position.copy(p);o.rotation.y=Math.atan2(-f.x,-f.z);root.add(o);g.o=o}}
function lamps(t){
 for(const g of sigs){
  if(!g.L)continue
  // Preserve the daylight sprite. At night a 24 cm lens becomes subpixel
  // on long straights. Grow the halo, leaving the lens and aspect untouched.
  const night=S.tod===2,a=g.d.asp,n=g.L.length
  const distance=night?cam.position.distanceTo(g.o.position):0
  const reach=THREE.MathUtils.smoothstep(distance,65,800)
  g.L.forEach(([c,s],i)=>{
   let k=i===0?a:'R'
   if(k==='FY'&&t%1>.55)k=null
   c.material=k?lampM[k]:off
   s.visible=!!k
   if(!k)return
   s.material.color.set(CO[k])
   // Keep the red lower lenses from blending into the top indication.
   s.scale.setScalar(i===0?1.7+reach*5.8:1.7)
   s.material.opacity=i===0?1:1-.65*reach
  })
 }
}
function start(){S.warp=1;acc=0;for(const g of[...sigs,...signs])if(g.o)root.remove(g.o);const r=R.routes[S.dir];if(kind==='go')r.lead=(R.line.lead||['cab','loco'])[S.dir];sim=new Sim(paths[S.dir],r,kind,1,S.from);[sim.tr.grip,sim.tr.hold]=GRIP[S.wx];lead_();place.axles=axleOffsets(me);if(Q.get('s'))skip(+Q.get('s'));sigs=sim.sig.map(d=>({d}));signs=sim.limits.slice(1).map(l=>({s:l.s,m:l.m}));
  other.way=ways[1-S.dir]??=new Oncoming(paths[1-S.dir],paths[S.dir],other.c.len??232);const across=paths[1-S.dir].len;
  other.s=other.way.fit(S.from?Math.max(0,across*(1-sim.tr.s/sim.path.len)-2000):across*.45);other.v=0;beside?.reset();S.yaw=S.pitch=0;$('stops').innerHTML=sim.stops.map(s=>`<li><span>${s.name}</span><span>${clock(s.t)}</span></li>`).join('');W.tieAt.set(1e9,0,0)}
function skip(s){sim.tr.s=s;sim.doors=sim.doorsWant=0;sim.departed=true;sim.tr.br=0;sim.stopI=Math.max(1,sim.stops.findIndex(o=>o.s>=s-1));sim.lead.s=s+3200;sim.lead.stop=sim.stops.findIndex(o=>o.s>sim.lead.s);if(sim.lead.stop<0)sim.lead.off=true;sim.sig.forEach(g=>g.passed=g.s<s)}
const T0=[12,19.6,22][0];const clock=t=>{const b=[13*3600,19*3600+1800,22*3600][S.tod]+t,h=Math.floor(b/3600)%24,m=Math.floor(b/60)%60,s=Math.floor(b%60);return`${h}:${String(m).padStart(2,0)}`+(t%60?`:${String(s).padStart(2,0)}`:'')};
// ---------- cameras
const v1=new THREE.Vector3(),v2=new THREE.Vector3();let tsS=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
/** where the train is drawn: the rules run in 1/60 s steps, so add the part of a step already passed or it judders at other frame rates */
const drawS=()=>sim.tr.s+sim.tr.v*acc;
function camera(dt,load){const L=me.cars[0],inCab=S.cam===0;me.cars.forEach(c=>c.userData.shell?.forEach(o=>o.visible=!inCab||c!==L));cab.G.visible=inCab;treeCut.value=S.cam===1?90:0;// Ease into peripheral motion. Keep the trackside lens and reduced-motion view fixed.
  const pace=reduced.matches||showing()?0:speedBlend(sim.tr.v);
  const fv=inCab?62+10*pace:S.cam===1?55+12*pace:55;if(cam.fov!==fv){cam.fov=fv;cam.updateProjectionMatrix()}
  if(inCab){L.updateMatrixWorld();v1.set(.9,2.98+cab.G.position.y,-10.75+cab.G.position.z-.16*pace);L.localToWorld(v1);cam.position.copy(v1);cam.quaternion.copy(L.quaternion);cam.rotateY(S.yaw);cam.rotateX(S.pitch-.035);if(sim.derail){const j=sim.tr.v*.0011;cam.position.y+=Math.sin(sim.tr.s*.9)*j*8;cam.rotateZ(Math.sin(sim.tr.s*.23)*j)}
    else if(!reduced.matches)cabRide(cam,drawS(),sim.tr.v,sim.tr.a,load)}
  else if(S.cam===1){const q=(menuOffset())+drawS()-me.look,p=sim.path.at(q),f=sim.path.dir(q),a=Math.atan2(f.x,f.z)+Math.PI+S.yaw+orbit.y,e=clamp(orbit.p-S.pitch,.03,1.4);cam.position.set(p.x+Math.sin(a)*Math.cos(e)*orbit.d,p.y+2+Math.sin(e)*orbit.d,p.z+Math.cos(a)*Math.cos(e)*orbit.d);// Keep the trailing camera below the Union shed until the consist clears it.
    if(isPreview(S.line)){
      const u=Math.hypot(p.x,p.z);
      const cap=3.9+Math.max(0,u-330)*.15;
      cam.position.y=Math.min(cam.position.y,p.y+cap);
    }
    clearView(cam.position,p,R,W,dt,!wasChase||showing());cam.lookAt(p.x,p.y+2.2,p.z)}
  else{if(tsS===null||sim.tr.s-sim.len-60>tsS||tsS-sim.tr.s>400){tsS=sim.tr.s+Math.min(180,40+sim.tr.v*6)}const p=sim.path.at(tsS),f=sim.path.dir(tsS);let l=7;for(let k=5;k<30;k+=1){if(W.trackDist(p.x-f.z*k,p.z+f.x*k)>3.2){l=k;break}}cam.position.set(p.x-f.z*l,p.y+1.9,p.z+f.x*l);sim.path.at(drawS()-8,v2);cam.lookAt(v2.x,v2.y+2,v2.z)}
  wasChase=S.cam===1;if(S.cam!==2)tsS=null}
let wasChase=false;
// Only the Union departure needs to clear the long shed in the menu view.
const menuOffset=()=>showing()&&!S.from&&!S.dir?(kind==='go'?640:330):0;
const showing=()=>!warming&&S.paused&&!$('menu').classList.contains('hide')&&!$('start').classList.contains('hide');
// ---------- HUD
const AN={R:'stop',Y:'be ready to stop',FY:'slow soon',G:'clear'};let hudT=0,followedStop=null;
const previewLimit={}
function hud(){const T=sim.tr,mph=T.v/MPH;$('spd').textContent=Math.round(mph);$('kmh').textContent=`, ${Math.round(T.v*3.6)} km/h`;$('spd').classList.toggle('over',sim.over>1.5);const lim=sim.limit;$('lim').textContent=lim;const {sign:nl,then}=cabLimit(sim,lim,previewLimit);$('limn').classList.toggle('bad',sim.drain>0);$('limn').textContent=sim.drain>0?`limit, losing ${sim.drain.toFixed(1)} pts/s`:then?`${nl.m} in ${dist(nl.s-T.s).replace(' ','')} → ${then.m}`:nl?`limit, ${nl.m} in ${dist(nl.s-T.s)}`:'limit';
  $('nextSignal').hidden=!showSignals();const g=showSignals()?sim.next:null;$('sig').style.background=g?`#${CO[g.asp].toString(16).padStart(6,0)}`:'#444';$('sig').style.opacity=g?.asp==='FY'&&performance.now()%1000>550?.25:1;$('sigd').textContent=g?dist(g.s-T.s):'none';$('sign').textContent=g?`signal: ${AN[g.asp]}`:'no more signals';
  const st=sim.stops[sim.stopI],nx=st.arr&&!sim.done&&T.v>.5?sim.stops[Math.min(sim.stopI+1,sim.stops.length-1)]:st;$('nxt').textContent=nx.name;const d=nx.s-T.s;let tx=`${d>=0?dist(d)+' to marker':dist(-d)+' past marker'}, due ${clock(nx.t)}`;if(sim.doors>0)tx=st.arr?(sim.dwell<20?`Boarding, ${Math.ceil(20-sim.dwell)} s`:'Ready: close doors (D)'):'Doors open';$('nxd').textContent=tx;
  const n=T.notch;$('hn').textContent=T.emg?'EMG':n>0?'P'+n:n<0?'B'+-n:'0';$('hl').textContent=T.emg?'emergency':n>0?'power':n<0?'brake':'coast';const b=$('handle').children[1],k=$('handle').children[2];b.style.top=n>0?`${50-n*6}%`:'50%';b.style.height=Math.abs(n)*6+'%';b.style.background=n>0?'var(--green)':'var(--red)';k.style.top=`calc(${50-n*6}% - 3px)`;
  $('time').textContent=clock(Math.floor(sim.t)||.001)+(S.warp>1?`  ×${S.warp}`:'')+(sim.auto?'  autopilot':'');$('score').textContent=sim.score+' pts';[...$('stops').children].forEach((li,i)=>{li.className=i<sim.stopI||sim.stops[i].arr?'done':i===sim.stopI?'cur':''});
  const list=$('stops'),cur=list.children[sim.stopI];
  if(cur&&cur!==followedStop&&list.clientHeight){
    list.scrollTop=cur.offsetTop-list.offsetTop-cur.offsetHeight;
    followedStop=cur;
  }
  const m=sim.msg,on=m&&sim.t-m.t<5*S.warp,w=!on&&sim.why;$('msg').className='hud '+(on?'on '+m.k:w?'on info':'');if(on||w)$('msg').textContent=on?m.m:w==='red'?'Waiting at a red signal':`Waiting for time: leaves at ${clock(w)}`;map.draw(mapView())}
const signalOption=$('goSignals'),showSignals=()=>kind!=='go'||signalOption.checked;
try{signalOption.checked=localStorage.getItem('go.showSignals')!=='off'}catch{}
signalOption.onchange=()=>{
  try{localStorage.setItem('go.showSignals',signalOption.checked?'on':'off')}catch{}
  $('nextSignal').hidden=!showSignals();map.draw(mapView())
};
const map=new MiniMap($('map')),mapView=()=>({R,W,sim,showSignals:showSignals(),accent:kind==='go'?'#7cc447':'#c9c84a',others:[{on:!other.way.none,path:paths[1-S.dir],s:other.s,len:230},{on:!sim.lead.off,path:sim.path,s:sim.lead.s,len:sim.len},...beside?.runs.map(r=>({on:true,path:r.path,s:r.s,len:r.len}))??[]]});
const dist=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d/ (d>100?10:1))*(d>100?10:1)+' m';
/** platform (grey) with the train (coloured) where it stopped; the line is the marker */
const fitBar=o=>{const L=sim.len,a=Math.min(o.a,o.err-L)-6,b=Math.max(o.b,o.err)+6,x=v=>((v-a)/(b-a)*100).toFixed(1);return`<div class="fit"><i style="left:${x(o.a)}%;width:${(x(o.b)-x(o.a)).toFixed(1)}%"></i><b style="left:${x(o.err-L)}%;width:${(x(o.err)-x(o.err-L)).toFixed(1)}%"></b><u style="left:${x(0)}%"></u></div>`};
function results(){S.paused=true;const r=$('res'),D=sim.derail,sp=sim.speeding,by={};for(const[,p,w]of sim.log)if(!/Derailed|buffer|train ahead/.test(w)||!D)by[w]=(by[w]||0)+p;
  r.innerHTML=`<h1>${D?'Train wrecked':sim.score+' points'}</h1>${D?`<p>${sim.log.findLast(l=>/Derailed|buffer|train ahead/.test(l[2]))?.[2]}. The run ends here with ${sim.score} points.</p>`:''}<table>${sim.results.map(o=>`<tr><td>${o.name}${isNaN(o.err)?'':`<div class="stars">${'★'.repeat(o.stars)}<s>${'★'.repeat(5-o.stars)}</s></div>`}</td><td>${isNaN(o.err)?'missed':`${o.auto?'Autopilot':o.word}<div class="lab">${Math.abs(o.err).toFixed(1)} m ${o.err<0?'short':'past'}, ${o.late>30?Math.ceil(o.late/60)+' min late':'on time'}</div>${fitBar(o)}`}</td></tr>`).join('')}<tr><td>Speeding</td><td>${sp.pts?`-${sp.pts}<div class="lab">${Math.round(sp.t)} s over the limit, worst ${Math.round(sp.worst)} mph over</div>`:'none'}</td></tr>${Object.entries(by).map(([w,p])=>`<tr><td>${w}</td><td>${p}</td></tr>`).join('')}</table>${sim.k===SPEC.go?'<p>Earn 5 stars within 3.4 m of the marker or 4 elsewhere with all planned cars at the platform. Each extra car off costs one star down to 1. Cars that cannot fit at the marker are exempt.</p>':''}<div class="resultActions"><button id="repeatRun">Drive again from ${sim.stops[0].name}</button><button id="again">Back to start</button></div>`;$('menu').classList.remove('hide');$('start').classList.add('hide');r.classList.remove('hide');$('ui').classList.add('hide');store(null);offer();
  const back=()=>{r.classList.add('hide');$('start').classList.remove('hide');S.cam=1;start()};
  $('again').onclick=()=>{back();$('go').focus({preventScroll:true})};
  $('repeatRun').onclick=()=>{back();$('go').click()};
  $('again').focus()}
// ---------- input
/** the menu's button for the saved run */
function offer(){const k=stored();$('cont').classList.toggle('hide',!k);if(k)$('cont').textContent=`Continue your run (${LINES[savedLine(k)]?.[1]}, ${k.sim.score} pts)`}
const act={KeyW(){notch(1)},ArrowUp(){notch(1)},KeyS(){notch(-1)},ArrowDown(){notch(-1)},KeyX(){sim.tr.notch=0},Backspace(){sim.setEmergency(true)},KeyE(){sim.setEmergency(false)},KeyD(){const o=sim.doorsWant;if(o&&sim.departed&&sim.dwell<20&&!sim.done){sim.say('Passengers are still boarding','warn');return}sim.toggleDoors();if(o!==sim.doorsWant)aud?.chime(!o)},KeyB(){aud?.bell()},KeyC(){S.cam=(S.cam+1)%3;S.yaw=S.pitch=0},KeyM(){map.next();map.draw(mapView())},KeyT(){S.warp=S.warp===4?1:S.warp*2},KeyA(){sim.toggleAuto()},KeyP(){pause(true)},Escape(){pause(true)},KeyH(){$('keys').classList.toggle('hide')},Space(){horn=true;aud?.horn(true)}};
function pause(on){$('goSignalSetting').hidden=kind!=='go';S.paused=on;horn=false;aud?.horn(false);aud?.A[on?'suspend':'resume']();$('menu').classList.toggle('hide',!on);$('start').classList.add('hide');$('pause').classList.toggle('hide',!on);if(on)$('resume').focus()}
$('resume').onclick=()=>pause(false);$('restart').onclick=()=>{start();pause(false);begin()};$('quit').onclick=()=>{store({...pack(S,sim,other),routeId:LINES[S.line][0]});offer();pause(false);S.paused=true;$('pause').classList.add('hide');$('menu').classList.remove('hide');$('start').classList.remove('hide');$('ui').classList.add('hide');S.cam=1;start()};
const notch=d=>sim.control(sim.tr.notch+d);
addEventListener('keydown',e=>{if(!$('menu').classList.contains('hide')){if((e.code==='Escape'||e.code==='KeyP')&&!$('pause').classList.contains('hide')){e.preventDefault();pause(false)}return}const f=act[e.code];if(f){e.preventDefault();if(e.repeat&&!/Arrow|Key[WS]/.test(e.code))return;f()}});addEventListener('keyup',e=>{if(e.code==='Space'){horn=false;aud?.horn(false)}});addEventListener('blur',()=>{horn=false;aud?.horn(false)});
document.querySelectorAll('#btns button').forEach(b=>{const k=b.dataset.k;let held;b.onpointerdown=()=>{act[k]();clearInterval(held);if(k==='KeyW'||k==='KeyS')held=setInterval(act[k],260)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{clearInterval(held);aud?.horn(false)}});
{let d=null;const c=$('c');c.onpointerdown=e=>{d=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!d)return;S.yaw+=(d[0]-e.clientX)*.004*(S.cam?1:-1)*-1*(S.cam?-1:1)*(S.cam?-1:1);S.pitch=clamp(S.pitch+(d[1]-e.clientY)*.003*(S.cam?-1:1)*(S.cam?1:1),-1.2,1);d=[e.clientX,e.clientY]};c.onpointerup=()=>d=null;c.addEventListener('wheel',e=>{orbit.d=clamp(orbit.d*(1+e.deltaY*.001),10,400)},{passive:true});
 const h=$('handle'),set=e=>{const r=h.getBoundingClientRect();sim.control(Math.round((.5-(e.clientY-r.top)/r.height)*16.5))};h.onpointerdown=e=>{h.setPointerCapture(e.pointerId);set(e)};h.onpointermove=e=>{if(e.buttons)set(e)}}
function refreshPrograms(){
 if(!warmed)return;
 const button=$('go'),id=loadId;
 button.disabled=true;
 warmUp().then(ok=>{if(ok)button.disabled=false},e=>{console.error(e);if(id===loadId)button.disabled=false});
}
function changeSky(){setTod();start();refreshPrograms()}
for(const[id,k,f]of[['oWx','wx',changeSky],['oTod','tod',changeSky],['oQ','q',()=>{keepLevel(S.q);setQ();refreshPrograms()}]])[...$(id).children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===S[k]);b.onclick=()=>{S[k]=i;[...$(id).children].forEach((c,j)=>c.setAttribute('aria-pressed',i===j));f()}});
// ---------- keeping a run alive across reloads
let resume=null,saveT=0;const playing=()=>ready&&!!sim&&($('menu').classList.contains('hide')||!$('pause').classList.contains('hide'))&&!sim.done&&!sim.derail&&(sim.departed||sim.t>1);
setInterval(()=>{if(playing())store(({...pack(S,sim,other),routeId:LINES[S.line][0]}));else if(sim?.done||sim?.derail)store(null)},1500);handOver(()=>playing()?({...pack(S,sim,other),routeId:LINES[S.line][0]}):{});
const mark=(id,v)=>[...$(id).children].forEach((c,j)=>c.setAttribute('aria-pressed',v===j));
mark('oQ',S.q);
function setup(d){d.line=savedLine(d);if(!LINES[d.line])return;resume=d;S.from=d.from??0;for(const k of['line','dir','tod','wx','q'])if(Number.isInteger(d[k]))S[k]=d[k];mark('oLine',S.line);mark('oDir',S.dir);mark('oTod',S.tod);mark('oWx',S.wx);mark('oQ',S.q)}
/** the saved run is loaded: go straight back to the cab */
function carryOn(){const d=resume;resume=null;$('start').classList.add('hide');$('ui').classList.remove('hide');S.cam=d.cam;S.warp=d.warp;S.paused=false;sim.say('Carrying on where you were','good');if(d.paused)pause(true);else $('menu').classList.add('hide');
  const wake=()=>{if(!aud){try{aud=new Audio()}catch{}}if(!S.paused)aud?.A.resume();removeEventListener('pointerdown',wake,true);removeEventListener('keydown',wake,true)};addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true)}
$('cont').onclick=()=>{const d=stored();if(!d)return;d.paused=false;$('cont').classList.add('hide');setup(d);load().catch(fail)};
$('go').onclick=()=>{store(null);$('cont').classList.add('hide');$('menu').classList.add('hide');$('ui').classList.remove('hide');S.cam=0;S.paused=false;$('go').blur();if(!aud){try{aud=new Audio()}catch{}}aud?.A.resume();begin()};function begin(){S.cam=0;S.paused=false;sim.doors=1;sim.doorsWant=1;sim.say(matchMedia('(pointer:coarse)').matches?'Close the doors, then add power':'Close the doors (D), then add power (W)')}
// ---------- loop
let last=0,acc=0,slow=0,frames=0;
// ---------- warm-up: build shaders and upload behind the menu, or the first driving frame freezes
let warming=false,warmed=false,warmN=0;const warmQ=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
// stand-ins, shown only in the hidden views, for what appears near the train later (signal heads, speed boards), so their shaders exist
const spare=new THREE.Group();let prepareDoorColours;{const p=new THREE.PlaneGeometry(1,1),skin=new THREE.MeshLambertMaterial({map:glow,emissive:0x333333}),add=o=>(o.frustumCulled=false,spare.add(o),o);for(const m of[vcMat,off,lampM.G,skin])add(new THREE.Mesh(p,m));add(new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));
// Keep the ground program alive when a jump unloads the last terrain tile.
 const ground=groundMat(glow);ground.colorWrite=ground.depthWrite=false;
 add(new THREE.Mesh(p,ground)).receiveShadow=true;
// three shares one shadow material and picks its shader by what was drawn last, so ask for each textured caster in turn: instanced, plain, instanced with colours
 for(const k of[1,0,2,0]){const o=add(k?new THREE.InstancedMesh(p,skin,1):new THREE.Mesh(p,skin));o.castShadow=true;if(k===2)o.setColorAt(0,new THREE.Color())}warmShed(add);warmCanopy(add);prepareDoorColours=warmDoors(add,skin);for(const m of [fenceMat,bridgeMat,switchTieMat])add(new THREE.Mesh(p,m));spare.visible=false;scene.add(spare)}
/** one hidden frame from camera k at the start position; the loop draws the menu over it in the same task, so it is never seen */
function warmView(k){const c=S.cam;S.cam=k;warming=true;frames=0;spare.visible=sun.shadow.needsUpdate=true;try{frame(0)}finally{spare.visible=warming=false;S.cam=c;frames=0}sun.shadow.needsUpdate=true}
/** resolves true when ready, false if a newer warm-up or another line has taken over */
async function warmUp(){const n=++warmN,id=loadId,stale=()=>n!==warmN||id!==loadId;
  prepareDoorColours(me.cars);
  ren.compile(scene,cam);   // the whole scene, hidden objects and far detail levels too; the driver builds in the background
  const step=f=>new Promise((done,fail)=>warmQ.push(()=>{try{if(!stale())f();done()}catch(e){fail(e)}})),tex=new Set();scene.traverse(o=>{if(o.material)for(const m of[].concat(o.material))if(m.map)tex.add(m.map)});
  for(const t=[...tex];t.length&&!stale();)await step(()=>t.splice(0,6).forEach(x=>ren.initTexture(x)));   // a few a frame, so the menu keeps moving
  for(let i=0;i<300&&!stale()&&!ren.info.programs.every(p=>p.isReady());i++)await sleep(16);
  for(const k of[1,2,0])if(!stale())await step(()=>warmView(k));   // vertex buffers and first use, one view a frame
  return!stale()}
const place={path:null,route:null,cam:cam.position,mode:0,lead:'loco',shed:false,rain:false,ring:0,doors:0,others:[{on:true,path:null,s:0,v:0,len:230,go:true},{on:false,path:null,s:0,v:0,len:0,go:false}]};
function gates(dt){const ring=crossings(W,[{on:true,path:sim.path,s:sim.tr.s,v:sim.tr.v,len:sim.len},{on:!other.way.none,path:paths[1-S.dir],s:other.s,v:other.v,len:230},{on:!sim.lead.off,path:sim.path,s:sim.lead.s,v:sim.lead.v,len:sim.len},...beside?.runs??[]],dt,performance.now()/1000,cam.position);place.ring=ring}
const drv=new THREE.Vector3(),fwd=new THREE.Vector3();
function traffic(dt){const p=paths[1-S.dir];sim.path.at(sim.tr.s,drv);if(!S.paused)other.way.step(other,dt,s=>other.lim(s)*MPH,s=>p.at(s).distanceTo(drv));
  const op=p.at(other.s);other.c.show(!other.way.none&&op.distanceTo(cam.position)<3500);other.c.place(p,Math.min(other.s,p.len-1));const L=sim.lead;lead.show(!L.off&&L.s<sim.path.len-30);if(!L.off)lead.place(sim.path,L.s+L.v*acc);
  if(kind==='go')moveDoors(lead,R,sim.stops[L.stop-1],L.off||L.v>.05?0:clamp(Math.min(45-L.wait,L.wait)/2.6,0,1));
  if(beside){beside.most=1+S.q;beside.step(dt,drv,sim.path.dir(sim.tr.s,fwd),sim.tr.v);beside.draw(cam.position)}}
export function frame(dt){if(!S.paused){let n=S.warp;acc+=dt*n;while(acc>1/60){sim.step(1/60);acc-=1/60}}
  // Drive visual suspension load from the same smooth lean as the car bodies.
  // Physics, warnings and audio keep the raw risk from the safety model.
  let peakLean=0;
  const lean=s=>{const a=bodyLean(sim,s);peakLean=Math.max(peakLean,Math.abs(a));return a};
  const pose=drawS()+menuOffset();if(windEnabled)updateWind(sim.t,S.q,S.wx,sim.tr.v,sim.path.at(pose));
  me.place(sim.path,pose,sim.tr.v/12,sim.derail?null:lean);if(kind==='go')moveDoors(me,R,sim.stops[sim.departed?sim.stopI:0],showing()||sim.derail?0:sim.doors);if(sim.derail)me.wreck(sim.derail,sim.tr.s);dust.update(S.paused&&!sim.derail?0:dt,sim.derail?me.cars.slice(sim.derail.car,sim.derail.car+4):[],sim.tr.v,1-TOD[S.tod].n*.75,ren.domElement.height);traffic(dt*(S.paused?0:S.warp));gates(dt*(S.paused?0:S.warp));camera(dt,peakLean/(LEAN_PER_ACCEL*sim.k.roll));if(lots){lots.hidden=!S.q;lots.update(cam)}if(street){street.hidden=!S.q;street.update(cam)}if(yards){yards.hidden=!S.q;yards.update(cam)}if(stabled)stabled.update(cam);if(pylons){pylons.hidden=!S.q;pylons.update(cam)}if(road){road.hidden=!S.q;road.update(dt*(S.paused?0:S.warp),cam)}if(warming){W.placeTies(cam.position);W.tieAt.set(1e9,0,0)/* a warm-up view must not load or drop tiles */}else W.update(cam.position,QS[S.q].R,S.warp>1||S.paused?14:6);// Fill scenery faster at rest. Keep the driving budget at one tile per 15 frames.
  const detailFrame=frames++%15;if(detailFrame===0){lineside();union.update(cam)}
  if(detailFrame===0||S.paused&&!warming&&detailFrame%3===0)corridor.update(cam);
  else corridor.focus(cam.position);
  switches?.update(cam);lamps(performance.now()/1000);
  const tun=R.routes[S.dir].tunnels.some(([a,b])=>sim.tr.s>a+4&&sim.tr.s<b+4)&&S.cam!==1;dark+=((tun?1:0)-dark)*Math.min(1,dt*5);const t=TOD[S.tod];goLight(sun,hemi,t,WX[S.wx],S,dark);if(S.wx){const f=sim.path.dir(sim.tr.s,v1).multiplyScalar(S.cam===0?sim.tr.v:0),shedded=union.covers(cam.position);rainfall.update(S.wx,cam,S.paused?0:dt*Math.min(S.warp,2),f,S.cam===0,dark>.4||shedded,1-t.n*.72,ren.domElement.height)}else rainfall.update(0,cam,0,v1.set(0,0,0),0,true,1,900);// Night beam retains ~10% at 300 m relative to 20 m. Keep daytime tunnel lighting.
  updateWetSignal(sigs,sim,cam,U,tun||(S.wx&&union.covers(cam.position)))
  const nightBeam=S.tod===2
  spot.distance=nightBeam?360:420
  spot.decay=nightBeam?.3:1
  spot.intensity=nightBeam?6:Math.max(t.n*700,dark*450);
  const c=S.cam===1||S.cam===2?sim.path.at(sim.tr.s-30,v1):sim.path.at(sim.tr.s+60,v1),sn=8;v2.set(Math.round(c.x/sn)*sn,Math.round(c.y/sn)*sn,Math.round(c.z/sn)*sn);sun.target.position.copy(v2);sun.position.copy(v2).addScaledVector(todSun,450);
  sim.path.at(sim.tr.s+.5,spot.position);spot.position.y+=2;sim.path.at(sim.tr.s+60,spot.target.position);
  const sheltered=!!S.wx&&(dark>.4||union.covers(spot.position));
  if(!S.cam&&S.q===2&&S.wx===1&&t.n>0&&!sheltered)updateRainLights(root,cam,sigs,other,U);
  if(S.cam===0)cab.precipitation(S.q,S.wx,S.paused?0:Math.min(dt,.1),t.n,sheltered,sim.tr.v);
  sky.position.copy(cam.position);if(S.cam===0)cab.screen(sim.tr.v/MPH,sim.limit,sim.tr.notch,sim.doors,sim.doorsWant,sim.tr.emg);
  cab.handle.rotation.x=-sim.tr.notch*.07;
  trainLights(root,cam,S.q,me);
  sun.shadow.autoUpdate=false;trainShade.prepare(cam,todSun,sun,frames,S.q===2&&!S.cam&&!warming&&!sim.derail,me,beside);stepWet(dt,U.wet.value);setSky(S.q,1,U.sky.value,sky.material.uniforms.a.value,cam.position,W?.towers,S.tod===0&&S.wx===0);ren.render(scene,cam);trainShade.restore();if(aud&&!S.paused){{const o=place.others,a=o[0],b=o[1],L=sim.lead;place.path=sim.path;place.route=R.routes[S.dir];place.mode=S.cam;place.lead=(R.line.lead||['cab','loco'])[S.dir];place.shed=!!union?.covers(cam.position);place.rain=S.wx===1;place.doors=sim.doorsWant;a.on=!other.way.none;a.path=paths[1-S.dir];a.s=other.s;a.v=other.v;b.on=!L.off&&L.s<sim.path.len-30;b.path=sim.path;b.s=L.s;b.v=L.v;b.len=sim.len;b.go=kind==='go';o.length=2;if(beside)o.push(...beside.runs)}aud.update(sim.tr,S.cam===0,dark>.5,dt,sim.risk,sigs,place);if(sim.derail)aud.grind(sim.tr.v)}if((hudT+=dt)>.08){hudT=0;if(!$('ui').classList.contains('hide'))hud()}if(sim.done&&!S.paused&&sim.endT>4)results()}
let beat=0;function loop(t){requestAnimationFrame(loop);beat=performance.now();const dt=Math.min(.1,(t-last)/1000);last=t;if(!ready||window.__hold)return;if(dt>0){fps+=(1/dt-fps)*.04}
  if(!S.paused&&document.visibilityState==='visible'){adapt(dt);slow=fps<32?slow+dt:0;if(slow>8&&S.q>0&&!Q.has('q')){S.q--;slow=0;setQ();sim.say('Graphics lowered to keep it smooth')}}warmQ.shift()?.();frame(dt)}
// a hidden tab gets no animation frames: keep loading and warming up from a timer there, so the game is ready when the tab is opened
setInterval(()=>{if(ready&&!window.__hold&&S.paused&&(!warmed||warmQ.length)&&performance.now()-beat>600){warmQ.shift()?.();frame(0)}},120);
/** which end leads depends on direction: GO locomotives sit at the east end */
function lead_(){const w=R.line.lead||['cab','loco'],face=(c,t)=>{if(c.cars[0].userData.type!==t)c.reverse()};if(kind==='go'){face(me,w[S.dir]);face(lead,w[S.dir])}face(other.c,w[1-S.dir]);{const l=R.line,t=d=>bound(l.id,l.name,d,kind);me.sign(t(S.dir));lead.sign(t(S.dir));other.c.sign(kind==='go'?t(1-S.dir):bound('kit','Kitchener',1-S.dir,'go'))}
  const L=me.cars[0];if(cab.G.parent!==L){cab.G.removeFromParent();L.add(cab.G)}cab.G.position.set(...(L.userData.cab||[0,0,0]));me.look=kind==='go'?46:22}
let loadId=0,wait=0;
// A surface route may have finished loading while its panel was hidden.
new ResizeObserver(()=>{
  const list=$('calling'),b=list.querySelector('[aria-pressed=true]')
  if(b&&list.clientHeight)list.scrollTop=b.offsetTop-(list.clientHeight-b.offsetHeight)/2
}).observe($('calling'));
/** load one line, replacing whatever was there */
async function load(){const id=++loadId,base=`data/${LINES[S.line][2]??LINES[S.line][0]}/`,go=$('go');ready=warmed=false;go.disabled=true;go.textContent='Loading…';clearInterval(wait);
  const full=isPreview(S.line),code=LINES[S.line][0];
  const lines=$('surfaceSelect');lines.replaceChildren();
  LINES.forEach(([id,name],i)=>{if(isPreview(i)===full)lines.add(new Option(name,i,false,i===S.line))});
  lines.onchange=()=>$('oLine').children[lines.value].click();
  
  $('title').textContent=LINES[S.line][1];$('stats').textContent='Loading stops…';$('calling').replaceChildren();for(const b of $('oDir').children)b.disabled=true;
  $('routeInfo').textContent=full?'Preview · Two running tracks throughout. Track counts, scenery, speeds and schedules are approximate.':code==='rhi'?'Union to Bloomington · Mapped tracks and scenery.':['lwh','lni'].includes(code)?'Lakeshore West · Regular weekday service.':'Mapped tracks and scenery.';
  $('fullLines').setAttribute('aria-pressed',full);$('cityLines').setAttribute('aria-pressed',!full);
  [...$('oLine').children].forEach((b,i)=>b.classList.toggle('hide',(isPreview(i))!==full));
  const network=full?await import('./network.js'):null;
  const [r,p]=full?network.preview(code):[await(await fetch(base+'route.json')).json(),await Promise.all([0,1].map(async i=>new Path(new Float32Array(await(await fetch(`${base}route${i}.json`)).json()))))];if(id!==loadId)return;
  if(root){cab?.G.removeFromParent();scene.remove(root);root.traverse(o=>{if(o.geometry&&!o.geometry.shared)o.geometry.dispose();if(o.own){o.material.map?.dispose();o.material.dispose()}if(o.userData.previewFloor)o.material.dispose();if(o.isInstancedMesh)o.dispose()})}
  R=r;paths=p;kind=R.line.train;root=new THREE.Group();scene.add(root);sigs=[];signs=[];const q=QS[S.q];
  W=new (full?network.PreviewWorld:World)(root,R,{tex:q.tex,ties:q.ties,R:q.R},full?base:`data/${R.line.map??code}/`);cab??=cabInterior();me=kind==='go'?goTrain(root,10):upTrain(root);lead=kind==='go'?goTrain(root,10):upTrain(root);const lim=[0,1].map(i=>s=>{let m=15;for(const[a,b]of R.routes[i].limits)if(a<=s)m=b;return m});ways=[];other={c:goTrain(root,8),s:0,v:0,lim:s=>lim[1-S.dir](s)};
  buildStations(root,R);LM=landmarks(root,R);union=new Union(root,R,W);corridor=new Corridor(root,R,W,paths,cam);switches=null;beside=null;road=null;lots=null;street=null;yards=null;pylons=null;stabled=null;const late=[];/* parts still on their way: warm-up waits for them */if(!full)late.push(fetch(base+'beside.json').then(r=>r.ok?r.json():null).then(d=>{if(d&&id===loadId){beside=new Beside(d,{up:()=>upTrain(root),go:()=>goTrain(root,8)},1+S.q);beside.prime();beside.reset()}}).catch(()=>{}));if(!full&&R.line.map)late.push(fetch(`data/${R.line.map}/power.json`).then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId){corridor.setPower(l);if(S.q>0)pylons=new Pylons(root,l)}}).catch(()=>{}));if(!full&&S.q>0&&R.line.map)late.push(fetch(`data/${R.line.map}/lots.json`).then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId){lots=new Parked(root,l.rows,carShape(),PAINT,cam);W.setLots(l.paint)}}).catch(()=>{}),Promise.all(['lamps','lot_lamps'].map(f=>fetch(`data/${R.line.map}/${f}.json`).then(r=>r.ok?r.json():null))).then(([l,p])=>{if(l&&id===loadId){street=new StreetLamps(root,l,W);if(p)street.add(p)}}).catch(()=>{}),fetch(`data/${R.line.map}/yards.json`).then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId)yards=new Yards(root,l)}).catch(()=>{}),fetch(`data/${R.line.map}/stabled.json`).then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId)stabled=new Stabled(root,l)}).catch(()=>{}),fetch(`data/${R.line.map}/cars.json`).then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId)road=new RoadCars(root,l,W)}).catch(()=>{}));if(!full)late.push(fetch(base+'switches.json').then(r=>r.ok?r.json():null).then(l=>{if(l&&id===loadId)switches=new Switches(root,l,W)}).catch(()=>{}));[...$('oDir').children].forEach((b,i)=>b.textContent=R.routes[i].name);$('title').textContent=['lsw','lwh','lni'].includes(code)?LINES[S.line][1]:R.line.name;const routes=R.routes.map(r=>r.stops.map(([name,s,t])=>({name,s,t})));
  if(resume&&(!Number.isInteger(S.from)||S.from<0||S.from>=routes[S.dir].length-1))S.from=0;
  const choice=stationPicker({code,routes,list:$('calling'),directions:$('oDir'),stats:$('stats'),action:go,initial:resume?{dir:S.dir,from:S.from}:null,
    change:({dir,from})=>{S.dir=dir;S.from=from;start()}});
  S.dir=choice.dir;S.from=choice.from;
  $('trip').style.setProperty('--route',$('oLine').children[S.line].style.getPropertyValue('--badge'));
  document.documentElement.style.setProperty('--olive',kind==='go'?'#6fae3f':'#b3b23c');start();S.cam=1;if(resume)unpack(resume,sim,other);if(!full)late.push(import('./approach.js').then(m=>{if(id===loadId)window.__ap=m.approach(root,R,W,paths,cam,()=>sim)}));setTod();setQ();await Promise.all([W.far(),W.skyline()]);if(id!==loadId)return;ren.compile(scene,cam);/* start early: the background build overlaps the tiles loading */ready=true;
  window.__g={S,get sim(){return sim},W,corridor,get switches(){return switches},QS,get sceneryPending(){return corridor.pending(cam)},ren,scene,cam,frame,skip,start,setTod,setQ,paths,R,orbit,map,mapView,get fps(){return fps},get scale(){return scale},get road(){return road},get lots(){return lots},get street(){return street},get yards(){return yards},get pylons(){return pylons},get stabled(){return stabled},lineside,get sigs(){return sigs},other,me,root,load};
  const open=()=>{warmed=true;go.disabled=false;choice.update();if(resume)carryOn();else offer()};
  wait=setInterval(()=>{if(W.pending===0&&W.stat.built>4){clearInterval(wait);Promise.race([Promise.allSettled(late),sleep(2000)]).then(warmUp).then(ok=>{if(ok)open()},e=>{console.error(e);if(id===loadId)open()})}else if(W.fails>5){clearInterval(wait);go.textContent='Track data failed to load. Reload the page.'}},150)}
const fail=e=>{console.error(e);$('go').textContent='The game failed to load. Reload the page.'};
$('oLine').innerHTML=LINES.map(l=>`<button>${l[1]}</button>`).join('');[...$('oLine').children].forEach((b,i,a)=>{b.setAttribute('aria-pressed',i===S.line);b.onclick=()=>{if(S.line===i)return;resume=null;S.line=i;a.forEach((c,j)=>c.setAttribute('aria-pressed',i===j));load().catch(fail)}});
badges($('oLine'),LINES);
import {badges} from './departures.js';
import {stationPicker} from './startPick.js';
// Both branches share a preview. Preserve the chosen terminal on a round trip.
let lastWest='lni';
const paired={lsw:'ha',ha:'lsw',lse:'le',sto:'st',kit:'ki',mil:'mi',bar:'br',lw:'lni',lwh:'lw',lni:'lw',le:'lse',st:'sto',ki:'kit',mi:'mil',br:'bar',rhi:'rh',rh:'rhi'};
function switchArea(fallback){
  const code=LINES[S.line][0];
  if(code==='lwh'||code==='lni')lastWest=code;
  const i=LINES.findIndex(([id])=>id===(code==='lw'?lastWest:paired[code]));
  $('oLine').children[i<0?fallback:i].click();
}
$('cityLines').onclick=()=>{if(isPreview(S.line))switchArea(0)};
$('fullLines').onclick=()=>{if(!isPreview(S.line))switchArea(firstPreview)};
boot(d=>{if(d)setup(d);load().then(()=>requestAnimationFrame(loop)).catch(fail)});

$('atlasOpen').onclick=async()=>{
  const {openAtlas}=await import('./atlas.js');
  const id=LINES[S.line][0],detailed=!isPreview(S.line);
  openAtlas(id==='lwh'?id:detailed?paired[id]||id:id,key=>{
    const target=detailed&&['ha','mi','ki','le','st','br','rh','lw'].includes(key)?paired[key]:key;
    const i=LINES.findIndex(l=>l[0]===target);
    if(i>=0)$('oLine').children[i].click();
  });
};

