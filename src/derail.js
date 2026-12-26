// Dust and gravel thrown up while a derailed train slides to a stop
import * as THREE from 'three';import{rnd}from'./util.js';
export class Dust{
  constructor(scene){const N=this.N=420,r=rnd(5);this.p=new Float32Array(N*3);this.v=new Float32Array(N*3);this.life=new Float32Array(N).fill(9);this.r=r;this.w=0;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('life',new THREE.BufferAttribute(this.life,1));
    this.o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:900},L:{value:1}},vertexShader:'attribute float life;uniform float h;varying float a;void main(){a=max(0.,1.-life/2.6)*.85;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=a>0.?min(h*(.9+life*2.4)/gl_Position.w,420.):0.;}',fragmentShader:'uniform float L;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.56,.52,.46)*L,a*smoothstep(.5,.1,r));}'}));this.o.frustumCulled=false;this.o.visible=false;this.o.renderOrder=6;scene.add(this.o)}
  /** cars: the ones on the ground; v: speed */
  update(dt,cars,v,light,h){const{p,v:q,life,N,r}=this;let n=cars.length?Math.min(24,Math.floor(v*dt*14+(v>1?r():0))):0,live=false;
    while(n-->0){const c=cars[Math.floor(r()*r()*cars.length)],i=this.w=(this.w+1)%N;p[i*3]=c.position.x+(r()-.5)*9;p[i*3+1]=c.position.y+.3;p[i*3+2]=c.position.z+(r()-.5)*9;q[i*3]=(r()-.5)*3;q[i*3+1]=1.5+r()*3.5;q[i*3+2]=(r()-.5)*3;life[i]=0}
    for(let i=0;i<N;i++){if(life[i]>2.6)continue;live=true;life[i]+=dt;for(let k=0;k<3;k++)p[i*3+k]+=q[i*3+k]*dt;q[i*3+1]-=2.2*dt}
    this.o.visible=live;if(live){this.o.geometry.attributes.position.needsUpdate=this.o.geometry.attributes.life.needsUpdate=true;this.o.material.uniforms.L.value=light;this.o.material.uniforms.h.value=h}}
}
