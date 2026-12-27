// High summer. Crop state is an artistic estimate for the 2024 inventory. Row direction is an estimate from the full field, even when only
// one corner of the field lies in this tile. Values in metres, colours in sRGB.
function field(code){
 const k=Math.abs(code)
 if(k===122)return ['#b7b347','#ead477',7.8,3.3] // cut forage
 if(k===131)return ['#797468','#978e7f',5,1.3]
 if(k>=132&&k<=146)return ['#c19447','#ffe499',6.4,3.1]
 if(k===147)return ['#365524','#86a83a',4.6,2.15]
 // AAFC Annual Crop Inventory 192 is sod. Mowing bands are estimated.
 if(k===192)return ['#60894b','#759e56',10,5]
 if(k===158)return ['#477b43','#a6bc67',6,2.7]
 if(k>=175&&k<=179)return ['#594839','#869043',3.8,1.9]
 if(k===188||k===1001)return ['#98a35d','#36572d',7,3.8]
 // Other fruit gives no evidence for a tree crown or trellis shape.
 if(k===189)return ['#969653','#527138',4,2.1]
 if(k===190||k===1002)return ['#aa995e','#405e2c',3.5,1.45]
 return ['#797468','#978e7f',7,2.6]
}
// The same EN grid sets both the row and the along-row phase. A rounded
// dash gives each orchard tree a separate crown. Vine canopies run almost
// continuously along trellises. Spacings and summer colours are estimates.
function fruitRows(g,S,orchard,ink,spacing,width,along,offset,x0,x1,y0,y1){
 const pitch=orchard ? 5.6:1.8
 const first=Math.ceil((y0+offset-width)/spacing)
 const last=Math.floor((y1+offset+width)/spacing)
 const pass=(w,colour,length,lift)=>{
  g.strokeStyle=colour;g.lineWidth=w;g.lineCap='round';g.globalAlpha=1
  g.lineDashOffset=0;g.setLineDash(length?[length,pitch-length]:[])
  g.beginPath()
  for(let i=first;i<=last;i++){
   const y=i*spacing-offset+lift
   // Extend beyond each fragment so neither cap nor dash restarts on a cut.
   const phase=(orchard ? (i&1)*.5*pitch:0)-.5*length
   const x=Math.floor((x0+along-width-phase)/pitch)*pitch+phase-along
   g.moveTo(x,y);g.lineTo(x1+width,y)
  }
  g.stroke()
 }
 pass(width,ink,orchard ? .55:0,0)
 if(S>=1024)pass(orchard ? 2.3:.64,orchard ? '#759340':'#7f9c45',orchard ? .42:.91,orchard ? .48:.28)
}
export function paintLand(g,d,S){
 if(!d.lp?.length)return
 const scale=S/500
 g.save()
 // East and north, in metres. Clip holes with the even-odd rule.
 g.translate(0,S);g.scale(scale,-scale)
 for(const feature of d.lp){
  const wood=feature[0]==='f',start=wood?1:2
  const [base,ink,spacing,width]=wood?['#6a665a']:field(feature[0])
  const theta=wood?0:feature[1]*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  g.beginPath()
  for(let j=start;j<feature.length;j++){
   const ring=feature[j]
   for(let i=0;i<ring.length;i+=2){
    const x=ring[i]*.1,y=ring[i+1]*.1
    if(i)g.lineTo(x,y);else g.moveTo(x,y)
    if(j===start&&!wood){
     const u=x*c+y*s,v=y*c-x*s
     x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)
    }
   }
   g.closePath()
  }
  g.fillStyle=base;g.fill('evenodd')
  if(wood)continue
  g.save();g.clip('evenodd');g.save();g.rotate(theta)
  const offset=(d.lpOrigin[1]*c-d.lpOrigin[0]*s)*500
  const first=Math.ceil((y0+offset-width)/spacing)
  const rows=(n,w,colour,opacity)=>{
   g.lineWidth=w;g.strokeStyle=colour;g.globalAlpha=opacity;g.beginPath()
   for(let i=first;i*spacing-offset<=y1+width;i++){
    const y=i*spacing-offset+n
    g.moveTo(x0,y);g.lineTo(x1,y)
   }
   g.stroke()
  }
  const crop=Math.abs(feature[0]),orchard=crop===188||crop===1001
  if(orchard||crop===190||crop===1002){
   const along=(d.lpOrigin[0]*c+d.lpOrigin[1]*s)*500
   fruitRows(g,S,orchard,ink,spacing,width,along,offset,x0,x1,y0,y1)
  }else{
   // The soybean crop is planted on a 75 cm pitch. Its narrow soil gaps
   // resolve at 2048 px. At lower resolution retain the averaged green
   // and the wider bands from successive eight-row passes.
   const soy=crop===158
   rows(0,width,ink,soy ? .91 : .9)
   if(soy){
    if(S>=2048){
     g.beginPath();g.strokeStyle='#736c5d';g.globalAlpha=.78;g.lineWidth=.19
     for(let i=Math.ceil((y0+offset-.1)/.75);i*.75-offset<=y1+.1;i++){
      const y=i*.75-offset;g.moveTo(x0,y);g.lineTo(x1,y)
     }
     g.stroke()
    }
   }else if(S>=1024)rows(.67*width,.64,'#4b3925',.65)
  }
  g.restore()
  // A headland and a grassy ditch inside the field, leaving shared tile cuts open.
  g.beginPath()
  for(let j=start;j<feature.length;j++){
   const ring=feature[j]
   for(let i=0;i<ring.length;i+=2){
    const k=(i+2)%ring.length,x=ring[i],y=ring[i+1],u=ring[k],v=ring[k+1]
    if(x===u&&(x===0||x===5000)||y===v&&(y===0||y===5000))continue
    g.moveTo(x*.1,y*.1);g.lineTo(u*.1,v*.1)
   }
  }
  g.lineJoin='round';g.lineCap='round'
  for(const [w,col] of [[10,'#a9955a'],[6,'#687039'],[3,'#374725']]){
   g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  g.restore()
 }
 g.restore()
}
// Use only real field and woodland boundaries, never the tile clipping line.
export function seedMargins(d,q,emit){
 if(q<.5)return
 const step=q>1.5?3.8:7.6
 for(const patch of d.lp){
  const wood=patch[0]==='f'
  const a=patch[wood?1:2]
  for(let i=2;i<a.length;i+=2){
   const x=a[i-2]/10,y=a[i-1]/10,u=a[i]/10,v=a[i+1]/10
   if(x===u&&(x===0||x===500)||y===v&&(y===0||y===500))continue
   const dx=u-x,dy=v-y,length=Math.hypot(dx,dy)
   const stride=wood?step:step*2
   for(let at=stride*.5;at<length;at+=stride){
    const X=x+dx*at/length,Y=y+dy*at/length
    const seed=Math.sin(X*13.1+Y*21.8)*7381,h=seed-Math.floor(seed)
    if(X<1||X>499||Y<1||Y>499||!wood&&h<.5)continue
    emit(X,-Y,h,wood)
   }
  }
 }
}
