// Shared bits for the Union Station model. Everything is built in the station's own frame:
// x = u (along the tracks, towards Bay Street), y = up, z = -v (v = across the tracks, towards Front Street).
import * as THREE from 'three';import{MB,hex}from'./util.js';import{U,snowy}from'./materials.js';
/** unit vector of the u axis in (east, north) */
export const C=.95575,S=.29417;
export const toUV=(e,n)=>[e*C+n*S,-e*S+n*C];
export const toWorld=(u,v)=>[u*C-v*S,-(u*S+v*C)];
export const P=(u,y,v)=>[u,y,-v];
/** vertex-coloured Lambert that takes snow and glows a little under lamplight at night */
export function mat(key,glow,o={}){const m=snowy(new THREE.MeshLambertMaterial({vertexColors:true,...o}),.62,'un'+key),f=m.onBeforeCompile;
  m.onBeforeCompile=s=>{f(s);s.uniforms.uN=U.night;s.fragmentShader='uniform float uN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*vec3(1.,.82,.55)*uN*${glow.toFixed(3)};`)};return m}
/** square-section member between two points given as [u,y,v] */
export function strut(m,a,b,w,col,caps=false){const A=new THREE.Vector3(...P(...a)),B=new THREE.Vector3(...P(...b)),d=B.clone().sub(A).normalize(),s=new THREE.Vector3(0,1,0).cross(d);if(s.lengthSq()<1e-6)s.set(1,0,0);s.normalize();const t=d.clone().cross(s),h=w/2,
    q=(p,i,j)=>[p.x+s.x*i*h+t.x*j*h,p.y+s.y*i*h+t.y*j*h,p.z+s.z*i*h+t.z*j*h],c=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let k=0;k<4;k++){const[i,j]=c[k],[x,y]=c[(k+1)%4];m.quad(q(A,i,j),q(A,x,y),q(B,x,y),q(B,i,j),col)}
  if(caps){m.quad(q(A,-1,1),q(A,1,1),q(A,1,-1),q(A,-1,-1),col);m.quad(q(B,-1,-1),q(B,1,-1),q(B,1,1),q(B,-1,1),col)}}
/** box from u0..u1, y0..y1, v0..v1 */
export const block=(m,u0,u1,y0,y1,v0,v1,col,noBottom=true)=>m.box((u0+u1)/2,(y0+y1)/2,-(v0+v1)/2,u1-u0,y1-y0,v1-v0,col,0,noBottom);
export const mesh=(g,m,parent,cast=true)=>{const o=new THREE.Mesh(g.geo?g.geo():g,m);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o};
