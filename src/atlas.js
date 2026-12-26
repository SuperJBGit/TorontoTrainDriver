import './atlas.css';
import sheppard from './subway/line.json';
import yonge from './subway/lines/1.json';
import bloor from './subway/lines/2.json';
import eglinton from './subway/lines/5.json';
import finch from './subway/lines/6.json';
import {profile} from './subway/profile.js';
import map from './atlas.json';
import network from './network.json';

const colours={lw:'#fa9c67',lwh:'#ffc491',le:'#fb7185',st:'#bda4ff',br:'#7bbaff',mi:'#f5cf64',rh:'#59d7cb',ki:'#92d877',ha:'#ed9ccc'};
const layers={rail:['Main tracks','#a1b6b4'],service:['Yards and sidings','#879492'],subway:['Subway','#ffcf68'],lrt:['Light rail','#e69abe']};
const path=lines=>{
  const p=new Path2D();
  for(const q of lines){
    p.moveTo(q[0],-q[1]);
    for(let i=2;i<q.length;i+=2)p.lineTo(q[i],-q[i+1]);
  }
  return p;
};
const base=Object.fromEntries([...Object.keys(layers),'water','shore'].map(k=>[k,path(map[k])]));
// The West Harbour service shares the Niagara line to its terminal.
// Coordinates are delta-coded in centimetres. Stop distances are metres.
const mapRows=Object.entries(network);
const west=network.lw,terminal=west.labels.indexOf('West Harbour');
if(terminal>=0){
  const st=west.st.slice(0,terminal+1),xy=west.xy.slice(0,2);
  let remaining=st.at(-1)*100;
  for(let i=2;i<west.xy.length&&remaining>0;i+=2){
    const dx=west.xy[i],dy=west.xy[i+1],length=Math.hypot(dx,dy);
    if(!length)continue;
    const k=Math.min(1,remaining/length);
    xy.push(dx*k,dy*k);remaining-=length;
  }
  mapRows.splice(mapRows.findIndex(([id])=>id==='lw')+1,0,['lwh',{name:'West Harbour',xy,st,labels:west.labels.slice(0,terminal+1)}]);
}
const routes=mapRows.map(([id,{name,xy,st,labels}])=>{
  const q=[],stops=[];let x=0,y=0,len=0;
  for(let i=0;i<xy.length;i+=2){
    x+=xy[i]/100;y+=xy[i+1]/100;
    if(i)len+=Math.hypot(xy[i],xy[i+1])/100;
    if(len+1e-5>=st[stops.length])stops.push([labels[stops.length],x,y]);
    if(i%8===0||i===xy.length-2)q.push(x,y);
  }
  return {id,name:id==='lw'?'Lakeshore West · Niagara Falls':name,stops,km:Math.round((st.at(-1)-st[0])/1000),path:path([q]),color:colours[id]};
});
// Project the scheduled shape into the same local metres as tools/common.py.
// The map is independent of the subway renderer and its WebGL resources.
const phi=43.67*Math.PI/180,mlat=111132.92-559.82*Math.cos(2*phi)+1.175*Math.cos(4*phi)
const mlon=111412.84*Math.cos(phi)-93.5*Math.cos(3*phi)
const rail4=sheppard.points.map(([lat,lon])=>[(lon+79.381)*mlon,(lat-43.6445)*mlat])
const chain=[0]
for(let j=1;j<rail4.length;j++)chain.push(chain.at(-1)+Math.hypot(rail4[j][0]-rail4[j-1][0],rail4[j][1]-rail4[j-1][1]))
const subwayStops=sheppard.stops.map(({name,s})=>{
 const m=s/sheppard.stops.at(-1).s*chain.at(-1)
 const j=Math.max(1,chain.findIndex(d=>d>=m)),u=(m-chain[j-1])/(chain[j]-chain[j-1])
 return [name,...rail4[j].map((b,i)=>u*b+(1-u)*rail4[j-1][i])]
})
routes.unshift({id:'ttc4',name:'4 · Sheppard',stops:subwayStops,km:5.35,path:path([rail4.flat()]),color:'#f06aea'})
// The atlas is lazy-loaded. Use station centres and omit the tracks past
// each terminal instead of extending the highlighted line into the tail tracks.
function subwayRoute(data){
 const route=profile(data,0),first=route.stops[0].s,last=route.stops.at(-1).s
 const point=s=>{const [x,,z]=route.pos(0,0,s);return [x,-z]}
 const stops=route.stops.map(st=>[st.name,...point(st.s)])
 const xy=point(first)
 for(let i=0;i<route.dist.length;i++){
  if(route.dist[i]>first&&route.dist[i]<last)xy.push(data.track[0][3*i],data.track[0][3*i+1])
 }
 xy.push(...point(last))
 return {id:'ttc'+data.id,name:data.id+' · '+data.name,stops,km:+((last-first)/1000).toFixed(2),path:path([xy]),color:data.colour}
}
routes.unshift(subwayRoute(yonge),subwayRoute(bloor));routes.splice(routes.findIndex(r=>r.id==='ttc4')+1,0,subwayRoute(eglinton),subwayRoute(finch))
const subway=r=>r.id.startsWith('ttc')
export function openAtlas(id,choose){
  if(document.getElementById('subwayLines')?.getAttribute('aria-pressed')==='true')id=document.getElementById('subwayLines').dataset.route||'ttc4'
  const dlg=document.createElement('dialog');dlg.id='atlas';
  dlg.setAttribute('aria-label','Toronto rail map');
  dlg.innerHTML=`<aside><h2>Toronto rail map</h2>
    <div class="eyebrow">Subway and full GO previews</div>
    <div class="choices">${routes.map(r=>`<button><b style="background:${r.color}"></b>${r.name}<small>${r.km} km</small></button>`).join('')}</div>
    <div class="eyebrow">Map layers</div>
    <div class="layers">${Object.entries(layers).map(([key,[title,color]])=>`<label><input type="checkbox" checked value="${key}" style="accent-color:${color}">${title}</label>`).join('')}</div>
    <p class="note">Drag to move and scroll to zoom. Grey tracks and transit layers are for reference. Streetcars are excluded.</p></aside>
    <div class="view"><canvas aria-label="Rail lines around Toronto"></canvas>
    <nav><button data-city>Toronto</button><button data-fit>Fit route</button><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Close map">×</button></nav>
    <div class="info"><div><strong></strong><span></span></div><button id="chooseDrive">Select route</button></div>
    <div class="credit">© OpenStreetMap contributors · ODbL · TTC open data</div></div>`;
  document.body.append(dlg);
  const c=dlg.querySelector('canvas'),g=c.getContext('2d'),buttons=dlg.querySelectorAll('.choices button');
  let fitted=false,active=routes.find(r=>r.id===id)||routes.find(r=>!subway(r)),cx=0,cy=0,k=1,w,h,drag;
  const paint=()=>{
    const d=Math.min(2,devicePixelRatio);
    w=c.clientWidth;h=c.clientHeight;
    if(!w||!h)return;
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
    g.setTransform(d,0,0,d,0,0);g.fillStyle='#1c3230';g.fillRect(0,0,w,h);
    g.save();g.translate(w/2-cx*k,h/2+cy*k);g.scale(k,k);
    const stroke=(p,color,width)=>{g.strokeStyle=color;g.lineWidth=width/k;g.stroke(p)};
    g.fillStyle='#142a3d';g.fill(base.water,'evenodd');stroke(base.shore,'#416575',1);
    g.lineCap=g.lineJoin='round';
    for(const o of dlg.querySelectorAll('input:checked'))stroke(base[o.value],layers[o.value][1],o.value==='service'?.8:o.value==='rail'?1.25:2.5);
    const showSubway=dlg.querySelector('input[value=subway]').checked;
    for(const r of routes)if(r!==active&&(showSubway||!subway(r)))stroke(r.path,r.color+'b0',2.4);
    stroke(active.path,'#10201e',7);stroke(active.path,active.color,4);
    g.restore();
    const X=x=>(x-cx)*k+w/2,Y=y=>(cy-y)*k+h/2,occupied=[];
    const dot=(x,y,color,r)=>{g.beginPath();g.arc(X(x),Y(y),r,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='#182220';g.lineWidth=1.6;g.stroke()};
    const label=([s,x,y],color,font)=>{
      g.font=font+'px "Segoe UI",sans-serif';g.textBaseline='middle';
      const a=X(x),b=Y(y),m=g.measureText(s).width;
      for(const [l,t] of [[a+9,b],[a-m-9,b],[a-m/2,b-16],[a-m/2,b+16]]){
        if(l<4||l+m>w-4||t<62||t>h-125||occupied.some(([u,v,z])=>Math.abs(v-t)<(z-u<=6?11:18)&&l<z+5&&l+m>u-5))continue;
        occupied.push([l,t,l+m]);g.strokeStyle='#132625';g.lineWidth=3;g.strokeText(s,l,t);g.fillStyle=color;g.fillText(s,l,t);break;
      }
    };
    const stops=active.stops;
    for(const [,x,y] of stops){dot(x,y,'#fffae8',k<.009?3:4.6);occupied.push([X(x)-3,Y(y),X(x)+3])}
    for(const s of [stops[0],stops.at(-1),...stops.slice(1,-1)])label(s,'#fff8ea',14);
    if(k>.009&&showSubway)for(const s of map.stations){
      if(subway(active)&&stops.some(([name,x,y])=>name===s[0]||Math.hypot(s[1]-x,s[2]-y)<125))continue;
      dot(s[1],s[2],'#ffcf68',2.5);if(k>.045)label(s,'#ead5a7',12);
    }
    if(k<.04)label(['L A K E   O N T A R I O',5400,-5700],'#85acbf',12);
    const unit=[20000,10000,5000,2000,1000,500,200,100,50].find(u=>u*k<100)||50;
    g.fillStyle='#d6e4de';g.fillRect(16,41,unit*k,2);g.font='12px system-ui';g.fillText(unit>=1000?unit/1000+' km':unit+' m',16,28);
  };
  const city=()=>{fitted=false;cx=0;cy=6800;k=Math.min(c.clientWidth/53500,c.clientHeight/41500);paint()};
  const fit=()=>{
    fitted=true;const xs=active.stops.map(s=>s[1]),ys=active.stops.map(s=>s[2]);
    const bounds=a=>[Math.min(...a),Math.max(...a)];
    const [l,r]=bounds(xs),[b,t]=bounds(ys);
    k=Math.max(.0007,Math.min((c.clientWidth-94)/(r-l+2500),Math.max(100,c.clientHeight-217)/(t-b+2500)));
    cx=(l+r)/2;cy=(t+b)/2-32/k;paint();
  };
  const select=r=>{
    active=r;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',routes[i]===r));
    dlg.querySelector('strong').textContent=(subway(r)?r.stops[0][0]:'Union')+' to '+r.stops.at(-1)[0];
    dlg.querySelector('.info span').textContent=r.name+' · '+r.km+' km · '+r.stops.length+' stops';
  };
  buttons.forEach((b,i)=>b.onclick=()=>{select(routes[i]);fit()});
  dlg.querySelectorAll('input').forEach(o=>o.onchange=paint);
  const zoom=(rate,x=w/2,y=h/2)=>{
    const z=Math.max(.0007,Math.min(.55,k*rate));
    cx+=(x-w/2)*(1/k-1/z);cy-=(y-h/2)*(1/k-1/z);k=z;paint();
  };
  const nav=dlg.querySelectorAll('nav button');
  [city,fit,()=>zoom(1.5),()=>zoom(1/1.5),()=>dlg.close()].forEach((f,i)=>nav[i].onclick=f);
  c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.2),e.offsetX,e.offsetY)};
  c.onpointerdown=e=>{drag=[cx,cy,e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(drag){cx=drag[0]-(e.clientX-drag[2])/k;cy=drag[1]+(e.clientY-drag[3])/k;paint()}};
  c.onpointercancel=c.onpointerup=()=>drag=null;
  dlg.querySelector('#chooseDrive').onclick=()=>{dlg.close();if(subway(active)){
    const tab=document.getElementById('subwayLines');tab.dataset.route=active.id;tab.click()
  }else choose(active.id)};
  const ro=new ResizeObserver(()=>fitted?fit():city());dlg.onclose=()=>{ro.disconnect();dlg.remove()};
  dlg.showModal();select(active);buttons[routes.indexOf(active)].scrollIntoView({block:'nearest',inline:'nearest'});if(subway(active))fit();else city();ro.observe(c);
}
