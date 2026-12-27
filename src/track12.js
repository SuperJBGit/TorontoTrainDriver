// Track 12 during Union's south concourse work. Metrolinx, Enabling Works
// for Future Union Station Platforms, 11 Dec 2026, p.1 shows the hoarding
// beside Track 11 before canopy removal. Colours and sizes are estimates.
// Local OpenStreetMap ways 32022793 and 1134936796 mark construction.
// This is scenery only. Never use this alignment to route trains.
import {stoneTex} from './materials.js'
import {P} from './union_common.js'
import {unionHeight} from './union_grade.js'

// North and south limits sampled every 10 m in the Union frame, u=-120..120.
// Stop before the 24/25 outline narrows across the old track to the east.
const rail=[-43.673,-43.514,-43.353,-43.215,-43.120,-43.080,-43.102,-43.189,-43.336,-43.539,-43.788,-44.071,-44.377,-44.693,-45.005,-45.303,-45.576,-45.817,-46.023,-46.193,-46.331,-46.443,-46.537,-46.622,-46.705]
const edge=[-50.320,-50.434,-50.549,-50.663,-50.777,-50.891,-51.006,-51.120,-51.234,-51.348,-51.463,-51.577,-51.688,-51.764,-51.841,-51.917,-51.993,-52.070,-52.146,-52.223,-52.299,-52.420,-52.544,-52.667,-52.791]
function section(u){
  const x=(u+120)/10,i=Math.min(23,Math.floor(x))
  const at=a=>a[i]+(a[i+1]-a[i])*(x-i)
  return {u,v:-49.22244-.01196639*u,y:unionHeight(u)-.48,n:at(rail)-2.12-.09*(1+Math.sin(u*1.71)*Math.cos(u*.35)),s:at(edge)+.10}
}

// Encode the two stone tones in unused blue tags on the existing steel batch.
// The track shader uses 2.5 m repeats in world XZ. The adjacent shoulder
// and the apron therefore meet on the same stones, even at tile edges.
export function stoneApron(material){
  const compile=material.onBeforeCompile
  material.customProgramCacheKey=()=> 'union-apron'
  material.onBeforeCompile=(s,r)=>{
    compile(s,r)
    s.uniforms.uApron={value:stoneTex}
    s.vertexShader='varying vec3 vApron;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      vApron=vec3(0.);
      if(color.b==1. && color.r==0.){
        vApron=vec3((modelMatrix*vec4(position,1.)).xz*.4,.87+color.g*.34);
        vColor.rgb=vec3(.158);
      }`)
    s.fragmentShader='varying vec3 vApron;uniform sampler2D uApron;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vApron.z>0.){
        vec3 stone=texture2D(uApron,vApron.xy).rgb;
        float grey=dot(stone,vec3(.3,.55,.15));
        // Vary the weathered edge with the stones themselves. The track
        // retains its original brown ballast beneath the fresh grey layer.
        float fresh=smoothstep(.87,1.11,vApron.z+(grey-.18)*.42);
        diffuseColor.rgb=mix(stone*vec3(.94,.89,.85),mix(stone,vec3(grey),.86)*1.23,fresh);
      }`)
  }
}
const gravel=[0,1,1],back=[0,0,1],metal=[.39,.41,.425],tape=[.64,.108,.025]
const panel=[[.052,.059,.066],[.060,.064,.071],[.046,.053,.061]]
const stone=[[.49,.467,.405],[.441,.42,.37],[.465,.45,.405]]
const point=(r,h,d)=>P(r.u,r.y+h,r.v+d)
export function track12(m){
  // One continuous apron meets the descending ballast shoulder. End
  // returns bury its exposed edges without changing the existing terrain.
  // Inside the York Street crossing the deck slab supports the apron.
  // End the rear skirt within that slab, above the roadway clearance.
  const skirt=r=>P(r.u,Math.abs(r.u+87)<=18?3.45:r.y-2,r.s)
  for(let u=-120;u<120;u+=3){
    const a=section(u),b=section(u+3)
    const floor=(r,v)=>P(r.u,r.y-(Math.abs(r.u)===120?1.9:0),v)
    m.quad(floor(a,a.s),floor(b,b.s),floor(b,b.v),floor(a,a.v),back)
    m.quad(floor(a,a.v),floor(b,b.v),floor(b,b.n),floor(a,a.n),gravel)
    // Last two corners meet the old ballast shoulder.
    m.c[m.c.length-5]=m.c[m.c.length-2]=0
    m.quad(skirt(a),skirt(b),floor(b,b.s),floor(a,a.s),back)
  }
  // 3 m precast sections with a sloping foot, then screened fence panels.
  for(let u=-117;u<117;u+=3){
    const a=section(u),b=section(u+3),i=(u+117)/3
    const top=(h,w,c)=>m.quad(point(a,h,-w),point(b,h,-w),point(b,h,w),point(a,h,w),c)
    for(const s of [-1,1]){
      const l=s>0?b:a,r=s>0?a:b
      const side=(h,H,w,W,c)=>m.quad(point(l,h,s*w),point(r,h,s*w),point(r,H,s*W),point(l,H,s*W),c)
      side(-.012,.24,.275,.275,stone[i%3])
      side(.24,.53,.275,.105,stone[i%3])
      side(.53,.80,.105,.105,stone[i%3])
      side(.80,.855,.03,.03,tape)
      side(.855,1.97,.03,.03,panel[i%3])
      side(1.97,2.015,.035,.035,metal)
      const left=section(u+(s>0?.055:0)),right=section(u+(s>0?0:.055))
      m.quad(point(left,.8,s*.042),point(right,.8,s*.042),point(right,2.02,s*.042),point(left,2.02,s*.042),metal)
    }
    top(.8,.105,stone[i%3]);top(2.015,.035,metal)
  }
  for(const s of [-1,1]){
    const end=section(s*117)
    const cap=(h,H,w,W,c)=>m.quad(point(end,h,-s*w),point(end,h,s*w),point(end,H,s*W),point(end,H,-s*W),c)
    cap(0,.24,.275,.275,stone[0]);cap(.24,.53,.275,.105,stone[0])
    cap(.53,.8,.105,.105,stone[0]);cap(.8,2.015,.035,.035,metal)
  }
}
