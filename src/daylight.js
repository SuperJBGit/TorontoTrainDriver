// Midday, evening and night: sky (a above, b at the horizon), fog, sun, sky and ground light, lamps (n), sun's place, exposure.
import{Color,DataTexture,RedFormat,RepeatWrapping,LinearFilter}from'three';
export const TOD=[{a:0x3f7cc0,b:0xb9cfe0,f:0xb4c6d4,sun:0xffeccf,si:3.75,hs:0xb9d3f2,hg:0x756f58,hi:1.2,n:0,el:.75,az:2.5,ex:1},{a:0x45609a,b:0xf0b483,f:0xcfa68c,sun:0xffb877,si:2.6,hs:0xb4bede,hg:0x85705f,hi:1.6,n:.55,el:.17,az:4.1,ex:1.05},{a:0x050912,b:0x1b2434,f:0x121a26,sun:0x8fa8d8,si:.6,hs:0x56658a,hg:0x3a3a40,hi:1.35,n:1,el:.7,az:2.2,ex:1.25}];
/** what a sunlit (or snowy) ground throws back at the walls that stand on it, less what the hemisphere light already gives them.
 *  t: a row of TOD. w: a row of WX. wx: 0 clear, 1 rain, 2 snow. The ground returns 22% dry, 12% wet, 60% under snow: estimates */
export function wallBounce(t,w,wx,out=new Color()){const s=new Color(t.sun),h=new Color(t.hs),g=new Color(t.hg),k=[.22,.12,.6][wx],sun=t.si*w.sun*Math.sin(t.el),sky=t.hi*w.hemi
 for(const c of['r','g','b'])out[c]=Math.max(0,(s[c]*sun+h[c]*sky)*k-g[c]*sky);return out}
/** The sky in direction v for both parts of the game: a above, b at the horizon, s toward the sun, g the sun's glow (black in bad weather),
 *  n night. Clouds are lit from the sun's side and grey-blue below; their light is the difference between two looks at the same noise */
export const SKY=`uniform sampler2D skT;float skh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float skN(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(skT,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
float skF(vec2 p){return skN(p)*.5+skN(p*2.13+3.1)*.26+skN(p*4.4+7.7)*.15+skN(p*9.3)*.09;}
vec3 skyAt(vec3 v,vec3 a,vec3 b,vec3 s,vec3 g,float n){
 float y=max(v.y,0.),grey=(1.-step(.001,g.r+g.g+g.b))*step(n,.9),m=max(dot(v,s),0.);vec3 c=mix(b,a,pow(y,.5));c+=g*(pow(m,900.)*3.+pow(m,40.)*.18+pow(m,8.)*.14);
 if(v.y>.015){vec2 p=v.xz/(v.y+.14)*1.25;p+=(vec2(skN(p*.6+9.),skN(p*.6+31.))-.5)*.9;float k=skF(p),d=smoothstep(.5,.63,k);
  if(d>0.){vec2 l=s.xz/max(length(s.xz),.01)*.17;float q=skN(p+l)*.5+skN((p+l)*2.13+3.1)*.26+skN((p+l)*4.4+7.7)*.15+.045,thick=smoothstep(.56,.82,k),lit=clamp(.62+(k-q)*3.4-.3*thick,0.,1.);
   vec3 top=mix(b*1.15,vec3(1.),.62)*(1.-n*.965)+g*.1*(1.-n*.8),low=mix(b,a,.3)*mix(.74,.9,grey)*(1.-n*.62);top=mix(top,b*1.12,grey);vec3 w=mix(low,top,lit)+g*pow(m,6.)*.3*(1.-thick);
   c=mix(c,w,d*(.92-.35*grey-.5*n*(1.-grey))*smoothstep(.015,.14,v.y));}}
 return c;}
`;
let skyT;
/** the random values the clouds are made from, for the sky's uniform skT: the graphics card blends them itself, far cheaper than working them out */
export function skyNoise(){if(!skyT){const d=new Uint8Array(65536),f=x=>x-Math.floor(x);for(let y=0;y<256;y++)for(let x=0;x<256;x++){let a=f((x-(x>127?256:0))*.1031),b=f((y-(y>127?256:0))*.103);const k=a*(b+33.33)+b*(a+33.33);a+=k;b+=k;d[y*256+x]=f((a+b)*a*7.13)*255.99}
 skyT=new DataTexture(d,256,256,RedFormat);skyT.wrapS=skyT.wrapT=RepeatWrapping;skyT.minFilter=skyT.magFilter=LinearFilter;skyT.unpackAlignment=1;skyT.needsUpdate=true}return skyT}
