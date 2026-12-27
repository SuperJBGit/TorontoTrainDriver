// Six 1.5 m rings. R encodes concrete reflectance, GB stores the two
// tangent components of a relief normal derived from the formwork marks.
// These sizes and seams are estimates, with no photographic pixels.
export function precast(T,relief){
 const w=1024,h=512,c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true})
 let seed=7148
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#bdbdbd';g.fillRect(0,0,w,h)
 const back=(x,y,r,ink)=>{
  const wash=g.createRadialGradient(x,y,0,x,y,r)
  wash.addColorStop(0,ink);wash.addColorStop(1,ink.slice(0,7)+'00')
  g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let n=0;n<1200;n++){
  const x=rand()*w,y=rand()*h,r=1+rand()**3*29
  back(x,y,r,rand()<.62?'#10101010':'#ffffff16')
 }
 for(let n=0;n<6;n++){
  const y=h*n/6,p=w/7,d=h/6
  for(let j=-1;j<7;j++){
   const x=(j+.5*(n%2))*p
   g.fillStyle=rand()<.5?'#14141410':'#ffffff1f'
   g.fillRect(x,y,p,d)
   g.fillStyle='#515151';g.fillRect(x,y,1.15,d)
   g.fillStyle='#dedede';g.fillRect(x+1.15,y,.85,d)
   for(const f of [.18,.5,.82]){
    for(const t of [.12,.88]){
     const u=x+f*p,v=y+t*d
     back(u,v,5,'#12121254')
     const sign=Math.sign(w/2-u),length=sign*(4+rand()*19)
     const run=g.createLinearGradient(u,v,u+length,v)
     run.addColorStop(0,'#42332147');run.addColorStop(1,'#42332100')
     g.fillStyle=run;g.fillRect(u,v-.7,length,1.4)
     g.fillStyle='#e0e0e0';g.beginPath();g.arc(u,v+1,2,0,Math.PI*2);g.fill()
     g.fillStyle='#373737';g.beginPath();g.arc(u,v,2,0,Math.PI*2);g.fill()
    }
    if(f!==.5){
     g.fillStyle='#393939';g.fillRect(x+f*p-4,y+d*.48,8,2.3)
    }
   }
  }
  g.fillStyle='#454545';g.fillRect(0,y,w,1.4)
  g.fillStyle='#efefef';g.fillRect(0,y+1.4,w,.9)
 }
 const pixels=g.getImageData(0,0,w,h).data,out=new Uint8Array(relief?pixels.length:w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4
  out[relief?k:k>>2]=Math.max(0,Math.min(255,pixels[k]+rand()*13-7))
  if(!relief)continue
  out[k+1]=128+(pixels[4*(y*w+((x-1)&1023))]-pixels[4*(y*w+((x+1)&1023))])*.39
  out[k+2]=128+(pixels[4*(((y-1)&511)*w+x)]-pixels[4*(((y+1)&511)*w+x)])*.39
  out[k+3]=255
 }
 const m=new T.DataTexture(out,w,h,relief?T.RGBAFormat:T.RedFormat)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true
 m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.anisotropy=4;m.needsUpdate=true
 return m
}
