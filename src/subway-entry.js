// Keep the surface route mounted. The subway renderer is created only on demand.
const $=id=>document.getElementById(id),options=$('metroOptions')
const requested=new URLSearchParams(location.search).get('line')
let line={ttc1:'1',ttc2:'2',ttc5:'5',ttc6:'6'}[requested]??'4'
let selection=0,active=false
const avenue=()=>import('./subway/avenue.js')
/** A tram line's own vehicle and street. The vehicle's doors count from the middle of the whole train, however many units are coupled. */
const kit=(data,m,vehicle,a)=>({tram:{vehicle,pitch:m.pitch*data.cars,cars:1,doors:m.doors,top:m.top,edge:m.edge},avenue:a.avenue,prepare:a.prepare})
const load={
 1:()=>Promise.all([import('./subway/lines/1.json'),import('./subway/lines/1.out.json'),null,null,import('./subway/lines/1.lots.json')]),
 2:()=>Promise.all([import('./subway/lines/2.json'),import('./subway/lines/2.out.json'),null,null,import('./subway/lines/2.lots.json')]),
 5:()=>Promise.all([import('./subway/lines/5.json'),import('./subway/lines/5.out.json'),import('./subway/flexity.js'),avenue(),import('./subway/lines/5.lots.json'),import('./subway/lines/5.greens.json')]),
 6:()=>Promise.all([import('./subway/lines/6.json'),import('./subway/lines/6.out.json'),import('./subway/citadis.js'),avenue(),import('./subway/lines/6.lots.json'),import('./subway/lines/6.greens.json')])
}
function leave(){
 if(active)return
 selection++;options.hidden=true
 $('subwayLines').setAttribute('aria-pressed','false')
}
for(const id of ['cityLines','fullLines','oLine'])$(id).addEventListener('click',leave,true)
async function choose(){
 if(active)return
 $('subwayLines').dataset.route='ttc'+line
 const request=++selection
 options.hidden=false
 options.textContent='Loading Line '+line+'…'
 $('subwayLines').setAttribute('aria-pressed','true')
 try{
  const {menu}=await import('./subway/menu.js')
  const [data,styles]=line!=='4'?await Promise.all([
   load[line]().then(([m,o,tram,a,lots,greens])=>({...m.default,out:lots?{...o.default,lots:lots.default,greens:greens?.default}:o.default,...tram&&{kit:kit(m.default,tram,tram.citadis??tram.flexity,a)}})),
   import('./subway/lines/styles.js').then(m=>m.styles)
  ]):[null,{}]
  if(request!==selection)return
  menu(options,async (settings,button)=>{
   if(active)return
   active=true;button.disabled=true;$('menu').inert=true
   const before=window.__hold,host=document.createElement('div')
   host.id='metroHost'
   const exit=()=>{
    host.remove();window.__hold=before
    $('menu').inert=false;active=false;button.disabled=false
    choose();$('subwayLines').focus()
   }
   try{
    const {mount}=await import('./subway/main.js')
    if(request!==selection){exit();return}
    // building the line holds the page for up to a second: say so, and let that be drawn first
    button.textContent='Getting the line ready…'
    await new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(r));setTimeout(r,200)})
    if(request!==selection){exit();return}
    window.__hold=true
    document.body.append(host)
    mount(host,settings,exit)
   }catch(e){
    console.error(e);exit()
    options.textContent='Line '+line+' could not start. Choose Subway to try again.'
   }
  },data,styles)
  const picker=document.createElement('nav')
  picker.setAttribute('role','group')
  picker.setAttribute('aria-label','Subway line')
  picker.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin:0 0 12px'
  for(const [id,name,color] of [['1','Yonge–University','#ffcd30'],['2','Bloor–Danforth','#26cb7b'],['4','Sheppard','#ee65dc'],['5','Eglinton','#ff7d24'],['6','Finch West','#a9b8b9']]){
   const b=document.createElement('button')
   b.textContent=id+'  '+name
   b.style.cssText='font-size:13px;padding:8px 4px;flex:auto;border-bottom:3px solid '+(line===id?color:'transparent')
   b.setAttribute('aria-pressed',String(line===id))
   b.onclick=()=>{if(id!==line){line=id;choose()}}
   picker.append(b)
  }
  options.prepend(picker)
  // a line with surroundings: measure them out while the menu is up, one direction at a time
  if(data?.kit)for(const step of [0,1])setTimeout(()=>{if(request===selection&&!active)data.kit.prepare(data,data.out,step)},150+step*450)
  else if(data?.out)for(const d of [0,1])setTimeout(()=>import('./subway/surroundings.js').then(m=>{
   if(request===selection&&!active)m.prepare(data,d)
  }).catch(e=>console.error(e)),150+d*350)
 }catch(e){
  if(request===selection)options.textContent='Could not load Line '+line+'. Choose Subway to retry.'
  console.error(e)
 }
}
$('subwayLines').onclick=()=>{
 const route=$('subwayLines').dataset.route
 if(['ttc1','ttc2','ttc4','ttc5','ttc6'].includes(route))line=route.slice(3)
 choose()
}
if(['ttc1','ttc2','ttc4','ttc5','ttc6'].includes(requested))choose()
