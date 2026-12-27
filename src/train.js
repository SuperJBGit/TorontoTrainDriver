// The trains as the game sees them: consists that follow the track, and the cab interior. The vehicles themselves are in train_up.js and go.js
import * as THREE from 'three';import{MB,canvasTex,hex,rnd}from'./util.js';import{U,vcMat}from'./materials.js';import{goCars,goNight}from'./go.js';import{upCar,upNight}from'./train_up.js';import{carMotion,partsNight}from'./train_parts.js';
export{upCar};
/** a set of cars that follows a Path */
export class Consist{
  constructor(scene,cars,lens){this.cars=cars;this.lens=lens;this.scene=scene;cars.forEach(c=>{c.traverse(o=>o.frustumCulled=true);scene.add(c)});this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.z=new THREE.Vector3();this.x=new THREE.Vector3();this.y=new THREE.Vector3();this.m=new THREE.Matrix4()}
  /** leave the rails: cars behind the first one off zigzag into the ballast, the first two lie over the furthest */
  wreck(D,s){const w=Math.min(1,(s-D.s)/70),e=w*w*(3-2*w);this.cars.forEach((c,i)=>{const j=i-D.car;if(j<-1)return;const h=j<0?.25:Math.exp(-j*.16),z=j%2?-1:1,roll=(j<0?.05:j===0?.95:j===1?.55:.10+.05*z)*e*h,lat=(j<0?.4:2.4+z*1.2)*e*h;c.translateX((c.userData.flip?-1:1)*D.side*lat);c.translateY(-.42*e*(j<0?.3:1)+Math.sin(roll)*1.0);c.rotateY(z*.13*e*h);c.rotateZ((c.userData.flip?1:-1)*D.side*roll)})}
  place(path,s,sway=0,lean=null){let f=s;this.cars.forEach((c,i)=>{const L=this.lens[i],p=L*.345,mid=f-L/2;path.at(mid+p,this.a);path.at(mid-p,this.b);this.z.subVectors(this.b,this.a).normalize();this.x.crossVectors(THREE.Object3D.DEFAULT_UP,this.z).normalize();this.y.crossVectors(this.z,this.x);this.m.makeBasis(this.x,this.y,this.z);c.quaternion.setFromRotationMatrix(this.m);if(c.userData.flip)c.rotateY(Math.PI);c.position.addVectors(this.a,this.b).multiplyScalar(.5);let roll=sway?Math.sin(s*.11+i*2)*.0022*sway:0;if(lean)roll+=(c.userData.flip?-1:1)*lean(mid);if(roll)c.rotateZ(roll);carMotion(c,s,i,roll,sway,i===0,path,mid,this.m);f-=L+.5})}
  /** destination signs on every car that has one */
  sign(t){if(this.to===t)return;this.to=t;for(const c of this.cars)c.traverse(o=>{const f=o.material?.userData?.to;if(f)o.material=f(t)})}
  show(v){this.cars.forEach(c=>c.visible=v)}
  /** run the other way: last car leads */
  reverse(){this.cars.reverse();this.lens.reverse();for(const c of this.cars)c.userData.flip=!c.userData.flip}
}
export function upTrain(scene){const c=[upCar(true),upCar(false),upCar(true)];c[2].userData.flip=true;return new Consist(scene,c,[25.8,25.8,25.8])}
export function goTrain(scene,n=8){return new Consist(scene,...goCars(n))}
export function nightTrains(v){upNight(v);goNight(v);partsNight(v)}
export{cabInterior}from'./train_cab.js';
