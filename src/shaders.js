const GLSL={};
GLSL.head=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
#define sat(x) clamp(x,0.,1.)
const float PI=3.14159265359;
float sq(float a){return a*a;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec3 unitv(vec3 v){return v*inversesqrt(max(dot(v,v),1e-10));}
vec3 srgb(vec3 c){return max(c,0.)*max(c,0.);}
`;
GLSL.screen=`
out vec2 vUV;
void main(){
 vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 vUV=v;gl_Position=vec4(v*2.-1.,0.,1.);
}
`;
GLSL.mesh=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 color;
layout(location=4) in vec4 i0;
layout(location=5) in vec4 i1;
layout(location=6) in vec4 i2;
uniform mat4 VP,model;
uniform int kind;
uniform float tick,flex,note,flexSize;
uniform vec3 carMin,carScale;
uniform vec4 carUV;
uniform highp sampler2D elevation;
uniform vec3 observer;
centroid out vec3 wp,wn,tint;
out float coverage;
centroid out vec4 surface;
centroid out vec2 tex;
void main(){
 surface=color;tex=uv;tint=vec3(1.);coverage=1.;
 #ifdef CAR
 vec3 vert=position*carScale+carMin;
 wp=(model*vec4(vert,1.)).xyz;
 vec3 nn=vec3(normal.xy,1.-abs(normal.x)-abs(normal.y));
 if(nn.z<0.)nn.xy=(1.-abs(nn.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),nn.xy));
 nn.x*=carScale.x<0.?-1.:1.;
 wn=mat3(model)*normalize(nn);
 tex=uv*carUV.zw+carUV.xy;
 surface=vec4(color.x*(1./255.),color.y,1.,1.);
 if(flex>.5){
  surface.zw=vert.yz;
  tex=vec2(vert.x,uv.x);
  float contact=max(0.,model[3].y-wp.y-flexSize);
  wp.y+=contact*.57;wp.x+=sign(vert.x)*contact*.15;
 }
 #elif defined(GROUND)
 wp=position;wn=normal;
 #else
 float mark=floor(i2.w+.01);coverage=1.-2.*(i2.w-mark);
 vec3 p=position*i1.xyz,n=normal/max(i1.xyz,vec3(.0001));
 if(kind==0&&color.w==38.){
  float phase=uv.x*8.7+1.42*uv.y-tick*5.17+i1.w;
  p.z+=uv.x*(.14*sin(phase)+.047*cos(2.14*phase));
  p.y+=.035*sin(phase)*uv.x;
  n=unitv(n+vec3(-.83*uv.x*cos(phase),.127*sin(phase),0.));
 }
 if(kind==0&&color.w==17.){
  float flap=.45+.82*sin(tick*41.+i1.w);
  p.y+=abs(p.x)*sin(flap);p.x*=cos(flap);
  n.xy=vec2(-sign(p.x)*sin(flap),cos(flap));
 }
 if(kind==0&&i1.w==99.&&mark==1.){
  float nod=sin(note*PI*4.1)*.29*clamp(2.-note*2.,0.,1.)-1.57*smoothstep(.62,.944,note);
  mat2 flip=mat2(cos(nod),sin(nod),-sin(nod),cos(nod));
  p.yz=flip*p.yz;n.yz=flip*n.yz;
 }
 if(kind==0&&mark==2.){
  float r=sin(tick*4.65+i1.w)*1.19;
  mat2 flutter=mat2(cos(r),sin(r),-sin(r),cos(r));p.xy=flutter*p.xy;n.xy=flutter*n.xy;
 }
 if(kind==0&&mark==5.){
  float t=tick+i1.w;
  float coast=sin(t*.637);
  float beating=smoothstep(-.67,.58,sin(t*1.41));
  float side=sign(p.x),flexion=.151+beating*.585*sin(t*12.4);
  if(color.a==25.){
   float s=abs(p.x),w=.427*i1.x;
   float outer=-.238+.271*beating*sin(t*12.4-1.07);
   float a=min(w,s),b=max(0.,s-w);
   p.x=side*(a*cos(flexion)+b*cos(flexion+outer));
   p.y+=a*sin(flexion)+b*sin(flexion+outer);
   float phi=flexion+outer*step(w,s);
   n=vec3(-side*sin(phi),cos(phi),0.);
  }
  float bank=coast*.403;
  p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
  float turn=t*.443;
  p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz
     +vec2(9.7*cos(turn),-9.7*sin(turn));
  p.y+=1.063*sin(.861*t)+.41*cos(1.49*t);
 }
 if(kind==0&&mark==6.){
  float tilt=.045*sin(tick*1.52+i1.w);
  p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
  p.y+=.131*sin(tick*1.26+i1.w);
 }
 vec2 rot=vec2(cos(i0.w),sin(i0.w));mat2 twist=mat2(rot.x,-rot.y,rot.y,rot.x);
 p.xz=twist*p.xz;n.xz=twist*n.xz;
 wp=p+i0.xyz;wn=unitv(n);tint=i2.rgb;
 if(kind==0&&mark==2.){
  float t=fract(tick*(.081+.019*sin(i1.w))+i1.w*.13);
  float drift=t*13.7+i1.w;
  float h=7.2*(1.-t)+.15*sin(drift*2.);
  wp+=vec3(1.36*sin(drift)+t*2.17,h,.84*cos(drift*1.39));
  coverage*=smoothstep(.0,.13,t)*(1.-smoothstep(.87,1.,t));
 }
 if(kind==0&&mark==1.&&i1.w!=99.){
  float phase=tick*1.23+i1.w;
  wp+=vec3(1.262*cos(phase*.91),.411*sin(phase*1.611)+.108*sin(tick*6.),.923*sin(phase*.79));
 }
 if(((kind==4&&mark>.5)||(kind==0&&mark==7.))&&position.y<3.95){
  vec2 mark=(vec2(wp.x,-wp.z)*2.+vec2(144.5,136.5))/vec2(288.,1136.);
  float earth=textureLod(elevation,mark,0.).r;
  wp.y+=clamp(earth-.28-i0.y,-3.5,2.5)*(1.-smoothstep(.01,3.95,position.y));
 }
 if(kind==1||kind==3||(kind==0&&(color.a==1.||color.a==2.||color.a==3.||color.a==12.||color.a==19.||color.a==42.))){
  float k=kind==3?.65:kind==1?min(p.y*.42,.9):clamp(p.y,0.,.63);
  float wind=sin(1.24*tick+wp.z*.31+wp.x*.42)+.48*sin(tick*1.8+wp.z*1.14+i1.w);
  wp+=vec3(.058,.011,.025)*wind*k;
 }
 #endif
 gl_Position=VP*vec4(wp,1.);
}
`;
GLSL.cast=`
centroid in vec4 surface;
centroid in vec2 tex;
uniform sampler2D branchlets;
uniform sampler2D albedo;
uniform int kind;
void main(){
#ifndef GROUND
#ifndef CAR
 if((kind==1||kind==3)&&texture(albedo,tex).a<.39)discard;
 if(kind==0&&surface.w==21.&&texture(branchlets,tex).a<.294)discard;
#endif
#endif
}
`;
GLSL.env=`
uniform sampler2D env;
uniform vec3 sun,lightCol,skyCol,sunGlow;
uniform float daylight,lightingMode;
uniform int climate;
vec2 unwrap(vec3 D){return vec2(.5+atan(D.z,D.x)*.15915494,acos(clamp(D.y,-.9999,.9999))*.31830989);}
vec3 probe(vec3 D,float lod){
 if(climate==1){
  float h=smoothstep(-.3,.96,D.y);
  vec3 city=mix(vec3(.029,.023,.042),vec3(.032,.073,.146),h);
  return city+vec3(.057,.089,.126)*pow(max(0.,1.-abs(D.y)),7.);
 }
 vec3 enc=textureLod(env,unwrap(D),lod).rgb;
 enc=enc*enc;
 vec3 energy=.55*enc/max(vec3(.018),1.-enc);
 return min(energy*vec3(.87,.91,.97)*skyCol*1.14,vec3(8.));
}
`;
GLSL.sky=GLSL.env+`
uniform float skyAlpha;
uniform mat3 rays;
in vec2 vUV;
out vec4 frag;
void main(){
 vec3 D=normalize(rays*vec3(vUV*2.-1.,1.));float z=sat(dot(D,sun));
 vec3 a=min(probe(D,3.6)*.42,vec3(2.3));
 vec3 sky=mix(a,skyCol*1.35,.28)+sunGlow*(pow(z,28.)*.49+pow(z,560.)*2.);
 frag=vec4(sky,skyAlpha);
}`;
GLSL.shadows=`
uniform mat4 lm1,lm2;
uniform sampler2DShadow shadow1,shadow2;
uniform vec2 texels;
float hard(sampler2DShadow map,vec3 q){
 return texture(map,q);
}
float PCF(sampler2DShadow map,vec3 q,float t){
 vec2 d=vec2(t,0.);
 float p0=texture(map,q);
 if(t<=.0)return p0;
 float r=texture(map,q+d.xyx)+texture(map,q-d.xyx);
 r+=texture(map,q+vec3(-t*.36,t*1.11,0.))+texture(map,q+vec3(t*.36,-t*1.11,0.));
 return (r+p0*1.34)*.1872659;
}
uniform vec3 focus;
uniform mat4 carProj;
uniform sampler2DShadow carShadow;
uniform float carTexel;
float fieldShade(vec3 X,vec3 N){
 float l=sat(dot(N,sun));
 vec2 cover=(lm1*vec4(X-focus,0.)).xy;
 float metric=dot(cover,cover);
 vec3 p1=(lm1*vec4(X+N*(.012+.023*(1.-l))+sun*.02,1.)).xyz*.5+.5;
 if(metric<.098)return PCF(shadow1,p1,texels.x);
 vec3 p2=(lm2*vec4(X+N*.076+sun*.059,1.)).xyz*.5+.5;
 float p=PCF(shadow2,p2,texels.y);
 p=mix(p,1.,smoothstep(3.32,5.76,metric));
 if(metric>=.342)return p;
 return mix(PCF(shadow1,p1,texels.x),p,smoothstep(.098,.342,metric));
}
float visibility(vec3 X,vec3 N){
 float sv=fieldShade(X,N);
 vec3 D=X-focus;
 // Long sunset shadows stay attached at grazing angles.
 float down=max(.0,-dot(D,sun));
 float reach=min(42.,5.3+2.51/max(.065,sun.y));
 if(dot(D,D)>reach*reach)return sv;
 vec3 a=(carProj*vec4(X+N*.011+sun*.013,1.)).xyz*.5+.5;
 float m=max(abs(a.x-.5),abs(a.y-.5));
 if(m<.495){
  float penumbra=1.19+min(6.43,down*.782);
  float fade=smoothstep(.437,.495,m)+smoothstep(reach*.88,reach,down);
  sv=min(sv,mix(PCF(carShadow,a,carTexel*penumbra),1.,sat(fade)));
 }
 return sv;
}
`.replace('q+d.xyx','q+vec3(t,t*.36,0.)').replace('q-d.xyx','q-vec3(t,t*.36,0.)');
GLSL.common=GLSL.env+GLSL.shadows+`
uniform vec3 observer;
uniform mat4 vehicleInv,reflectVP;
uniform vec4 wheelPos[4],warmLights[6];
uniform sampler2D albedo,nMap,randTex,mirror;
uniform highp samplerCube reflection;
uniform float tick,pass,planeY,head,braking,endLight,localProbe,mirrorOn,paintHue;
uniform int kind;
centroid in vec3 wp,wn,tint;
centroid in vec4 surface;
centroid in vec2 tex;
layout(location=0) out vec4 frag;
float probeDepth(float alpha){return pass>1.5?2./(2.+length(wp-observer)):alpha;}
vec3 filmEnv(vec3 d,float rough){
 vec3 e=probe(d,rough*6.+.63);
 if(localProbe>.1&&pass<.5){
  vec3 p=textureLod(reflection,d,min(5.4,rough*6.)).rgb;
  e=mix(e,p,climate==1?.964:.78);
 }
 return e;
}
vec3 planar(vec3 V,vec3 n,float r){
 vec3 D=reflect(-V,n);
 vec3 back=probe(D,1.42+r*4.)*.53;
 if(pass>.5||mirrorOn<.5)return back;
 vec4 q=reflectVP*vec4(wp+D*8.,1.);
 vec2 st=q.xy/q.w*.5+.5;
 float k=max(abs(st.x-.5),abs(st.y-.5));
 return mix(back,textureLod(mirror,clamp(st,.002,.998),clamp(.018+3.77*r,0.,5.)).rgb,(1.-smoothstep(.395,.501,k))*step(0.,q.w)*.915);
}
mat3 frame(vec3 n,vec3 p,vec2 uv){
 vec3 a=dFdx(p),b=dFdy(p);
 vec2 u=dFdx(uv),v=dFdy(uv);
 vec3 f=cross(b,n),g=cross(n,a);
 vec3 t=f*u.x+g*v.x,h=f*u.y+g*v.y;
 return mat3(unitv(t),-unitv(h),n);
}
vec3 relit(vec3 N,vec2 uv,vec3 normalTex,float strength){
 vec2 b=(normalTex.rg*2.-1.)*strength;
 return unitv(frame(N,wp,uv)*vec3(b,sqrt(max(.077,1.-dot(b,b)))));
}
float fres(float c){float t=1.-sat(c);return t*t*t*t*t;}
float ggx(float nh,float nv,float nl,float r){
 float ax=max(.0025,r*r);float a2=ax*ax;
 float e=a2/(PI*max(1.e-6,sq(1.+nh*nh*(a2-1.))));
 float k=sq(r+1.)*.125;
 return e*nl/max(.0001,4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));
}
vec3 direct(vec3 N,vec3 V,vec3 base,float rough,float metal,float spec,float ao,float leaf){
 float NV=max(.001,dot(N,V)),NL=dot(N,sun);
 vec3 H=unitv(V+sun);
 float NH=sat(dot(N,H)),LH=sat(dot(sun,H));
 vec3 f0=mix(vec3(spec),base,metal);
 vec3 F=f0+(1.-f0)*fres(LH);
 vec3 specular=F*min(10.,ggx(NH,NV,max(.0,NL),rough)*PI);
 vec3 diffuse=base*(1.-metal)*(1.-F)*(max(0.,NL)+leaf*max(0.,-NL)*(.58+.76*pow(sat(dot(-V,sun)),4.)));
 return (diffuse+specular)*lightCol*mix(.55,1.,ao);
}
vec3 fill(vec3 N,vec3 base,float metal,float ao){
 float k=sat(.49+.51*N.y);
 vec3 rho=mix(vec3(.305,.248,.173),skyCol*.87,k)*(.72+.28*k);
 return base*(1.-.76*metal)*rho*ao;
}
float footprint(){
 vec3 car=(vehicleInv*vec4(wp,1.)).xyz;
 float a=dot(car.xz*vec2(.858,.376),car.xz*vec2(.858,.376));
 if(abs(car.x)>3.1||abs(car.z)>4.2)return 1.;
 float shade=.79*exp(-1.24*a*a)*(1.-smoothstep(.0,1.4,abs(car.y)));
 // Long underbody falloff with a tight contact lobe beneath each tyre.
 vec2 delta=max(abs(car.xz)-vec2(.636,1.71),vec2(0.));
 float body=exp(-4.67*dot(delta,delta))*(1.-smoothstep(.04,.483,abs(car.y)));
 shade=max(shade,body*.852);
 for(int i=0;i<4;i++){
  vec2 d=wp.xz-wheelPos[i].xz;
  shade+=.662*exp(-dot(d,d)*10.55)+.454*exp(-dot(d,d)*45.);
 }
 return max(.082,1.-shade);
}
vec3 localLights(vec3 n,vec3 base){
 vec3 q=(vehicleInv*vec4(wp,1.)).xyz;
 float broad=.28+max(0.,-q.z-2.6)*.36;
 float hi=smoothstep(2.44,3.37,-q.z)*(1.-smoothstep(4.2,12.,-q.z))*exp(-sq((abs(q.x)-.73)/broad));
 float stop=smoothstep(2.58,3.25,q.z)*(1.-smoothstep(3.,5.,q.z))*exp(-sq(q.x/1.37));
 vec3 color=hi*head*vec3(.98,1.,.95)+stop*(.16+braking*1.3)*vec3(1.,.014,.006);
 vec3 h=wp-vec3(18.57,2.36,-436.55);
 float dis=dot(h,h);
 if(climate==1)color*=vec3(2.7,3.42,4.05);
 if(climate==3){
  color*=.33+lightingMode*1.61;
  for(int j=0;j<6;j++){
   vec3 light=warmLights[j].xyz-wp;
   float r=dot(light,light);
   float drop=1.-smoothstep(9.,72.,r);
   float wrap=.216+.784*max(0.,dot(n,light)*inversesqrt(.001+r));
   color+=vec3(1.,.381,.071)*(.34+lightingMode)*4.47*drop*wrap*warmLights[j].w/(.681+r);
  }
 }
 if(climate==0)color+=vec3(1.,.418,.106)*endLight*12./(1.+dis);
 if(climate==0&&abs(wp.z+202.)<18.){
  float bridgeZ=clamp(floor((wp.z+202.)/12.8+.5),-1.,1.);
  vec3 lantern=vec3(abs(wp.x+3.+bridgeZ*.653)-3.05,wp.y-(1.996-.4*abs(bridgeZ)),wp.z+202.-12.8*bridgeZ);
  float lamp=dot(lantern,lantern);
  color+=vec3(1.,.46,.103)*1.494/(.71+lamp+lamp*lamp*.281);
 }
 return color*(.16+base)*max(.12,n.y);
}
void clipCheap(){
 if(pass>.5&&pass<1.5&&wp.y<planeY-.28)discard;
}
`;

GLSL.soil=GLSL.common+`
uniform sampler2D humus,humusN,litter,litterN,moss,mossN;
uniform vec4 waves[12];
void main(){
 clipCheap();
 vec3 V=unitv(observer-wp),N=unitv(wn);
 vec2 u=wp.xz;
 vec2 field=texture(randTex,u*.037).rg;
 vec2 uv=u*.242+vec2(.265,.027)*field.r;
 vec2 uu=u*.149+field*.112,uv3=u*.174-field*.19;
 vec3 a=texture(albedo,uv).rgb;
 vec3 b=texture(humus,uu).rgb;
 float h=texture(nMap,uv).b;
 vec3 nn=texture(nMap,uv).rgb,t2=texture(humusN,uu).rgb;
 vec3 m1=texture(moss,u*.507).rgb,m2=texture(mossN,u*.507).rgb;
 vec3 l1=texture(litter,uv3).rgb,l2=texture(litterN,uv3).rgb;
 float earth=smoothstep(.26,.82,field.r*.61+field.g*.27+t2.b*.34+.22*surface.x-h*.18);
 float embankment=smoothstep(.12,.79,surface.x+.39*(l2.b-h)+.58*(field.g-.5));
 float foliage=smoothstep(.27,.86,surface.y+.44*(m2.b-l2.b)+.47*(field.r-.5));
 vec3 c=mix(a,b,earth);
 vec3 brown=mix(nn,t2,earth);
 vec3 littered=mix(l1,m1,foliage);
 vec3 hills=mix(l2,m2,foliage);
 c=mix(c,littered,embankment)*(.9+.28*field.g);
 vec3 detail=mix(brown,hills,embankment);
 vec2 tracks=vec2(abs(abs(tex.x)-1.03),abs(tex.x));
 float tyre=abs(abs(tex.x+.075*sin(tex.y*.55)+.047*(field.x-.5))-.936);
 float rut=(1.-smoothstep(.093,.316,tyre+.063*(detail.b-.51)))*(1.-embankment);
 float lip=pow(sat(1.-abs(tyre-.36)*7.),1.1);
 float pattern=texture(randTex,vec2(tex.x*.256,tex.y*.021)).g;
 c*=1.0+lip*.073-rut*(.148+.126*pattern);
 c=mix(c,c*vec3(1.13,1.12,1.072),1.-embankment);
 float depth=surface.b+.297*(.52-detail.b)+.115*(texture(randTex,uv*.5).g-.5)+.212*rut+.057*lip;
 float puddle=smoothstep(.563,.63,depth);
 float damp=smoothstep(.192,.696,depth);
 vec3 shade=srgb(c)*(1.-damp*.32-.131*rut)*(.74+.49*detail.b);
 vec3 B=relit(N,u,detail,.87-.168*damp);
 vec2 ripple=texture(randTex,u*.08+tick*.0013).rg-.5;
 vec2 ring=vec2(0.);
 if(puddle>.018&&pass<.5&&dot(wp.xz-focus.xz,wp.xz-focus.xz)<64.){
  for(int i=0;i<12;i++){
   vec4 hit=waves[i];
   float age=tick-hit.z;vec2 diff=u-hit.xy;
   if(age<.92&&hit.w>.01&&dot(diff,diff)<1.21){
    float rad=length(diff)+.001;
    float phase=(rad-.037-.817*age);
    float rise=exp(-63.*sq(phase))*(1.-smoothstep(.023,.82,age));
    ring+=diff/rad*(rise*sin(phase*39.)*.123*hit.w);
   }
  }
 }
 vec3 wetN=normalize(vec3(ripple.x*.049+ring.x,1.,ripple.y*.045+ring.y)+B*.024);
 B=normalize(mix(B,wetN,puddle*.987));
 float vis=visibility(wp,N);
 float ao=clamp((.68+.46*detail.b)*surface.a,.23,1.);
 float aoCar=pass<.5?footprint():1.;
 float rough=mix(.735,.284,damp);rough=mix(rough,.131,puddle);
 vec3 energy=fill(B,shade,0.,ao)*aoCar+direct(B,V,shade,rough,0.,mix(.016,.049,damp),ao,0.)*vis;
 energy+=localLights(N,shade);
 if(pass<.5&&depth>.26){
  vec3 refl=planar(V,B,rough);
  float sheen=(.245+.246*damp)*rut;
  energy+=sheen*min(vec3(1.),refl)*(.051+.156*vis)*aoCar;
  float factor=.172+.807*fres(dot(V,B));
  float edge=smoothstep(.57,.79,depth);
  float k=mix(damp*.13,1.,puddle)*factor;
  energy=mix(energy,refl*vec3(.88,.82,.684)*(.36+.64*aoCar),k);
  energy+=vec3(.043,.032,.022)*(.71*edge+.29*puddle)*vis;
 }
 if(pass<.5)energy*=.5+.5*aoCar;
 frag=vec4(max(energy,vec3(0)),probeDepth(1.));
}`;
GLSL.plants=GLSL.common+`
uniform sampler2D moss,mossN,crystals,flakeN;
in float coverage;
uniform float maskEdges,shutterPhase;
void main(){
 clipCheap();
 float aacover=1.;
 if(pass<.5){
  float amount=coverage*smoothstep(.74,2.18,length(wp-observer));
  if(maskEdges>.5)aacover=amount;
  else if(amount<.995&&hash(gl_FragCoord.xy)>amount)discard;
 }
 vec3 N=unitv(wn),V=unitv(observer-wp);
 if(dot(N,V)<0.)N=-N;
 vec3 c=surface.rgb;float leaf=0.,ao=1.,rough=.78,metal=0.,spec=.026;
 vec3 emissive=vec3(0.);
 float nd=0.;
 vec2 uq=tex;
 vec3 baseN=N;
 if(kind==1||kind==3){
  vec4 a=texture(albedo,tex);
  if(maskEdges>.5){
   aacover*=smoothstep(.217,.781,a.a);
   if(aacover<.013)discard;
  }else if(a.a<.367)discard;
  c=a.rgb/max(a.a,.695);
  if(kind==1){
   ao=mix(.535,1.,surface.x);
   vec3 map=texture(nMap,tex).rgb;
   N=relit(N,tex,map,.59);
   c*=1.065;
   rough=.54;
  }else{
   c*=vec3(.79,.865,.719);ao=.63+.32*surface.w;
   N=normalize(N+vec3(0,.5,0));
  }
  leaf=.97;spec=.024;
 }else if(kind==2||kind==4){
  vec3 detail=texture(nMap,tex).rgb;
  c=texture(albedo,tex).rgb;
  N=relit(N,tex,detail,kind==2?.733:1.);
  vec2 v0=wp.xz+wp.y*vec2(.5,.24);
  vec2 r=texture(randTex,v0*.034).rg;
  float k=kind==2?smoothstep(.64,1.17,sat(N.y)*.66+.91*r.x+.31*detail.b-.39):smoothstep(.41,.86,r.x+.45*(.5-detail.b)+.22*baseN.y-.14);
  if(kind==2)ao=.52+.49*surface.x;
  else{
   float h=wp.y-focus.y;
   k*=.35+.65*(1.-smoothstep(.5,4.,h));ao=clamp(.86+h*.039,.46,1.);
  }
  vec3 m=texture(moss,v0*.55).rgb;
  c=mix(c,m*.85,k*.89);
  rough=.863;
  if(kind==4){
   vec2 uv=vec2(tex.x*1.356+tex.y*.187,tex.y*1.097);
   vec2 barkNoise=texture(randTex,uv*.494).rg;
   float ridges=texture(nMap,tex*vec2(2.31,1.251)+barkNoise*.033).b;
   vec3 flecks=texture(mossN,v0*.614).rgb;
   float skirt=1.-smoothstep(.471,2.97,wp.y-focus.y+1.67*(barkNoise.r-.5));
   float lichen=smoothstep(.52,.81,.783*barkNoise.g+.39*flecks.g+.119*N.y-.216+.186*skirt);
   c=mix(c,m*vec3(.789,.819,.621),lichen*.724);
   c*=(.937+.166*(ridges-.41))*mix(vec3(.921,.981,.946),vec3(.778,.827,.749),skirt);
   ao*=.824+.166*barkNoise.g+.116*sat(N.y);
   rough-=.163*skirt;
  }
 }else{
  int matID=int(surface.a+.5);
  if(matID==1){leaf=.85;spec=.011;ao=.59+.38*tex.y;N=unitv(N+vec3(0,.39,0));}
  if(matID==2||matID==3){
   float petal=abs(tex.x-.5);
   float channel=sin((tex.x-.5)*77.*(1.-.332*tex.y)+.76*sin(9.*tex.y));
   float vein=channel*.044*(1.-smoothstep(.013,.102,fwidth(tex.x)))+.059*(texture(randTex,tex*.225).r-.48);
   c*=.87+.152*tex.y+vein+.088*petal;
   leaf=matID==2?.739:.451;rough=matID==2?.44:.768;spec=.019;
   emissive=srgb(c)*.052;
  }
  if(matID==20){
   vec2 st=wp.xz*.633+wp.y*vec2(.337,.743);
   vec3 q=texture(randTex,st).rgb;
   vec3 dust=texture(crystals,st*.63).rgb;
   vec3 snowN=texture(flakeN,st*.619).rgb;
   c*=mix(vec3(.911,.957,1.),vec3(.997,.977,.938),smoothstep(-.04,.976,N.y));
   c*=.933+q.r*.116+.143*(dust-.861);
   N=unitv(N+vec3(snowN.r-.5,q.r-.5,snowN.g-.5)*.122);
   rough=.734;ao=.709+.241*sat(.5+.5*baseN.y);
   float wrap=sat(.39+.63*dot(sun,baseN));
   float scatter=sat(.23-.43*baseN.y+.5*dot(-V,sun));
   emissive=srgb(c)*skyCol*(.043+.173*scatter)*wrap;
  }
  if(matID==32){
   N=unitv(N+vec3(0.,.26,0.));
   leaf=.91;rough=.648;spec=.026;ao=.733+.245*tex.y;
  }
  if(matID==21){
   vec4 tips=texture(mossN,tex);
   if(maskEdges>.5){aacover*=smoothstep(.123,.692,tips.a);if(aacover<.014)discard;}
   else if(tips.a<.298)discard;
   c=mix(c,min(vec3(.73),tips.rgb/max(.68,tips.a)*.923),.456);c*=.789+.353*texture(randTex,wp.xz*.843+wp.y*.26).r;
   c*=mix(vec3(.62,.78,.823),vec3(.938,1.,1.),smoothstep(.11,.844,tex.y));
   leaf=.661;rough=.594;ao=.736;
  }
  if(matID==22){
   float k=texture(randTex,wp.xz*.12).r;
   c*=.773+.421*k;rough=.149;metal=.362;spec=.193;
  }
  if(matID==26){
   vec2 granite=vec2(-wp.z*.176,wp.x*.094-wp.y*.196);
   vec3 stone=texture(randTex,granite*.53).rgb;
   float slope=smoothstep(.325,.686,abs(N.y)+.52*(stone.r-.46));
   c=mix(surface.rgb*(.34+.329*stone.g),vec3(.894,.93,.977),slope);
   N=unitv(N+(stone-.5)*.146);
   ao=.772+stone.b*.21;rough=.895;
  }
  if(matID==24){
   // Fissures under clear ice. Rough frost accumulates at the edge.
   vec2 x=wp.xz;
   vec3 k=texture(randTex,x*.017).rgb;
   vec3 chip=texture(randTex,x*.235+k.rg*.133).rgb;
   float edge=1.-smoothstep(16.,27.,wp.x);
   float l=abs(k.g+chip.g*.048-.506);
   float crack=(1.-smoothstep(.001,.01+fwidth(l)*.619,l))*.62;
   float frost=sat(edge*.719+smoothstep(.51,.678,k.r+chip.g*.106)+crack);
   c=mix(vec3(.173,.36,.48),vec3(.81,.923,.97),frost);
   N=normalize(N+vec3(chip.r-.5,0.,chip.b-.5)*(.025+.087*frost));
   rough=.116+.479*frost;metal=.212;
   if(pass<.5){
    vec3 reflection=planar(V,N,rough);
    emissive=reflection*(1.-.84*frost)*(.115+.562*fres(dot(N,V)));
   }
  }
  if(matID==23){
   vec2 m=texture(randTex,vec2(tex.x*.306,tex.y*1.87)).rg;
   c=mix(c,vec3(.113,.143,.159),.893*smoothstep(.192,.291,abs(m.g-.49)+.18*m.r-.116));
   rough=.814;
  }
  if(matID==19){
   N=unitv(N+vec3(.0,.176,.0));leaf=.817;ao=.717+.283*tex.y;rough=.624;spec=.017;
   float spine=1.-smoothstep(.0,.028+fwidth(tex.x)*.46,abs(tex.x-.5));
   float fiber=sin(tex.x*73.+.8*sin(tex.y*13.))*(1.-smoothstep(.016,.154,fwidth(tex.x)));
   c*=.879+.093*tex.y+.071*fiber+.18*spine;
   c=mix(c,c*vec3(1.11,.866,.761),.47*smoothstep(.694,.989,tex.y));
  }
  if(matID==36){
   vec2 bark=vec2(tex.x*.893,tex.y*.487);
   vec2 speck=texture(randTex,bark*vec2(1.57,.139)).rg;
   vec3 cap=texture(albedo,bark.yx*vec2(.611,1.127)).rgb;
   float ring=smoothstep(.839,.986,sin(tex.y*52.4+1.86*speck.g));
   c*=mix(vec3(.646),vec3(1.47),cap);
   c*=.881+.297*speck.r-.236*ring;
   c=mix(c,c*vec3(.601,.612,.579),.731*(1.-smoothstep(.156,.89,wp.y+.24*speck.g)));
   N=relit(N,bark,texture(nMap,bark).rgb,.687);rough=.89;
  }
  if(matID==49){
   vec3 q=texture(albedo,tex*vec2(.681,1.297)).rgb;
   vec3 grit=texture(randTex,wp.xz*.151).rgb;
   float mossy=smoothstep(.497,.789,grit.r+.119*q.r);
   c*=mix(vec3(.599),vec3(1.19),q);
   c=mix(c,c*vec3(1.17,1.11,.623),mossy);
   N=relit(N,tex,texture(nMap,tex).rgb,.343);
   metal=.265;rough=.419+.271*mossy;
  }
  if(matID==46){
   vec3 g=texture(albedo,tex).rgb;
   vec2 grime=texture(randTex,wp.xz*vec2(.112,.37)).rg;
   float aged=smoothstep(.28,.77,grime.g+.281*g.r-.095);
   float slime=smoothstep(2.176,3.283,abs(wp.x-(-3.+(-wp.z-202.)*.051)));
   float wet=.31+.46*aged;
   c*=mix(vec3(.315),vec3(1.43),smoothstep(.093,.736,g));
   c*=mix(vec3(.911,.929,.954),vec3(.657,.751,.664),slime*aged);
   N=relit(N,tex,texture(nMap,tex).rgb,.576);rough=.619-.347*wet;spec=.043;
   if(pass<.5)emissive=min(vec3(1.384),probe(reflect(-V,N),4.12))*wet*(.017+.138*fres(dot(N,V)));
  }
  if(matID==47){
   vec2 g=texture(randTex,wp.zy*.48).rg;
   float heart=length(tex-.5+vec2(.066,.046));
   c*=.714+.118*g.r+.096*sin(156.*heart+g.g*2.6);
   rough=.832;
  }
  if(matID==48){
   vec2 f=texture(randTex,wp.xy*.81+wp.zy*.69).rg;
   rough=.256;spec=.09;
   emissive=vec3(1.,.438,.117)*(.36+f.r)*3.39;
  }
  if(matID==43){
   vec2 uv=wp.xz*.617+wp.y*vec2(.351,.759);
   vec3 p=texture(moss,uv).rgb;
   c=mix(c,p,.693)*vec3(.871,.866,.792);
   N=relit(N,uv,texture(mossN,uv).rgb,.796);
   ao=.627+.315*sat(N.y);rough=.863;leaf=.235;
  }
  if(matID==44){
   c=texture(albedo,tex).rgb*.771;
   N=relit(N,tex,texture(nMap,tex).rgb,.74);
   ao=.673;rough=.796;
  }
  if(matID==45){
   float rings=sin(32.*tex.y+1.95*cos(16.*tex.x));
   c*=.874+.091*rings+.059*texture(randTex,wp.xz).r;
   rough=.543;
  }
  if(matID==41){
   float ridge=.54+.46*sin(tex.x*75.4+tex.y*2.3);
   c*=mix(vec3(.953,.863,.793),vec3(1.01,.99,.939),ridge);
   c*=.951+.049*cos(tex.y*93.+tex.x*1.71);
   spec=.063;rough=.293+.11*ridge;
   emissive=vec3(.036,.066,.087)*fres(dot(N,V));
  }
  if(matID==37){
   vec2 cond=texture(randTex,wp.xy*.13+wp.zy*.12).rg;
   rough=.123;metal=.49;
   vec3 ray=reflect(-V,N);
   float edge=.128+.43*fres(dot(N,V));
   emissive=probe(ray,2.74)*edge*(.899+.143*cond.r);
  }
  if(matID==38){
   float hem=1.-smoothstep(.012,.032,min(min(tex.x,1.-tex.x),min(tex.y,1.-tex.y)));
   c*=.93-.213*hem+.129*texture(randTex,tex.xy*.31).g;
   leaf=.66;rough=.91;
  }
  if(matID==39){
   float light=.207+lightingMode*2.57;
   c*=.816;
   emissive=vec3(1.,.556,.227)*light;
   rough=.246;
  }
  if(matID==4){
   vec2 dirt=texture(randTex,wp.xz*.819+wp.y*.251).rg;
   float lines=.034*sin(tex.x*383.+sin(tex.y*10.)*1.7)*(1.-smoothstep(.001,.019,fwidth(tex.x)));
   c*=vec3(.943+.037*sin(tex.x*44.),.883,.812)+lines;
   c*=.839+.241*dirt.g;
   rough=.286+.137*dirt.x;spec=.043;leaf=.34;
   N=unitv(N+vec3(dirt.x-.5,0.,dirt.y-.5)*.113);
  }
  if(matID==5||matID==42){c*=.92+.083*sin(tex.x*69.);rough=.71;leaf=.28;}
  if(matID==6||matID==10){
   vec3 wood=texture(albedo,tex).rgb;
   c*=mix(vec3(.42),vec3(1.65),smoothstep(.094,.758,wood));
   N=relit(N,tex,texture(nMap,tex).rgb,.52);
   rough=matID==10?.46:.79;
  }
  if(matID==7||matID==8){metal=.68;rough=.32;spec=.13;}
  if(matID==9||matID==14){
   float p=(matID==14?endLight:1.);
   c*=.39+.5*p;
   emissive=vec3(1.,.399,.076)*(.087+p*(matID==14?2.51:5.61))*(.967+.028*sin(tick*2.+wp.x));
  }
  if(matID==33||matID==34||matID==35){
   // Variation in colour temperature, shadowed corners and frosted glass.
   vec3 ripple=texture(randTex,wp.xy*.49+wp.zy*.13).rgb;
   float edge=16.*tex.x*tex.y*(1.-tex.x)*(1.-tex.y);
   float power=matID==35?2.4+3.72*sin(PI*sat((tex.y/.27-2.806)*2.2)):
    matID==34?.49+.37*tex.y:.518+2.51*sqrt(sat(edge));
   vec3 glow=matID==35?vec3(.933,.649,.297):vec3(.965,.573,.28);
   if(climate==0)power*=.512+.58*endLight;
   emissive=c*glow*power*(.905+.19*ripple.g);
   if(matID==33){
    float ice=smoothstep(.754,.959,1.-edge+.241*(ripple.r-.5));
    emissive*=1.-ice*.49;
    c=mix(c*.48,vec3(.59,.625,.649),ice);
    N=unitv(N+.039*(ripple-.5));rough=.19;metal=.31;
   }else if(matID==34){rough=.857;leaf=.24;}
  }
  if(matID==11)c*=.65+.65*texture(randTex,wp.xy*.22).r;
  if(matID==16){emissive=vec3(.703,.48,.155);}
  if(matID==17){leaf=1.;emissive=srgb(c)*.368;rough=.42;}
  if(matID==12){
   float s=tex.x*2.-1.,x=abs(s),t=tex.y;
   float z=fwidth(s),mid=1.-smoothstep(.003,.017+.78*z,x);
   float zone=(t-.144*x-.059*x*x+.012*s+.023*sin(11.*t+.78*s))*15.;
   float v=abs(fract(zone)-.5),w=.44*fwidth(zone);
   float rib=(1.-smoothstep(.011,.044+w,v))*(1.-smoothstep(.13,.46,w));
   float thread=cos((zone+t*.5)*25.133)*(.5-.5*smoothstep(.035,.171,w));
   vec2 freckle=texture(randTex,vec2(s*.268+t*.031,t*.761)+wp.xz*.018).rg;
   float rim=smoothstep(.94,.992,x+.043*(freckle.x-.5));
   float mottled=smoothstep(.647,.929,freckle.y-.11*freckle.x);
   float baseVein=.212*mid+.106*rib+.044*thread;
   c*=.82+.177*t+baseVein+.232*(freckle.x-.44);
   c+=vec3(.126,.067,.016)*(.674*rim+.741*mottled+mid*.516);
   c*=1.-.29*mottled;
   leaf=.833;rough=.422+.147*freckle.y;spec=.022;
   if(pass<.5){
    float wax=smoothstep(.447,.733,freckle.y+.083*freckle.x);
    float reflectance=.061+.651*fres(abs(dot(V,N)));
    vec3 sky=probe(reflect(-V,N),3.42);
    emissive+=min(vec3(1.33),sky)*reflectance*wax*(climate==0?.144:.062);
   }
  }
 }
 if(climate==2&&kind==2){
  // Mineral veins and a wet band at the waterline. The windward side
  // dries before the recessed cracks between the boulders.
  vec2 rockUV=wp.xz*.143+wp.y*vec2(.421,.244);
  vec2 salt=texture(randTex,rockUV).rg;
  float tide=sin(tick*.62+wp.z*.147)*.046+.018*sin(wp.z*.386+tick*1.12);
  float wet=1.-smoothstep(.113,.399,wp.y+.214*(salt.g-.5)-tide);
  float wash=1.-smoothstep(.041,.326,abs(wp.y-.268+.162*(salt.r-.5)));
  float chalk=1.-smoothstep(.007,.077,abs(salt.r+.372*salt.g-.551));
  c=mix(texture(albedo,tex).rgb,c,.211)*vec3(1.052,.982,.943);
  c=mix(c,c*vec3(.411,.587,.608),.923*wet);
  c+=vec3(.093,.089,.084)*chalk+wash*vec3(.061,.098,.047)*salt.r;
  rough=mix(.853,.218,wet);spec+=wet*.066;
  if(pass<.5)emissive=probe(reflect(-V,N),3.57)*wet*(.023+.083*fres(dot(N,V)));
 }
 if(climate==3&&kind==2){
  float flake=texture(randTex,wp.xz*.33).r;
  float cover=smoothstep(.137,.473,baseN.y+.417*(flake-.5));
  c=mix(c*.737,vec3(.794,.846,.913)*(.863+.211*flake),cover);
  N=unitv(mix(N,baseN,cover*.67));
 }
 vec3 base=srgb(c*tint);
 // Stratify cutout coverage across the exported still. Independent
 // sub-pixel locations keep the coverage smooth on needles and leaf tips.
 if(maskEdges>1.5&&aacover<.9999&&fract(hash(gl_FragCoord.xy)+shutterPhase)>aacover)discard;
 float vis=visibility(wp,baseN);
 float occ=(pass<.5&&kind!=3)?footprint():1.;
 vec3 sum=fill(N,base,metal,ao)*occ+direct(N,V,base,rough,metal,spec,ao,leaf)*vis;
 if(leaf>.0)sum+=base*vec3(1.,1.11,.72)*(.153*leaf*ao+.51*vis*pow(sat(dot(sun,-V)),5.));
 if(metal>.1)sum+=base*probe(reflect(-V,N),3.5)*.49;
 if(pass<.5)sum+=localLights(N,base);
 frag=vec4(sum*(.51+.49*occ)+emissive,probeDepth(aacover));
}`;
GLSL.auto=GLSL.common+`
uniform sampler2D palette;
uniform sampler2D cityIrradiance;
uniform float flex,flexSize;
uniform vec4 tramLights[2];
uniform vec4 seats[4];
// A small contact lobe anchored to each actual roof surface. Its footprint
// widens and fades with the distance between the fur and the roof.
float seatOcclusion(vec3 w){
 if(flex>.5||seats[0].w<=0.)return 0.;
 vec3 p=(vehicleInv*vec4(w,1.)).xyz;
 if(p.y<1.49||abs(p.x)>.86||abs(p.z)>1.95)return 0.;
 float occ=0.;
 for(int j=0;j<4;j++){
  vec4 seat=seats[j];
  vec3 d=p-seat.xyz;
  float r=dot(d.xz,d.xz)+d.y*d.y*2.;
  occ+=seat.w*(exp(-r*23.)*.28+exp(-r*67.)*.43);
 }
 return min(occ,.76);
}
uniform int carType;
uniform highp samplerCube earlier;
uniform vec3 originA,originB;
uniform float envMix;
// Follow a reflected ray between two consecutive rigid body / eye poses.
// Expose a short line segment along its actual motion. A camera cut or a still
// leaves the original full-detail sample untouched. No screen history is read.
uniform mat4 oldBody;
uniform vec4 oldView;
uniform float shutterLimit;
uniform vec2 rasterPhase;
vec3 oldPointDelta,oldRayDelta,surfacePoint;
void motionOf(vec3 n,vec3 ray){
 oldPointDelta=vec3(0.);oldRayDelta=vec3(0.);
 if(pass>.5||oldView.w==0.||flex>.5)return;
 vec3 prev=(oldBody*vec4(surfacePoint,1.)).xyz;
 vec3 normal=mat3(oldBody)*n;
 vec3 before=reflect(normalize(prev-oldView.xyz),normal);
 oldPointDelta=(prev-surfacePoint)*oldView.w;
 oldRayDelta=(before-ray)*oldView.w;
}
vec4 exposureSample(highp samplerCube field,vec3 direction,float distanceToHit,float lod){
 vec4 mid=textureLod(field,direction,lod);
 if(oldView.w==0.||flex>.5)return mid;
 vec3 span=oldPointDelta+oldRayDelta*distanceToHit;
 float a=max(.00001,dot(direction,direction));
 span-=direction*(dot(span,direction)/a);
 float ratio=dot(span,span)/a;
 if(ratio<.000000002)return mid;
 span*=min(1.,shutterLimit*inversesqrt(ratio));
 vec4 edges=textureLod(field,direction+span,lod)+textureLod(field,direction-span,lod);
 return mid*.42+edges*.29;
}
vec3 groundView(highp samplerCube field,vec3 eye,vec3 D,float dist,float lod){
 // The alpha channel carries inverse distance, with zero reserved for the sky.
 // Use a broad distance estimate at silhouettes so a single leaf cannot
 // abruptly change the projection of an entire highlight.
 vec3 delta=surfacePoint-eye;
 float depth=textureLod(field,D*dist+delta,min(5.4,lod+2.04)).a;
 float metric=2./max(.018,depth)-2.;
 float travel=max(.24,metric-dot(delta,D));
 float transfer=clamp(travel,dist*.53,dist*2.07);
 float t=mix(dist,transfer,.79);
 t=mix(t,78.,(1.-smoothstep(.012,.071,depth))*smoothstep(-.23,.12,D.y));
 return exposureSample(field,delta+D*t,t,lod).rgb;
}
vec3 panelReflection(vec3 D,float r){
 vec3 world=probe(D,.67+6.*r);
 if(pass>.5||localProbe<.5)return world;
 float radius=mix(climate==0?9.5:climate==3?11.:19.,36.,smoothstep(.2,.83,D.y));
 float height=max(.16,surfacePoint.y-focus.y);
 float dist=min(radius,height/max(-D.y,.001));
 float lod=min(5.66,r*6.27+.103);
 vec3 next=groundView(reflection,originB,D,dist,lod);
 if(envMix<.999){
  vec3 old=groundView(earlier,originA,D,dist,lod);
  next=mix(old,next,envMix);
 }
 return mix(world,next,.843);
}

// Project the reflection origin at each fragment, not once at the centre
// of the car. The corridor is aligned to the street at the current station.
// This keeps lettering moving along a long side window as the car turns.
uniform vec4 streetBasis;
vec3 rainMirror(vec3 R,float lod){
 vec2 axis=vec2(streetBasis.y,-streetBasis.z);
 vec3 origin=focus+vec3(0.,1.369,0.);
 float x=dot(axis,surfacePoint.xz-vec2(streetBasis.x,focus.z));
 float side=dot(axis,R.xz);
 float wall=(8.17-sign(side)*x)/max(.001,abs(side));
 float floorDist=max(.03,surfacePoint.y)/max(.001,-R.y);
 float ceiling=19.3/max(.001,R.y);
 float t=min(49.,min(max(1.2,wall),min(floorDist,ceiling)));
 vec3 ray=R*t+(surfacePoint-origin);
 vec4 s=exposureSample(reflection,ray,t,lod);
 vec3 radiance=streetBasis.w>.5?s.rgb*s.rgb*8.:s.rgb;
 vec3 air=mix(vec3(.092,.077,.139),vec3(.011,.023,.061),smoothstep(.01,.75,R.y));
 if(R.y<0.){
  vec2 coord=surfacePoint.xz+R.xz*min(floorDist,25.);
  vec3 a=textureLod(cityIrradiance,(vec2(coord.x,-coord.y)+vec2(17.,64.))/vec2(34.,560.),0.).rgb;
  vec3 bounce=vec3(.008,.012,.023)+srgb(a)*.351;
  float grazing=fres(-R.y);
  if(R.y>-.8){
   vec3 reflected=vec3(ray.x,abs(ray.y)+2.66,ray.z);
   vec3 l=textureLod(reflection,reflected,min(lod+2.08,5.9)).rgb;
   bounce+=(streetBasis.w>.5?l*l*8.:l)*(.048+.367*grazing);
  }
  air=mix(air,bounce,smoothstep(.0,.17,-R.y));
 }
 return radiance+(1.-s.a)*air;
}
void main(){
 clipCheap();
 // Jitter coverage for temporal AA, but shade the panel at the pixel centre.
 // Otherwise rain beads and specular highlights wobble with the sample sequence.
 surfacePoint=wp;
 vec3 n0=wn;
 if(flex<.5&&dot(rasterPhase,rasterPhase)>0.){
  vec3 dp=dFdx(wp)*rasterPhase.x+dFdy(wp)*rasterPhase.y;
  vec3 dn=dFdx(wn)*rasterPhase.x+dFdy(wn)*rasterPhase.y;
  surfacePoint-=dp*min(1.,.036*inversesqrt(.0000001+dot(dp,dp)));
  n0-=dn*min(1.,.014*inversesqrt(.0000001+dot(dn,dn)));
 }
 vec3 N=normalize(n0),V=normalize(observer-surfacePoint);
 int m=int(surface.y+.5);
 vec4 swatch=texelFetch(palette,ivec2(m,0),0);
 vec3 c=swatch.rgb;
 int finishID=int(swatch.a*255.+.5);
 if(carType!=0)m=99;
 float metal=.0,rough=.59,spec=.042,coat=.059,oc=surface.x,alpha=1.;
 vec3 emissive=vec3(0.);
 if(carType!=0){
  int k=finishID;
  if(k==1){rough=.222;coat=.36;metal=.31;}
  if(k==2){rough=.211;metal=.206;coat=.54;}
  if(k==3){rough=.854;coat=.009;spec=.015;c*=.836;}
  if(k==40){
   float f=fres(dot(N,V));
   oc=1.;rough=.094;metal=.28;coat=.84;spec=.066;
   alpha=.46+f*.43;
  }
  if(k==6||k==7){metal=k==6?.948:.79;rough=k==6?.178:.294;coat=.327;}
  if(k==8||k==9){
   oc=1.;coat=.444;rough=.118;
   vec3 local=(vehicleInv*vec4(wp,1.)).xyz;
   if(k==8)emissive=c*vec3(3.4,3.67,3.94)*(.063+head);
   if(k==9)emissive=vec3(1.,.009,.001)*(local.z>1.8?(local.y>.86?3.63:.73)+braking*5.3:.014);
  }
  if(k>=10&&k<=13){rough=.655;coat=.022;c*=.74;}
  if(k==27||k==28){c=texture(albedo,tex).rgb;oc=1.;rough=.42;coat=.067;}
  if(k==20||k==38||k==42||k==43){c=vec3(.029,.056,.08);emissive=c*.7;rough=.204;coat=.3;}
 }else if(m==4||m==57){
  c=m==4?mix(vec3(.94,.93,.89),vec3(.49,.64,.61),paintHue):vec3(.86,.84,.777);
  rough=.258;coat=.274;metal=.168;
 }else if(m==7||m==14||m==35||m==37||m==40||m==42||m==81||m==85){
  c=vec3(.071,.096,.105);metal=.54;rough=.106;coat=1.;spec=.061;
  oc=1.;
  if(m==14||m==35)alpha=.613+.34*fres(dot(N,V));
  else if(m!=7)alpha=.79+.21*fres(dot(N,V));
 }else if(m==34||m==82||m==83||m==84){
  c=vec3(.078,.119,.163);alpha=.063+.093*fres(dot(N,V));rough=.131;coat=.176;oc=1.;
 }else if(m==11||m==45){
  c=vec3(.068,.111,.14);metal=.08;rough=.124;coat=.87;oc=1.;alpha=.24+.5*fres(dot(N,V));
 }else if(m==15){
  c=texture(albedo,tex).rgb;oc=1.;rough=.52;coat=.068;
 }else if(m==0||m==5||m==23||m==25||m==46||m==54||m==55){
  metal=.27;rough=.181;coat=.644;
 }else if(m==2||m==9||m==13||(m>=16&&m<=19)||m==24||m==32||m==33||m==39||m==47||m==49||m==52||m==56||m==61||m==87){
  metal=.914;rough=m==32?.079:.231;coat=.44;
 }else if(m==86||m==48||m==43||m==44||m==8){
  coat=.337;rough=.218;oc=1.;
  if(m==86)emissive=vec3(1.65,1.925,2.056)*(head+.18);
  else if(m==48)emissive=vec3(1.,.009,.003)*(2.78+braking*4.4);
  else if(m==43)emissive=vec3(1.,.023,.009)*braking*6.2;
  else emissive=vec3(.18,.005,.002);
 }else if(m==51||m==53){
  c*=.929;
 }
 // Object-space mould details rotate with the axle. Frequency fades out
 // as it falls below the screen footprint, including in the road mirror.
 bool tread=flex>.5&&(carType!=0?finishID==3:(m==51||m==53));
 if(tread){
  float radius=length(surface.zw);
  float r=radius/(flexSize+(carType==0?.027:.021));
  float tire=smoothstep(carType==0?.599:.725,carType==0?.672:.769,r);
  float dist=abs(tex.x);
  float angle=atan(surface.z,surface.w);
  float dr=fwidth(r),da=clamp(fwidth(angle),.0001,.3);
  float crown=1.-smoothstep(.071,.129,dist);
  float shoulder=smoothstep(.862,.96,r);
  float rings=1.-smoothstep(.001,.0057+dr*.31,min(abs(r-.801),min(abs(r-.907),abs(r-.925))));
  float band=(.46+.54*cos(r*715.))*(1.-smoothstep(.002,.012,dr));
  float fluting=(.5+.5*cos(angle*186.+r*35.))*(1.-smoothstep(.006,.039,da));
  float textureSide=smoothstep(.836,.869,r)*(1.-smoothstep(.895,.92,r));
  vec2 grain=texture(randTex,surface.zw*1.211+tex.x*.76).rg;
  vec2 marks=texture(randTex,surface.zw*.367+tex.x*.833).rg;
  float grit=smoothstep(.436,.779,grain.r+marks.g*.437-.211);
  float load=(.051+.232*shoulder+.396*crown)*tire;
  float rain=climate==1?1.:0.;
  c=mix(c,vec3(.143,.149,.154)*(.791+.093*band+.198*rings+.295*fluting*textureSide+.247*grain.g),tire);
  float soil=pow(grit,1.12)*load;
  if(climate==3)c=mix(c,vec3(.769,.834,.889),soil*.893);
  if(climate==2)c=mix(c,vec3(.552,.423,.269),soil*.592);
  if(climate==0)c=mix(c,vec3(.251,.163,.091),soil*.405);
  rough=mix(rough,.696-.074*rings+.131*grain.g-.397*rain,tire);
  spec=mix(spec,.028+.017*rain+.023*textureSide,tire);
  coat=mix(coat,.047+.164*rain+.038*rings,tire);
  if(carType!=0&&abs(tex.x)>.11)metal*=.113;
 }
 if(m==45){
  vec3 local=(vehicleInv*vec4(wp,1.)).xyz;
  float strip=1.-smoothstep(.011,.022,abs(local.y-1.111+.004*local.x*local.x));
  strip*=step(2.423,local.z)*(1.-smoothstep(.754,.794,abs(local.x)));
  emissive=vec3(1.,.009,.002)*(3.15+braking*5.5)*strip;
  alpha=max(alpha,strip);
 }
 if(m==10||m==21)emissive=vec3(.59,.83,1.)*head;
 if(m>=58&&m<=80)c*=.57;
 if(m==27||m==28||m==29||m==30||m==38)c*=.58;
 bool carPane=carType!=0&&(finishID==4||finishID==5||finishID==41);
 float pv=0.,tint=0.;
 if(carPane){
  vec3 local=(vehicleInv*vec4(surfacePoint,1.)).xyz;
  // The supplied i6 and L9 have separate, oppositely wound laminate shells.
  // A view from inside the second shell never sees another exterior sky.
  float back=dot(N,V);
  if(finishID==41||back<=0.){
   float a=finishID==41?.096:.176;
   frag=vec4(vec3(.008,.014,.021)*(climate==1?.43:1.),a);
   return;
  }
  vec3 axis=abs(mat3(vehicleInv)*N);
  float roof=finishID==5?smoothstep(.64,.93,axis.y):0.;
  float rear=smoothstep(.24,.75,local.z);
  float side=smoothstep(.35,.86,axis.x);
  tint=max(roof,max(.68*rear,.354*side));
  pv=fres(back);
  // Clear windshield, smoked aft windows and darker panoramic roof.
  alpha=mix(.351,.781,tint)+(.251-.154*tint)*pv;
  rough=mix(.171,.263,tint);metal=0.;spec=.039;coat=.313;oc=1.;
 }
 bool bodyPanel=m==4||(carType!=0&&finishID==1);
 bool glazing=alpha<.995&&coat>.24;
 float beads=0.,runoff=0.;
 if(climate==1&&pass<.5&&coat>.19&&!tread){
  // Object-space water. Filter beads smaller than one screen pixel.
  // A narrow specular crescent and a dark foot replace a luminous white dot.
  vec3 obj=(vehicleInv*vec4(surfacePoint,1.)).xyz;
  vec2 st=vec2(obj.x*.732+obj.z*.977,obj.y+.218*obj.x-.359*obj.z);
  vec2 u=st*vec2(28.1,32.86);
  vec2 tile=floor(u);
  float h=hash(tile+73.51);
  float df=clamp(.55*length(fwidth(u)),.022,1.1);
  vec2 local=fract(u)-.18-.632*vec2(h,hash(tile.yx+51.45));
  float radius=.044+.094*sq(hash(tile+vec2(11.7,34.2)));
  local.y*=.721+.217*sat(N.y)+.14*h;
  float edge=length(local);
  float cap=1.-smoothstep(max(.0,radius-.62*df),radius+.72*df,edge);
  float scale=sat(1.57*radius/(df+.014));
  cap*=scale*step(.19,hash(tile+vec2(2.,14.1)));
  vec3 tx=unitv(cross(N,unitv(vec3(.193,.841,.493))));
  vec3 ty=cross(N,tx);
  float caustic=1.-smoothstep(.0,.62*radius+.88*df,length(local+vec2(.32,.49)*radius));
  beads=cap*(.021+caustic*.47)*(.47+.58*h);
  runoff=cap*(.093+.157*sat(-local.y/(radius+.005)));
  N=unitv(N+(tx*local.x+ty*local.y)*cap*1.89);
 }
 vec3 base=srgb(c);
 vec3 R=reflect(-V,N);
 float nv=sat(dot(N,V));
 float g=fres(nv);
 vec3 color=fill(N,base,metal,oc);
 if(climate==1)color=base*mix(vec3(.054,.057,.077),skyCol,sat(.5+.5*N.y))*oc*(1.-.71*metal);
 float vis=visibility(wp,N);
 color+=direct(N,V,base,rough,metal,spec,oc,0.)*vis;
 float minRough=.0;
 bool wetPaint=climate==1&&pass<.5;
 if(wetPaint){
  // Normal variation across a pixel limits specular aliasing on curved trim.
  vec3 dx=dFdx(wn),dy=dFdy(wn);
  float spread=max(dot(dx,dx),dot(dy,dy));
  minRough=clamp(.5*log2(1.+2790.*spread),.0,3.83);
 }
 float cone=max(minRough,.19+rough*5.65);
 motionOf(N,R);
 vec3 surf=wetPaint?rainMirror(R,cone):panelReflection(R,rough);
 if(carPane){
  // One dielectric lobe for both air/glass interfaces. The same live
  // street probe and exposure as the paint, with soft highlight roll-off.
  vec3 trans=mix(vec3(.014,.024,.031),vec3(.006,.013,.016),tint);
  float amount=(.049+.014*tint+.154*pv)*(wetPaint?.767:1.);
  float lum=max(.0,dot(surf,vec3(.222,.701,.077)));
  vec3 scene=surf/(1.+lum*.71);
  vec3 layer=trans*(wetPaint?.37:1.)+scene*vec3(.935,1.,.986)*(amount/alpha);
  if(wetPaint){
   layer=layer*(1.-runoff)+beads*(.037+.192*min(scene,vec3(1.)));
  }else{
   vec3 edgeLight=mix(vec3(.016,.028,.035),vec3(.034,.062,.072),sat(N.y+.16));
   layer+=edgeLight*(.24+.58*sat(R.y));
   layer+=min(vec3(.167),direct(N,V,base,.187,0.,.036,1.,.0)*.341)*vis;
  }
  float aoRoof=seatOcclusion(surfacePoint);
  frag=vec4(layer*(1.-aoRoof),mix(alpha,1.,aoRoof*.91));
  return;
 }
 vec3 F=mix(vec3(.043),base,metal);
 F=F+(1.-F)*g;
 vec3 K=F*max(.017,.98-rough)+coat*(.096+.71*g);
 if(m==14||m==35||m==42||m==7||m==37||m==40||m==81||m==85)K*=.81;
 color=mix(color,min(surf,vec3(6.))*oc,sat(K));
 color+=.077*coat*skyCol*pow(sat(R.y*.5+.5),4.);
 if(bodyPanel){
  float height=wp.y-focus.y;
  color*=.896+.104*smoothstep(.1,.85,height);
  vec3 sheen=wetPaint?surf:panelReflection(R,.132);
  color+=min(vec3(1.77),sheen)*(.061+.159*g)*oc;
 }
 if(m==57){
  float r=length(surface.zw);
  float filterB=1.-smoothstep(.0013,.011,fwidth(r));
  float brushing=.5+.5*sin(r*736.)*filterB;
  float lip=smoothstep(.217,.221,r)*(1.-smoothstep(.23,.236,r));
  float seam=1.-smoothstep(.0003,.0025,abs(r-.216));
  float centre=.094*(1.-smoothstep(.051,.057,r));
  float degree=atan(surface.z,surface.w);
  float polished=.5+.5*cos(degree*2.+2.*R.y);
  color*=.827+.108*smoothstep(.089,.225,r)+polished*.044-centre-.21*seam;
  color+=vec3(.09,.096,.11)*surf*(.37+.56*lip+.21*brushing);
  color+=vec3(.038,.043,.049)*polished*lip;
  float chamfer=smoothstep(.191,.223,r);
  float az=degree+R.y*1.73;
  float polish=pow(abs(cos(az+.429)),12.)*.156+.045*sin(4.*az);
  float hair=(1.-smoothstep(.0003,.0021+fwidth(r)*.331,abs(r-.198)))*filterB;
  color*=.973+.054*brushing+.846*polish*(.29+.619*chamfer)-.116*hair;
 }
 if(climate==1){
  vec3 glow=texture(cityIrradiance,(vec2(wp.x,-wp.z)+vec2(17.,64.))/vec2(34.,560.)).rgb;
  glow=glow*glow*4.;
  color+=glow*base*oc*(.218+.342*sat(N.y))*(1.-.63*metal);
  color+=glow*(.018+.102*g)*coat;
  if(pass<.5){
   vec3 clear=surf;
   color+=clear*(.077+.229*g)*coat*oc;
  }
  if(pass<.5){
   for(int j=0;j<2;j++){
    vec4 tram=tramLights[j];
    vec3 light=vec3(tram.x+4.36*tram.z,.99,tram.y+4.36*tram.w)-wp;
    float len=dot(light,light);
    if(len<199.){
     vec3 L=light*inversesqrt(.01+len);
     float cone=smoothstep(.43,.92,-dot(tram.zw,L.xz));
     float attenuation=cone*(1.-smoothstep(89.,199.,len))/(2.2+len);
     float highlight=pow(sat(dot(R,L)),39.)*.78;
     color+=vec3(1.,.733,.456)*attenuation*(base*(.22+sat(dot(N,L)))*3.34+coat*highlight*11.);
    }
   }
  }
  if(pass<.5){
   vec3 local=(vehicleInv*vec4(wp,1.)).xyz;
   float flank=smoothstep(.054,.426,local.y);
   color*=1.-runoff;
   color+=beads*(.066+.211*glow+.436*min(surf,vec3(1.57)));
   if(glazing){
    alpha=mix(alpha,1.,.21+.25*g);
    color*=vec3(.81,.91,.952);
   }
   if(bodyPanel)color*=mix(.64,.94,flank);
  }
  emissive*=1.4;
 }
 float roofAO=seatOcclusion(surfacePoint);
 frag=vec4(color*(1.-roofAO)+emissive,mix(alpha,1.,roofAO*.91));
}`;
GLSL.river=GLSL.common+`
uniform highp sampler2D elevation;
float bed(vec2 p){
 return texture(elevation,(vec2(p.x,-p.y)*2.+vec2(144.5,136.5))/vec2(288.,1136.)).r;
}
void main(){
 vec2 a=wp.xz;vec3 V=unitv(observer-wp);
 // Two differently stretched current fields and finer upstream ripples.
 vec2 f=texture(randTex,a*vec2(.069,.304)+vec2(tick*.054,.012*tick)).rg-.5;
 vec2 k=texture(randTex,a*vec2(.132,.187)+vec2(tick*.091,-.023*tick)+.128*f).rg-.5;
 vec2 l=texture(randTex,a*vec2(.279,.597)+vec2(tick*.117,.024*tick)-.05*k).rg-.5;
 float depth=clamp(wp.y-bed(a),0.,1.34);
 float shoal=1.-smoothstep(.04,.62,depth+f.x*.159+k.y*.132);
 vec2 pier=vec2(abs(wp.x+3.)-3.05,wp.z+202.);
 vec2 arc=normalize(pier+vec2(.0001));
 float along=length(pier*vec2(.92,1.));
 float wake=exp(-max(0.,along-.39)*1.55);
 float overtone=sin(22.*along-4.85*tick+f.x*2.)*wake;
 vec3 N=unitv(vec3(f.x*.13+k.y*.11+l.y*.046,1.,f.y*.207+k.x*.09+l.x*.061)+vec3(arc.x,0.,arc.y)*overtone*.087);
 vec3 T=refract(-V,N,.75);
 vec2 trace=a+T.xz*(depth/max(.38,-T.y));
 vec2 uv=trace*.288+f*.068+k*.067;
 float energy=smoothstep(.68,.97,1.-abs(k.x-.12*sin(a.x*4.3+tick)-l.y*.52));
 vec3 stones=srgb(texture(albedo,uv).rgb)*vec3(1.53,1.88,1.85);
 float sh=visibility(wp,N);
 float cover=clamp(exp(-depth*1.057/(.646-.354*T.y)),0.,1.);
 vec3 base=mix(vec3(.022,.133,.12),stones*(1.+energy*.79),cover);
 vec3 c=base*(.367+sh*1.22+skyCol*.09);
 float reflectivity=.251+.689*fres(dot(N,V));
 c=mix(c,planar(V,N,.081)*vec3(.862,.984,1.04),reflectivity);
 c+=direct(N,V,vec3(.022,.049,.044),.132,0.,.067,1.,0.)*sh;
 float foam=smoothstep(.185,.443,f.r+.49*k.y+.343*l.y);
 float whitewater=(.087+.58*shoal+.97*wake)*foam+smoothstep(.5,.997,overtone)*(.135+foam)*.54;
 c+=vec3(.79,.924,.91)*whitewater*(.364+1.22*sh);
 frag=vec4(c,1.);
}`;

GLSL.zinfo=`
uniform highp sampler2D depthZ;
uniform vec2 range,res,invRes;
uniform mat3 rays;
uniform vec3 observer;
uniform float tick;
in vec2 vUV;
out vec4 frag;
float distanceAt(vec2 p){
 float z=texture(depthZ,clamp(p,vec2(0.),vec2(1.))).r;
 return range.x*range.y/(range.y-z*(range.y-range.x));
}
vec3 ray(vec2 p){return rays*vec3(p*2.-1.,1.);}
`;
GLSL.haze=GLSL.zinfo+GLSL.env+GLSL.shadows+`
uniform int quality;

uniform sampler2D litSurface;
uniform float shutterPhase;
// Analytic distance between the view ray and the rotating lighthouse beam.
// A depth test against the real scene keeps shafts behind the tower and palms.
uniform vec3 beacon;
uniform float endLight;
vec3 coastalLight(vec3 rayV,float depth){
 vec3 origin=beacon-observer;
 float angle=tick*.591+.37;
 vec3 beam=unitv(vec3(cos(angle),-.018,sin(angle)));
 float axis=dot(rayV,beam);
 float eye=dot(origin,rayV);
 float along=(eye-axis*dot(origin,beam))/max(.001,1.-axis*axis);
 float shaft=dot(along*rayV-origin,beam);
 vec3 delta=rayV*along-origin-beam*shaft;
 float distance=abs(shaft),radius=.864+.076*distance;
 float lit=exp(-dot(delta,delta)/(radius*radius));
 float alpha=smoothstep(0.,2.,along)*(1.-smoothstep(21.,88.,distance))*smoothstep(-radius,radius,depth-along);
 float mist=lit*alpha*(.027+.059*lightingMode+.086*endLight)*mix(1.,.41,step(shaft,0.));
 vec3 nearAxis=origin-eye*rayV;
 float flash=exp(-dot(nearAxis,nearAxis)*.136)*smoothstep(1.,4.,eye)*smoothstep(-2.2,.7,depth-eye);
 flash*=.027+.036*endLight+pow(abs(axis),36.)*.46;
 return vec3(1.,.697,.326)*(mist+flash)*smoothstep(335.,409.,-focus.z);
}

float lightVisible(vec3 p){
 vec2 d=(lm1*vec4(p-focus,0.)).xy;
 float v=dot(d,d);
 if(v<.098)return texture(shadow1,(lm1*vec4(p,1.)).xyz*.5+.5);
 float farLight=texture(shadow2,(lm2*vec4(p,1.)).xyz*.5+.5);
 if(v>.342)return mix(farLight,1.,smoothstep(3.32,5.76,v));
 return mix(texture(shadow1,(lm1*vec4(p,1.)).xyz*.5+.5),farLight,smoothstep(.098,.342,v));
}
void main(){
 // The scattering buffer is smaller than the depth attachment. Reconstruct
 // the normal at one depth texel centre, never at a boundary between texels.
 vec2 surfaceUV=(floor(vUV*res+vec2(.001))+.5)*invRes;
 float z=distanceAt(surfaceUV),r=fract(hash(gl_FragCoord.xy)+shutterPhase);
 vec3 D=ray(surfaceUV),V=normalize(D);
 vec3 p=D*z;
 float L=length(p),via=min(L,64.);
 float fwd=pow(sat(dot(V,sun)),7.);
 int n=climate==1?0:quality==2?26:quality==1?16:8;
 float dt=via/float(max(n,1)),energy=0.,density=0.;
 vec3 a=V*dt;
 vec3 loc=observer+a*r;
 for(int i=0;i<26;i++){
  if(i==n)break;
  float vis=lightVisible(loc);
  float air=smoothstep(2.,11.,float(i)*dt)*exp(-.036*float(i)*dt)*mix(1.,.57,smoothstep(4.,17.,loc.y));
  energy+=(vis*.897+.103)*air;
  density+=air;
  loc+=a;
 }
 energy*=dt*.0074;
 vec3 scatter=energy*sunGlow*(.34+fwd*1.52);
 if(climate==2&&focus.z< -334.)scatter+=coastalLight(V,L);
 float ao=0.;
 if(z<43.){
  vec2 x=vec2(invRes.x,0.),y=vec2(0.,invRes.y);
  vec3 px1=ray(surfaceUV+x)*distanceAt(surfaceUV+x)-p,px2=p-ray(surfaceUV-x)*distanceAt(surfaceUV-x);
  vec3 py1=ray(surfaceUV+y)*distanceAt(surfaceUV+y)-p,py2=p-ray(surfaceUV-y)*distanceAt(surfaceUV-y);
  vec3 normal=unitv(cross(dot(px1,px1)<dot(px2,px2)?px1:px2,dot(py1,py1)<dot(py2,py2)?py1:py2));
  // Resolve near contacts and broad ambient occlusion at distinct scales.
  // The angular step is independent of screen aspect. Approximate diffuse
  // colour exchange with the actual visible material on neighbouring surfaces.
  vec2 dir=vec2(cos(r*6.283),sin(r*6.283));
  vec2 rad=clamp(vec2(.826)/(2.*z*vec2(length(rays[0]),length(rays[1]))),
                 vec2(.0018),vec2(.259));
  int m=quality==2?16:quality==1?10:6;
  vec3 spill=vec3(0.);
  float bias=.0036+z*.000047;
  float nearOcc=.0,farOcc=.0;
  for(int i=0;i<16;i++){
   if(i>=m)break;
   float f=(float(i)+.644)/float(m);
   vec2 uv=surfaceUV+rad*dir*(.032+1.524*f*f);
   uv=(floor(uv*res)+.5)*invRes;
   vec3 b=ray(uv)*distanceAt(uv)-p;
   float l=dot(b,b);
   float facing=sat((dot(normal,b)-bias)*inversesqrt(l+.000294)-.047);
   float valid=smoothstep(.0,.038,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   float weight=facing*valid;
   nearOcc+=weight*max(0.,1.-l*6.37);
   farOcc+=weight*max(0.,1.-l*.569);
   if(quality>0&&(i%3)==1){
    vec3 light=textureLod(litSurface,uv,0.).rgb;
    spill+=min(light,vec3(3.93))*weight*max(0.,1.-l*.515);
   }
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  }
  float fade=1.-smoothstep(22.,43.,z);
  ao=sat((1.293*nearOcc+1.586*farOcc)/float(m))*fade;
  float b=climate==1?.53:climate==3?.162:.276;
  scatter+=min(vec3(.172),spill*(b/float(m)))*fade;
 }
 frag=vec4(sqrt(max(vec3(0.),scatter)),1.-.892*ao);
}`;
GLSL.pre=GLSL.zinfo+`
uniform sampler2D sceneColor,veil;
uniform vec3 sun,skyCol,sunGlow;
uniform int climate;
uniform float lightingMode;
uniform float focusZ,aperture,tilt,exposure,closeFocus;
void main(){
 float z=distanceAt(vUV);
 vec3 D=ray(vUV),V=normalize(D);
 float L=length(D)*z;
 float sunView=sat(dot(V,sun));
 // Four depth-guided taps keep contact shadows from bleeding over a
 // roofline or a palm frond. The veil RGB uses a square-root transfer.
 vec2 halfPx=1./vec2(textureSize(veil,0));
 vec2 uv=(floor(vUV/halfPx-.5)+.5)*halfPx;
 vec2 rate=(vUV-uv)/halfPx;
 float acc=0.;
 vec4 air=vec4(.0);
 for(int j=0;j<4;j++){
  vec2 q=vec2(float(j%2),float(j/2));
  vec2 st=uv+halfPx*q;
  float zq=distanceAt((floor(st*res+vec2(.001))+.5)*invRes);
  vec2 k=mix(1.-rate,rate,q);
  float v=(.036+k.x*k.y)/(.992+sq((zq-z)/(.047+.0062*z)));
  vec4 tap=textureLod(veil,st,0.);
  air+=vec4(tap.rgb*tap.rgb,tap.a)*v;
  acc+=v;
 }
 air=(air+vec4(0.,0.,0.,.997)*.00068)/(acc+.00068);
 vec3 color=texture(sceneColor,vUV).rgb;
 float extinction=exp(-.0032*max(0.,L-8.)-.000173*sq(max(L-10.,0.)));
 vec3 ambient=mix(skyCol*vec3(.475,.542,.589),sunGlow*.616,pow(sunView,3.));
 if(climate==2){
  extinction=exp(-.0031*max(0.,L-9.)-.000028*sq(max(L-24.,0.)));
  ambient=mix(skyCol*vec3(.677,.908,1.),sunGlow*.833,pow(sunView,5.));
  // The geometric sea ends at the far clip. Match its last band to the
  // distant water drawn below the sky for a continuous, hazy horizon.
  if(z>=range.y*.9998)extinction=1.;
  else{
   vec3 ocean=mix(vec3(.203,.387,.533),vec3(.343,.252,.29),lightingMode);
   ocean+=sunGlow*(.394*pow(sunView,8.)+.631*pow(sunView,76.));
   float farFade=smoothstep(69.,range.y*.979,L)*smoothstep(.0,.011,-V.y);
   ambient=mix(ambient,ocean,farFade);extinction*=1.-farFade;
  }
 }
 if(climate==3){
  extinction=exp(-(.006+.006*lightingMode)*max(0.,L-6.)-.000136*sq(max(L-12.,0.)));
  ambient=mix(skyCol*.884,sunGlow*.935,pow(sunView,3.));
  if(z>range.y*.983)extinction=.866;
 }
 if(climate==1){
  extinction=exp(-(.0068+lightingMode*.0039)*max(0.,L-5.)-.000058*sq(max(L-14.,0.)));
  ambient=mix(vec3(.032,.064,.117),vec3(.061,.04,.088),V.y*.67+.54);
 }
 vec3 falloff=vec3(air.a);
 if(climate==1)falloff=mix(falloff,vec3(1.),.516*smoothstep(.39,1.69,lum(color)));
 color=color*falloff*extinction+ambient*(1.-extinction)+air.rgb*(.472+.693*min(color,vec3(.92)));
 color+=sunGlow*pow(sunView,18.)*.054+sunGlow*.61*pow(sunView,256.);
 float delta=(z-focusZ)/max(z,1.3);
 float band=vUV.y-.396;
 float circle=delta*mix(.482,1.423,closeFocus)+band*tilt*.791;
 float blur=sign(circle)*smoothstep(.209,1.28,abs(circle))*aperture;
 frag=vec4(max(vec3(.0),color*exposure),.5+.49*clamp(blur,-1.,1.));
}`;
GLSL.finish=`
#ifdef CAMERA_SAMPLE
uniform float bladeAngle;
uniform int linearTarget;
#endif
uniform sampler2D photo;
uniform vec2 invRes,res;
uniform int quality;
uniform float tick,focusZ,grain,exposure;
uniform int climate;
in vec2 vUV;
out vec4 frag;
vec3 curve(vec3 x){
 x=max(vec3(0.),x);
 vec3 a=x*(2.35*x+.072)/(x*(2.28*x+.692)+.187);
 return clamp(a,0.,1.);
}
void main(){
 vec4 mid=textureLod(photo,vUV,0.);
 vec3 color=mid.rgb;
 vec3 crossC=vec3(0.);
 vec2 o=invRes*.66;
 vec3 a=textureLod(photo,vUV+vec2(o.x,o.y),0.).rgb,b=textureLod(photo,vUV+vec2(-o.x,o.y),0.).rgb;
 vec3 c=textureLod(photo,vUV+vec2(o.x,-o.y),0.).rgb,d=textureLod(photo,vUV-o,0.).rgb;
 float maxL=max(max(lum(a),lum(b)),max(lum(c),lum(d))),minL=min(min(lum(a),lum(b)),min(lum(c),lum(d)));
 vec2 grad=vec2(lum(c+d)-lum(a+b),lum(a+c)-lum(b+d));
 float edge=smoothstep(.054,.349,(maxL-minL)/(.12+lum(color)));
 grad=grad/max(length(grad),.01)*invRes*.722;
 crossC=(a+b+c+d)*.25;
 vec3 aa=.5*(textureLod(photo,vUV-grad,0.).rgb+textureLod(photo,vUV+grad,0.).rgb);
#ifndef CAMERA_SAMPLE
 color=mix(color,mix(crossC,aa,.72),edge*.64);
#endif
 float coc=abs(mid.a-.5)*2.;
 float blur=coc*clamp(res.y*.0164,4.,34.);
 vec3 g=textureLod(photo,vUV,3.5).rgb;
 vec3 bloom=max(vec3(0.),g-.673)*.055;
 bloom+=max(vec3(0.),textureLod(photo,vUV,5.6).rgb-.43)*.097;
 if(climate==1){
  bloom+=max(vec3(0.),textureLod(photo,vUV,2.45).rgb-.605)*.158;
  bloom+=max(vec3(0.),g-.289)*.088+textureLod(photo,vUV,5.9).rgb*.092;
 }
 if(blur>.63){
  int count=quality==2?23:quality==1?14:8;
#ifdef CAMERA_SAMPLE
  vec2 point=vec2(cos(bladeAngle),sin(bladeAngle));
#else
  vec2 point=vec2(.544,.839);
#endif
  float rr=log2(max(1.,blur*.317));
  float w=1.;
  vec3 samples=color;
  for(int i=0;i<23;i++){
   if(i>=count)break;
   float radius=sqrt((float(i)+.56)/float(count));
   vec2 st=vUV+point*radius*blur*invRes;
   vec4 x=textureLod(photo,st,rr);
   float match=1.-smoothstep(.077,.441,abs(x.a-mid.a));
   float wi=(.14+.86*match)*(1.+min(lum(x.rgb)*.39,2.3));
   samples+=x.rgb*wi;w+=wi;
   point=mat2(-.737369,.67549,-.67549,-.737369)*point;
  }
  color=mix(color,samples/w,smoothstep(.62,2.,blur));
 }else color+=.043*(color-crossC);
 vec2 t=vUV*2.-1.;
 float vignette=1.-.283*smoothstep(.12,1.88,dot(t,t));
 color=(color+bloom)*vignette;
 if(climate==1){
  color+=textureLod(photo,vUV,7.).rgb*.042;
  color*=vec3(.969,1.014,1.082);
 }else if(climate==3)color*=vec3(1.04,1.057,1.068);
 else if(climate==2)color*=vec3(.944,.952,.956);
 else color*=vec3(1.108,1.084,1.023);
 float L=lum(color);
 color=mix(vec3(L),color,climate==1?1.057:climate==0?.929:climate==3?.952:.985);
 if(climate==1){
  color=max(vec3(.0),color*vec3(.875,.903,.954)-vec3(.0063,.006,.003));
  color*=.843+.142*smoothstep(.061,.41,L);
 }
#ifdef CAMERA_SAMPLE
 frag=vec4(linearTarget==1?max(vec3(0.),color):curve(color*.927),1.);
 return;
#endif
 color=curve(color*.927);
 color=pow(color,vec3(.45455));
 vec3 toe=climate==1?vec3(.009,.017,.029):vec3(.016,.024,.027);
 color=toe+(1.-toe)*color;
 color+=vec3(1.,.91,.78)*(hash(gl_FragCoord.xy+fract(tick)*vec2(31.,9.))-.5)*grain;
 frag=vec4(color,1.);
}`;

GLSL.wind=`
layout(location=0) in vec3 origin;
layout(location=1) in vec2 data;
layout(location=2) in vec4 color;
uniform mat4 VP,lm1;
uniform float focal;
out vec4 lit;
out vec3 occ;
out float role;
void main(){
 gl_Position=VP*vec4(origin,1.);
 float diameter=focal*data.x/max(.1,gl_Position.w);
 gl_PointSize=clamp(diameter,1.,238.);
 occ=(lm1*vec4(origin,1.)).xyz*.5+.5;
 role=data.y;lit=vec4(color.rgb,color.a*min(1.,diameter));
}`;
GLSL.spore=`
in vec3 occ;
in vec4 lit;
in float role;
uniform sampler2DShadow shadow1;
out vec4 frag;
void main(){
 vec2 v=gl_PointCoord*2.-1.;float r=dot(v,v);
 if(r>1.)discard;
 float vis=texture(shadow1,occ);
 float amount=1.-smoothstep(.04,1.,r);
 // Pull a glint and a thin refracted rim out of each moving drop.
 if(role>.5&&role<1.5){
  float dotLight=dot(v-vec2(.18,-.28),v-vec2(.18,-.28));
  float glint=1.-smoothstep(.014,.183,dotLight);
  float rim=smoothstep(.19,.87,r)*(1.-smoothstep(.872,1.,r));
  vec3 c=mix(vec3(.27,.279,.267),lit.rgb,.68*rim+glint)*(.22+.91*vis);
  frag=vec4(c,lit.a*(.17*amount+.78*rim+.79*glint));return;
 }
 if(role>2.5)amount*=amount;
 else if(role>.5)amount=1.-smoothstep(.19,.98,r);
 float k=role<.5?(.093+.91*vis):.54+.52*vis;
 frag=vec4(lit.rgb*k,lit.a*amount);
}`;
