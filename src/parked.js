import {vehicleShape,models,modelIndex,paintPanels,closeRange} from './vehicle.js'
// Parked cars and bay lines on the parking lots near the track. The rows of bays come from tools/bake_lots.py
import * as THREE from 'three';import{MB}from'./util.js';import{snowy}from'./materials.js';import{fading}from'./fade.js';
const DETAIL=80 // Large station lots can have over 400 cars within 120 m.
const FAR=398,MAX=800,LINES=1500,CELL=200;   // metres from the camera, cars, painted lines
const LINED=200,STEP=30;   // metres to the painted lines; the lists are renewed after so many metres. Cars shrink away before the distance where a renewal can add or drop one
const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return((n^n>>>15)>>>0)/4294967296};
/** every bay of a row: x,y,z of its middle, the way along the row, the way in (level or sloping), whether a car stands there */
export function bays(r,k,f){const n=r[4],ax=r[0]/10,az=-r[1]/10,bx=r[2]/10,bz=-r[3]/10,L=Math.hypot(bx-ax,bz-az)||1,tx=(bx-ax)/L,tz=(bz-az)/L,ty=(r[6]-r[5])/100/L,l=r[7]/500;
  for(let i=0;i<n;i++){const u=i/(n-1);f(ax+(bx-ax)*u,(r[5]+(r[6]-r[5])*u)/100,az+(bz-az)*u,tx,ty,tz,tz,l,-tx,hash(k*977+i*31)*100<r[8],hash(k*131+i*17+7),i,n)}}
const stripe=()=>{const m=new MB();m.quad([-2.5,0,.06],[2.5,0,.06],[2.5,0,-.06],[-2.5,0,-.06],[.62,.62,.58]);return m.geo()};
export class Parked{
  constructor(root,rows,car,paint,camera=null){this.camera=camera;this.rows=rows;this.paint=paint;this.grid=new Map();this.at=null;this.hidden=false;this.reach={value:FAR};this.lines={value:LINED};this.half=0;for(const r of rows)this.half=Math.max(this.half,Math.hypot(r[2]-r[0],r[3]-r[1])/20);rows.forEach((r,k)=>{const c=Math.floor((r[0]+r[2])/20/CELL)+','+Math.floor(-(r[1]+r[3])/20/CELL);(this.grid.get(c)??this.grid.set(c,[]).get(c)).push(k)});
    const mk=(g,n,k)=>{const reach=k>.9?this.lines:this.reach,o=new THREE.InstancedMesh(g,fading(snowy(new THREE.MeshLambertMaterial({vertexColors:true}),k,'parked'+k),'far','transformed*=1.-smoothstep(uReach*.74,uReach,D);',{uReach:reach}),n);o.frustumCulled=false;o.count=0;o.receiveShadow=true;root.add(o);return o};
    this.near=models.slice(0,3).map(name=>{
      const mesh=mk(vehicleShape(name),MAX,.86)
      paintPanels(mesh.material);mesh.setColorAt(0,paint[0])
      return mesh
    })
    this.car=mk(car,MAX,.86);this.line=mk(stripe(),LINES,.95);this.car.setColorAt(0,paint[0]);this.M=new THREE.Matrix4();this.X=new THREE.Vector3();this.Y=new THREE.Vector3();this.Z=new THREE.Vector3();this.meshes=[...this.near,this.car,this.line]}
  // Refresh the broad search every 30 m. Reuse the bay transforms across
  // renewals. The view can move within this search without changing rows.
  fill(c){
    const R=Math.ceil(FAR/CELL),ci=Math.floor(c.x/CELL),cj=Math.floor(c.z/CELL);
    this.at={x:c.x,z:c.z};
    const {M,X,Y,Z,paint}=this,spots=this.spots??=[],marks=this.marks??=[];
    let n=0,m=0;
    const stripe=(x,y,z)=>{
      const p=marks[m]??={matrix:new THREE.Matrix4()};m++;
      p.x=x;p.z=z;p.matrix.copy(M).setPosition(x,y,z);
    };
    for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++)for(const k of this.grid.get((ci+a)+','+(cj+b))??[]){
      const r=this.rows[k],d=Math.hypot((r[0]+r[2])/20-c.x,-(r[1]+r[3])/20-c.z);
      if(d>=FAR)continue;
      bays(r,k,(x,y,z,tx,ty,tz,nx,ny,nz,full,h,i,count)=>{
        if(!full&&d>=LINED+this.half)return;
        const s=h<.5?1:-1;X.set(nx*s,ny*s,nz*s).normalize();Z.set(tx*s,ty*s,tz*s);
        Y.crossVectors(Z,X).normalize();Z.crossVectors(X,Y);M.makeBasis(X,Y,Z);
        if(d<LINED+this.half){
          stripe(x-1.35*tx,y+.05-1.35*ty,z-1.35*tz);
          if(i===count-1)stripe(x+1.35*tx,y+.05+1.35*ty,z+1.35*tz);
        }
        if(!full)return;
        const o=(h*37%1-.5)*.5,g=.92+h*13%1*.16;
        const p=spots[n]??={matrix:new THREE.Matrix4()};n++;
        p.x=x+X.x*o;p.z=z+X.z*o;
        p.matrix.copy(M).setPosition(p.x,y+.02+X.y*o,p.z);
        for(let q=0;q<3;q++)p.matrix.elements[4+q]*=g;
        p.color=paint[h*7919%1*paint.length|0];p.model=modelIndex(h*13%1);
        p.detail=(closeRange*(.78+.22*h))**2;
      });
    }
    this.numSpots=n;this.numMarks=m;
    this.select(this.camera?.position??c);
  }
  // Select with the actual eye. A broad search renewal must not change
  // the shape of a whole row at once. Use 1 m distance bins and a stable
  // order within each bin to keep this linear even in large station lots.
  rank(rows,n,c){
    const heads=this.heads??=new Int32Array(FAR+1);
    heads.fill(-1);
    for(let i=n-1;i>=0;i--){
      const p=rows[i];p.d=(p.x-c.x)**2+(p.z-c.z)**2;
      const j=Math.min(FAR,Math.sqrt(p.d)|0);
      p.next=heads[j];heads[j]=i;
    }
    return heads;
  }
  select(c){
    this.last??={};this.last.x=c.x;this.last.z=c.z;
    const {spots,marks,line}=this;
    if(!this.numMarks&&!this.numSpots){
      for(const m of this.meshes){m.count=0;m.visible=false}
      this.reach.value=Math.max(.1,FAR-this.half-STEP-2);
      this.lines.value=Math.min(this.reach.value,LINED-STEP-3);
      return;
    }
    let heads=this.rank(spots,this.numSpots,c),n=0,close=0;
    this.car.count=0;for(const m of this.near)m.count=0;
    // Cover the worst row offset, one broad search step and the small
    // parking offset. The first omitted bay also bounds the shader fade.
    // Leave 4 m for quantization and motion between successive rankings.
    let end=FAR-this.half-STEP-2;
    cars:for(let j=0;j<=FAR;j++)for(let i=heads[j];i>=0;i=spots[i].next){
      if(n===MAX){end=Math.min(end,j-4);break cars}
      const p=spots[i],detail=p.d<p.detail&&(close<DETAIL||p.d<42**2);
      const mesh=detail?this.near[p.model]:this.car;
      if(detail)close++;
      mesh.setMatrixAt(mesh.count,p.matrix);mesh.setColorAt(mesh.count++,p.color);n++;
    }
    this.reach.value=Math.max(.1,end);
    end=Math.min(this.reach.value,LINED-STEP-3);
    heads=this.rank(marks,this.numMarks,c);line.count=0;
    lines:for(let j=0;j<=FAR;j++)for(let i=heads[j];i>=0;i=marks[i].next){
      if(line.count===LINES){end=Math.min(end,j-4);break lines}
      line.setMatrixAt(line.count++,marks[i].matrix);
    }
    this.lines.value=Math.max(.1,end);
    for(const o of this.meshes){
      o.visible=o.count>0;
      if(!o.visible)continue;
      upload(o.instanceMatrix,o.count);
      if(o.instanceColor)upload(o.instanceColor,o.count);
    }
  }
  update(cam){
    if(this.hidden){for(const o of this.meshes)o.count=0;this.at=null;return}
    // The streaming centre can lead or lag the view. Recentre immediately
    // on a teleport, otherwise keep the 30 m candidate pool warm.
    const c=cam.position,v=this.camera?.position??c;
    if(!this.at||(c.x-this.at.x)**2+(c.z-this.at.z)**2>=STEP**2||
       (v.x-this.at.x)**2+(v.z-this.at.z)**2>=STEP**2){
      this.fill((c.x-v.x)**2+(c.z-v.z)**2>STEP**2?v:c);
    }else if((v.x-this.last.x)**2+(v.z-this.last.z)**2>=1)this.select(v);
  }
}
function upload(attr,n){
  attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
}
