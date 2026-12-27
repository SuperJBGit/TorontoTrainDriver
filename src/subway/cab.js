import {glass} from '../rainglass.js'
import {amb,cabLight,facing,inside,sun} from './light.js'
import * as T from 'three'
import {MB} from '../util.js'
// A simplified driving desk, dimensioned around the simulation eye point.
// The screen, lamp and handle follow actual controls instead of static decals.
export function desk(scene,camera,signal,data){
 const older=data?.train==='T1'
 const group=new T.Group()
 camera.add(group);scene.add(camera)
 const m=new MB(),tone=n=>new T.Color(n).toArray()
 const black=tone(0x101419),rim=tone(older?0x606c6b:0x353b42),steel=tone(0x747a7a),pad=tone(0x232a30)
 const box=(...p)=>m.box(...p)
 function strut(x1,y1,x2,y2,z,d,col){
  const l=Math.hypot(x2-x1,y2-y1),a=-(y2-y1)/l*d*.5,b=(x2-x1)/l*d*.5
  m.quad([x1+a,y1+b,z],[x1-a,y1-b,z],[x2-a,y2-b,z],[x2+a,y2+b,z],col)
 }
 const arms=[]
 // Columns, rubber gaskets, sun shade and the wiper arms.
 for(const sign of [-1,1]){
  box(sign*1.035,0,-.98,.164,1.71,.198,rim)
  box(sign*.943,0,-.922,.034,1.56,.065,black)
  box(sign*.997,0,-.87,.04,1.53,.022,steel)
  arms.push([sign,m.p.length/3])
  strut(sign*.93,-.42,sign*.715,-.205,-1.013,.018,black)
  strut(sign*.85,-.42,sign*.704,-.218,-1.014,.012,black)
  strut(sign*.88,-.282,sign*.528,-.17,-1.01,.017,black)
  for(let j=0;j<7;j++)box(sign*.974,j*.14-.37,-.85,.014,.013,.019,rim)
 }
 box(0,.684,-1.0,2.45,.3,.248,rim)
 box(0,.513,-.985,2.19,.049,.12,black)
 box(0,.566,-.827,1.758,.039,.045,steel)
 box(0,.568,-.78,1.71,.028,.05,pad)
 box(0,-.587,-.944,2.8,.298,.396,rim)
 box(0,-.444,-.966,2.7,.06,.31,black)
 box(0,-.526,-.778,2.54,.21,.071,pad)
 for(const sign of [-1,1]){
  box(sign*.57,-.454,-.896,.38,.087,.107,black)
  for(let i=0;i<11;i++)box(sign*(.429+i*.028),-.434,-.836,.013,.053,.014,rim)
  for(let j=0;j<4;j++){
   box(sign*(.351+j*.062),-.508,-.821,.052,.073,.076,black)
   box(sign*(.351+j*.062),-.504,-.773,.035,.038,.026,j===0?tone(0xbe2921):steel)
  }
 }
 if(older){
  box(-.55,0,-.94,.088,1.37,.114,steel)
  box(-.55,0,-.869,.052,1.36,.025,rim)
  box(0,.45,-.944,2.18,.067,.095,rim)
 }
 // The desk top slopes from the windscreen down towards the driver. Simplified, not copied from a photo: u across,
 // w down the slope in metres, h above it. Unlit, so the daylight fading towards the driver is in the colours.
 const at=(u,w,h)=>[u,-.421-w*.66+h*.751,-.741+w*.751+h*.66]
 const shade=(c,k)=>c.map(v=>v*k),day=w=>1.12-Math.min(1,Math.max(0,w)/.2)*.5
 const face=(q,c,ks)=>{m.quad(...q,c);ks.forEach((k,i)=>{for(let j=0;j<3;j++)m.c[m.c.length-12+i*3+j]=c[j]*k})}
 const plate=(u0,u1,w0,w1,h,c)=>{
  const a=day(w0),b=day(w1)
  face([at(u0,w1,h),at(u1,w1,h),at(u1,w0,h),at(u0,w0,h)],c,[b,b,a,a])
  if(h<.002)return
  face([at(u0,w1,0),at(u1,w1,0),at(u1,w1,h),at(u0,w1,h)],shade(c,.55),[b,b,b,b])
  for(const u of [u0,u1])face([at(u,w1,0),at(u,w0,0),at(u,w0,h),at(u,w1,h)],shade(c,.72),[b,a,a,b])
 }
 const knob=(u,w,r,h,c)=>{
  const ring=(i,k)=>at(u+r*Math.cos(i*Math.PI/6),w+r*Math.sin(i*Math.PI/6),k),k=day(w)
  for(let i=0;i<12;i++){
   face([ring(i,0),ring(i+1,0),ring(i+1,h),ring(i,h)],shade(c,.6),[k,k,k,k])
   face([at(u,w,h),ring(i,h),ring(i+1,h),at(u,w,h)],c,[k,k,k,k])
  }
 }
 const top=tone(older?0x59635f:0x495158),plateCol=tone(older?0x414a48:0x333a41),dim=tone(0x171b1f)
 plate(-1.3,1.3,0,.34,0,top)
 plate(-1.3,1.3,0,.007,.007,steel)                                        // the edge under the windscreen
 for(const u of [-.545,.545])plate(u-.0015,u+.0015,.007,.34,.0012,dim)    // seams between the three parts
 for(const sign of [-1,1]){
  const lo=sign<0?-.8:.575,X=u=>lo+u
  plate(lo,lo+.225,.02,.128,.004,plateCol)
  for(const [u,w] of [[.007,.027],[.218,.027],[.007,.121],[.218,.121]])knob(X(u),w,.0028,.006,steel)
 }
 // Left: the radio's handset on its rest, and two switches.
 plate(-.79,-.655,.034,.066,.016,black)
 plate(-.79,-.757,.03,.071,.026,dim);plate(-.688,-.655,.03,.071,.026,dim)
 for(let i=0;i<4;i++)plate(-.785+i*.02,-.773+i*.02,.085,.098,.006,i===1?tone(0xb98a2a):steel)
 for(const u of [-.63,-.598]){knob(u,.05,.011,.006,dim);plate(u-.003,u+.003,.038,.056,.017,steel)}
 // Right: a pair of door buttons for each side, a key switch and a row of lamps.
 for(const [u,c] of [[.602,0x2f7d4a],[.634,0xa8322a],[.69,0x2f7d4a],[.722,0xa8322a]]){knob(u,.05,.0135,.005,dim);knob(u,.05,.0098,.012,tone(c))}
 knob(.77,.05,.012,.009,steel);plate(.7685,.7715,.041,.059,.017,dim)
 for(let i=0;i<6;i++)plate(.592+i*.031,.612+i*.031,.088,.1,.0065,tone(i===4?0xb98a2a:0x59666c))
 // The slot the handle moves in.
 plate(.292,.332,.01,.2,.0012,dim)
 const mat=cabLight(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 mat.color=amb
 const turn=new T.Matrix4()
 const shell=new T.Mesh(facing(m.geo()),mat);shell.renderOrder=-1;shell.onBeforeRender=()=>{if(sun.on.value)inside.value.copy(sun.to.value).transformDirection(turn.copy(shell.matrixWorld).invert())}
 // Rotate the original three struts per side in their existing mesh.
 if((data?.out||data?.kit)&&data.sky?.wx){
  const pane=glass(group,-1.021,true),q=scene.userData.quality
  const xyz=shell.geometry.attributes.position,rest=xyz.array.slice()
  let phase=0,prev=0
  scene.userData.precipitation=(wx,dt,night,covered)=>{
   if(!group.visible)return
   if(q&&!covered)phase=(phase+dt*(wx===1?4.6:2.8))%(Math.PI*2)
   else if(phase)phase=phase+dt*3>Math.PI*2?0:phase+dt*3
   const angle=.45*(1-Math.cos(phase))
   if(prev!==angle){
    const c=Math.cos(angle),s=Math.sin(angle)
    for(const [sign,k]of arms)for(let i=k;i<k+12;i++){
     const x=.93-sign*rest[3*i],y=rest[3*i+1]+.42
     xyz.setXY(i,sign*(.93-x*c+y*s),-.42+x*s+y*c)
    }
    xyz.needsUpdate=true;prev=angle
   }
   pane.tick(q,wx,dt,angle,night,.925,covered)
  }
  signal.addEventListener('abort',()=>{delete scene.userData.precipitation},{once:true})
 }
 group.add(shell)   // drawn first: what it hides is then never worked out
 // The screen's housing, and the T1's switches beside it, go with the screen: alone they only hide the track.
 const casing=new MB()
 casing.box(-.175,-.351,-.891,.39,.168,.085,black)
 casing.box(-.175,-.26,-.89,.405,.017,.106,rim)
 if(older)for(let i=0;i<6;i++){
  casing.box(.12+.041*i,-.363,-.88,.036,.088,.061,black)
  casing.box(.12+.041*i,-.352,-.844,.029,.032,.013,tone(i===1?0x973923:0xa6a194))
 }
 const housing=new T.Mesh(facing(casing.geo()),mat);group.add(housing)
 const lever=new T.Group(),stick=new MB()
 stick.box(0,.103,0,.022,.184,.023,steel)
 stick.box(0,.199,0,.115,.05,.047,black)
 stick.box(0,.227,0,.093,.01,.035,tone(0xa84c1f))
 lever.add(new T.Mesh(stick.geo(),mat));lever.position.set(.312,-.578,-.652);group.add(lever)
 const c=document.createElement('canvas');c.width=512;c.height=160
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(.355,.125),new T.MeshBasicMaterial({map}))
 panel.position.set(-.175,-.35,-.843);group.add(panel)
 let last=''
 signal.addEventListener('abort',()=>{group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});map.dispose()},{once:true})
 const compact=matchMedia('(min-width:1000px) and (min-height:501px) and (max-height:669px) and (pointer:fine)')
 return (visible,t,opening,look)=>{
  group.visible=visible
  if(!visible)return
  group.scale.x=Math.min(1,camera.aspect/1.76)
  group.rotation.y=-look
  group.position.y=innerHeight<630?.077:.022
  // clear of the driving panel at the foot of the window
  // (195 px of it; 145 in the compact form that ride.html has for a laptop's low window)
  const foot=compact.matches?145:195
  group.position.y=Math.max(group.position.y,Math.min(.19, .35-(.5-foot/innerHeight)*1.05))
  // below this the buttons would cover it
  panel.visible=housing.visible=innerHeight>=520&&innerWidth>=680
  lever.rotation.x=-t.notch*.078
  const v=Math.round(t.v*3.6),pressure=Math.round(t.br*100/1.463),text=t.emg?'EMERGENCY':opening>.01?'DOORS OPEN':t.notch<0?'BRAKING':t.notch>0?'TRACTION':'COAST'
  const signature=v+text+(older?pressure:'')
  if(last===signature)return
  last=signature
  ctx.fillStyle='#0e1b22';ctx.fillRect(0,0,512,160)
  if(older){
   ctx.textAlign='center'
   for(const [x,label,reading] of [[90,'km/h',v],[252,'BRAKE',Math.max(0,Math.min(100,pressure))]]){
    ctx.beginPath();ctx.arc(x,80,72,0,Math.PI*2);ctx.fillStyle='#e7dfcd';ctx.fill()
    for(let i=0;i<=10;i++){
     const a=(.76+1.48*i/10)*Math.PI
     ctx.fillStyle='#15181a';ctx.font='bold 15px Arial'
     ctx.fillText(String(i*10),x+52*Math.cos(a),84+52*Math.sin(a))
    }
    const a=(.76+1.48*reading/100)*Math.PI
    ctx.strokeStyle='#b03727';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,80)
    ctx.lineTo(x+59*Math.cos(a),80+59*Math.sin(a));ctx.stroke()
    ctx.fillText(label,x,118)
   }
   ctx.fillStyle=opening>.01?'#ffd378':t.emg?'#ff6c68':'#80edc1'
   ctx.font='bold 22px Arial';ctx.fillText(text,420,86,166)
   map.needsUpdate=true
   return
  }
  ctx.font='bold 72px monospace';ctx.fillStyle='#e3f4ff';ctx.fillText(String(v),20,77)
  ctx.font='25px sans-serif';ctx.fillText('km/h',127,74)
  ctx.fillStyle=t.emg?'#ff6c68':opening>.01?'#ffd378':'#80edc1';ctx.fillText(text,258,60)
  for(let i=0;i<44;i++){ctx.fillStyle=i<v/2?'#7cded6':'#33474e';ctx.fillRect(18+11*i,107,8,22)}
  map.needsUpdate=true
 }
}
