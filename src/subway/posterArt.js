// One material per line. The original map keeps its art ID, size and lettering.
// The 3:2 frames stretch the narrower atlas cells back to their design aspect.
export const POSTERS=[0,1,2,3,4,5,7,8,9,10],MAP_ART=6
export const CELL=320,MAP_WIDTH=768,SHEET=CELL*POSTERS.length+MAP_WIDTH
export function cell(art){
 if(art===MAP_ART)return [(SHEET-MAP_WIDTH)/SHEET,1]
 const i=POSTERS.indexOf(art)
 return [i*CELL/SHEET,(i+1)*CELL/SHEET]
}

// Original illustrated ads for fictional events. No imported fonts or images.
// Paint one board at a time. The map is lettered on the final sheet separately.
export function paintPosters(sheet){
 const board=document.createElement('canvas')
 board.width=384;board.height=256
 const g=board.getContext('2d'),paper='#fff4d8',ink='#182237'
 function rect(c,x=0,y=0,w=384,h=256){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(c,x,y,a,b=a,angle=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,angle,0,2*Math.PI);g.fill()
 }
 function path(c,...points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1])
  g.closePath();g.fillStyle=c;g.fill()
 }
 function stroke(c,w,...points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1])
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function label(c,t,x,y,size,width,font='bold Arial',align='left'){
  const i=font.lastIndexOf(' ')
  g.font=font.slice(0,i)+' '+size+'px '+font.slice(i+1)
  g.fillStyle=c;g.textAlign=align;g.fillText(t,x,y,width)
 }
 function star(c,x,y,r){
  path(c,x,y-r,x+r*.22,y-r*.2,x+r,y,x+r*.22,y+r*.2,x,y+r,x-r*.22,y+r*.2,x-r,y,x-r*.22,y-r*.2)
 }
 const designs=[
  // Sunset over the harbour, with the city behind the water.
  ()=>{
   const navy='#152f49'
   rect('#ff995c')
   oval('#ffe798',285,111,71)
   for(let i=0;i<24;i++){
    const h=8+(i*23%37)
    rect('#6e4653',i*17,172-h,15,h)
   }
   path(navy,267,170,275,69,278,69,284,170)
   rect(navy,275,24,3,69);oval(navy,276,81,21,6)
   rect(navy,262,83,28,5);rect(navy,0,164,384,92)
   for(let i=0;i<6;i++)rect('#ffab69',250+(i*13%30),171+i*10,65-i*8,3)
   path(paper,309,178,356,178,347,187,316,187)
   path(paper,330,138,330,174,310,174);path(paper,334,147,348,174,334,174)
   label(navy,'ISLAND',24,75,61,208)
   label(navy,'SAIL',24,132,65,184)
   label(paper,'TORONTO HARBOUR',25,203,19,210)
   label('#ffb67f','Every Friday at dusk',25,228,17,196,'italic Georgia')
  },
  // Illustrated flower-market broadside.
  ()=>{
   const green='#134e36'
   rect('#f7edb7')
   for(const [x,y,r,c] of [[318,159,54,'#ea462a'],[279,62,49,'#9855af'],[227,161,36,'#ff8326']]){
    stroke(green,6,x,y,x-15,256)
    oval(green,x-26,y+r+16,28,10,.68)
    for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     oval(c,x+Math.cos(a)*r*.57,y+Math.sin(a)*r*.57,r*.49,r*.26,a)
    }
    oval(green,x,y,r*.24)
   }
   label(green,'JUNCTION',22,40,18,160)
   label(green,'In full',18,102,59,190,'italic bold Georgia')
   label(green,'bloom',18,159,59,167,'italic bold Georgia')
   rect(green,22,179,157,3)
   label(green,'FLOWER MARKET',22,204,17,164)
   label(green,'Sundays in May',22,226,17,156,'italic Georgia')
  },
  // Rooftop cinema. The perforations double as a border.
  ()=>{
   const plum='#28192f',mint='#93edd6'
   rect(plum)
   for(let x=16;x<374;x+=25)for(const y of [16,232])rect('#946a9e',x,y,14,8)
   path('#613e6f',116,122,364,47,364,198,116,143)
   oval(mint,73,95,32);oval(mint,132,89,24)
   for(const x of [73,132])for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,r=x===73?18:13
    oval(plum,x+r*Math.sin(a),(x===73?95:89)+r*Math.cos(a),6)
   }
   rect('#ff6459',44,127,97,45);path(mint,143,140,168,126,168,167,143,154)
   stroke(mint,5,58,205,92,173,128,205)
   label(paper,'ROOF',186,121,53,167)
   label(paper,'REELS',186,165,51,167)
   label(mint,'PARKDALE  /  JULY',180,216,17,182)
  },
  // Swim club. A diagonal silhouette cuts through the wave crests.
  ()=>{
   const blue='#044d92',aqua='#39dad3'
   rect(blue)
   oval('#ffc742',293,90,68)
   path(aqua,0,199,384,96,384,256,0,256)
   for(let i=0;i<4;i++)stroke(blue,5,0,211+i*16,384,108+i*16)
   oval(paper,296,121,21);path(paper,188,155,238,81,275,106,266,118,242,105,230,131,271,140)
   stroke(blue,6,298,113,314,113)
   label(paper,'DIVE',20,82,74,194,'italic bold Arial')
   label(paper,'IN!',23,151,76,111,'italic bold Arial')
   rect(blue,0,202,384,54)
   label(paper,'LAKESHORE SWIM CLUB',23,232,21,332)
  },
  // Night kitchen. Steam, crossed chopsticks and a scalloped bowl.
  ()=>{
   const red='#bc2d20',gold='#ffcd61'
   rect(red)
   stroke(gold,6,207,30,317,170);stroke(gold,6,236,17,319,170)
   for(const x of [290,311,332])stroke(paper,4,x,81,x-7,66,x,51,x-6,36)
   for(const [x,y] of [[244,139],[286,123],[324,141]]){
    oval(paper,x,y,32,23)
    for(let j=-1;j<=1;j++)stroke('#cf7440',3,x+j*11,y-19,x+j*6,y-7)
   }
   oval(ink,284,152,84,14)
   path(ink,200,152,368,152,337,201,316,214,252,214,230,201)
   rect(gold,251,215,68,7);stroke(gold,5,211,168,284,176,357,168)
   label(gold,'SPADINA',24,49,21,163)
   label(paper,'After',22,113,61,175,'bold Georgia')
   label(paper,'Dark',22,167,61,163,'bold Georgia')
   label(gold,'DUMPLING SOCIAL',22,221,18,191)
  },
  // A little stack of three hardbacks, titles printed along the spines.
  ()=>{
   rect('#efbfcb')
   for(const [x,y,w,c,t] of [[52,32,296,'#174967','BOOKS'],[29,95,269,'#ff6841','ON THE'],[45,158,310,'#40314c','DANFORTH']]){
    rect(c,x,y,w,53);oval(c,x,y+26.5,13,26.5)
    rect(paper,x+w-41,y+6,41,41)
    for(let i=0;i<6;i++)rect('#c9b59b',x+w-38,y+11+i*6,37,1)
    for(const d of [9,16])rect(paper,x+d,y+2,3,49)
    label(paper,t,x+31,y+41,43,w-81,'bold Georgia')
   }
   label(ink,'SECONDHAND BOOK FAIR',192,237,17,288,'bold Arial','center')
  },
  // Small hours music series. The black vinyl has a graphic lime label.
  ()=>{
   const dark='#121f1c',lime='#d4f644'
   rect(lime)
   oval(dark,326,120,150)
   for(let i=0;i<7;i++){
    g.beginPath();g.arc(326,120,71+i*10,1.94,4.16)
    g.lineWidth=2;g.strokeStyle='#608064';g.stroke()
   }
   oval('#f26139',326,120,58);oval(dark,326,120,8)
   label(dark,'EAST END',21,44,18,143)
   label(dark,'JAZZ',19,113,64,151)
   label(dark,'LAB',19,171,68,133)
   label(dark,'LIVE SETS',23,209,19,132)
   label(dark,'THU  +  FRI',23,232,18,134)
  },
  // Ravine run. A trail in perspective under dark evergreen boughs.
  ()=>{
   rect('#b9dcf2')
   oval('#ee623b',192,172,60)
   for(const side of [0,1]){
    g.save()
    if(side){g.translate(384,0);g.scale(-1,1)}
    for(let i=4;i>=0;i--){
     const x=i*37,y=32+i*34,w=82-i*13
     path(i%2?'#246553':'#0e443d',x,y,x+w,223,x-w,223)
    }
    g.restore()
   }
   rect('#0e443d',0,208,384,48)
   path('#f5c769',187,191,200,191,228,206,201,221,288,256,118,256,189,218,209,207)
   label('#0e443d','RAVINE',192,64,47,222,'italic bold Arial','center')
   label('#0e443d','RUN',192,106,47,146,'italic bold Arial','center')
   label(paper,'DON VALLEY',19,237,16,103)
   label(paper,'5K / 10K',364,237,17,78,'bold Arial','right')
  },
  // Stargazing poster with a ringed world.
  ()=>{
   const space='#202062',pink='#ffa2bf',ice='#a5e5ff'
   rect(space)
   for(const [x,y,r] of [[44,45,13],[142,39,7],[207,58,10],[348,34,13],[326,196,11],[232,204,7],[275,227,12]])star(ice,x,y,r)
   g.save();g.translate(283,121);g.rotate(-.55)
   oval(ice,0,0,111,28);oval(space,0,0,99,20)
   oval(pink,0,0,61);oval('#d15689',22,-22,18);oval('#dd6e95',-27,-14,8)
   g.beginPath();g.ellipse(0,0,105,24,0,0,Math.PI);g.strokeStyle=ice;g.lineWidth=9;g.stroke()
   g.restore()
   label(paper,'Night',21,113,56,159,'italic Georgia')
   label(paper,'Sky',21,167,62,128,'italic Georgia')
   label(ice,'STARS AT THE BLUFFS',22,219,16,197)
  },
  // A nocturnal neighbour for the city wildlife talks.
  ()=>{
   const bg='#f196c0',fur='#9b83bc',dark='#291f40'
   rect(bg)
   for(const x of [246,342]){
    oval(dark,x,75,34);oval(fur,x,75,25)
   }
   path(fur,189,148,248,59,294,50,340,59,390,148,329,183,264,183)
   for(const side of [-1,1]){
    const x=294+side*44
    oval(dark,x,118,48,29,side*.32)
    oval(paper,x,114,13);oval(dark,x,114,8);oval('#fff',x-2,110,3)
   }
   oval(paper,294,154,35,26);oval(dark,294,145,17,10)
   label(dark,'CITY',19,82,57,172)
   label(dark,'WILD',19,140,58,167)
   rect(dark,0,192,384,64)
   label(paper,'URBAN WILDLIFE TALKS',192,231,22,323,'bold Arial','center')
  }
 ]
 designs.forEach((draw,i)=>{
  g.save()
  draw()
  g.strokeStyle='#deded9';g.lineWidth=9;g.strokeRect(4.5,4.5,375,247)
  g.restore()
  sheet.drawImage(board,i*CELL,0,CELL,256)
 })
}
