// Position the platform camera in metres along the direction of travel.
// Keep the usual long approach shot. For a short stop, cut closer when
// the player selects this view at rest or starts boarding. Stay at that
// point as the train departs, even when it passes the camera.
export function platformEye(){
 let station,close
 return (stop,nose,usual,speed,opening)=>{
  const entering=station!==stop
  if(entering){station=stop;close=undefined}
  if(stop&&!close&&(entering||opening>0)&&speed<.05&&nose>=-34&&usual-nose>12){
   close={eye:nose+7,aim:nose-2}
  }
  return close
 }
}
