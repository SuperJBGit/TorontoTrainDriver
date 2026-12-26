import {sway,windEnabled} from './wind.js'
// Things come and go gradually with distance instead of snapping in. All of it is in the vertex shader, from the real camera, so it costs
// next to nothing and nothing new is loaded. The lists of what to draw are renewed every few metres; whatever a renewal adds or drops is
// beyond the distance where it has faded to nothing.
import * as THREE from 'three'
/** a copy of a material that runs glsl on `transformed`. D: metres from the camera to the instance, or to the point itself with each */
export function fading(mat,key,glsl,uniforms={},each=false,plant=''){
  const m=mat.clone(),base=mat.onBeforeCompile,name=mat.customProgramCacheKey()+key+(windEnabled?plant:'')
  m.onBeforeCompile=(s,r)=>{base.call(mat,s,r);Object.assign(s.uniforms,uniforms);const motion=sway(s,plant)
    s.vertexShader=Object.entries(uniforms).map(([k,u])=>`uniform ${u.value?.isVector2?'vec2':'float'} ${k};\n`).join('')+s.vertexShader.replace('#include <project_vertex>',`{float D=length((modelViewMatrix*instanceMatrix*vec4(${each?'position':'0.,0.,0.'},1.)).xyz);${glsl}${motion}}\n#include <project_vertex>`)}
  m.customProgramCacheKey=()=>name;return m}
/** grows out of the ground over the last 40% of its reach. Set reach.value to the metres where nothing is left */
export function growing(mat,plant=''){const reach={value:1e6};return{mat:fading(mat,'grow','transformed.y*=1.-smoothstep(uReach*.6,uReach,D);',{uReach:reach},false,plant),reach}}
/** x: where a tree changes between its plain and its leafy shape, y: where the last trees are gone */
export const treeReach={value:new THREE.Vector2(240,1370)}
export const setTreeReach=R=>{treeReach.value.set(R*.125,R*.8-150)}
// The leafy tree is full size a little further out than where the plain one starts to go, so a tree never thins on the way
export const farTree=(m,reach=treeReach,leafy=false)=>fading(m,'far','transformed*=smoothstep(uTree.x*.8,uTree.x*.95,D)*(1.-smoothstep(uTree.y*.74,uTree.y,D));',{uTree:reach},false,leafy?'leaf':'')
export const nearTree=(m,reach=treeReach)=>fading(m,'near','transformed*=1.-smoothstep(uTree.x,uTree.x*1.18,D);',{uTree:reach},false,'leaf')
