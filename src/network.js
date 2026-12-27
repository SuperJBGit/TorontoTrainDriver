import {cityRegion,cityTowers,mountCity} from './previewcity.js';
import * as THREE from 'three';
import {World} from './world.js';
import {rnd,Path} from './util.js';
import network from './network.json';

// OSM plan geometry. Parallel track, platforms, terrain, blocks and running times
// are illustrative for preview drives until each detailed line is baked.
const rail=4.25;
export function preview(code){
  const {xy,labels,st,name,arrival}=network[code],n=xy.length/2,coords=new Float64Array(n*3);
  let x=0,y=0;
  for(let i=0;i<n;i++){
    x+=xy[i*2];y+=xy[i*2+1];coords.set([x/100,y/100,rail],3*i);
  }
  const out=new Path(coords),back=new Float64Array(coords.length);
  for(let i=0;i<n;i++){
    const f=out.dir(out.s[i]);
    // East/north coordinates. The opposite track is to the left of forward.
    back.set([out.x[i]+5*f.z,-out.z[i]+5*f.x,rail],3*(n-1-i));
  }
  const paths=[out,new Path(back)],tiles=new Map(),platforms=[];
  const routes=paths.map((p,d)=>{
    let last='',run;
    for(let i=0;i<p.n-1;i++){
      const a=Math.floor((p.x[i]+p.x[i+1])/1000),b=Math.floor(-(p.z[i]+p.z[i+1])/1000),key=a+','+b;
      if(key!==last){
        last=key;
        for(let u=a-2;u<=a+2;u++)for(let v=b-2;v<=b+2;v++){
          const k=u+','+v;if(!tiles.has(k))tiles.set(k,{a:u,b:v,k:[]});
        }
        run=[d+1,[],[],0,0];tiles.get(key).k.push(run);
        run[1].push(Math.round((p.x[i]-a*500)*100),Math.round((-p.z[i]-b*500)*100),425);run[2].push(0);
      }
      run[1].push(Math.round((p.x[i+1]-a*500)*100),Math.round((-p.z[i+1]-b*500)*100),425);run[2].push(0);
    }

    const stops=st.map((_,j)=>{
      const index=d?st.length-1-j:j,dist=st[index],i=out.idx(dist);
      const mid=d?p.s[n-1-i]-(dist-out.s[i]):dist;
      const edge=(offset)=>{
        const points=[];
        for(let ds=-158;ds<=158;ds+=15.8){
          const c=p.at(mid+ds),f=p.dir(mid+ds);
          points.push([Math.round((c.x-f.z*offset)*100),Math.round((-c.z-f.x*offset)*100)]);
        }
        return points;
      };
      platforms.push([index,0,0,rail,[...edge(8),...edge(1.94).reverse()].flat(),[0,0]]);
      const time=arrival[d][j];
      return [labels[index],mid+142.5,time,mid-158,mid+158];
    });
    const signals=[],limits=[[0,25]];
    // Conservative limits through sharper bends. Collapse consecutive equal zones.
    for(let s=0;s<p.len;s+=500){
      let mph=(d?p.len-s:s)<1800?25:80;
      for(let u=s;u<s+500;u+=20){
        const a=p.dir(u-20),b=p.dir(u+20),k=Math.abs(a.x*b.z-a.z*b.x)/40;
        if(k>.0001)mph=Math.min(mph,Math.max(15,5*Math.floor(Math.sqrt(1.45/k)/2.2352)));
      }
      if(!s)limits[0][1]=mph;else if(limits.at(-1)[1]!==mph)limits.push([s,mph]);
    }
    for(let s=1800;s<p.len-500;s+=2300)if(stops.every(t=>Math.abs(t[1]-s)>360))signals.push([s,'','right']);
    return {name:d?labels.at(-1)+' to Union':'Union to '+labels.at(-1),stops,start:stops[0][1],step:p.len/(n-1),len:p.len,signals,limits,points:[],tunnels:[],bridges:[]};
  });
  tiles.stations=Object.fromEntries(routes[0].stops.map(([name,s])=>[name,out.at(s-142.5)]));
  const route={origin:[43.6445,-79.381,76],routes,tiles:Array.from(tiles.values(),t=>[t.a,t.b]),grid:tiles,platforms,
    line:{id:code,name,train:'go',stations:labels,lead:['cab','loco']},cn:[-489,-214,3.6],dome:[-661,-344,3.6],shed:[-128.669,-5.785,4.244,-.95575,-.29417]};
  return [route,paths];
}

export class PreviewWorld extends World{
  async skyline(){this.towers=await cityTowers(this.route.line.id)}
  async far(){
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(360000,360000),new THREE.MeshLambertMaterial({color:0x75784d}));
    floor.rotation.x=-Math.PI/2;floor.position.y=1;floor.userData.previewFloor=true;this.scene.add(floor);
  }
  region(i,j){
    const I=Math.floor(i/4),J=Math.floor(j/4),key=I+'_'+J;
    if(this.regs.has(key))return this.regs.get(key).p;
    const p=cityRegion(this.route.line.id,key).then(source=>this.makeRegion(I,J,source));
    this.regs.set(key,{I,J,p});return p;
  }
  build(t){t.mapped=!!t.data.mapped;super.build(t)}
  makeRegion(I,J,source){
    const data={};
    for(let a=I*4;a<I*4+4;a++)for(let b=J*4;b<J*4+4;b++){
      const k=a+','+b,t=this.route.grid.get(k);if(!t)continue;
      const d=data[k]={n:9,h:Array(81).fill(36),k:t.k,a:[],b:[],t:[],w:[],x:[],r:[],d:[]};
      const rand=rnd(a*7321+b*199+7),X=a*500+250,Y=b*500+250;
      const urban=this.route.routes[0].stops.some(s=>{
        const p=this.route.grid.stations[s[0]];return Math.hypot(X-p.x,Y+p.z)<1500;
      });
      const near=[];
      for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){
        for(const [,q] of this.route.grid.get(u+','+v)?.k||[])for(let l=0;l<q.length;l+=3)near.push(q[l]/10+5000*(u-a),q[l+1]/10+5000*(v-b));
      }
      const clear=(x,y,r)=>{for(let j=0;j<near.length;j+=2)if((x-near[j])**2+(y-near[j+1])**2<r*r)return false;return true};
      if(source?.[k]){mountCity(d,source[k],clear,this.towers?.get(k));continue}
      const rect=(x,y,w,h)=>[x,y,x+w,y,x+w,y+h,x,y+h];
      d.a.push([urban?'r':'p',rect(0,0,5000,5000)]);
      // Use repeatable blocks and shelter belts, keeping space around both tracks.
      if(urban){
        for(let row=0;row<=5000;row+=1250)for(let col=0;col<5000;col+=250){
          if(clear(row,col+125,255))d.r.push(['m',86,[row,col,row,col+250]]);
          if(clear(col+125,row,255))d.r.push(['m',86,[col,row,col+250,row]]);
        }
      }else{
        for(let l=0;l<6;l++)d.a.push([rand()<.45?'f':'p',rect(rand()*4000,rand()*4000,900,900)]);
        for(let l=0;l<45;l++){
          const x=100+rand()*120,y=rand()*5000;
          if(clear(x,y,155))d.t.push(x,y,36);
        }
      }
      for(let l=0;l<75;l++){
        const x=rand()*5000,y=rand()*5000;
        if(clear(x,y,145))d.t.push(x,y,36);
      }
      if(urban)for(let x=120;x<4800;x+=625)for(let y=120;y<4800;y+=625){
        if(rand()<.38||!clear(x+150,y+150,390))continue;
        const wx=a*500+x/10,wy=b*500+y/10;
        if(Math.hypot(wx,wy)<320||Math.hypot(wx+590,wy+280)<235)continue;
        d.b.push([36,65+rand()*(Math.hypot(X,Y)<2400?800:135),0,rect(x,y,140+rand()*200,145+rand()*190)]);
      }
    }
    return data;
  }
}
