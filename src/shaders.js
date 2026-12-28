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
out vec3 wp,wn,tint;
out float coverage;
out vec4 surface;
out vec2 tex;
void main(){
 surface=color;tex=uv;tint=vec3(1.);coverage=1.;
 #ifdef CAR
 vec3 vert=position*carScale+carMin;
 wp=(model*vec4(vert,1.)).xyz;
 vec3 nn=vec3(normal.xy,1.-abs(normal.x)-abs(normal.y));
 if(nn.z<0.)nn.xy=(1.-abs(nn.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),nn.xy));
 wn=mat3(model)*normalize(nn);
 tex=uv*carUV.zw+carUV.xy;
 surface=vec4(color.x*(1./255.),color.y,1.,1.);
 if(flex>.5){
  surface.zw=vert.yz;
  float contact=max(0.,model[3].y-wp.y-flexSize);
  wp.y+=contact*.57;wp.x+=sign(vert.x)*contact*.15;
 }
 #elif defined(GROUND)
 wp=position;wn=normal;
 #else
 float mark=floor(i2.w+.01);coverage=1.-2.*(i2.w-mark);
 vec3 p=position*i1.xyz,n=normal/max(i1.xyz,vec3(.0001));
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
 if(kind==4&&mark>.5&&position.y<3.95){
  vec2 mark=(vec2(wp.x,-wp.z)*2.+vec2(144.5,136.5))/vec2(288.,1136.);
  float earth=textureLod(elevation,mark,0.).r;
  wp.y+=clamp(earth-.28-i0.y,-3.5,2.5)*(1.-smoothstep(.01,3.95,position.y));
 }
 if(kind==1||kind==3||(kind==0&&(color.a==1.||color.a==2.||color.a==3.||color.a==12.||color.a==19.))){
  float k=kind==3?.65:kind==1?min(p.y*.42,.9):clamp(p.y,0.,.63);
  float wind=sin(1.24*tick+wp.z*.31+wp.x*.42)+.48*sin(tick*1.8+wp.z*1.14+i1.w);
  wp+=vec3(.058,.011,.025)*wind*k;
 }
 #endif
 gl_Position=VP*vec4(wp,1.);
}
`;
GLSL.cast=`
in vec4 surface;
in vec2 tex;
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
uniform mat3 rays;
in vec2 vUV;
out vec4 frag;
void main(){
 vec3 D=normalize(rays*vec3(vUV*2.-1.,1.));float z=sat(dot(D,sun));
 vec3 a=min(probe(D,3.6)*.42,vec3(2.3));
 vec3 sky=mix(a,skyCol*1.35,.28)+sunGlow*(pow(z,28.)*.49+pow(z,560.)*2.);
 frag=vec4(sky,1.);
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
  float penumbra=1.+min(3.62,down*.306);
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
uniform samplerCube reflection;
uniform float tick,pass,planeY,head,braking,endLight,localProbe,mirrorOn,paintHue;
uniform int kind;
in vec3 wp,wn,tint;
in vec4 surface;
in vec2 tex;
layout(location=0) out vec4 frag;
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
 return mix(back,texture(mirror,clamp(st,.002,.998)).rgb,(1.-smoothstep(.395,.501,k))*step(0.,q.w)*.915);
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
 float shade=.82*exp(-1.28*a*a)*(1.-smoothstep(0.,1.4,abs(car.y)));
 for(int i=0;i<4;i++){
  vec2 d=wp.xz-wheelPos[i].xz;
  shade+=.76*exp(-dot(d,d)*8.3);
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
 frag=vec4(max(energy,vec3(0)),1.);
}`;
GLSL.plants=GLSL.common+`
uniform sampler2D moss,mossN;
in float coverage;
uniform float maskEdges;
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
 }else{
  int matID=int(surface.a+.5);
  if(matID==1){leaf=.85;spec=.011;ao=.59+.38*tex.y;N=unitv(N+vec3(0,.39,0));}
  if(matID==2||matID==3){
   float vein=sin(tex.x*61.+tex.y*4.)*.039+.057*(texture(randTex,tex*.226).r-.48);
   c*=.946+.082*tex.y+vein;leaf=1.;rough=.48;emissive=srgb(c)*.11;
  }
  if(matID==20){
   vec3 q=texture(randTex,wp.xz*.487+wp.y*.18).rgb;
   c*=.932+q.r*.111;N=unitv(N+vec3(q.g-.5,q.r-.5,q.b-.5)*.223);rough=.682;ao=.909;
  }
  if(matID==21){
   vec4 tips=texture(mossN,tex);
   if(maskEdges>.5){aacover*=smoothstep(.123,.692,tips.a);if(aacover<.014)discard;}
   else if(tips.a<.298)discard;
   c=mix(c,tips.rgb*.61,.656);c*=.768+.329*texture(randTex,wp.xz*.843+wp.y*.26).r;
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
   N=unitv(N+vec3(.0,.19,.0));leaf=1.;ao=.812+.188*tex.y;rough=.46;spec=.025;
   c*=.92+.078*tex.y+.071*sin(tex.x*16.);
  }
  if(matID==4){
   c*=.81+.235*texture(randTex,wp.xz*.44).g;
   float lines=.041*sin(tex.x*497.+sin(tex.y*10.)*1.7);
   c*=vec3(.96+.04*sin(tex.x*45.),.921,.87)+lines;rough=.45;leaf=.4;
  }
  if(matID==5){c*=.92+.083*sin(tex.x*69.);rough=.71;leaf=.28;}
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
  if(matID==11)c*=.65+.65*texture(randTex,wp.xy*.22).r;
  if(matID==16){emissive=vec3(.703,.48,.155);}
  if(matID==17){leaf=1.;emissive=srgb(c)*.368;rough=.42;}
  if(matID==12){
   float midrib=1.-smoothstep(.01,.031,abs(tex.x-.5));
   float line=pow(.5+.5*cos((tex.y-.34*abs(tex.x-.5))*81.),12.);
   c*=.91+line*.096+midrib*.27+.086*tex.y;rough=.53;leaf=.94;
  }
 }
 if(climate==3&&kind==2){
  float flake=texture(randTex,wp.xz*.33).r;
  float cover=smoothstep(.137,.473,baseN.y+.417*(flake-.5));
  c=mix(c*.737,vec3(.794,.846,.913)*(.863+.211*flake),cover);
  N=unitv(mix(N,baseN,cover*.67));
 }
 vec3 base=srgb(c*tint);
 float vis=visibility(wp,baseN);
 float occ=(pass<.5&&kind!=3)?footprint():1.;
 vec3 sum=fill(N,base,metal,ao)*occ+direct(N,V,base,rough,metal,spec,ao,leaf)*vis;
 if(leaf>.0)sum+=base*vec3(1.,1.11,.72)*(.153*leaf*ao+.51*vis*pow(sat(dot(sun,-V)),5.));
 if(metal>.1)sum+=base*probe(reflect(-V,N),3.5)*.49;
 if(pass<.5)sum+=localLights(N,base);
 frag=vec4(sum*(.51+.49*occ)+emissive,aacover);
}`;
GLSL.auto=GLSL.common+`
uniform sampler2D palette;
uniform sampler2D cityIrradiance;
uniform vec4 tramLights[2];
uniform int carType;
void main(){
 clipCheap();
 vec3 N=normalize(wn),V=normalize(observer-wp);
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
  if(k==4||k==5||k==40||k==41){
   float f=fres(dot(N,V));
   oc=1.;rough=.094;metal=.28;coat=.84;spec=.066;
   alpha=k==41?.31+f*.53:k==40?.46+f*.43:k==5?.834+f*.157:.598+f*.306;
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
  float r=length(surface.zw);
  float edge=smoothstep(.241,.274,r)*(1.-smoothstep(.344,.374,r));
  float bands=.5+.5*cos(1640.*r);
  c*=.84+edge*(.074+.045*bands);
  float rain=climate==1?1.:0.;
  rough=.912-edge*.164-.408*rain;spec=.021+.026*rain;coat=.015+.223*rain;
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
 float beads=0.;
 if(climate==1&&pass<.5&&coat>.19){
  vec3 obj=(vehicleInv*vec4(wp,1.)).xyz;
  vec2 st=vec2(obj.x+obj.z*.732,obj.y*1.2-obj.z*.791+obj.x*.554);
  vec2 u=st*29.;
  vec2 cell=floor(u);
  float h=hash(cell+.231);
  vec2 local=fract(u)-.22-.563*vec2(h,hash(cell.yx+17.1));
  float radius=.066+.094*h;
  float shape=length(local*vec2(1.0,.82));
  float cap=1.-smoothstep(radius*.21,radius+.089,shape);
  vec3 tx=unitv(cross(N,unitv(vec3(.177,.791,.446))));
  vec3 ty=cross(N,tx);
  float fade=1.-smoothstep(9.,17.,length(observer-wp));
  float k=cap*step(.31,hash(cell))*fade;
  N=unitv(N+(tx*local.x+ty*local.y)*k*2.61);
  beads=k*(.166+.764*sat(1.-shape/radius));
 }
 vec3 base=srgb(c);
 vec3 R=reflect(-V,N);
 float nv=sat(dot(N,V));
 float g=fres(nv);
 vec3 color=fill(N,base,metal,oc);
 float vis=visibility(wp,N);
 color+=direct(N,V,base,rough,metal,spec,oc,0.)*vis;
 vec3 surf=filmEnv(R,rough);
 vec3 F=mix(vec3(.043),base,metal);
 F=F+(1.-F)*g;
 vec3 K=F*max(.017,.98-rough)+coat*(.096+.71*g);
 if(m==14||m==35||m==42||m==7||m==37||m==40||m==81||m==85)K*=.81;
 color=mix(color,min(surf,vec3(6.))*oc,sat(K));
 color+=.077*coat*skyCol*pow(sat(R.y*.5+.5),4.);
 if(m==4||(carType!=0&&finishID==1)){
  float height=wp.y-focus.y;
  color*=.896+.104*smoothstep(.1,.85,height);
  vec3 sheen=filmEnv(R,.132);
  color+=min(vec3(1.77),sheen)*(.061+.159*g)*oc;
 }
 if(m==57){
  float r=length(surface.zw);
  float brushing=.5+.5*sin(r*736.);
  float lip=smoothstep(.217,.221,r)*(1.-smoothstep(.23,.236,r));
  float seam=1.-smoothstep(.0003,.0025,abs(r-.216));
  float centre=.094*(1.-smoothstep(.051,.057,r));
  float degree=atan(surface.z,surface.w);
  float polished=.5+.5*cos(degree*2.+2.*R.y);
  color*=.827+.108*smoothstep(.089,.225,r)+polished*.044-centre-.21*seam;
  color+=vec3(.09,.096,.11)*surf*(.37+.56*lip+.21*brushing);
  color+=vec3(.038,.043,.049)*polished*lip;
 }
 if(climate==1){
  vec3 glow=texture(cityIrradiance,(vec2(wp.x,-wp.z)+vec2(17.,64.))/vec2(34.,560.)).rgb;
  glow=glow*glow*4.;
  color+=glow*base*oc*(.218+.342*sat(N.y))*(1.-.63*metal);
  color+=glow*(.018+.102*g)*coat;
  if(pass<.5){
   vec3 clear=textureLod(reflection,R,.77+rough*1.576).rgb;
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
  color+=beads*(.141+.399*glow);
  emissive*=1.4;
 }
 frag=vec4(color+emissive,alpha);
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
 float z=distanceAt(surfaceUV),r=hash(gl_FragCoord.xy);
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
  vec2 dir=vec2(cos(r*6.283),sin(r*6.283));
  vec2 rad=vec2(res.y/res.x,1.)*clamp(.544/z,.008,.138);
  int m=quality==2?12:quality==1?8:5;
  for(int i=0;i<12;i++){
   if(i>=m)break;
   vec2 uv=surfaceUV+rad*dir*(.059+.94*sq((float(i)+.43)/float(m)));
   uv=(floor(uv*res)+.5)*invRes;
   vec3 b=ray(uv)*distanceAt(uv)-p;
   float l=dot(b,b);
   ao+=max(0.,dot(normal,b)*inversesqrt(l+.0014)-.076)*max(0.,1.-l*.858);
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  }
  ao=sat(ao*(2.13/float(m)))*(1.-smoothstep(24.,43.,z));
 }
 frag=vec4(scatter,1.-.925*ao);
}`;
GLSL.pre=GLSL.zinfo+`
uniform sampler2D sceneColor,veil;
uniform vec3 sun,skyCol,sunGlow;
uniform int climate;
uniform float lightingMode;
uniform float focusZ,aperture,tilt,exposure;
void main(){
 float z=distanceAt(vUV);
 vec3 D=ray(vUV),V=normalize(D);
 float L=length(D)*z;
 float sunView=sat(dot(V,sun));
 vec4 air=texture(veil,vUV);
 vec3 color=texture(sceneColor,vUV).rgb;
 float extinction=exp(-.0032*max(0.,L-8.)-.000173*sq(max(L-10.,0.)));
 vec3 ambient=mix(skyCol*vec3(.475,.542,.589),sunGlow*.616,pow(sunView,3.));
 if(climate==2){
  extinction=exp(-.0027*max(0.,L-9.)-.000046*sq(max(L-19.,0.)));
  ambient=mix(skyCol*vec3(.998,1.14,1.17),sunGlow*1.02,pow(sunView,4.));
  if(z>range.y*.983)extinction=.97;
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
 color=color*air.a*extinction+ambient*(1.-extinction)+air.rgb;
 color+=sunGlow*pow(sunView,18.)*.054+sunGlow*.61*pow(sunView,256.);
 float delta=(z-focusZ)/max(z,1.3);
 float band=vUV.y-.396;
 float circle=(delta*.51+band*tilt*.85);
 float blur=sign(circle)*smoothstep(.209,1.28,abs(circle))*aperture;
 frag=vec4(max(vec3(.0),color*exposure),.5+.49*clamp(blur,-1.,1.));
}`;
GLSL.finish=`
uniform sampler2D photo;
uniform vec2 invRes,res;
uniform int quality;
uniform float tick,focusZ,grain,exposure;
uniform int climate;
in vec2 vUV;
out vec4 frag;
vec3 curve(vec3 x){
 x=max(vec3(0.),x);
 vec3 a=x*(2.31*x+.083)/(x*(2.18*x+.674)+.159);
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
 color=mix(color,mix(crossC,aa,.72),edge*.64);
 float coc=abs(mid.a-.5)*2.;
 float blur=coc*clamp(res.y*.018,4.,34.);
 vec3 g=textureLod(photo,vUV,3.5).rgb;
 vec3 bloom=max(vec3(0.),g-.673)*.055;
 bloom+=max(vec3(0.),textureLod(photo,vUV,5.6).rgb-.43)*.097;
 if(climate==1){
  bloom+=max(vec3(0.),textureLod(photo,vUV,2.45).rgb-.605)*.158;
  bloom+=max(vec3(0.),g-.289)*.088+textureLod(photo,vUV,5.9).rgb*.092;
 }
 if(blur>.63){
  int count=quality==2?23:quality==1?14:8;
  vec2 point=vec2(.544,.839);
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
 color*=climate==1?vec3(.987,1.012,1.055):climate==3?vec3(1.,1.007,1.022):vec3(1.046,1.009,.93);
 float L=lum(color);
 color=mix(vec3(L),color,climate==1?1.136:1.013);
 if(climate==1){
  color=max(vec3(.0),color*vec3(.875,.903,.954)-vec3(.0063,.006,.003));
  color*=.843+.142*smoothstep(.061,.41,L);
 }
 color=curve(color*.927);
 color=pow(color,vec3(.45455));
 color=mix(vec3(.052,.078,.063),color,.972);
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
