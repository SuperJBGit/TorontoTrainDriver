import{grain}from'./materials.js';
import{yorkRoad}from'./york_road.js';
// The headhouse on Front Street: Beaux-Arts limestone block, 22-column Tuscan colonnade, Great Hall, wings
import * as THREE from 'three';import{MB,canvasTex,rnd}from'./util.js';import{mat,block,mesh,P}from'./union_common.js';
const Y=4.6; // Front Street level
const ST=[.55,.49,.37],ST2=[.63,.57,.45],ST3=[.44,.39,.29],DK=[.10,.085,.065],GL=[.055,.085,.115],FR=[.15,.15,.12],CU=[.14,.25,.21],RF=[.21,.21,.20],PV=[.27,.26,.24];
const stoneMat=mat('stone',.10),colMat=mat('col',.42);
const litMat=new THREE.MeshLambertMaterial({color:0x10161c,emissive:0xffc978,emissiveIntensity:0});
export function headhouse(g){
  const m=new MB(),lit=new MB(),R=rnd(41);
  /** a wall face: origin (u,v), outward normal (nu,nv). a runs left to right as seen from outside, d is out of the wall */
  const face=(u,v,nu,nv)=>{const ru=-nv,rv=nu,at=(a,y,d=0)=>P(u+ru*a+nu*d,y,v+rv*a+nv*d);
    const q=(a0,a1,y0,y1,d,c,M=m)=>M.quad(at(a0,y0,d),at(a1,y0,d),at(a1,y1,d),at(a0,y1,d),c);
    /** a projecting course or frame: front, top, underside and ends */
    const ledge=(a0,a1,y0,y1,d,c)=>{q(a0,a1,y0,y1,d,c);m.quad(at(a0,y1,d),at(a1,y1,d),at(a1,y1,0),at(a0,y1,0),c);m.quad(at(a0,y0,0),at(a1,y0,0),at(a1,y0,d),at(a0,y0,d),c);m.quad(at(a0,y0,0),at(a0,y0,d),at(a0,y1,d),at(a0,y1,0),c);m.quad(at(a1,y0,d),at(a1,y0,0),at(a1,y1,0),at(a1,y1,d),c)};
    const win=(a,w,y0,y1,trim)=>{const M=R()<.36?lit:m;q(a-w/2,a+w/2,y0,y1,.04,GL,M);q(a-.05,a+.05,y0,y1,.07,FR);q(a-w/2,a+w/2,y0+(y1-y0)*.62,y0+(y1-y0)*.62+.09,.07,FR);if(trim){ledge(a-w/2-.22,a+w/2+.22,y0-.25,y0,.22,ST2);ledge(a-w/2-.18,a+w/2+.18,y1,y1+.3,.14,ST2)}};
    /** round-headed opening: glass, stone voussoirs and mullions */
    const arch=(a,w,y0,ys,glass,M,bars=true)=>{const r=w/2,n=10,p=i=>[a-r*Math.cos(Math.PI*i/n),ys+r*Math.sin(Math.PI*i/n)],o=i=>[a-(r+.55)*Math.cos(Math.PI*i/n),ys+(r+.55)*Math.sin(Math.PI*i/n)];
      q(a-r,a+r,y0,ys,.05,glass,M);for(let i=0;i<n;i++){const A=p(i),B=p(i+1);M.quad(at(B[0],B[1],.05),at(A[0],A[1],.05),at(a,ys,.05),at(a,ys,.05),glass);
        m.quad(at(A[0],A[1],.14),at(B[0],B[1],.14),at(...o(i+1),.14),at(...o(i),.14),i===4||i===5?ST2:ST3);m.quad(at(A[0],A[1],.14),at(A[0],A[1],0),at(B[0],B[1],0),at(B[0],B[1],.14),ST3)}
      ledge(a-r-.55,a-r,y0,ys,.14,ST2);ledge(a+r,a+r+.55,y0,ys,.14,ST2);
      if(bars){const k=Math.max(2,Math.round(w/1.6));for(let i=1;i<k;i++){const x=a-r+w*i/k;q(x-.06,x+.06,y0,ys+Math.sqrt(Math.max(0,r*r-(x-a)**2))-.05,.09,FR)}for(let y=y0+2.4;y<ys+.1;y+=2.4)q(a-r,a+r,y,y+.11,.1,FR)}};
    return{at,q,ledge,win,arch}};

  // ---------- wings: rusticated base, three rows of windows per bay, dentil cornice, parapet
  const wingFace=(u,v,nu,nv,len,front)=>{const f=face(u,v,nu,nv),n=Math.max(1,Math.round(len/4.1)),b=len/n;
    f.q(0,len,1,Y+17.6,0,ST);
    f.ledge(0,len,Y,Y+1.1,.28,ST3);f.ledge(0,len,Y+5.7,Y+6.25,.35,ST2);
    f.ledge(0,len,Y+14.9,Y+15.25,.3,ST2);f.ledge(0,len,Y+16.9,Y+17.6,.85,ST2);
    for(let a=.35;a<len-.2;a+=.9)f.ledge(a,a+.42,Y+16.55,Y+16.9,.5,ST3);
    f.q(0,len,Y+17.6,Y+19.4,.05,ST);f.ledge(0,len,Y+19.4,Y+19.75,.25,ST2);
    for(let i=0;i<n;i++){const a=(i+.5)*b;f.win(a,1.9,Y+1.6,Y+4.9,front);f.win(a,1.7,Y+7.2,Y+10.1,front);f.win(a,1.7,Y+11.3,Y+13.9,front);if(front)f.win(a,1.5,Y+15.45,Y+16.45,false)}
    if(front)for(let i=0;i<=n;i++){const a=Math.min(len-.55,Math.max(.55,i*b));f.ledge(a-.5,a+.5,Y+6.25,Y+14.9,.18,ST)}};
  // west wing (u -62..14) and east wing (u 94..165), from the OSM footprint
  wingFace(10,100,0,1,58,true);wingFace(-48,100,-1,0,11);wingFace(-48,89,0,1,14,true);wingFace(-62,89,-1,0,40);wingFace(-62,49,0,-1,76);wingFace(10,89,1,0,11,true);wingFace(14,89,0,1,4,false);
  wingFace(152,97,0,1,55,true);wingFace(97,86,-1,0,11,true);wingFace(152,86,1,0,11);wingFace(165,86,0,1,13,true);wingFace(165,49,1,0,37);wingFace(94,49,0,-1,71);wingFace(97,86,0,1,3,false);
  // the parapet's inner face and the flat roofs behind it
  const roof=(u0,u1,v0,v1)=>{m.quad(P(u0,Y+17.7,v0),P(u1,Y+17.7,v0),P(u1,Y+17.7,v1),P(u0,Y+17.7,v1),RF);
    const e=(a,b)=>{m.quad(P(...[a[0],Y+17.7,a[1]]),P(b[0],Y+17.7,b[1]),P(b[0],Y+19.6,b[1]),P(a[0],Y+19.6,a[1]),ST3);m.quad(P(b[0],Y+17.7,b[1]),P(a[0],Y+17.7,a[1]),P(a[0],Y+19.6,a[1]),P(b[0],Y+19.6,b[1]),ST3)};return e};
  for(const[u0,u1,v0,v1]of[[-62,14,49,89],[94,165,49,86],[-48,10,89,100],[97,152,86,97]])roof(u0,u1,v0,v1);
  // roof plant and the raised centre of each end block
  for(const[u0,u1,v1]of[[-44,6,96],[101,148,93]]){block(m,u0,u1,Y+17.7,Y+21,62,v1-9,ST);block(m,u0-.4,u1+.4,Y+21,Y+21.4,61.6,v1-8.6,ST2,false)}

  // ---------- central colonnade: recessed wall with arched doors, 22 Tuscan columns, entablature, inscribed attic
  const back=face(94,82,0,1),L=80;
  back.q(0,L,1,Y+19,0,ST);
  for(let i=0;i<7;i++){const a=L/2+(i-3)*10.4,main=Math.abs(i-3)<2;
    if(main||i===0||i===6){back.arch(a,6.4,Y+.1,Y+7.6,GL,i%2?m:lit);
      for(const d of[-2,0,2]){back.q(a+d-.85,a+d+.85,Y,Y+3.3,.12,DK);back.q(a+d-.62,a+d+.62,Y+.25,Y+3,.14,GL,lit);back.q(a+d-.03,a+d+.03,Y,Y+3,.16,DK)}back.ledge(a-3.2,a+3.2,Y+3.3,Y+3.75,.4,ST2)}
    else{for(const d of[-1.9,1.9]){back.win(a+d,1.7,Y+1.2,Y+4.4,true);back.win(a+d,1.7,Y+6.6,Y+9.6,true)}}}
  back.ledge(0,L,Y+11.4,Y+12,.25,ST2);
  // porch floor, steps and soffit
  block(m,14,94,1,Y+.12,82,91.2,PV);block(m,15,93,Y,Y+.06,91.2,92.2,ST3);
  m.quad(P(14,Y+12,89.9),P(94,Y+12,89.9),P(94,Y+12,82),P(14,Y+12,82),ST3);
  for(let u=18;u<94;u+=3.714*2)block(m,u,u+.5,Y+11.65,Y+12,82,88,ST2,false);
  // end piers with shields
  for(const u0 of[14,91.8]){block(m,u0,u0+2.2,Y,Y+12,87.4,89.9,ST);const f=face(u0+2.2,89.9,0,1);f.ledge(.35,1.85,Y+7.4,Y+9.6,.16,ST2);f.ledge(0,2.2,Y,Y+1.1,.2,ST3)}
  const e=face(94,89.9,0,1); // entablature and attic, a = 0 at the east end
  block(m,14,94,Y+12,Y+19,87.4,89.6,ST,false);
  e.ledge(0,L,Y+12,Y+12.75,.06,ST2);e.ledge(0,L,Y+13.65,Y+14.3,.8,ST2);for(let a=.4;a<L-.3;a+=.95)e.ledge(a,a+.45,Y+13.25,Y+13.65,.45,ST3);
  e.ledge(0,L,Y+18.4,Y+19.1,.75,ST2);e.ledge(1,L-1,Y+19.1,Y+19.7,.25,ST);
  e.q(0,L,Y+14.3,Y+18.4,.02,ST);
  for(let i=0;i<9;i++)if(i!==4){const a=4+i*9;e.ledge(a-.55,a+.55,Y+12.85,Y+13.2,.2,ST2)}
  for(const a of[3.2,L-3.2]){e.ledge(a-1.3,a+1.3,Y+15,Y+17.7,.2,ST2);e.q(a-.75,a+.75,Y+15.5,Y+17.2,.24,ST3)}
  roof(14,94,75,87.4);
  // the columns
  {const parts=[],c=new MB(),N=14,ring=(y0,y1,r0,r1,col)=>{for(let i=0;i<N;i++){const a=i/N*6.2832,b=(i+1)/N*6.2832,p=(t,r,y)=>[Math.cos(t)*r,y,-Math.sin(t)*r],v=[[a,r0,y0],[b,r0,y0],[b,r1,y1],[a,r1,y1]].map(([t,r,y])=>c.v(...p(t,r,y),Math.cos(t),(r0-r1)/(y1-y0+1e-3),-Math.sin(t),col));c.i.push(v[0],v[1],v[2],v[0],v[2],v[3])}};
    c.box(0,.22,0,2.05,.44,2.05,ST3,0,true);ring(.44,.8,.98,.86,ST2);ring(.8,4.5,.79,.77,ST2);ring(4.5,10.9,.77,.66,ST2);ring(10.9,11.05,.74,.74,ST2);ring(11.05,11.55,.68,.95,ST2);c.box(0,11.77,0,1.98,.45,1.98,ST2);
    const im=new THREE.InstancedMesh(c.geo(),colMat,22),M=new THREE.Matrix4();for(let i=0;i<22;i++)im.setMatrixAt(i,M.makeTranslation(17.4+i*(90.6-17.4)/21,Y+.05,-88.7));im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();g.add(im)}

  // ---------- Great Hall: taller mass behind, clerestory windows, huge arched end windows, hipped copper roof
  const H=Y+26.5,hall=[14,94,49,75];
  {const[u0,u1,v0,v1]=hall,sides=[[u1,v1,0,1,u1-u0],[u0,v0,0,-1,u1-u0],[u0,v1,-1,0,v1-v0],[u1,v0,1,0,v1-v0]];
    for(const[u,v,nu,nv,len]of sides){const f=face(u,v,nu,nv);f.q(0,len,1,H,0,ST);f.ledge(0,len,H-1.9,H-1.55,.25,ST2);f.ledge(-.6,len+.6,H-.55,H,.9,ST2);for(let a=.5;a<len-.3;a+=1.1)f.ledge(a,a+.5,H-.95,H-.55,.5,ST3);
      if(nu){f.arch(len/2,13,Y+12,Y+17.7,GL,lit);f.ledge(1.2,3.4,Y+17.7,H-1.9,.3,ST2);f.ledge(len-3.4,len-1.2,Y+17.7,H-1.9,.3,ST2)}
      else for(let i=0;i<7;i++)f.arch(len/2+(i-3)*10.2,4.6,Y+18.6,Y+21.6,GL,lit,i>0)}
    // parapet and hipped roof
    const a=[u0+1.2,v0+1.2],b=[u1-1.2,v1-1.2],mid=(a[1]+b[1])/2,hp=9,T=Y+32.5,q=(p,qq,r,s)=>m.quad(P(...p),P(...qq),P(...r),P(...s),CU);
    m.quad(P(u0,H,v0),P(u1,H,v0),P(u1,H,v1),P(u0,H,v1),RF);
    block(m,a[0]-.3,b[0]+.3,H,H+.9,a[1]-.3,b[1]+.3,ST);
    q([a[0],H+.9,a[1]],[b[0],H+.9,a[1]],[b[0]-hp,T,mid],[a[0]+hp,T,mid]);q([b[0],H+.9,b[1]],[a[0],H+.9,b[1]],[a[0]+hp,T,mid],[b[0]-hp,T,mid]);
    q([a[0],H+.9,b[1]],[a[0],H+.9,a[1]],[a[0]+hp,T,mid],[a[0]+hp,T,mid]);q([b[0],H+.9,a[1]],[b[0],H+.9,b[1]],[b[0]-hp,T,mid],[b[0]-hp,T,mid]);
    for(let u=a[0]+4;u<b[0]-3;u+=4.6){const d=Math.min(1,Math.min(u-a[0],b[0]-u)/hp);for(const s of[-1,1]){const v1_=mid+s*(b[1]-mid);m.quad(P(u-.09*s,H+1,v1_+s*.05),P(u+.09*s,H+1,v1_+s*.05),P(u+.09*s,H+1+(T-H-.9)*d,v1_-(v1_-mid)*d),P(u-.09*s,H+1+(T-H-.9)*d,v1_-(v1_-mid)*d),CU)}}}

  // ---------- forecourt, moat strip and balustrade along Front Street
  block(m,12,96,Y-1,Y+.05,91,103,PV);
  for(const[u0,u1,v]of[[-62,12,100],[96,165,97]]){const w=v>98?v:v+.5;block(m,u0,u1,Y,Y+.04,v-2.5,w+3,DK);block(m,u0,u1,Y-.5,Y+.45,w+3,w+3.5,ST3);block(m,u0,u1,Y+1.05,Y+1.25,w+3,w+3.5,ST2,false);for(let u=u0+.6;u<u1;u+=1.3)block(m,u,u+.34,Y+.45,Y+1.05,w+3.08,w+3.42,ST2)}

  // Keep the connector in the headhouse. The road below the deck can
  // be dropped as a unit while driving through the enclosed train shed.
  const street=new MB(),roadMat=grain(mat('york',.12)),compile=roadMat.onBeforeCompile;
  roadMat.onBeforeCompile=(s,r)=>{
    compile(s,r);
    // Keep the salt and snow on the exposed ramps. Fade to dry pavement
    // just inside the two portals (the shed uses z = -v).
    s.fragmentShader=s.fragmentShader.replace('uSn*','smoothstep(-4.,1.,max(-40.-vGrain.z,vGrain.z-67.))*uSn*')
      .replace('#include <lights_fragment_begin>',`
      // The lamps and glass are part of the same mesh. Light their faces
      // without point lights, including when the sun is above the deck.
      if(vColor.r>1.)totalEmissiveRadiance+=vec3(.63,.59,.49);
      if(vColor.b>vColor.r*1.7)totalEmissiveRadiance+=vec3(.058,.071,.078);
      if(vGrain.y>2.1&&vGrain.y<2.6)totalEmissiveRadiance+=vec3(.039,.038,.035);
      #include <lights_fragment_begin>`);
  };
  yorkRoad(street,m);
  g.userData.york=mesh(street,roadMat,g,false);
  mesh(m,stoneMat,g);mesh(lit,litMat,g,false);
  // ---------- carved inscription across the attic
  const tex=canvasTex(2048,160,(x,w,h)=>{x.textAlign='center';x.textBaseline='middle';const t=(s,cx,cy,px,sp)=>{x.font=`${px}px Georgia, serif`;x.letterSpacing=sp+'px';x.fillStyle='rgba(255,245,220,.55)';x.fillText(s,cx+1.5,cy+2);x.fillStyle='#453a28';x.fillText(s,cx,cy)};
    t('UNION \u00b7 STATION',w/2,48,62,12);t('ERECTED BY THE TORONTO TERMINALS RAILWAY COMPANY',w/2,100,26,4);t('ANNO DOMINI  MCMXIX',w/2,138,24,5);
    for(const[s,cx]of[['CANADIAN',330],['GRAND TRUNK',w-330]]){t(s,cx,46,36,6);t(s==='CANADIAN'?'PACIFIC':'',cx,88,36,6);t('RAILWAY',cx,s==='CANADIAN'?130:96,36,6)}});
  const fm=new THREE.MeshLambertMaterial({map:tex,transparent:true,alphaTest:.05,emissive:0x000000,emissiveMap:tex});
  const fq=new THREE.PlaneGeometry(52,4);fq.rotateY(Math.PI);fq.translate(54,Y+16.35,-89.97);mesh(fq,fm,g,false);
  return v=>{litMat.emissiveIntensity=v*.95;fm.emissive.setScalar(v*.6)}}
