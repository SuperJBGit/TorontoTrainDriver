// Estimated industrial finish. The original window courses, bay coordinates,
// shutter hash and street-side groups stay aligned. No signage or dock recess.
export const shedVertex=`
if(aux.z==47.||aux.z==48.){
  float d=length((modelViewMatrix*vec4(position,1.)).xyz);
  float relief=step(aux.z-46.,uShedQ)*(1.-smoothstep(60.,80.,d));
  transformed.xz-=aux.xy*(aux.w+.025)*(1.-relief);
}`;
export const shedFragment=`
if(vA.z>41.5){
 if(vA.z<46.5||vA.z>49.5){
  float fr=step(49.5,vA.z),mode=floor(vA.z+.001)-42.-8.*fr,sd=floor(fract(vA.z)*256.+.5)/256.;
  float X=vA.x,y=vA.y,H=floor((vA.w+.25)/64.)*.1,cap=vA.w-640.*H,Y=H-cap;
  vec2 px=max(fwidth(vA.xy),vec2(.0005));
  float detail=1.-smoothstep(.16,.82,max(px.x,px.y)),bay=mod(floor(X/7.),64.),x=mod(X,7.),edge=min(x,7.-x);
  float h=(H-.45)/max(1.,floor((H-.45)/5.2+.5)),f=mod(Y,h);
  float q=fract(sd*17.3),tone=h2(vec2(floor(X/7.),sd));
  // Warm, faded light grey ceiling. Separate upper and lower paint schemes.
  vec3 c=min(diffuseColor.rgb*.81+vec3(.024,.023,.019),vec3(.44,.428,.40));
  float band=q<.49?1.-smoothstep(2.48-px.y,2.52+px.y,y):1.-smoothstep(1.46-px.y,1.54+px.y,cap);
  vec3 accent=sd<.35?vec3(.075,.116,.136):sd<.67?vec3(.112,.135,.128):vec3(.152,.11,.081);
  c=mix(c,accent*.74+c*.20,band);
  c*=.95+.09*tone;
  float seam=bx(edge,-1.,.070,px.x)*detail;
  float pipe=bx(abs(mod(X,28.)-14.),-1.,.119,px.x)*detail;
  float stain=.42+.58*h2(vec2(floor(X*1.8),sd));
  c*=1.-.24*stain*(1.-smoothstep(0.,1.1+2.6*stain,cap));
  c*=1.-.24*(1.-smoothstep(.03,.52,edge))*(1.-smoothstep(.1,3.5,cap));
  c*=1.-.55*seam;
#ifdef FINE
  c*=1.+.104*sin(X*23.)*(1.-smoothstep(.035,.16,px.x));
#endif
  float plinth=1.-smoothstep(.95-px.y*.5,.95+px.y*.5,y);
  c=mix(c,vec3(.159,.148,.129),plinth);
  c*=1.-(.37+.18*stain)*(1.-smoothstep(.03,1.3,y));
  if(mode>.5){
    // Retain every storey and the legacy 12–88% by 62–86% glass footprint.
    float glass=bx(x,.84,6.16,px.x)*bx(f,h*.62,h*.86,px.y)*step(.42,cap)*step(.8,y)*step(0.,Y);
    float span=bx(x,.70,6.3,px.x)*bx(f,h*.62-.11,h*.86+.11,px.y)*step(.3,cap)*step(.78,y)*step(0.,Y);
    float r=h2(vec2(floor(X/7.),floor(Y/h))+floor(sd*97.));
    float mull=bx(abs(mod(x-.84+.665,1.33)-.665),-1.,.043,px.x)*detail;
    float glow=step(1.-.21*uN,r)*uN;
    vec3 pane=mix(vec3(.062,.095,.125)+uS*.078,vec3(.018,.027,.041),uN);
    c=mix(c,vec3(.054,.059,.067),span*.83);
    c=mix(c,pane*(.77+.34*r)*(1.-.57*mull),glass);
    // Existing roller and single-door positions, plus one service group per six bays.
    float v=mod(bay,3.),slot=mod(bay,6.);
    float legacy=fr>0.?step(v,1.5):step(v,.5)*step(.6,h2(vec2(floor(floor(X/7.)/3.),sd)));
    float extra=(slot==1.&&mode>1.5&&sd>.46)?1.:0.;
    float roller=max(legacy*max(fr,step(.50001,q)),extra);
    float small=max(slot==2.?1.:0.,legacy*(1.-roller));
    float doorX=x-3.5,wide=roller>.5?1.81:.60,dh=roller>.5?(mode>1.5?4.:2.93):2.3;
    float on=max(roller,small);
    float surround=on*bx(doorX,-wide-.145,wide+.145,px.x)*bx(y,-.1,dh+.18,px.y);
    float door=on*bx(doorX,-wide,wide,px.x)*bx(y,.035,dh,px.y);
    vec3 shutter=vec3(.248,.25,.24)*(.9+.10*sin(32.*y)*detail);
    c=mix(c,vec3(.036,.04,.046),surround);
    c=mix(c,mix(vec3(.075,.096,.11),shutter,roller),door);
    if(slot==2.){
      float lamp=bx(doorX,-.31,.31,px.x)*bx(y,2.61,2.85,px.y);
      float vent=bx(x,4.78,6.15,px.x)*bx(y,1.56,2.42,px.y);
      float pad=bx(doorX,-1.10,1.10,px.x)*bx(y,-.2,.17,px.y);
      c=mix(c,vec3(.063,.067,.073)*(.95+.26*sin(y*34.)*detail),vent);
      c=mix(c,vec3(.265,.25,.227),pad);
      c=mix(c,vec3(.62,.58,.48),lamp);
      gEm+=vec3(1.,.80,.54)*uN*(lamp*.94+.11*exp(-2.2*length(vec2(doorX,y-2.58))))*detail;
    }
    gEm+=vec3(.91,.72,.5)*glass*glow*.43*(1.-surround);
  }
  c=mix(c,vec3(.065,.073,.078),max(pipe,bx(cap,-1.,.17,px.y))*.9);
  diffuseColor.rgb=c;
 }
}
else `;
