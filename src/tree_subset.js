// An unmodified set of trunks is needed for the light camera even if
// every tree in the player's view is behind the camera or beyond its fade.
// Keep the immutable source arrays independent of both compacted passes.
export function prepareSubset(o){
  if(!o.leafy.compact)return;
  o.subset={count:o.count,matrix:o.instanceMatrix.array,colors:o.instanceColor.array,planes:new Float64Array(24),valid:false};
  o.shadowProxy.instanceMatrix=o.instanceMatrix.clone();
  o.instanceMatrix=o.instanceMatrix.clone();
  o.instanceColor=o.instanceColor.clone();
}

function compact(mesh,index,A,C,i){
  const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array;
  for(let j=0;j<16;j++)m[16*index+j]=A[16*i+j];
  for(let j=0;j<3;j++)c[3*index+j]=C[3*i+j];
}
function upload(attr,count){
  attr.clearUpdateRanges();
  attr.addUpdateRange(0,count);
  attr.needsUpdate=true;
}
function commit(mesh,n){
  mesh.count=n;
  if(n){
    upload(mesh.instanceMatrix,16*n);
    upload(mesh.instanceColor,3*n);
  }
}

// Reuse a set until either translation or the maximum displacement of
// any frustum plane over this batch exceeds 16 m. Bound the latter at
// the sphere centre plus radius times the change in the unit normal.
function rebuild(s,b,planes,eye,ox,oz,reach){
  if(!s.valid||s.inner!==reach.x||s.outer!==reach.y)return true;
  if((s.x-eye.x)**2+(s.y-eye.y)**2+(s.z-eye.z)**2>=256)return true;
  const p=s.planes,X=ox+b.center.x,Y=b.center.y,Z=oz+b.center.z;
  for(let j=0;j<6;j++){
    const k=4*j,u=planes[j],n=u.normal;
    const x=n.x-p[k],y=n.y-p[k+1],z=n.z-p[k+2];
    const d=16-Math.abs(x*X+y*Y+z*Z+u.constant-p[k+3]);
    if(d<=0||d*d<=b.radius*b.radius*(x*x+y*y+z*z))return true;
  }
  return false;
}

export function updateSubset(o,origin,eye,reach,planes){
  const s=o.subset;
  if(!s)return;
  const {x:ox,z:oz}=origin;
  if(!rebuild(s,o.boundingSphere,planes,eye,ox,oz,reach))return;
  const p=s.planes;
  for(let j=0;j<6;j++){
    const {normal:n,constant}=planes[j],k=j*4;
    p[k]=n.x;p[k+1]=n.y;p[k+2]=n.z;p[k+3]=constant;
  }
  s.valid=true;s.x=eye.x;s.y=eye.y;s.z=eye.z;s.inner=reach.x;s.outer=reach.y;
  // fade.js uses true 3D distance from the instance origin. The view
  // guard also covers the full grown crown, up to 16 m from that origin.
  const outer=(reach.y+17)**2,inner=Math.max(0,reach.x*.8-17)**2,near=(reach.x*1.18+17)**2;
  const A=s.matrix,C=s.colors;
  let nf=0,nn=0;
  next: for(let i=0;i<s.count;i++){
    const x=ox+A[16*i+12],y=A[16*i+13],z=oz+A[16*i+14];
    const d=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
    if(d>outer)continue;
    for(let k=0;k<24;k+=4)if(p[k]*x+p[k+1]*y+p[k+2]*z+p[k+3]<-34)continue next;
    if(d>=inner)compact(o,nf++,A,C,i);
    if(d<=near)compact(o.leafy,nn++,A,C,i);
  }
  commit(o,nf);
  commit(o.leafy,nn);
}

// The directional light snaps to an 8 m grid. Refresh on light changes,
// independently of camera visibility, and retain offscreen casters.
export function shadowSubset(o,origin,planes){
  const s=o.subset;
  if(!s)return;
  const p=s.shadowPlanes??=new Float64Array(24);
  let same=true;
  for(let j=0;j<6;j++){
    const {normal:n,constant}=planes[j],k=j*4;
    if(p[k]===n.x&&p[k+1]===n.y&&p[k+2]===n.z&&p[k+3]===constant)continue;
    same=false;
    p[k]=n.x;p[k+1]=n.y;p[k+2]=n.z;p[k+3]=constant;
  }
  if(same)return;
  const proxy=o.shadowProxy,A=s.matrix,B=proxy.instanceMatrix.array;
  let count=0;
  next: for(let i=0;i<s.count;i++){
    const x=origin.x+A[16*i+12],y=A[16*i+13],z=origin.z+A[16*i+14];
    for(let k=0;k<24;k+=4)if(p[k]*x+p[k+1]*y+p[k+2]*z+p[k+3]<-16)continue next;
    for(let j=0;j<16;j++)B[count*16+j]=A[i*16+j];
    count++;
  }
  proxy.count=count;
  if(count)upload(proxy.instanceMatrix,count*16);
}
