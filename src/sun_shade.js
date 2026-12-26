// The sun's shadows of things that move: one flat dark shape each on the ground, drawn together. The shadow map holds only what stands still,
// as drawing it anew for every car would cost too much. A shape is the outline of a box's shadow: six corners from its size and the sun.
import*as T from'three'
const lum=c=>.21*c.r+.72*c.g+.07*c.b
/** root: what the vehicles hang in; max: how many. Each picture: start(), add(matrix, half length, half width, height, how much of it) for each, done().
 *  fixed: how dark, 0 to 1, where the ground's colours are not worked out from the lights. */
export function sunShades(root,max,lift=.03,fixed=0){
 const g=new T.BufferGeometry(),size=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
 // the corner's number stands in x; its place is worked out on the graphics card
 g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,3,4,5].flatMap(i=>[i,0,0]),3));g.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);g.setAttribute('size',size)
 let from=null,lights=[],wait=0
 const on={value:0},to={value:new T.Vector3(0,1,0)},none=new T.Matrix4()
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{uOn:on,uTo:to,uMap:{get value(){return from?.shadow.map?.depthTexture??null}},uAt:{get value(){return from?.shadow.matrix??none}}},
  vertexShader:`attribute vec4 size;uniform vec3 uTo;uniform mat4 uAt;varying vec3 vAt;varying float vA;
void main(){vec3 l=uTo*mat3(instanceMatrix);vec2 o=-l.xz/max(l.y,.12)*size.z;o*=min(1.,14./max(length(o),.01));
 vec2 q=vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.)*size.xy,p=position.x<.5?-q:position.x<1.5?vec2(q.x,-q.y):position.x<2.5?vec2(q.x,-q.y)+o:position.x<3.5?q+o:position.x<4.5?vec2(-q.x,q.y)+o:vec2(-q.x,q.y);
 // a section of a train: where the next one joins, its shadow ends in one straight line, which that one's begins with
 float join=floor(size.w*.5),front=mod(join,2.),back=floor(join*.5);if(o.x<0.){float f=front;front=back;back=f;}
 if(front>.5&&abs(position.x-2.)<.5)p=vec2(q.x,-q.y);if(back>.5&&position.x>4.5)p=vec2(-q.x,q.y)+o;
 vec4 w=modelMatrix*instanceMatrix*vec4(p.x,0.,p.y,1.);float d=distance(w.xyz,cameraPosition);w.y+=${lift.toFixed(3)}+d*.0007;
 vA=(size.w-2.*join)*smoothstep(175.,120.,d);vAt=(uAt*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform highp sampler2DShadow uMap;uniform float uOn;varying vec3 vAt;varying float vA;
void main(){float s=1.;if(vAt.x>0.&&vAt.x<1.&&vAt.y>0.&&vAt.y<1.&&vAt.z<1.)s=texture(uMap,vAt-vec3(0.,0.,.0008));gl_FragColor=vec4(0.,0.,0.,uOn*vA*s);}`})
 const m=new T.InstancedMesh(g,mat,max);m.count=0;m.visible=false;m.frustumCulled=false;m.name='sun shades';root.add(m)
 let n=0
 return{mesh:m,start(){n=0},
  add(matrix,a,b,h,k=1,front=false,back=false){if(n>=max||k<=0)return;m.setMatrixAt(n,matrix);size.setXYZW(n++,a,b,h,Math.min(1,k)+2*front+4*back)},
  done(){
   if(wait--<=0){let top=root;while(top.parent)top=top.parent;lights=[];top.traverse(o=>{if(o.isLight)lights.push(o)});wait=240}
   from=lights.find(o=>o.isDirectionalLight&&o.castShadow&&o.visible&&o.shadow.map?.depthTexture)??null
   let k=0
   if(from&&n){
    // as dark as the shadows of what stands still: only the sky's light is left there
    to.value.copy(from.position).sub(from.target.position).normalize()
    const sun=from.intensity*lum(from.color)*Math.max(0,to.value.y)*(from.shadow.intensity??1);let sky=0
    for(const o of lights)if(o.visible&&(o.isHemisphereLight||o.isAmbientLight))sky+=o.intensity*lum(o.color)
    k=fixed?fixed*(from.shadow.intensity??1):1-Math.pow(sky/Math.max(sky+sun,1e-4),1/2.2)
   }
   on.value=k;m.count=n;m.visible=n>0&&k>.03
   if(m.visible){m.instanceMatrix.needsUpdate=true;size.needsUpdate=true}
  },
  dispose(){root.remove(m);g.dispose();mat.dispose();m.dispose()}}
}
