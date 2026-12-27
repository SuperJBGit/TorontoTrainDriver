// Lines 5 and 6 in the game: Eglinton or Finch Avenue (street.js) given daylight or weather (weather.js), and its signals kept in step with the service's.
// Loaded for these two only, by subway-entry.js.
import * as T from 'three'
import {MB,canvasTex} from '../util.js'
import {addBuilding,TREES,treeMat,leafMat} from '../world.js'
import {samples} from './warm.js'
import {U,buildMat,snowy,grain} from '../materials.js'
import {streetScene} from './street.js'
import {grass} from './light.js'
export {prepare} from './street.js'
import {stands,shown} from './stands.js'
import {nearestTram,doorOpening} from './finchmeet.js'
import {streetCars} from './streetcars.js'
import {conditions} from './weather.js'
import {walkers} from './walkers.js'
import {Parked} from '../parked.js'
import {carShape,PAINT} from '../road_cars.js'

export function avenue(scene,camera,data,signal,routes){
 camera.near=.2;camera.far=900;camera.updateProjectionMatrix()
 const street=streetScene(T,{U,MB,addBuilding,buildMat,snowy:(m,k,key)=>key==='street'?grain(snowy(m,k,key),grass):snowy(m,k,key),canvasTex,TREES,treeMat,leafMat},scene,camera,data,data.out,signal)
 const show=samples(scene),box=new MB(1);addBuilding(box,[0,60,0,[0,0,60,0,60,60,0,60]])
 for(const kind of street.kinds)show(...kind)
 show(box.geo(),buildMat,{shade:true})
 data.kit.tram.vehicle.bindPlatforms?.(routes,street.model)
 const cars=streetCars(T,scene,street.model,signal,U.night,camera)
 const people=walkers(scene,street.model,signal,data.sky)
 // the cars standing in the lots
 const parked=street.model.paved&&new Parked(scene,street.model.paved.rows(),carShape(),PAINT)
 if(parked){
  // the glass keeps its own colour whatever the paint, or a row of cars is a black band from the cab
  const m=parked.car.material,first=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=(sh,r)=>{first.call(m,sh,r);sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n if(color.z>.0375&&color.z<.043)vColor.xyz=vec3(.22,.30,.36);')}
  m.customProgramCacheKey=()=>key+'glass'
 }
 if(parked)signal.addEventListener('abort',()=>{for(const m of [...parked.near,parked.car,parked.line]){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose()}},{once:true})
 // changes the materials the main game shares, and puts them back on leaving
 const weather=conditions(scene,camera,street.model,routes,data.sky??{tod:0,wx:0},signal)
 // Use the second surveyed alignment, including the offset platforms.
 let opposite
 const tram=data.kit.tram.vehicle(scene,(...args)=>opposite.pos(...args),signal,data)
 const last=[]
 let filled=false,clock
 /** west: the way driven. both: the view looks back too. Call with the camera in place. */
 const frame=(west,sim,both)=>{
  opposite=routes[Number(!west)]
  const other=sim?.meet?nearestTram(sim,opposite,camera.position):null
  tram(null,other?.t,false,!!other,other?doorOpening(other):0,0,other?.i,opposite)
  if(sim?.lights)for(const [i,j] of sim.lights.junctions.entries()){
   if(!j.crossing.signal)continue
   const key=j.tram+j.road
   if(last[i]!==key){last[i]=key;street.set(i,shown(j))}
  }
  // everything in sight before the first picture, then a little at a time
  street.update(west?-1:1,filled?3:Infinity,both?640:220);filled=true
  parked?.update(camera)
  weather(west,sim,sim?Math.max(0,sim.time-(clock??sim.time)):0)
  // paused, or a view of the line without a service: the cars stand still
  const eye=camera.position,here=street.model.locate(eye.x,eye.z,12)
  if(sim&&here){
   const dt=Math.max(0,sim.time-(clock??sim.time)),js=sim.lights.junctions,way=west?-1:1
   cars(sim.time,dt,here.s,js,way);people(dt,here.s,js,way);clock=sim.time
  }
 }
 return Object.assign(frame,{street,stands:stands(street.model,routes)})
}
