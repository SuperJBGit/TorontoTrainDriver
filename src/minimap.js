// Location minimap, north up. Draws streets, buildings, water and tracks from the map tiles already loaded for the 3D view
const TS=500,PX=192,C={bg:'#262c2b',p:'#2f3f31',f:'#2c3d2f',w:'#2d5068',a:'#3b4140',r:'#2d3231',b:'#434c4b',s:'#3a4241',m:'#566060',M:'#6d7775',rail:'#a3aaa5'};
const LOOK={R:'#ff5a46',Y:'#ffc02e',FY:'#ffc02e',G:'#3dff7a'};
export const MODES=['near','line','off'];
export class MiniMap{
  constructor(el){this.el=el;this.c=el.querySelector('canvas');this.cap=el.querySelector('span');this.g=this.c.getContext('2d');let m=null;try{m=localStorage.getItem('toronto-train-map')}catch{}this.mode=MODES.includes(m)?m:'near';el.onclick=()=>{this.next();el.blur()};window.addEventListener('resize',()=>this.show());this.show()}
  next(){this.mode=MODES[(MODES.indexOf(this.mode)+1)%3];try{localStorage.setItem('toronto-train-map',this.mode)}catch{}this.show();return this.mode}
  show(){
    const off=this.mode==='off',full=this.mode==='line',el=this.el;
    el.classList.toggle('full',full);
    this.c.style.display=off?'none':'block';
    this.cap.textContent=off?'Map · M':'';
    el.title=off?'Show nearby streets (M)':full?'Collapse map (M)':'Show entire route (M)';
    el.setAttribute('aria-label',el.title);
    // Keep a way back for touch users. Leave the throttle and timetable visible.
    const narrow=innerWidth<520,space=Math.max(96,innerWidth-232);
    el.style.width=off?'82px':narrow?Math.min(space,full?260:138)+'px':full?'min(390px, 48vw)':'';
    el.style.height=off?'31px':full?'min(300px, 40dvh)':'';
    const shortWide=innerHeight<=460&&innerWidth>820
    el.style.display=shortWide?'block':'';
    if(shortWide&&!off)el.style.height='min(150px, 34dvh)';
    if(full&&innerWidth>820){
      el.style.left='294px';el.style.transform='';el.style.bottom='132px';
      el.style.width='min(390px, calc(100vw - 580px))';
    }else{
      // The keyboard guide takes the upper right on short desktop windows.
      el.style.left=shortWide?'228px':''
      el.style.transform=el.style.bottom=''
    }
    this.cap.style.fontSize=innerWidth<540?'10px':'12px';
    if(this.view&&!off)this.draw(this.view);
  }
  /** one 500 m tile as a small picture, made once */
  tile(t){if(t.pic)return t.pic;const d=t.md;let c;if(!d||this.made>=4)return null;this.made++;c=document.createElement('canvas');c.width=c.height=PX;const g=c.getContext('2d'),k=PX/5000,run=(q,n,s,z)=>{g.beginPath();for(let i=0;i<q.length;i+=n)g.lineTo(q[i]*s,PX-q[i+1]*s);if(z)g.closePath()};
    g.fillStyle=C.bg;g.fillRect(0,0,PX,PX);g.lineJoin='round';for(const[t,q]of d.a){g.fillStyle=C[t]||C.bg;run(q,2,k,1);g.fill()}
    for(const t of['v','s','m','M']){g.strokeStyle=t==='v'?C.w:C[t];for(const[u,w,q]of d.r)if(u===t){g.lineWidth=Math.max(t==='s'?.7:1.3,w*k);run(q,2,k);g.stroke()}}
    g.fillStyle=C.b;for(const b of d.b){run(b[3],2,k,1);g.fill()}
    // Original ground outlines retained when a whole building moves to skyline.json.
    if(d.bh)for(const q of d.bh){run(q,2,k,1);g.fill()}
    g.strokeStyle=C.rail;g.lineWidth=.8;for(const r of d.k){run(r[1],3,k/10);g.stroke()}
    t.md=null;return t.pic=c}
  /** Both lake shores are inside the extended map. Colour only mapped water. */
  lake(f){
    if(this.lk?.f===f)return this.lk
    const [nx,ny,cs,x0,y0]=f,c=document.createElement('canvas')
    c.width=nx;c.height=ny
    const g=c.getContext('2d'),I=g.createImageData(nx,ny)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(f[5+j*nx+i]<-400)
      I.data.set([45,80,104,255],((ny-1-j)*nx+i)*4)
    // At 125 m a shoreline cell can cover both the lake and dry railway.
    // Round these mixed pixels toward land only on the overview map.
    // The near map and 3D water keep the actual shoreline.
    if(cs===125)for(const [x,y] of [
      [-40875,-39500],[-41000,-39750],[-41000,-40625],[-40875,-40875],[-40750,-41125],
      [19125,13625],[19250,13750],[19625,14125],[19750,14250],[20000,14625],
      [20250,15000],[21000,16125],[21125,16375]
    ]){
      const i=(x-x0)/cs,j=(y-y0)/cs
      if(i>=0&&i<nx&&j>=0&&j<ny&&Number.isInteger(i)&&Number.isInteger(j))
        I.data[((ny-1-j)*nx+i)*4+3]=0
    }
    g.putImageData(I,0,0)
    return this.lk={f,c,x:x0-cs/2,n:y0+(ny-.5)*cs,w:nx*cs,h:ny*cs}
  }
  draw(view){const {R,W,sim,others,accent}=this.view=view;if(this.mode==='off')return;const r=this.c.getBoundingClientRect(),D=Math.min(devicePixelRatio,2),w=r.width,h=r.height;if(!w)return;if(this.c.width!==Math.round(w*D)||this.c.height!==Math.round(h*D)){this.c.width=Math.round(w*D);this.c.height=Math.round(h*D)}
    const g=this.g,P=sim.path,s=sim.tr.s,near=this.mode==='near',p=P.at(s),f=P.dir(s);let k,cx,cy; // k = pixels per metre, centre in metres east and north
    if(near){
      // A north/south consist reaches its length plus the look-ahead
      // from map centre. Reserve the outline too, even on short phones.
      const ahead=140
      k=Math.min(w/1150,Math.max(1,h/2-4)/(sim.len+ahead))
      cx=p.x+f.x*ahead;cy=-p.z-f.z*ahead
    }
    else{const b=this.box?.P===P?this.box:this.box=(()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<P.n;i++){a=Math.min(a,P.x[i]);b=Math.max(b,P.x[i]);c=Math.min(c,-P.z[i]);d=Math.max(d,-P.z[i])}return{P,a,b,c,d}})();k=Math.min((w-(w<170?30:64))/(b.b-b.a),(h-62)/(b.d-b.c));cx=(b.a+b.b)/2;cy=(b.c+b.d)/2}
    const X=x=>w/2+(x-cx)*k,Y=n=>h/2-(n-cy)*k,line=(q,a,b,st)=>{const n=Math.max(1,Math.ceil((b-a)/st));g.beginPath();for(let i=0;i<=n;i++){const o=q.at(a+(b-a)*i/n);g.lineTo(X(o.x),Y(-o.z))}g.stroke()};
    g.setTransform(D,0,0,D,0,0);g.fillStyle=C.bg;g.fillRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';
    if(!near&&W.farD){const l=this.lake(W.farD);g.drawImage(l.c,X(l.x),Y(l.n),l.w*k,l.h*k)}
    if(!near){
      g.strokeStyle='#ffffff0c';g.lineWidth=1;g.beginPath();
      for(let x=0;x<w;x+=32){g.moveTo(x,0);g.lineTo(x,h)}
      for(let y=0;y<h;y+=32){g.moveTo(0,y);g.lineTo(w,y)}
      g.stroke();
    }
    if(near){this.made=0;for(const t of W.tiles.values()){const x=X(t.i*TS),y=Y((t.j+1)*TS),z=TS*k;if(x>w||y>h||x+z<0||y+z<0)continue;const c=this.tile(t);if(c)g.drawImage(c,x,y,z+.6,z+.6)}}
    // the route: driven part dim, the rest in the line's colour
    const A=near?Math.max(0,s-1000):0,B=near?Math.min(P.len,s+1200):P.len,st=near?12:60;g.lineWidth=near?3:4;g.globalAlpha=.42;g.strokeStyle=accent;if(s>A)line(P,A,s,st);g.globalAlpha=1;if(B>s)line(P,s,B,st);
    for(const o of others)if(o.on){g.strokeStyle='#e9ece6';g.lineWidth=near?4:5;const e=Math.min(o.s,o.path.len);line(o.path,Math.max(0,near?e-o.len:e-1),e,12)}
    // stations
    g.font='600 11px "Segoe UI",system-ui,sans-serif';g.textBaseline='middle';
    const scale=[0,h-25,88,h]
    let showScale=near
    const used=[[w-28,0,w,30],near?scale:[0,h-24,w,h],[X(p.x)-10,Y(-p.z)-10,X(p.x)+10,Y(-p.z)+10]],text=(t,x,y,right,priority)=>{
      const width=g.measureText(t).width
      let m=priority?Math.min(width,w-12):width,q=null,rows=[t],half=7
      const candidates=right?[[9,0],[-m-9,0],[-m/2,-14],[-m/2,14],[13,-13],[-m-13,-13],[13,13],[-m-13,13],[1e3,-15],[1e3,15]]:[[-m/2,-14],[-m/2,14],[9,0],[-m-9,0],[13,-13],[-m-13,-13],[13,13],[-m-13,13],[1e3,-15],[1e3,15]];
      // At junctions or when the arrow covers the stop, use the nearest free row.
      if(priority)for(let d=19;d<h;d+=4)candidates.push([1e3,-d],[1e3,d]);
      const place=(a,b,replaceScale=false)=>{
        const l=[a-2,b-half,a+m+2,b+half]
        if(a<4||a+m>w-4||b<9||b>h-9)return false
        if(used.some(o=>!(replaceScale&&o===scale)&&l[0]<o[2]&&l[2]>o[0]&&l[1]<o[3]&&l[3]>o[1]))return false
        if(replaceScale)showScale=false
        q=[a,b];used.push(l);return true
      }
      for(const [u,v] of candidates){
        const a=u===1e3?Math.max(5,Math.min(w-5-m,x-m/2)):x+u
        if(place(a,y+v))break
      }
      // A landscape phone can have only 70 px of height. Try both
      // edges before giving the scale's row to the next stop.
      if(near&&priority&&!q){
        const edge=(b,desired,minRatio=.7)=>{
          const replace=b>h/2
          const row=used.filter(o=>!(replace&&o===scale)&&o[1]<b+half&&o[3]>b-half)
          row.sort((a,b)=>a[0]-b[0])
          let left=5,start=5,space=0
          // Include the space after the final obstacle.
          for(const box of [...row,[w-3,w]]){
            const gap=box[0]-2-left
            if(gap>space){start=left;space=gap}
            left=Math.max(left,box[2]+2)
          }
          m=Math.min(desired,space)
          return m>=Math.min(desired*minRatio,64)&&place(Math.max(start,Math.min(start+space-m,x-m/2)),b,replace)
        }
        if(!(t.includes(' ')?[9,h-9,14,h-14]:[9,h-9,14,h-14,19,h-19,24,h-24,29,h-29]).some(y=>edge(y,width,t.includes(' ') ? .70 : .60))&&t.includes(' ')){
          // Two short rows can fit beside a signal on a 70 px map.
          const split=t.indexOf(' ')
          rows=[t.slice(0,split),t.slice(split+1)]
          half=13
          const widest=Math.max(...rows.map(r=>g.measureText(r).width))
          const bands=[15,h-15,22,h-22,29,h-29]
          // On a short phone map the arrow and two signals can leave just
          // 40 px beside them. Keep both words visible in a narrow gap.
          if(!bands.some(b=>edge(b,widest)))bands.some(b=>edge(b,widest,.60))
        }
      }
      if(!q)return
      if(!near){
        const tx=Math.max(q[0],Math.min(q[0]+m,x)),ty=q[1],d=Math.hypot(tx-x,ty-y);
        if(d>12){g.strokeStyle='#bccacb';g.lineWidth=1;g.beginPath();g.moveTo(x+(tx-x)*6/d,y+(ty-y)*6/d);g.lineTo(tx,ty);g.stroke()}
      }
      g.strokeStyle='rgba(20,24,24,.9)';g.lineWidth=3.5;g.fillStyle='#f2f1ea'
      rows.forEach((r,i)=>{
        const top=q[1]+(i-(rows.length-1)/2)*12
        g.strokeText(r,q[0],top,m);g.fillText(r,q[0],top,m)
      })
    };
    const ends=sim.stops.map((o,i)=>{const mid=P.at(near?(o.a+o.b)/2:o.s),x=X(mid.x),y=Y(-mid.z);return{o,i,x,y}}).filter(e=>e.x>-5&&e.x<w+5&&e.y>-5&&e.y<h+5);
    for(const{o,i,x,y}of ends){
      const key=near||i===sim.stopI||!i||i===sim.stops.length-1;
      used.push([x-5,y-5,x+5,y+5]);g.beginPath();g.arc(x,y,near?5:key?4:2.4,0,7);g.fillStyle=i<sim.stopI||o.arr?accent:'#1a1f20';g.fill();g.lineWidth=2;g.strokeStyle='#f2f1ea';g.stroke()}
    if(near&&view.showSignals!==false){const n=sim.next;if(n&&n.s-s<1200){const o=P.at(n.s),x=X(o.x),y=Y(-o.z);used.push([x-5,y-5,x+5,y+5]);g.beginPath();g.arc(x,y,4,0,7);g.fillStyle=LOOK[n.asp]||'#888';g.fill();g.lineWidth=1.5;g.strokeStyle='#111';g.stroke()}}
    // your train: its real length, with an arrow at the front
    if(near){g.lineWidth=7;g.strokeStyle='#1b1006';line(P,Math.max(0,s-sim.len),s,12);g.lineWidth=4.5;g.strokeStyle='#ff9048';line(P,Math.max(0,s-sim.len),s,12)}
    g.save();g.translate(X(p.x),Y(-p.z));g.rotate(Math.atan2(f.x,-f.z));g.beginPath();g.moveTo(0,-9);g.lineTo(6.5,6);g.lineTo(0,3);g.lineTo(-6.5,6);g.closePath();g.fillStyle='#ff9048';g.strokeStyle='#1b1006';g.lineWidth=2.5;g.stroke();g.fill();g.restore();
    // Keep the scale caption clear of both ends of the train.
    const tail=near&&P.at(Math.max(0,s-sim.len))
    const tailUnderScale=near&&X(tail.x)-4<scale[2]&&Y(-tail.z)+4>scale[1]
    if(tailUnderScale||near&&used.some(o=>o!==scale&&o[0]<scale[2]&&o[2]>0&&o[3]>scale[1]&&o[1]<h)){
      showScale=false
      used.splice(used.indexOf(scale),1)
    }
    const priority=i=>i===sim.stopI?0:!i||i===sim.stops.length-1?1:2;
    ends.sort((a,b)=>priority(a.i)-priority(b.i));
    for(const{o,x,y,i}of ends)text(o.name,x,y,Math.abs(f.z)>Math.abs(f.x),i===sim.stopI);
    const first=sim.stops[0].s,total=sim.stops.at(-1).s-first;
    const t=near?'':w<135?Math.round(100*Math.max(0,Math.min(total,s-first))/total)+'% complete':(Math.max(0,Math.min(total,s-first))/1000).toFixed(1)+' of '+(total/1000).toFixed(1)+' km';if(this.cap.textContent!==t)this.cap.textContent=t;
    if(showScale){const m=200*k;g.lineCap='butt';g.strokeStyle='rgba(20,24,24,.8)';g.lineWidth=5;g.beginPath();g.moveTo(9,h-11);g.lineTo(11+m,h-11);g.stroke();g.strokeStyle='#f2f1ea';g.lineWidth=2;g.beginPath();g.moveTo(10,h-15);g.lineTo(10,h-11);g.lineTo(10+m,h-11);g.lineTo(10+m,h-15);g.stroke();g.fillText('200 m',16+m,h-12)}
    g.fillStyle='rgba(20,24,24,.75)';g.beginPath();g.arc(w-15,15,10,0,7);g.fill();g.fillStyle='#f2f1ea';g.textAlign='center';g.fillText('N',w-15,17);g.textAlign='left';g.beginPath();g.moveTo(w-15,6.5);g.lineTo(w-12,10.5);g.lineTo(w-18,10.5);g.fill()}
}
