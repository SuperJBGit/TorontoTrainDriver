import {crownFilter} from './crown_filter.js'
import {highCrown,overheadWeight} from './high_crown.js'
// Forest interior only. Edges use the normal individual tree batches.
// Height is relative to the ground at each sample, including the side skirt.
import * as T from 'three'
import {treeReach} from './fade.js'
import {U} from './materials.js'

// Overlapping crown silhouettes. Each wrap spans 40 m in world space.
function crownTexture(){
 const size=512,data=new Uint8Array(size*size)
 data.fill(33)
 let seed=178
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 for(let i=0;i<145;i++){
  const x=Math.floor(rand()*size),y=Math.floor(rand()*size),r=Math.round(21+rand()*35),v=96+rand()*150
  for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
   const h=1-(j*j+k*k)/(r*r)
   if(h<=0)continue
   const t=((y+j+size)%size)*size+(x+k+size)%size
   data[t]=Math.max(data[t],Math.min(255,v*(.32+.61*Math.sqrt(h)+.31*j/r-.18*k/r)))
  }
 }
 const tex=new T.DataTexture(data,size,size,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function canopyMaterial(leaves){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.customProgramCacheKey=()=> 'canopy2'
 const clusters=crownTexture()
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uCrowns:{value:clusters},uEnd:treeReach,uLeaf:{value:leaves},uSn:U.snow,uWoodNight:U.night})
  s.vertexShader='attribute float rise; attribute float crownDetail; attribute vec2 sprig; varying vec2 vSprig; varying float vFine; uniform vec2 uEnd; varying vec3 vCrown; varying vec3 vWeight;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vFine=crownDetail; vSprig=sprig;
   vCrown=(modelMatrix*vec4(position,1.)).xyz;
   vWeight=normal*normal;
   float distCrown=length((modelViewMatrix*vec4(position,1.)).xyz);
   transformed.y-=(rise+2.)*smoothstep(.74*uEnd.y,uEnd.y,distCrown);
  `)
  s.fragmentShader='varying float vFine; varying vec2 vSprig; uniform sampler2D uLeaf;uniform sampler2D uCrowns; uniform float uSn;uniform float uWoodNight; varying vec3 vCrown; varying vec3 vWeight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 w=vWeight/max(.001,dot(vWeight,vec3(1.)));
   vec3 a=vCrown*.36;
   float b=dot(w,vec3(texture2D(uLeaf,a.zy).r,texture2D(uLeaf,a.xz).r,texture2D(uLeaf,a.xy).r));
   vec3 q=vCrown*.025;
   float f=dot(w,vec3(texture2D(uCrowns,q.zy).r,texture2D(uCrowns,q.xz).r,texture2D(uCrowns,q.xy).r));
   float small=texture2D(uCrowns,q.xz*2.93+q.y*.49).r;
   // A broken leaf silhouette on the outside of clumps. Minified leaves
   // converge to their mean at distance, keeping the far edge stable.
   float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
   if(vFine<.01 && facing<.52 && b+.28*small<.58-facing*.48)discard;
   vec3 underlight=vec3(0.);
   float cluster=.085+1.37*f*f+.47*small;
   // At cab distance the 40 m forest texture can turn a whole individual
   // tree black. Resolve its leaves separately and break up its silhouette.
   if(vFine<.01){
    float nearWood=1.-smoothstep(65.,155.,length(vViewPosition));
    if(nearWood>0.){
     vec3 at=vCrown*.92;
     float leaf=dot(w,vec3(texture2D(uLeaf,at.zy).r,texture2D(uLeaf,at.xz).r,texture2D(uLeaf,at.xy).r));
     if(vSprig.y>.5&&leaf*.72+b*.28<nearWood*(.59-.34*facing))discard;
     underlight=vec3(.014,.029,.006)*(.35+.92*leaf)*nearWood*(1.-uWoodNight)*(1.-uSn);
     cluster=mix(cluster,.41+.77*leaf+.18*f,nearWood);
    }
   }
   diffuseColor.rgb*=vec3(.97,.87,1.)*(.18+1.55*b)*cluster;
   if(vFine>.01){
    vec3 at=vCrown*.87;
    float tuft=dot(w,vec3(texture2D(uLeaf,at.zy).r,texture2D(uLeaf,at.xz).r,texture2D(uLeaf,at.xy).r));
    float closeUp=vFine*(1.-smoothstep(100.,330.,length(vViewPosition)));
    if(vSprig.x>0.){
     vec2 uv=vSprig*2.-1.;
     float radial=dot(uv,uv);
     float mask=.56*tuft+.44*b;
     if(mask<.28+.36*radial+.15*(1.-closeUp))discard;
     diffuseColor.rgb*=.94+tuft*.39;
    }else if(closeUp>.06 && facing<.68 && tuft*.64+b*.36<(.53-.37*facing)*closeUp)discard;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.94,1.,.84)*(.61+tuft*.99),closeUp);
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.74,.79)*(.55+b),uSn*w.y*.88);
  `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=underlight;')
 }
 return m
}
export function canopyMesh([verts,top,skirts,centers=[]],material,origin){
 const weight=overheadWeight(origin),details=[],cards=[],plain=[]
 const pos=[],color=[],height=[],indices=[],remap=new Map()
 function add(i,side){
  const id=i*2+side
  let n=remap.get(id)
  if(n==null){
   n=height.length;remap.set(id,n)
   const p=i*5,h=verts[p+3]*(verts[p+3]>0?.058:.1)
   pos.push(verts[p]*.1,verts[p+2]*.1+h,-verts[p+1]*.1)
   height.push(h)
   const tint=(.4+verts[p+4]/255*.4)*(side?.55:1)
   color.push(.058*tint,.131*tint,.029*tint)
  }
  indices.push(n)
 }
 for(const i of top)add(i,0)
 for(const i of skirts)add(i,1)
 // Crown clusters grow out of the low, shaded interior. The same mesh
 // carries both so woodland density does not add draw calls.
 const starts=[]
 for(let i=0;i<centers.length;i+=3){
  starts.push(indices.length)
  const x=centers[i]*.1,z=-centers[i+1]*.1,y=centers[i+2]*.1
  let seed=Math.imul(centers[i],1973)^Math.imul(centers[i+1],9277)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const w=weight?.(x,-z)||0
  if(w>0){
   const first=height.length
   highCrown({pos,color,height,indices,cards},x,y,z,random,w)
   details.push([first,height.length,w])
   continue
  }
  plain.push(height.length)
  const offset=height.length,h=5.9+random()*4.1,r=2.38+random()*1.52
  const phase=random()*6.28,shade=.69+random()*.68,gold=random()*.03
  function point(a,b,c,t){
   pos.push(x+a,y+b,z+c);height.push(b)
   color.push((.083+gold)*t*shade,.16*t*shade,.038*t*shade)
  }
  point((random()-.5)*r*.45,h,(random()-.5)*r*.45,1.08)
  point(0,Math.max(1.2,h-r*1.96),0,.34)
  for(let j=0;j<5;j++){
   const a=phase+j*Math.PI*.4,rad=r*(.68+random()*.36)
   point(Math.cos(a)*rad,h-r*(.26+random()*.42),-Math.sin(a)*rad,.76+random()*.3)
   const l=a+.2*Math.PI,r2=r*(.66+random()*.4)
   point(Math.cos(l)*r2,h-r*(1.04+random()*.44),-Math.sin(l)*r2,.45+random()*.26)
   const u=offset+2+j*2,v=offset+2+(j+1)%5*2
   indices.push(offset,u,v,u,u+1,v,v,u+1,v+1,offset+1,v+1,u+1)
  }
 }
 const g=new T.BufferGeometry()
 const uv=new Uint8Array(height.length*2)
 for(const start of plain)for(let i=start;i<start+12;i++)uv[2*i+1]=255
 for(const i of cards)uv.set([1,1,1,255,255,1,255,255],i*2)
 g.setAttribute('sprig',new T.BufferAttribute(uv,2,true))
 const detail=new Uint8Array(height.length)
 for(const [a,b,w] of details)detail.fill(Math.round(255*w),a,b)
 g.setAttribute('crownDetail',new T.BufferAttribute(detail,1,true))
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('rise',new T.Float32BufferAttribute(height,1))
 g.setIndex(indices);g.computeVertexNormals()
 const mesh=new T.Mesh(g,material)
 crownFilter(mesh,starts,centers)
 mesh.receiveShadow=true
 return mesh
}
