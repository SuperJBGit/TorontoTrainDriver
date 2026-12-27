// Waiting passengers: one instanced body per station and per luggage kind, plus umbrellas in rain and toques in snow.
import*as THREE from'three';import{MB,rnd}from'./util.js';import{U}from'./materials.js';
const T={value:0},tick=()=>{T.value=performance.now()/1000};
/** white parts take the coat colour, blue parts are trousers in one of four dark plain colours, everything else keeps its own */
const manMat=new THREE.MeshLambertMaterial({vertexColors:true});manMat.onBeforeCompile=s=>{s.uniforms.uN=U.night;s.uniforms.uSn=U.snow;s.uniforms.uT=T;s.vertexShader='uniform float uSn,uT;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
vColor.rgb=color.rgb;
#ifdef USE_INSTANCING_COLOR
if(color.r>.97&&color.g>.97)vColor.rgb=instanceColor.rgb;else if(color.b>.97&&color.r<.03){float k=fract(sin(instanceMatrix[3].x*12.99+instanceMatrix[3].z*78.23)*437.58);vColor.rgb=k<.4?vec3(.025,.035,.07):k<.7?vec3(.018,.018,.022):k<.88?vec3(.07,.07,.075):vec3(.17,.13,.085);}
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
if(color.r>.97&&color.g>.97)transformed.xz*=1.+.16*uSn; // winter coats
#ifdef USE_INSTANCING
float ph=instanceMatrix[3].x*7.+instanceMatrix[3].z*3.;transformed.x+=sin(uT*1.1+ph)*.014*position.y;transformed.z+=sin(uT*.7+ph*1.7)*.008*position.y;
#endif`);s.fragmentShader='uniform float uN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.62)*uN*.22;')};manMat.customProgramCacheKey=()=>'man';
const gear=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const W=[1,1,1],BL=[0,0,1],SK=[.55,.38,.29],HR=[.10,.07,.05],SH=[.06,.06,.07];
const shared=m=>{const g=m.geo();g.shared=true;return g};
function body(extra){const m=new MB();
  const tap=(cx,y0,y1,cz,a0,d0,a1,d1,c)=>{const P=(x,y,z)=>[cx+x,y,cz+z],q=[[-1,1],[1,1],[1,-1],[-1,-1]];for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];m.quad(P(A[0]*a0,y0,A[1]*d0),P(B[0]*a0,y0,B[1]*d0),P(B[0]*a1,y1,B[1]*d1),P(A[0]*a1,y1,A[1]*d1),c)}m.quad(P(-a1,y1,d1),P(a1,y1,d1),P(a1,y1,-d1),P(-a1,y1,-d1),c)};
  for(const s of[-1,1]){tap(s*.1,.07,.86,s*.03,.065,.075,.09,.1,BL);tap(s*.1,0,.09,s*.03+.04,.055,.13,.05,.1,SH);tap(s*.265,.80,1.42,.02,.045,.05,.065,.075,W);tap(s*.265,.72,.80,.03,.035,.04,.04,.045,SK)}
  tap(0,.82,1.2,0,.17,.115,.2,.13,W);tap(0,1.2,1.48,0,.2,.13,.13,.09,W);tap(0,1.46,1.55,.01,.05,.05,.05,.05,SK);
  // One closed head. Tilt the hairline up at the forehead and down
  // at the nape. Share positions along the seam but keep colours sharp.
  const g=new THREE.SphereGeometry(1,8,4).rotateX(-.86),P=g.attributes.position,I=g.index;
  for(const hair of [true,false]){
    const indices=new Map();
    for(let i=hair?0:I.count/2,end=i+I.count/2;i<end;i++){
      const j=I.getX(i),x=P.getX(j),y=P.getY(j),z=P.getZ(j);
      if(!indices.has(j))indices.set(j,m.v(.093*x,1.674+.135*y,-.005+.125*z,x,y,z,hair?HR:SK));
      m.i.push(indices.get(j));
    }
  }
  g.dispose();
  extra?.(m,tap);return shared(m)}
const kinds=[body(),
  body(m=>{m.box(0,1.22,-.2,.32,.44,.17,[.09,.11,.16]);for(const s of[-1,1])m.box(s*.12,1.34,.128,.05,.3,.02,[.05,.05,.06])}), // backpack
  body(m=>{m.box(.45,.36,.08,.24,.56,.38,[.30,.07,.06]);m.box(.45,.70,.04,.026,.14,.026,SH);m.box(.355,.76,.04,.21,.028,.028,SH);for(const z of[-.08,.24])m.box(.45,.04,z,.06,.08,.06,SH)})]; // wheeled case
// Left hand holds the shaft ahead of the sleeve, right hand stays free for the case.
const UX=-.21,UZ=.14,UR=.51;
const brolly=(()=>{const m=new MB(),n=8;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,p=(t,r,y)=>[UX+Math.cos(t)*r,y,UZ+Math.sin(t)*r];m.quad(p(a,UR,1.98),p(b,UR,1.98),p(b,.03,2.2),p(a,.03,2.2),W)}m.box(UX,1.48,UZ,.025,1.46,.025,[.2,.2,.2]);m.box(UX,2.2,UZ,.065,.04,.065,SH);m.box(-.24,.76,.085,.036,.035,.16,SH,.50);return shared(m)})();
const toque=(()=>{const m=new MB();m.box(0,1.775,-.005,.2,.09,.23,W);m.box(0,1.845,-.005,.14,.06,.16,W);m.box(0,1.90,-.005,.06,.05,.06,[.8,.8,.8]);m.box(0,1.49,.01,.19,.09,.19,[.55,.12,.1]);return shared(m)})();
const M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),s3=new THREE.Vector3(),c=new THREE.Color();
/** burgundy, navy, olive, camel, teal, red, plum, light grey, beige, forest green */
const COATS=[0x6b2630,0x2b3f63,0x4f5638,0x9a7551,0x2f5c5e,0xa03a32,0x553a55,0x9a9c9e,0xb3a58c,0x2d4a38];
/** people: [x,y,z,yaw,covered] in the group's frame. Returns the weather extras so they can be switched */
export function crowd(group,people,seed){const r=rnd(seed),by=[[],[],[]],um=[],open=[],hat=[],wet=[];
  for(const p of people){const k=r(),kid=r()<.08,h=kid?.66+r()*.1:.9+r()*.17,w=(.9+r()*.26)*h,q0=[p,w,h,w];by[k<.55?0:k<.82?1:2].push(q0);if(r()<.55&&!p[4]){
      const a=Math.cos(p[3]),b=Math.sin(p[3]),x=p[0]+w*(UX*a+UZ*b),z=p[2]+w*(UZ*a-UX*b),rad=w*UR;
      if(!open.some(o=>(o.x-x)**2+(o.z-z)**2<(o.rad+rad+.025)**2)){
        open.push({x,z,rad});um.push(q0);
      }
    }
    if(r()<.65)hat.push(q0)}
  const put=(geo,list,mat,col,cast)=>{if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([p,w,h,d],i)=>{im.setMatrixAt(i,M.compose(v.set(p[0],p[1],p[2]),q.setFromAxisAngle(Y,p[3]),s3.set(w,h,d)));im.setColorAt(i,col())});im.castShadow=cast;im.computeBoundingSphere();group.add(im);return im};
  const coat=()=>r()<.55?c.setHSL(.6,.12,.03+r()*.2):c.setHex(COATS[Math.floor(r()*COATS.length)]).multiplyScalar(.7+r()*.45);
  by.forEach((l,i)=>{const im=put(kinds[i],l,manMat,coat,true);if(im){im.name="passengers";im.onBeforeRender=tick}});
  const u=put(brolly,um,gear,()=>r()<.6?c.setRGB(.025,.025,.03):c.setHSL(r(),.6,.2),false),t=put(toque,hat,gear,()=>c.setHSL(r(),.5,.12+r()*.2),false);if(u){u.visible=false;wet.push(['wet',u])}if(t){t.visible=false;wet.push(['snow',t])}return wet}
