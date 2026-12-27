// Estimated ride cues. Use interpolated track metres so motion freezes on pause.
// 39 m is the existing sound design interval, not surveyed rail joint spacing.
export const JOINT=39, AXLE=2.6;
export function speedBlend(v){
  const x=Math.min(1,Math.max(0,v/41));
  return x*x*(3-2*x);
}
// Sim.lat is a safety sample every 5 m. Blend adjacent samples only
// for display so the cab and cars don't snap at a cell boundary.
// A cubic B-spline has continuous roll and roll rate, with no overshoot.
export const LEAN_PER_ACCEL=.012;
export function bodyLean(sim,s){
  const a=5*Math.floor(s/5),t=(s-a)/5,u=1-t;
  const force=(u*u*u*sim.lat(a-5)+(4-6*t*t+3*t*t*t)*sim.lat(a)
    +(4-6*u*u+3*u*u*u)*sim.lat(a+5)+t*t*t*sim.lat(a+10))/6;
  return Math.max(-.07,Math.min(.07,LEAN_PER_ACCEL*force));
}
export function cabRide(cam,s,v,a,risk){
  const k=Math.min(1,v/31),load=Math.min(1,risk),phase=s/JOINT*Math.PI*2;
  // Low-frequency suspension travel plus a smaller wheel-level vibration.
  const lateral=Math.sin(phase*.63)+.48*Math.sin(phase*1.39);
  // Cap travel at 2 mm and normal roll below 0.00068 radians.
  cam.position.y+=k*(.00135*Math.sin(phase)+.00045*Math.sin(s*.39)+.0002*Math.sin(s*.81));
  cam.rotateZ(k*(.0004+.0012*load)*lateral);
  cam.rotateX(.0015*Math.max(-1,Math.min(1,a))*Math.min(1,v/2));
}

