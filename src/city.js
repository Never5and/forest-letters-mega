// The mirrored camera renders the same street, vehicles and illuminated
// panels into HDR. Ripple slopes and asphalt roughness control reflection
// parallax, streak length and mip level for each point on the wet road.
GLSL.street=GLSL.common+`
uniform sampler2D lampMap;
uniform vec4 waves[12];
uniform vec4 tramLights[2];
uniform vec4 tailLine,frontLine;
// Integrate local specular streaks along the view-to-emitter direction.
// Rough asphalt broadens and breaks the long axis. The moving images of
// the whole vehicles come from the planar pass, separately from this lobe.
float wetLamp(vec3 lamp,vec2 wetPoint,float spread,float grit){
 float k=observer.y/max(.04,observer.y+lamp.y);
 vec2 offsetLamp=lamp.xz-observer.xz;
 float distance2=dot(offsetLamp,offsetLamp);
 vec2 axis=offsetLamp*inversesqrt(.0001+distance2);
 vec2 v=wetPoint-mix(observer.xz,lamp.xz,k);
 float y=dot(v,axis);
 float x=dot(v,vec2(axis.y,-axis.x));
 float width=spread*(.61+.834*grit)+.064*abs(y);
 return 1./(1.+sq(y/(.512+1.31*grit))*.72+sq(x/width)*3.3)/(1.+.00197*distance2);
}
vec3 movingLamps(vec3 base,vec2 p,float wet,float grit){
 vec3 outlight=vec3(0.);
 for(int j=0;j<2;j++){
  vec4 pose=tramLights[j];
  vec2 to=p-pose.xy;
  if(dot(to,to)>720.)continue;
  vec2 local=vec2(dot(to,vec2(pose.w,-pose.z)),dot(to,pose.zw));
  float beam=smoothstep(3.3,5.71,local.y)*(1.-smoothstep(7.39,19.67,local.y));
  beam*=exp(-sq(local.x/max(.636,.244*local.y)));
  float spec=wetLamp(vec3(pose.x+4.431*pose.z,.979,pose.y+4.431*pose.w),p,.233,grit);
  float shine=spec*smoothstep(4.21,4.66,local.y)*smoothstep(0.,2.,dot(observer.xz-pose.xy,pose.zw)-4.);
  outlight+=vec3(1.,.79,.48)*(beam*(base+.011)*1.08+wet*shine*(.519+grit*.681));
 }
 // Approximate the elongated specular lobe of a horizontal LED light bar.
 // lampLine.xy are its height and longitudinal position. Project the two
 // endpoints into the water in vehicle coordinates, then integrate along
 // the eye-to-lamp direction so the streak slides with the viewing angle.
 vec3 point=(vehicleInv*vec4(wp,1.)).xyz;
 if(abs(point.x)<7.8&&abs(point.z)<15.){
  vec3 eye=(vehicleInv*vec4(observer,1.)).xyz;
  bool back=eye.z>0.;
  vec4 bar=back?tailLine:frontLine;
  float gate=smoothstep(.08,1.43,abs(eye.z)-abs(bar.y));
  gate*=smoothstep(-.14,.27,point.z*sign(bar.y)-abs(bar.y));
  if(gate>.0001){
   float k=eye.y/max(.012,eye.y+bar.x);
   vec2 centre=mix(eye.xz,vec2(0.,bar.y),k);
   vec2 dir=normalize(eye.xz-vec2(0.,bar.y));
   float a=(point.z-centre.y)/max(.25,abs(dir.y))*sign(dir.y);
   float b=abs(point.x-centre.x-a*dir.x);
   float halfWidth=bar.z*k;
   float feather=.069+.211*(1.-wet)+.132*abs(a);
   float lateral=1.-smoothstep(halfWidth-.062,halfWidth+feather,b);
   float edge=exp(-sq((b-halfWidth*.94)/(.097+feather*.64)));
   float lobes=.32+.83*(1.-wet)+.05*length(eye.xz-centre);
   float energy=1./(1.+sq((a+(grit-.5)*.73)/lobes));
   float shine=energy*(.486+.82*wet)*(.167+.764*grit+.493*grit*grit);
   float line=lateral*shine+.279*edge/(1.+sq(a/(lobes*1.654)));
   float breakup=.33+.67*smoothstep(.22,.626,grit);
   vec3 led=back?vec3(1.,.005,.001)*(.194+.738*braking):vec3(.53,.783,1.)*.112*head;
   outlight+=led*gate*(line*breakup+edge*shine*bar.w);
  }
 }
 return outlight;
}
vec3 neonAt(vec2 p){
 vec3 c=texture(lampMap,(vec2(p.x,-p.y)+vec2(17.,64.))/vec2(34.,560.)).rgb;
 return c*c*4.;
}
float lineAA(float d,float width){
 float t=max(.001,fwidth(d)*.681);
 return 1.-smoothstep(width-t,width+t,d);
}
vec2 ringDrop(vec2 grid,float rate){
 vec2 id=floor(grid),r=fract(grid);
 float seed=hash(id);
 vec2 center=.234+.532*vec2(seed,hash(id+vec2(73.,2.)));
 float age=fract(tick*rate*(.7+.56*seed)+seed*53.);
 vec2 v=r-center;
 float len=length(v)+.00001;
 float dist=len-.293*age;
 float h=(1.-age*age)*sin(dist*139.)*exp(-dist*dist*521.);
 return h*v/len;
}
void main(){
 vec2 p=wp.xz;
 vec3 V=unitv(observer-wp);
 float dist=length(wp-observer);
 vec2 g=texture(randTex,p*.019).rg;
 vec2 flow=texture(randTex,p*vec2(.098,.03)+.086*g).rg;
 vec2 uv=p*.284;
 vec3 grain=texture(nMap,uv).rgb;
 vec3 tar=texture(albedo,uv).rgb;
 float d=tex.x,s=tex.y;
 float edge=abs(d);
 float puddle=smoothstep(.537,.69,flow.x*.39+g.y*.357+.43*grain.z+lightingMode*.092);
 float wet=sat(.456+.24*g.r+.22*flow.g+.414*puddle);
 // Pockets of water lie between raised aggregate. The last strip against
 // each kerb stays glossy even in the lighter shower.
 float gutter=smoothstep(5.19,5.91,edge)*(1.-smoothstep(6.18,6.34,edge));
 wet=mix(wet,1.,gutter*.78);
 puddle=mix(puddle,.97,gutter*.822);
 // Rain streaks, patch repairs, parallel polished tram rail flanges, lane
 // reflectors, double yellow curb paint and zebra crossings at side streets.
 vec2 dir=vec2(1.,0.);
 float crossD=abs(mod(s-47.+43.,86.)-43.);
 float stripe=(1.-smoothstep(2.42,2.456,crossD))*(1.-smoothstep(5.68,5.76,edge));
 float node=1.-smoothstep(7.,7.044,crossD);
 float rail=abs(abs(d-2.651)-.539);
 float steel=lineAA(rail,.048);
 float groove=lineAA(rail,.118);
 float flange=lineAA(abs(rail-.084),.017);
 float lane=lineAA(abs(d),.068)*step(.52,fract((s+.37)*.196))*(1.-node);
 float doubleY=lineAA(abs(edge-5.49),.064)+lineAA(abs(edge-5.737),.065);
 float crossing=stripe*lineAA(abs(fract((d+.11)/.819)-.5),.218);
 float stop=lineAA(abs(crossD-4.33),.159)*(1.-smoothstep(5.68,5.74,edge));
 float access=smoothstep(5.74,6.33,edge);
 doubleY+=access*(lineAA(abs(crossD-4.144),.055)+lineAA(abs(crossD-4.367),.052));
 lane+=access*lineAA(crossD,.071)*step(.46,fract(edge*.213));
 float studs=lineAA(abs(d+.169),.057)*lineAA(abs(fract(s/6.)-.3),.015);
 float lid=length(vec2(d+3.588,mod(s+9.,32.)-16.));
 float grate=lineAA(lid,.419);
 float rim=lineAA(abs(lid-.39),.018)+lineAA(abs(lid-.339),.012);
 float pattern=max(lineAA(abs(fract(dot(p,vec2(11.,11.)))-.5),.086),lineAA(abs(fract(dot(p,vec2(11.,-11.)))-.5),.086));
 vec3 base=srgb(tar)*(.344+.292*g.r);
 float paint=smoothstep(.146,.623,grain.z+.114*g.r);
 base=mix(base,vec3(.009,.015,.02),groove*.79);
 base+=vec3(.09,.119,.136)*(steel+.377*flange);
 base=mix(base,vec3(.026,.044,.056)*(1.+.52*pattern+1.83*rim),grate);
 base=mix(base,vec3(.66,.692,.746),sat(lane+stop)*paint*.76);
 base=mix(base,vec3(.915,.627,.089),sat(doubleY*(1.-node)+crossing)*paint);
 float metal=max(steel,.54*grate);
 vec2 ripple=vec2(0.);
 if(dist<31.){
  ripple=ringDrop(p*2.94,1.36)+.68*ringDrop(p*4.11+vec2(1.5,6.4),1.527);
  ripple*=mix(.003,.023,wet)*(.92+lightingMode*.76)*(1.-smoothstep(14.,31.,dist));
 }
 if(dist<21.){
  for(int j=0;j<12;j++){
   vec4 drop=waves[j];
   vec2 v=p-drop.xy;
   float age=tick-drop.z;
   if(age<.738&&dot(v,v)<.86&&drop.w>.002){
    float z=length(v)+.001;
    float k=z-1.16*age;
    ripple+=.079*v/z*exp(-92.*k*k)*sin(k*43.)*drop.w;
   }
  }
 }
 vec2 bump=(grain.xy-.5)*(.191-.152*wet)+(flow-.5)*vec2(.028,.029);
 bump+=.012*(texture(randTex,p*vec2(.28,.093)).xy-.5);
 bump=mix(bump+ripple,vec2(.0012,0.),steel*.795);
 vec3 N=unitv(vec3(bump.x,1.,bump.y));
 float rough=clamp(.484-.28*wet-.093*puddle-.065*metal+.091*(grain.b-.5),.062,.484);
 float carAO=footprint(),nv=sat(dot(N,V));
 if(edge>5.5&&crossD<4.){
  float along=s-47.;
  float x=d-9.667;
  if(s>90.){x=d+9.667;along=s-132.29;}
  if(s>175.){x=d-9.667;along=s-304.24;}
  if(s>350.){x=d+9.667;along=s-392.64;}
  float vehicle=(1.-smoothstep(1.65,2.62,abs(x)))*(1.-smoothstep(.624,1.22,abs(along)));
  carAO*=1.-vehicle*.851;
  float beam=1.-smoothstep(.033,1.12,abs(abs(along)-.616));
  carAO+=beam*.16*(1.-smoothstep(.137,1.29,abs(abs(x)-2.7)));
 }
 // Soft body contact on the rails moves with each tram.
 if(d>.72&&d<4.68){
  for(int i=0;i<2;i++){
   vec4 pose=tramLights[i];
   vec2 delta=p-pose.xy;
   if(abs(delta.y)>6.)continue;
   vec2 local=abs(vec2(dot(delta,vec2(pose.w,-pose.z)),dot(delta,pose.zw)));
   float under=(1.-smoothstep(.84,1.536,local.x))*(1.-smoothstep(3.16,4.797,local.y));
   float wheel=exp(-sq((local.x-.542)*3.3)-sq((local.y-1.68)*1.61));
   carAO*=max(.061,1.-.719*under-.218*wheel);
  }
 }
 vec3 light=neonAt(p);
 vec3 color=base*(skyCol*.514+light*1.23+vec3(.042,.067,.106));
 color+=localLights(N,base)*.447;
 float occ=clamp(.85*carAO+.15,0.,1.);
 color*=occ;
 vec3 R=reflect(-V,N);
 if(mirrorOn>.5&&pass<.5){
  vec4 r=reflectVP*vec4(wp+R*11.,1.);
  vec2 st=clamp(r.xy/max(.0001,r.w)*.5+.5,.003,.997);
  float border=1.-smoothstep(.442,.501,max(abs(st.x-.5),abs(st.y-.5)));
  float level=clamp(rough*6.04-(.642+.28*puddle),.1,2.753);
  vec2 axis=vec2(.00031*(g.r-.53),.00057+.062*rough*rough+.0028*(1.-wet));
  vec3 shine=textureLod(mirror,st,level).rgb*.293;
  shine+=textureLod(mirror,st+axis,level+.43).rgb*.198;
  shine+=textureLod(mirror,st-axis,level+.43).rgb*.198;
  shine+=textureLod(mirror,st+axis*2.58,level+1.05).rgb*.1555;
  shine+=textureLod(mirror,st-axis*2.58,level+1.05).rgb*.1555;
  float f=.079+.723*pow(1.-nv,3.)+.172*wet+.133*steel;
  color+=shine*f*border*(.685+.445*wet)*(.473+.561*occ);
 }else color+=light*(.082+.11*wet);
 if(pass<.5&&dist<53.)color+=movingLamps(base,p,wet,.5*flow.r+.5*grain.g)*occ*(1.-smoothstep(36.,53.,dist));
 color+=light*vec3(.025,.037,.047)*wet*occ;
 color+=vec3(1.17,.751,.276)*studs;
 color+=vec3(.721,.077,.036)*braking*.224*(1.-carAO);
 frag=vec4(max(color,0.),1.);
}
`;

GLSL.town=GLSL.common+`
uniform sampler2D posters,lampMap;
uniform vec4 streetBasis;
in float coverage;
vec3 cityLight(vec2 p){
 vec3 c=texture(lampMap,(vec2(p.x,-p.y)+vec2(17.,64.))/vec2(34.,560.)).rgb;
 return c*c*4.;
}
void main(){
 clipCheap();
 if(coverage<.998&&hash(gl_FragCoord.xy)>coverage)discard;
 int m=int(surface.a+.49);
 vec3 base=surface.rgb*tint;
 vec3 V=unitv(observer-wp),N=unitv(wn);
 if(dot(N,V)<0.)N=-N;
 vec3 illum=vec3(0.),gloss=vec3(0.);
 float rough=.675,metal=.017;
 vec2 uv=tex;
 float brightness=1.;
 vec3 lamps=cityLight(wp.xz);
 if(m==67){
  // A second layer of glass in front of real furniture and the old atlas.
  vec2 st=wp.zy*.913+wp.x*vec2(.522,.13);
  vec2 beading=texture(randTex,st).rg-.5;
  vec2 runs=texture(randTex,st*vec2(.467,.029)).gb;
  vec3 slope=unitv(N+vec3(beading.x,.53*beading.y,beading.y)*.022);
  vec3 R=reflect(-V,slope);
  vec3 reflected=textureLod(reflection,R,1.01+1.33*runs.x).rgb;
  if(streetBasis.w>.5)reflected*=reflected*8.;
  float edge=fres(abs(dot(slope,V)));
  vec3 tint=vec3(.781,.894,.928);
  float rain=smoothstep(.657,.846,runs.g+.132*beading.r);
  frag=vec4(tint*min(vec3(2.),reflected)*.923+.042*skyCol+.034*lamps,.085+.266*edge+.093*rain);
  return;
 }else if(m==64||m==65){
  // Inside a shop the luminaires are above the counter. Front-facing
  // merchandise and the rounded edges of the shades catch indirect light.
  vec2 wear=texture(randTex,wp.xz*.83+wp.yx*.1).rg;
  float bounce=.182+.739*sat(dot(N,normalize(vec3(.43*N.x,.87,.19))));
  float warm=.324+.165*sin(.56*wp.x+floor(-wp.z/3.9)*41.6);
  vec3 tint=mix(vec3(.731,.863,1.),vec3(1.44,.883,.463),warm);
  illum=srgb(base)*tint*(bounce+.25)*(.81+.291*wear.r);
  rough=m==64?.417:.225;
  metal=m==65?.183:.06;
  base*=.768;
 }else if(m==66){
  float soft=.28+.72*sat(N.y+.161);
  base*=vec3(1.,.924,.869);
  illum=srgb(base)*(.247+.471*soft)*(.314+.708*tex.y);
  rough=.558;
 }else if(m==68){
  float thread=texture(randTex,wp.zy*2.6).r;
  base*=.81+thread*.323;rough=.836;
 }else if(m==56){
  // A reflected, warm strip under each market awning.
  illum=srgb(base)*vec3(1.531,1.19,.86)*(.331+.684*sat(N.y+.273)+.201*sat(N.z));
  rough=.387;
 }else if(m==57){
  illum=srgb(base)*vec3(1.168,1.23,1.162)*(.962+.037*sin(33.*wp.y));
 }else if(m==59){
  illum=srgb(base)*10.32;
 }else if(m==30||m==31||m==39||m==50){
  vec2 st=vec2(abs(N.z)>.71?wp.x:wp.z,-wp.y)*vec2(.126,.141);
  if(abs(N.y)>.64)st=wp.xz*.152;
  vec3 map=texture(nMap,st).rgb;
  base*=texture(albedo,st).rgb*1.65;
  vec2 qNoise=vec2(wp.x+wp.z,.42*wp.y);
  vec3 damp=texture(randTex,qNoise*vec2(.191,.039)).rgb;
  float streak=texture(randTex,qNoise*vec2(.751,.037)).g;
  float lintel=1.-smoothstep(.0,.732,abs(mod(wp.y+.856,2.89)-.341));
  float grime=(.326*streak+.504*damp.x)*(.216+.625*lintel+.743*(1.-smoothstep(.19,1.306,wp.y)));
  float rim=.3+.7*sat(N.y);
  base*=1.054-.245*grime-.13*damp.b;
  base=mix(base,base*vec3(.676,.76,.692),smoothstep(.18,.392,grime)*.447);
  N=relit(N,st,map,.76);rough=.765-.224*grime-.109*rim;
  if(m==31||m==50){
   vec2 q=st*(m==50?vec2(15.,22.):vec2(34.,49.));
   if(m==50)q.x+=floor(q.y)*.5;
   vec2 d=abs(fract(q)-.5);
   vec2 k=smoothstep(vec2(.451)-fwidth(q)*.44,vec2(.499),d);
   base*=1.-max(k.x,k.y)*.267;
   base*=.849+.265*hash(floor(q));rough=.284;
  }
  if(m==39)base*=.71+.287*sin(wp.y*56.);
 }else if(m==32||m==51){
  // Unlit panes, random rooms on upper floors, curtains and fluorescent strips.
  float lit=step(.408,surface.g);
  float shade=.78+.176*step(.2,fract(tex.x*6.274));
  float z=.81+.199*sin(tex.y*41.);
  vec3 interior=srgb(base)*shade*z;
  illum=interior*lit*(.284+smoothstep(.15,.856,base.r)*.73);
  base=mix(vec3(.017,.029,.056),base,.27);
  rough=.171;metal=.51;
 }else if(m==61){
  float ribs=.62+.38*smoothstep(.08,.29,abs(fract(tex.y*11.)-.5));
  illum=srgb(base)*ribs*(2.72+3.3*sat(dot(V,N)));
 }else if(m==34||m==35||m==36||m==37||m==38||m==41||m==60){
  vec3 emitted=texture(posters,tex).rgb;
  vec3 q=emitted*emitted;
  float intensity=m==34?2.13:m==35?5.76:m==36?1.23:m==37?1.84:m==38?1.08:3.76;
  if(m==60){
   vec2 dots=fract(tex*vec2(1632.,1680.))-.5;
   float pixels=1.-smoothstep(.28,.535,length(dots));
   float leds=mix(1.,.557+.67*pixels,1.-smoothstep(.084,.681,length(fwidth(tex))*1670.));
   float sweep=fract(tick*.161+.071*wp.x+.032*wp.y);
   q*=leds*(.843+.454*exp(-sq(11.*(sweep-.5))));
  }
  if(m==36){
   float glass=.826+.112*smoothstep(.64,.86,fract((wp.x+wp.z)*.141+wp.y*.04));
   q*=glass*.45;
  }
  illum=q*intensity*base;
  base=emitted*.37;rough=.185;
 }else if(m==42||m==9||m==43||m==46||m==52||m==53||m==55){
  illum=srgb(base)*(m==53?5.1:m==55?8.3:m==52?8.91:m==46?3.91:m==9?2.67:1.64);rough=.167;
 }else if(m==45||m==44||m==33||m==40||m==7||m==8){
  rough=m==45?.115:m==44?.22:.362;metal=m==7||m==40?.794:.271;
  if(m==45){
   vec3 R=reflect(-V,N);
   float grime=texture(randTex,vec2(wp.x+wp.z,wp.y)*vec2(.365,.861)).r;
   float blind=.36+.51*smoothstep(.616,.961,fract(wp.y*.594+.245));
   vec3 glow=vec3(.988,.693,.373)*.064*blind;
   if(pass<.5){
    vec3 hit=textureLod(reflection,R,1.84).rgb;
    if(streetBasis.w>.5)hit*=hit*8.;
    glow+=min(vec3(1.534),hit)*(.125+.307*fres(abs(dot(N,V))));
   }
   illum+=glow*(.631+.401*grime)+vec3(.004,.014,.018);
   base*=.546;
  }
 }else if(m==47||m==48){
  float k=m==47?wp.y*49.:wp.z*31.+wp.x*31.;
  base*=.531+.398*smoothstep(.0,.051,sin(k));rough=.39;
 }else if(m==49){
  base*=mix(vec3(.317,.167,.08),vec3(.946),step(.41,fract((wp.x+wp.z)*2.44)));
 }
 float height=smoothstep(2.86,14.74,wp.y);
 vec3 sky=skyCol*mix(.8,1.68,height)*(.67+.43*N.y);
 vec3 flood=lamps*(.681-.569*height);
 vec3 light=sky+flood*(.286+.651*abs(N.x))+.021;
 vec3 color=srgb(base)*light;
 if(rough<.55){
  float f=fres(abs(dot(N,V)));
  vec3 R=reflect(-V,N);
  color+=mix(sky,lamps,.62-.41*height)*(.019+.208*f+.046*metal)*(1.-rough);
  if(m==33||m==7||m==40||m==44||m==45)color+=lamps*pow(sat(dot(N,unitv(V+vec3(0.,.64,.397)))),9.)*.24;
 }
 float low=1.-smoothstep(.163,.793,wp.y);
 float canopy=smoothstep(2.71,3.921,wp.y)*(1.-smoothstep(3.933,4.288,wp.y));
 float cavity=(1.-.35*low)*(.95-.295*canopy);
 if(m==30||m==31||m==33||m==39||m==50||m==44||m==7||m==47||m==48||m==65){
  float up=sat(N.y);
  float water=smoothstep(.39,.673,texture(randTex,wp.xz*.11+wp.y*.035).g);
  float wet=water*(.063+.621*up)*(.176+.824*(1.-smoothstep(1.9,3.67,wp.y)));
  color*=cavity*(1.-.279*wet);
  if(pass<.5&&(wet>.034||m==7||m==44||m==33)){
   vec3 R=reflect(-V,N);
   vec3 r=textureLod(reflection,R,2.45+1.7*rough).rgb;
   if(streetBasis.w>.5)r*=r*8.;
   float f=.057+.77*fres(abs(dot(N,V)));
   color+=min(r,vec3(1.87))*f*(.482*metal+wet*.791+(m==44?.65:.0));
   if(m==44){
    vec2 uv=vec2(wp.x+wp.z,wp.y);
    vec2 stain=texture(randTex,uv*vec2(.278,.136)).rg;
    color*=.85+.181*stain.x;
    color+=pow(sat(dot(N,normalize(V+vec3(.21,1.,.384)))),21.)*.087*lamps;
   }
  }
 }
 if(pass<.5&&wp.y<3.4)color+=localLights(N,srgb(base))*.396;
 frag=vec4(color+illum,1.);
}
`;

// Coordinates of the five artwork layouts in the 16 by 16 shop atlas.
function signUV(kind,id){
 if(kind===0)return [id,0,1,4];
 if(kind===1)return [(id%4)*4,4+floor(id/4),4,1];
 if(kind===2)return [id*2,8,2,3];
 if(kind===3)return [id*2,11,2,1];
 return [(id%4)*4,12+floor(id/4)*2,4,2]
}
function printFace(m,p,w,h,layout,tile,code,M=I,back=false,gain=white){
 const [x,y,l,f]=signUV(layout,tile);
 m.grid(1,1,(u,v)=>{
  const X=(x+.026+u*(l-.052))/16,Y=(y+.026+(1-v)*(f-.052))/16;
  const q=[p[0]+(u-.5)*w*(back?-1:1),p[1]+(v-.5)*h,p[2]];
  m.v(vec(M,q),vec(M,[0,0,back?-1:1],0),X,Y,gain,code)
 })
}
function lightBox(m,p,w,h,t,k,id,M=I,both=false,code=35,gain=white){
 box(m,p,[w+.083,h+.079,t],ink,33,M);
 printFace(m,add(p,[0,0,t*.5+.007]),w,h,k,id,code,M,false,gain);
 if(both)printFace(m,add(p,[0,0,-t*.5-.007]),w,h,k,id,code,M,true,gain)
}
const hot=[1,.146,.168],aqua=[.133,.899,1.0],yellow=[1.,.716,.185],amber=[1.,.537,.187],jade=[.197,.831,.61],coralLight=[1.,.196,.436];
const bulbs=[hot,aqua,coralLight,aqua,coralLight,amber,yellow,aqua,hot,[.548,.219,1.],jade,aqua,hot,amber,jade,yellow];
// Irradiance for the shop fronts and road. Static area lights are integrated
// in world space once. Moving lights and the car's environment probe stay live.
function districtField(fixtures){
 const W=136,H=2240,field=mat(W*H*3);
 for(let [p,c,power] of fixtures){
  const x=p[0],z=p[2],a=(x+17)*4,b=(64-z)*4,h=1.5+abs(p[1])*.652;
  let radius=min(79,round(32+6*h));
  for(let j=max(0,floor(b-radius));j<min(H,b+radius);j++)for(let i=max(0,floor(a-radius));i<min(W,a+radius);i++){
   let d=sqnum(i+.5-a)+sqnum(j+.5-b);
   let k=1.-d/(radius*radius);
   if(k<=0)continue;
   const dist=d*.0625+h*h,s=power*k*k*h/(dist*sqrt(dist)),off=3*(i+j*W);
   field[off]+=s*c[0];field[off+1]+=s*c[1];field[off+2]+=s*c[2]
  }
 }
 const raw=new Uint8Array(W*H*3);
 for(let i=0;i<raw.length;i++)raw[i]=min(255,round(sqrt(field[i])*127.5));
 return raw
}
function bakeDistrictLights(r,raw){
 const g=r.g,W=136,H=2240;
 const lamp=r.T.lamps=g.createTexture();
 g.bindTexture(g.TEXTURE_2D,lamp);
 g.texImage2D(g.TEXTURE_2D,0,g.RGB8,W,H,0,g.RGB,g.UNSIGNED_BYTE,raw);
 for(let f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,f,g.LINEAR);
 for(let f of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,f,g.CLAMP_TO_EDGE)
}

// Street-facing façade is local +Z. The block has a recessed ground-floor
// arcade, heavy lintels, cantilever AC housings, pipes and service balconies.
function tenement(index,detail){
 const R=rnd(999014+index*1777),m=new MeshData(),w=11.862;
 const colors=[[.546,.646,.674],[.747,.642,.529],[.725,.692,.668],[.594,.448,.362],[.405,.547,.558],[.511,.496,.534]];
 const base=colors[index%6],stone=mul(base,.751),metal=[.37,.391,.416],windows=[.068,.116,.166],brass=[.325,.262,.193];
 const H=4.81+(6+index%6)*2.89;
 const B=(x,y,z,a,b,c,col,k=30)=>box(m,[x,y,z],[a,b,c],col,k);
 B(0,H*.5,-7.601,w,H,8.898,base,index%2?31:30);
 B(0,H*.5+1.984,-2.06,w,H-3.968,2.839,base,index%2?31:30);
 for(const side of [-1,1])B(side*5.843,1.921,-1.779,.172,3.849,2.871,stone,31);
 arcadeTrim(detail,index);
 B(0,H-.23,-5.88,w+.217,.541,12.66,stone);
 B(-2.72,H+1.024,-3.25,4.136,2.513,5.69,stone);
 B(1.752,H+.844,-5.98,3.198,1.768,3.13,metal,39);
 for(let i=0;i<4;i++){
  const x=-5.83+i*3.88;
  B(x,2.385,.516,.382,4.77,.732,stone,31);
  B(x,.29,.513,.497,.633,.821,metal,31);
  B(x,4.12,.488,.574,1.082,.837,stone,30)
 }
 B(0,4.371,-.356,w,.994,3.19,stone);
 B(0,3.813,-.479,w,.121,3.36,metal,33);
 B(0,4.971,-.31,w+.12,.213,3.184,stone,31);
 const blank=index%2===1;
 for(let j=0;j<6+index%6;j++){
  const y=5.12+j*2.89;
  B(0,y+1.344,-.68,w,2.84,.881,mul(base,R(.89,1.11)),31);
  B(0,y+.01,-.162,w+.06,.173,1.312,stone,31);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*2.816,ww=2.331;
   const warm=R()>.57;
   let c=R()<(j<3?.57:.393)?warm?[1.,R(.619,.849),.426]:[.589,.809,.919]:[.054,.093,.123];
   c=mul(c,R(.656,1.038));
   B(x,y+1.367,-.218,ww+.147,1.943,.204,metal,33);
   B(x,y+1.367,-.111,ww,1.83,.058,c,32);
   B(x,y+.367,.029,ww+.203,.136,.561,base,30);
   B(x,y+2.361,.059,ww+.211,.071,.561,base,30);
   for(let dx of [-.647,0,.647])B(x+dx,y+1.381,-.05,.046,1.84,.071,metal,33);
   B(x,y+1.92,-.038,ww,.057,.073,metal,33);
   if(R()<.27)B(x+.603,y+1.26,.133,.96,1.433,.087,metal,47);
   if(R()<.667){
    let X=x+(R()<.5?.726:-.683),dy=R()<.5?.41:2.213;
    B(X,y+dy,.316,.93,.551,.642,[.652,.639,.606],33);
    B(X+.084,y+dy,.658,.633,.365,.08,ink,48);
    if(j<2)roomAir(detail,X,y+dy);
    B(X-.34,y+dy-.056,.67,.114,.217,.028,metal,33);
    B(X,y+dy-.326,.297,1.02,.086,.713,metal,7)
   }
   if((i===0||i===3)&&(index+j)%3!==0){
    B(x,y+.227,.436,2.73,.154,1.321,stone);
    B(x,y+1.237,1.09,2.698,.067,.066,metal,7);
    B(x,y+.735,1.082,2.704,.047,.056,metal,7);
    for(let k=0;k<=9;k++)B(x-1.343+k*.298,y+.736,1.074,.039,1.082,.061,metal,7);
    if(R()<.5){
     for(let k=0;k<3;k++)B(x-.851+k*.649,y+1.525,.856,.416,R(.439,.77),.043,[R(.12,.66),R(.15,.63),R(.14,.55)],0)
    }
   }
  }
 }
 for(let i=0;i<4;i++){
  let x=5.38+i*.097*(i%2?1:-1);
  mast(m,[x,2.94,.141],[x,H+.47,.141],.062,i%2?metal:brass,33,7);
  for(let j=5;j<H;j+=2.89)B(x,j+.779,.14,.188,.082,.202,metal,7)
 }
 for(let i=0;i<3;i++){
  let x=i*3.877-3.879;
  B(x,1.898,-2.978,3.793,3.256,.129,metal,33);
  const shut=i===2&&index%5===3;
  if(shut)B(x,1.899,-.882,3.65,3.213,.15,base,47);
  else{
   printFace(m,[x,1.924,-2.894],3.747,3.171,4,(index*3+i)%8,36,I,false,[.833,.884,.942]);
   for(let d of [-1.827,-.572,.616,1.83])B(x+d,1.957,-.724,.067,3.296,.122,ink,7);
   B(x,2.704,-.705,3.576,.067,.13,ink,7);
   B(x,.326,-.722,3.589,.276,.167,stone,31);
   B(x,.189,-.44,3.782,.182,.764,metal);
   B(x,3.627,-.43,3.076,.064,.246,[1.,.88,.776],43)
  }
  if(i!==1&&index%3===1){
   box(m,[0,0,0],[3.629,.086,1.126],index%2?hot:jade,49,transform([x,3.273,.849],0,.29));
   B(x,3.02,1.368,3.681,.29,.124,hot,49)
  }
 }
 for(let x of [-5.31,-1.728,2.098,5.419])B(x,.831,.984,.71,1.12,.191,stone,31);
 for(let i=0;i<3;i++){
  let x=i*3.877-3.879;
  B(x,3.941,1.257,3.258,.066,.147,i%2?aqua:[1.,.814,.513],43)
 }
 return m.pack()
}
function highRise(id){
 const m=new MeshData(),R=rnd(5913+id*933),W=R(11.312,21.67),H=R(33,77);
 const wall=mul([.194,.249,.342],R(.671,1.31));
 box(m,[0,H*.5,0],[W,H,15.23],wall,30);
 for(let side of [-1,1])for(let j=0;j<floor(H/2.92);j++){
  let y=j*2.89+2.063;
  for(let i=0;i<7;i++){
   let x=(i-3)*W*.136;
   let c=R()<.373?R()<.5?[.526,.767,.918]:[1.,.736,.391]:[.043,.099,.17];
   box(m,[x,y,side*7.66],[W*.103,1.71,.124],mul(c,R(.438,.933)),51)
  }
 }
 for(let v of [-1,1])box(m,[v*(W*.49),H*.6,7.73],[.084,H*.78,.093],id%2?aqua:coralLight,46);
 box(m,[0,H+.187,0],[W*.79,.36,9.4],wall,31);
 mast(m,[.83,H,0],[.83,H+7.,0],.09,metalGrey(),33,7,.031);
 box(m,[.83,H+7,0],[.151,.212,.158],hot,55);
 return m.pack()
}
function metalGrey(){return [.449,.518,.551]}

// A narrow double-deck electric tram. Both ends carry a destination blind,
// a spherical headlight, curved fenders and twin lamp clusters.
function islandTram(id){
 const m=new MeshData(),green=id?[.053,.418,.387]:[.69,.114,.116],cream=[.926,.894,.747],chrome=[.431,.491,.513],glass=[.226,.322,.349];
 const B=(p,s,c,k=33)=>box(m,p,s,c,k);
 B([0,.493,0],[1.924,.433,8.11],ink,8);
 B([0,1.023,0],[2.04,.744,8.437],green,44);
 B([0,2.109,0],[1.884,1.711,8.235],glass,45);
 B([0,2.726,0],[2.083,.661,8.521],cream,44);
 B([0,3.736,0],[1.933,1.626,8.238],glass,45);
 B([0,4.369,0],[2.052,.516,8.41],green,44);
 B([0,4.657,0],[2.173,.143,8.629],cream,33);
 B([0,4.766,0],[1.68,.144,7.55],chrome);
 for(let side of [-1,1]){
  const x=side*.996;
  for(let z of [-2.068,2.068]){
   mast(m,[-.89,.349,z],[.89,.349,z],.328,ink,33,20);
   B([x,.648,z],[.173,.191,1.86],ink,33)
  }
  for(let y of [1.868,3.626]){
   for(let j=0;j<=10;j++){
    let z=-4.034+.807*j;
    B([x,y,z],[.085,1.29,.066],cream);
    if(j<10)B([x*.977,y+.327,z+.397],[.083,.031,.784],amber,42)
   }
   B([x,y+.287,0],[.088,.063,8.123],cream)
  }
  const M=transform([x,0,0],side*PI/2);
  lightBox(m,[0,2.718,.05],5.217,.636,.058,1,id?9:4,M,false,34,[.673,.692,.694]);
  for(let y of [1.88,3.591]){
   for(let j of [-.953,0,.953])B([j,y,side*4.141],[.077,1.242,.078],cream);
   B([0,y+.238,side*4.134],[1.973,.061,.091],cream)
  }
  for(let x of [-.859,.859]){
   B([x,2.641,side*4.119],[.145,4.166,.126],cream);
   B([x,1.17,side*4.253],[.088,.112,.041],side>0?amber:hot,55)
  }
  let head=[0,.975,side*4.347];
  ellipsoid(m,head,[.159,.159,.134],chrome,7);
  ellipsoid(m,mad(head,axisZ,.097*side),[.12,.12,.089],side>0?[1.,.945,.792]:hot,52);
  for(let j=0;j<3;j++)B([0,.176+.113*j,side*4.437],[2.019,.052,.231],ink,8);
  lightBox(m,zero,1.383,.521,.128,3,0,transform([0,4.288,side*4.23],side>0?0:PI),false,41);
  lightBox(m,zero,1.066,.424,.078,3,4,transform([0,2.69,side*4.274],side>0?0:PI),false,38)
 }
 tramDetail(m,green,cream,chrome);
 for(let x of [-.128,.128]){
  mast(m,[x,4.962,-1.364],[x,6.798,2.943],.034,chrome);
  mast(m,[x,4.821,-2.027],[x,4.963,-1.35],.062,chrome)
 }
 mast(m,[-.56,6.786,2.943],[.56,6.786,2.943],.061,iron);
 return m.pack()
}
function tramShelter(){
 let m=new MeshData(),green=[.038,.352,.311],cream=[.883,.849,.763];
 for(let x of [-2.506,0,2.506]){
  box(m,[x,1.423,-.464],[.14,2.861,.131],green,33);
  box(m,[x,2.663,0],[.144,.142,1.314],green,33)
 }
 box(m,[0,2.806,-.067],[5.632,.174,1.626],green,33);
 box(m,[0,2.674,-.023],[5.304,.041,.196],[.694,1.,.904],53);
 box(m,[0,2.852,.74],[5.59,.287,.134],cream,33);
 for(let i=0;i<3;i++)box(m,[.748,.612,-.3+.126*i],[2.941,.094,.114],wood,33);
 for(let i of [-.525,2.028])box(m,[i,.337,-.146],[.145,.621,.237],iron,7);
 lightBox(m,[-1.46,1.424,-.308],1.048,1.992,.181,2,4,I,true,37);
 lightBox(m,[1.276,2.237,-.373],2.19,.516,.154,3,4,I,true,38);
 return m.pack()
}
function streetLamp(){
 let m=new MeshData(),metal=metalGrey();
 lathe(m,zero,[[-.321,.142],[.814,.122],[.916,.081],[6.639,.054],[6.84,.031]],metal,33,10);
 tube(m,[[0,6.25,0],[0,6.75,.058],[0,7.036,.33],[0,7.149,1.796]],[.067,.061,.057,.056],7,metal,7);
 box(m,[0,7.148,1.906],[.424,.165,1.041],metal,33);
 box(m,[0,7.04,1.91],[.376,.09,.857],[1.,.821,.473],52);
 return m.pack()
}
function paleRail(){
 let m=new MeshData(),metal=[.538,.582,.591];
 for(let j=0;j<6;j++){
  let x=-2.36+j*.942;
  mast(m,[x,0,0],[x,1.06,0],.041,metal,7,7);
  if(j<5)for(let i=0;i<4;i++){
   let a=x+.21+i*.171;
   box(m,[a,.564,0],[.027,.776,.026],metal,7)
  }
 }
 for(let y of [.221,.936,1.072])mast(m,[-2.37,y,0],[2.37,y,0],.035,metal,7,8);
 return m.pack()
}
function crossingHead(side){
 let m=new MeshData(),dark=[.044,.047,.057];
 mast(m,[0,-.191,0],[0,4.042,0],.078,iron,33);
 box(m,[0,3.28,.15],[.478,1.417,.227],dark,0);
 for(let i=0;i<3;i++){
  let y=3.704-i*.428,lit=side>0?i===0:i===2,color=lit?(i===2?jade:hot):[.131,.069,.046];
  mast(m,[0,y,.224],[0,y,.286],.176,dark,0,16);
  ellipsoid(m,[0,y,.289],[.146,.146,.048],color,lit?55:33);
  box(m,[0,y+.17,.35],[.377,.042,.19],dark,33)
 }
 lightBox(m,[0,4.42,0],1.329,.556,.109,3,side>0?1:2,I,true,38);
 return m.pack()
}

class StreetSet{
 constructor(r,scene,strips=reflectionData(scene)){
  let g=r.g;this.r=r;this.list=[];this.trams=[];
  this.glass=new NeonGlass(r,scene,strips);
  this.P=r.P.arcade;
  this.mesh=(name,data)=>{
   let geo=new Geometry(g,data.mesh,data.instances),spec={geo,kind:5,name,r:data.radius,fixed:data.fixed,clip:data.clip,back:data.back,reach:data.reach,windows:data.windows};
   if(data.bound)Object.assign(spec,data.bound);else r.bounds(spec,data.mesh);
   this.list.push(spec);
   if(name.startsWith('tramcar'))this.trams.push(spec);
   return spec
  };
  for(let [name,data]of Object.entries(scene))if(data.instances.length)this.mesh(name,data)
 }
 update(t){
  this.headlights=this.headlights||mat(8);
  for(let j=0;j<this.trams.length;j++){
   const spec=this.trams[j],p=spec.geo.list[0];
   // A single continuous oncoming run in the right-hand track lane.
   let travel=5.17*t;
   let s=((100+j*255-travel+170)%872+872)%872-170;
   let k=centre(s)+2.651;
   p[0]=k;p[2]=-s;p[3]=roadAngle(s);
   this.headlights.set([k,-s,sin(p[3]),cos(p[3])],4*j);
   spec.box[0]=k;spec.box[1]=2.87;spec.box[2]=-s;
   spec.box[3]=1.91;spec.box[4]=4.1;spec.box[5]=4.764
  }
 }
 render(cam,pass){
  const r=this.r,g=r.g,glow=this.P,planes=frustum(cam.m);
  const C=cam.p;

  r.bind(5,r.T.wall);r.bind(6,r.T.walln);r.bind(7,r.T.arcade);r.bind(11,r.T.lamps);
  glow.use().each(r.shared).each({albedo:5,nMap:6,posters:7,lampMap:11,kind:5,VP:cam.m,observer:C,pass});
  let panes=false;
  for(let item of this.list){
   if(item.reach&&pass===2||item.windows&&pass>0)continue;
   if(item.windows&&!panes){
    panes=true;g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)
   }
   const geo=item.geo,n=geo.list.length;
   let number=0;
   for(let i=0;i<n;i++){
    if(outside(planes,item.box,i*6))continue;
    let a=geo.list[i],dx=a[0]-C[0],dz=a[2]-C[2];
    if(!item.fixed){
     let dist=item.reach?(pass===1?item.reach*.671:item.reach):pass===2?66:pass===1?102:158;
     if(abs(dz)>dist+item.r||abs(dx)>dist+item.r)continue
    }
    const t=12*number;
    let cut=0;
    if(pass!==2&&item.clip){
     let q=item.box,k=i*6;
     const dx=max(0,abs(q[k]-C[0])-q[k+3]),dy=max(0,abs(q[k+1]-abs(C[1]))-q[k+4]),dz=max(0,abs(q[k+2]-C[2])-q[k+5]);
     cut=smooth(2.06,.13,dx*dx+dy*dy+dz*dz);
     if(item.name==='footway'||item.name==='silk'){
      let low=item.name==='silk'?6.68:7.991;
      let u=clamp((q[k+2]-r.focus[2])/(C[2]-r.focus[2]+.0001));
      let high=mix(1.17,abs(C[1]),u);
      let edge=abs(mix(r.focus[2],C[2],u)-q[k+2]);
      cut=smooth(low-1.4,low+.067,high)*smooth(6.41,2.05,edge)
     }
     if(cut>.999)continue
    }
    if(item.reach){
     let far=item.reach*(pass===1?.671:1.)+item.r;
     cut=max(cut,smooth(far-10,far,abs(dz)));
     if(cut>.998)continue
    }
    geo.buf.set(a,t);geo.buf[t+11]+=.495*cut;number++;
   }
   if(number){geo.setInstances(geo.buf,number);r.solid(geo,number)}
  }
  if(panes){g.disable(g.BLEND);g.depthMask(true)}
 }
 drop(){
  let g=this.r.g;
  this.glass.drop();for(let o of this.list)o.geo.drop();
  if(this.r.T.lamps){g.deleteTexture(this.r.T.lamps);delete this.r.T.lamps}
 }
}
function createHongKong(w,r){
 const R=w.random,items={},lights=[];
 const define=(name,m,radius=10,clip=false,fixed=false)=>{
  let item=items[name]=meshTag(name,m,174,'building',radius,false,'arcade');
  item.clip=clip;item.fixed=fixed;return item
 };
 const put=(name,p,yaw=0,scale=1,tint=white)=>{
  const sizes=typeof scale==='number'?[scale,scale,scale]:scale;
  items[name].instances.push([...p,yaw,...sizes,R(0,99),...tint,0])
 };
 const lane=(s,x,h=0)=>[centre(s)+x,h,-s];
 const shop=(s,side,d=9.087,y=0)=>transform(lane(s,d*side,y),roadAngle(s)-side*PI*.5);
 const addSmall=(name,m,range=42)=>{
  const o=define(name,m,7,true);
  o.detailOnly=true;o.reach=range;return o
 };
 const glassParts=[];
 for(let k=0;k<8;k++){
  const trim=new MeshData(),[room,pane]=shopKit(k);
  const b=define('flat'+k,tenement(k,trim),32);
  // Use the same transforms as the actual buildings, including side streets.
  addSmall('arcade'+k,trim,41).instances=b.instances;
  addSmall('interior'+k,room,38).instances=b.instances;
  glassParts.push([pane,b.instances])
 }
 addSmall('drains',ironwork(),35);
 addSmall('tactile',tactile(),41);
 for(let k=0;k<4;k++)define('tower'+k,highRise(k),69);
 for(let k=0;k<2;k++){
  define('tramcar'+k,islandTram(k),7,true);put('tramcar'+k,[2.651,0,-120]);
  define('light'+k,crossingHead(k?1:-1),4.96,true)
 }
 for(let j=0;j<3;j++)define('market'+j,streetStall(j),3.68,true);
 for(let j=0;j<2;j++)define('badge'+j,nightBadge(j),3.13,true);
 define('postroom',postInterior(),7,true);
 define('pillar',columnPost(),1.881,true);
 w.spec.steam=[];
 define('waiting',tramShelter(),5.43,true);
 define('bar',paleRail(),3.21,true);
 define('lamp',streetLamp(),7.78,true);
 let signs=new MeshData(),paving=new MeshData(),lines=new MeshData();
 // Cast iron covers, pavement kerbs, drains, a tram catenary and cross-street cables.
 for(let i=-46;i<=277;i++){
  const s=i*2;
  for(let side of [-1,1]){
   const cross=abs(((s-47+43+860)%86)-43)<5.6;
   let B=transform(lane(s,side*10.02),roadAngle(s));
   if(!cross){
    box(paving,[0,.048,0],[8.09,.238,2.039],[.503,.453,.439],50,B);
    box(paving,[-3.992*side,.082,0],[.261,.234,2.044],[.606,.619,.572],30,B);
    const mount=(key,off,y)=>items[key].instances.push([...lane(s,side*off,y),roadAngle(s),1,1,1,0,1,1,1,0]);
    mount('tactile',6.596,.168);
    if(i%5===0)mount('drains',5.911,.0)
   }
  }
 }
 for(let s=-85;s<553;s+=12){
  let h=7.064,p=lane(s,2.65,h),q=lane(s+12,2.65,h);
  line(lines,p,q,.024,ink,33,12,.185);
  line(lines,lane(s,-11.169,7.81),lane(s,10.943,7.81),.031,iron,7,11,.87);
  for(let side of [-1,1]){
   let a=lane(s,side*8.841,5.663),b=lane(s+12,side*8.841,5.663);
   line(lines,a,b,.035,ink,33,11,.54);line(lines,mad(a,up,.111),mad(b,up,.148),.019,ink,33,9,.377)
  }
 }
 define('kerbs',paving,710,false,true);put('kerbs',zero);
 define('service',lines,710,false,true);put('service',zero);
 for(let i=-9;i<=46;i++){
  const s=i*12;
  for(let side of [-1,1]){
   const cross=abs(((s-47+43+860)%86)-43)<5.62;
   const n=((i*5+76+(side>0?3:0))%8);
   const yaw=roadAngle(s)-side*PI*.5;
   const scale=R(.953,1.06),hue=[R(.84,1.11),R(.876,1.087),R(.86,1.12)];
   if(i%2===0)put('tower'+floor(R(0,4)),lane(s,side*R(27,39)),yaw+R(-.251,.224),R(.88,1.26),hue);
   if(cross){
    // shopfronts continue along the receding cross-street
    for(let j=0;j<2;j++)put('flat'+((n+3*j+1)%8),lane(s+(j?6.3:-6.3),side*17.92,.146),roadAngle(s)+(j?0:PI),.864,hue);
    continue
   }
   put('flat'+n,lane(s,side*9.41,.14),yaw,[1.018,scale,1],hue);
   const mt=shop(s,side,9.41,.14);
   let id=i===36&&side<0?14:((i*9+(side>0?129:135))%16);
   if(i===36&&side<0){
    put('postroom',lane(s,-9.41,.14),yaw,[1.,scale,1.]);
    put('pillar',lane(END+1.92,-6.493,.165),roadAngle(END)+1.081);
    lights.push([lane(s,-7.344,2.451),[.222,.907,.651],11.711])
   }else if(((i+side*3+30)%5===1||i>=-1&&i<=5)&&i%2===0){
    const k=(i+side+21)%3;
    const p=vec(mt,[i%4===0?.031:3.762,.029,2.004]);
    put('market'+k,p,yaw);
    lights.push([add(p,[0,2.21,0]),k===0?[1.,.583,.263]:k===1?[1.,.667,.687]:[1.,.814,.678],13.61]);
    if(k===2)w.spec.steam.push(mad(p,up,1.42))
   }
   if((i+(side<0?35:39))%7===0||i===36&&side<0){
    let n=i===36?1:0,p=vec(mt,[2.534,3.673,2.777]);
    put('badge'+n,p,yaw+PI*.5);
    lights.push([p,n?aqua:amber,12.13])
   }
   let titleY=4.434*scale;
   lightBox(signs,[0,titleY,1.477],7.67,1.11,.271,1,id,mt,false,34,[.736,.717,.715]);
   lights.push([vec(mt,[0,titleY,2.2]),bulbs[id],13.1]);
   // The piers and lightboxes are offset to avoid a flat repeating wall.
   for(let u of [-1,1]){
    if(i===36&&side<0)continue;
    lightBox(signs,[u*4.785,2.187,.93],1.036,2.28,.12,2,(id+2+(u>0?2:0))%8,mt,false,37);
    lights.push([vec(mt,[u*3.61,2.031,1.386]),u===1?[1.,.589,.261]:bulbs[(id+1)%16],4.87])
   }
   const blade=(i+side+75)%16,post=R(2.44,4.54);
   const wide=R(1.13,1.814),tall=wide*R(3.28,4.2);
   const center=[-3.97,3.784+tall*.5+R(-.21,.911),post];
   let M=mm(mt,transform(center,PI*.5));
   let bladeM=new MeshData();
   lightBox(bladeM,zero,wide,tall,.328,0,blade,I,true,35);
   let brace=post-.38;
   for(let y of [-tall*.398,tall*.377])box(bladeM,[brace*.509,y,0],[brace,.094,.147],iron,7);
   let bladeKey='blade'+blade;
   if(!items[bladeKey])define(bladeKey,bladeM,7.177,true);
   let pos=vec(mt,center);
   put(bladeKey,pos,yaw+PI/2);
   lights.push([mad(pos,up,-tall*.264),bulbs[blade],24.4]);
   if((i+side)%3!==0&&((i+(side<0?35:39))%7!==0)&&i!==36){
    let alt=(id+8)%16;
    let mid=[3.435,6.2+R(.0,1.27),3.156];
    const M2=mm(mt,transform(mid,PI*.5));
    lightBox(signs,zero,4.626,1.226,.183,1,alt,M2,true,34);
    lights.push([vec(mt,mid),bulbs[alt],17.1])
   }
   if(i%2===0){
    let M3=mm(mt,transform([1.281,R(9.892,13.762),1.577]));
    lightBox(signs,zero,4.064,6.31,.243,2,(id+4)%8,M3,false,37,[.813,.881,.91])
   }
   if((i+side)%3===0){
    put('lamp',lane(s+1.48,side*6.32,.169),yaw);
    lights.push([lane(s+1.48,side*4.42,7.217),[1.,.733,.462],33.6])
   }
   if(i===36&&side<0)continue;
   if((i+side+46)%7===1)put('waiting',lane(s,side*6.916,.176),yaw);
   else{
    for(let a of [2.93,-2.93])if(R()<.716)put('bar',lane(s+a,side*6.021,.2),yaw)
   }
  }
 }
 define('lightboxes',signs,710,false,true);put('lightboxes',zero);
 for(let s=-39;s<554;s+=86){
  for(let side of [-1,1]){
   put('light'+(side>0?1:0),lane(s-side*4.37,side*5.939,.117),roadAngle(s));
   lights.push([lane(s-side*4.37,side*5.938,3.286),side>0?hot:jade,7.194])
  }
 }
 // One station above the middle junction, lantern strings at the market.
 define('footway',footway(),12.364,true);put('footway',lane(219,0),roadAngle(219));
 for(let side of [-1,1])lights.push([lane(219,side*4.516,8.48),side<0?[.412,.467,1]:[1.,.435,.211],29.09]);
 define('silk',hangingLights(),15.32,true);
 for(let s of [85,93,101,109,337,345,353]){
  put('silk',lane(s,0),roadAngle(s));
  for(let x of [-4.8,0,4.8])lights.push([lane(s,x,7.634),[1.,.183,.046],8.77])
 }
 // Inset shopfronts close the sight lines through the side streets.
 // Draw the corner sign and both projections in the same mirror pass.
 let alley=new MeshData();
 for(let [k,s] of [47,133,219,305,391].entries())for(let side of [-1,1]){
  let yaw=roadAngle(s)-side*PI*.5,end=lane(s,side*(26.92+1.7*(k%2)),.05);
  put('flat'+((k*2+side+2)%8),end,yaw,1.);
  let M=transform(end,yaw);
  lightBox(alley,[.24,4.34,1.591],7.631,1.142,.246,1,(k*7+9+side)%16,M,false,34);
  lightBox(alley,[3.464,8.582,1.091],2.34,4.83,.18,0,(k+side+10)%16,M,false,35);
  lightBox(alley,[-2.591,8.188,1.274],4.41,5.612,.188,2,(k+side+1)%8,M,false,37);
  for(let d of [16.79,22.096])for(let face of [-1,1]){
   let ml=transform(lane(s+face*5.136,side*d,.13),roadAngle(s)+(face>0?0:PI));
   lightBox(alley,[0,3.731,.533],3.86,.981,.159,1,(k+side+13+(face>0?5:0))%16,ml,false,34)
  }
  lights.push([lane(s,side*15.867,4.04),bulbs[(k*3+side+7)%16],12.7])
 }
 define('sideStreet',alley,660,false,true);put('sideStreet',zero);
 define('cab',streetCab(),3.681,true);
 for(let [s,side,offset] of [[47,1,0],[133,-1,-.71],[305,1,-.76],[391,-1,1.64]]){
  let pos=lane(s+offset,side*9.667,.008);
  put('cab',pos,roadAngle(s)-side*1.547);
  lights.push([lane(s+offset,side*7.13,.72),[1.,.771,.533],6.648])
 }
 for(let [k,[m,instances]] of glassParts.entries()){
  const obj=addSmall('windows'+k,m,41);obj.windows=true;obj.instances=instances
 }
 const field=districtField(lights);
 if(r){
  bakeDistrictLights(r,field);r.extras=new StreetSet(r,items)
 }else w.district={field,items}
}
