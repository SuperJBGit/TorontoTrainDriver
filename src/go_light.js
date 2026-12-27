import {Color} from 'three'
import {TOD} from './daylight.js'

const sky=TOD.map(t=>new Color(t.hs))
const projection=Math.sin(TOD[0].el)/TOD[0].hi

// Redirect some direct light into the upper hemisphere in linear RGB.
// This preserves the sum on sunlit level ground and the ground bounce.
// Interpolate both contributions all the way to the original tunnel light.
export function goLight(sun,hemi,t,w,state,dark){
  const day=state.q>0&&state.tod===0&&state.wx===0
  const shift=day ? .65*(1-dark):0
  const skyLevel=1-dark*.72
  sun.intensity=(t.si*(1-dark*.94)-shift)*w.sun
  hemi.intensity=t.hi*skyLevel*w.hemi
  hemi.color.copy(sky[state.tod])
  if(shift){
    const f=shift*projection/skyLevel
    hemi.color.r+=f*sun.color.r
    hemi.color.g+=f*sun.color.g
    hemi.color.b+=f*sun.color.b
  }
}
