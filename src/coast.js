// Five long, crossed swell trains with finite-depth shoaling, two bands
// of capillary waves, and a shore break keyed to the measured sand depth.
GLSL.seaVS=`
layout(location=0) in vec2 position;
uniform mat4 VP;
uniform float tick,offsetZ;
uniform highp sampler2D elevation;
out vec3 wp;
out vec2 slope;
out float crest;
void wave(vec2 dir,float k,float speed,float scale){
 float x=dot(wp.xz,dir)*k+tick*speed;
 float a=sin(x),b=cos(x);
 wp.y+=scale*(a+.225*a*a);
 slope+=scale*k*dir*b*(1.+.45*a);
 wp.xz+=dir*(scale*.511)*b;
 crest+=max(0.,a)*scale;
}
void main(){
 wp=vec3(position.x,0.,position.y+offsetZ);
 crest=0.;slope=vec2(0.);
 float farW=smoothstep(5.,29.,wp.x);
 vec2 uv=vec2((wp.x+12.)/48.,(68.-wp.z)/568.)+.5/vec2(textureSize(elevation,0));
 vec2 h=textureLod(elevation,uv,0.).rg;
 float sand=8.*dot(h,vec2(256.,1.)/257.)-4.;
 float shoal=1.-smoothstep(-.19,.128,sand);
 float gain=(.431+.938*farW)*mix(.104,1.,shoal);
 wave(vec2(.979,.205),1.163,1.714,.147*gain);
 wave(vec2(.938,-.346),1.826,2.115,.076*gain);
 wave(vec2(.589,-.808),3.414,2.56,.026*gain);
 wave(vec2(.866,.5),.548,1.013,.069*gain);
 wave(vec2(.743,-.669),2.618,2.103,.018*gain);
 wp.y+=(.046*sin(tick*.62+wp.z*.147)+.018*sin(wp.z*.386+tick*1.12))*(.29+.71*shoal);
 gl_Position=VP*vec4(wp,1.);
}
`;
GLSL.sea=GLSL.env+GLSL.shadows+`
uniform highp sampler2D elevation;
uniform sampler2D randTex,mirror,albedo;
uniform vec3 observer;
uniform mat4 reflectVP;
uniform float tick,mirrorOn,pass;
in vec3 wp;
in vec2 slope;
in float crest;
out vec4 frag;
float bed(vec2 p){
 vec2 uv=vec2((p.x+12.)/48.,(68.-p.y)/568.)+.5/vec2(textureSize(elevation,0));
 vec2 h=texture(elevation,uv).rg;
 return 8.*dot(h,vec2(256.,1.)/257.)-4.;
}
void main(){
 vec3 V=unitv(observer-wp);
 vec2 a=wp.xz;
 vec2 b=texture(randTex,a*vec2(.075,.039)+vec2(.028*tick,-.013*tick)).rg-.5;
 vec2 c=texture(randTex,a*vec2(.223,.096)+vec2(.061*tick,.014*tick)+b*.079).rg-.5;
 vec2 f=texture(randTex,a*vec2(.455,.186)+vec2(.113*tick,.015*tick)+c*.089).rg-.5;
 vec2 f2=texture(randTex,a*vec2(.992,.58)+vec2(.176*tick,-.047*tick)+b*.104).rg-.5;
 float dist=length(wp-observer),deep=smoothstep(17.,47.,wp.x);
 float depth=clamp(wp.y-bed(a),0.,3.);
 float thin=1.-smoothstep(.01,.167,depth);
 float shallow=1.-smoothstep(.168,1.48,depth);
 float cap=1.-smoothstep(14.,57.,dist);
 float short0=dot(a,vec2(7.13,1.77))+4.14*tick+2.57*b.x;
 float short1=dot(a,vec2(13.43,-5.91))+5.7*tick+c.y*3.14;
 vec2 capillary=.039*vec2(1.,.292)*cos(short0)+.022*vec2(.91,-.366)*cos(short1);
 vec2 ripple=b*.132+c*.206+f*.132+(f2*.077+capillary)*cap;
 vec2 grad=(slope+ripple)*(.796-.43*thin);
 vec3 N=unitv(vec3(-grad.x,1.,-grad.y));
 vec3 seaColor=mix(mix(vec3(.008,.136,.18),vec3(.009,.055,.113),deep),vec3(.051,.383,.297),shallow);
 vec3 ray=refract(-V,N,.749);
 vec3 ground=srgb(texture(albedo,(a+ray.xz*depth)*.136+c*.029).rgb);
 float network=1.-smoothstep(.014,.162,abs(f.x+.55*f2.y+b.x*.62));
 ground*=vec3(.676,.834,.873)*(.911+.396*network+.197*f.g);
 vec3 water=mix(seaColor,ground,exp(-depth*3.87/max(.53,-ray.y)));
 float backlight=pow(sat(dot(-V,sun)),4.);
 water*=mix(vec3(.842,1.,1.),vec3(.682,.76,.791),lightingMode);
 water+=vec3(.028,.215,.161)*backlight*smoothstep(.097,.242,crest);
 vec3 R=reflect(-V,N);
 vec3 horizon=skyCol*vec3(.416,.619,.807)+sunGlow*pow(sat(dot(R,sun)),7.)*.312;
 vec3 sky=probe(normalize(vec3(R.x,max(R.y,.063),R.z)),1.6);
 vec3 mirrorCol=mix(horizon,min(vec3(1.65),sky)*vec3(.551,.715,.813),.379);
 if(pass<.5&&mirrorOn>.5){
  vec4 m=reflectVP*vec4(wp+R*7.5,1.);
  vec2 uv=m.xy/max(.001,m.w)*.5+.5;
  float blend=1.-smoothstep(.416,.497,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 image=textureLod(mirror,clamp(uv,.001,.999),0.).rgb;
  vec3 filtered=image/(1.+image*.353);
  mirrorCol=mix(mirrorCol,filtered,blend*(.88-.37*deep));
 }
 float ks=.032+.863*pow(1.-sat(dot(N,V)),4.7);
 float shade=visibility(wp,vec3(0.,1.,0.));
 float L=sat(dot(R,sun));
 float density=sat(11.*fwidth(L));
 vec3 color=mix(water*(.497+.517*shade),mirrorCol,ks);
 float sheen=pow(L,141.)*.179+pow(L,1441.)*2.737+pow(L,6214.)*10.*(1.-density);
 color+=sunGlow*sheen*shade;
 // Capillary foam, aerated crests and a thin trailing fringe. A deformed
 // high-water contour weaves through the grains at the moving wet edge.
 float head=depth+.016*f.x+.013*c.y+.025*f2.g;
 float draw=1.-smoothstep(.002,.113,head);
 float pulse=.22+.77*smoothstep(.013,.135,crest);
 float roll=smoothstep(.086,.221,crest+.051*b.y-.025*c.x);
 float shallowBreak=smoothstep(.024,.148,depth)*(1.-smoothstep(.151,.653,depth));
 float inner=shallowBreak*smoothstep(.027,.127,crest+.041*b.x);
 vec3 froth=texture(randTex,a*vec2(.41,.267)+tick*vec2(.039,-.023)+.068*f+.073*c+.115*b).rgb-.5;
 float rim=1.-smoothstep(.014,.145,abs(froth.x*.87+f2.x*.58+f.g*.311));
 float lace=1.-smoothstep(.009,.076,abs(f2.y+.641*c.g+.281*f.r));
 float skin=smoothstep(.032,.235,abs(f2.r+c.g*.57));
 float ridge=1.-smoothstep(.006,.036,abs(head-.018));
 float foam=smoothstep(.239,.967,draw*(.74+.398*pulse)+inner*.835+roll*.593+.571*c.x+.413*f.x+.469*f2.g+.176*rim-.162);
 foam*=.301+.339*skin+.259*rim+.218*lace;
 foam+=ridge*(.181+.347*rim)+draw*lace*.296+roll*(.121*rim+.11*lace);
 foam*=.77+.257*smoothstep(.141,.57,froth.b+.46)+.126*(skin-.5);
 vec3 milk=mix(vec3(.766,.864,.862),vec3(.939,.674,.586),lightingMode*.56);
 milk*=(.58+.451*shade)*(.71+.248*skin+.287*froth.b+.084*lace);
 color=mix(color,milk,sat(foam));
 frag=vec4(color,pass>1.5?2./(2.+dist):1.);
}
`;
// Patches share their edge vertices. The strip centre follows the vehicle
// by whole multiples of every spacing. World-space crests never change phase
// when the footprint moves, including when reversing through a boundary.
function seaGrid(){
 const X=[],Z=[];
 for(let [a,b,step] of [[-8,0,.25],[0,17,.09375],[17,32,.1875],[32,58,.5],[58,96,1],[96,240,2]])
  for(let x=a;x<b;x+=step)X.push(x);
 X.push(240);
 for(let [a,b,step] of [[0,24,.125],[24,58,.25],[58,102,.5],[102,146,1],[146,230,2]])
  for(let z=a;z<b;z+=step)Z.push(z);
 Z.push(230);Z.unshift(...Z.slice(1).reverse().map(z=>-z));
 let nx=X.length-1,nz=Z.length-1,w=nx+1;
 let a=mat(2*w*(nz+1)),i=new Uint32Array(nx*nz*6),p=0;
 const starts=[],boxes=[];
 for(let z of Z)for(let x of X){a[p++]=x;a[p++]=z}
 p=0;
 for(let j=0;j<nz;j+=48)for(let k=0;k<nx;k+=48){
  const hi=min(nx,k+48),end=min(nz,j+48);
  let x0=X[k],x1=X[hi],z0=Z[j],z1=Z[end];
  starts.push(p);
  boxes.push((x1+x0)*.5,0,(z1+z0)*.5,(x1-x0)*.5+.68,.98,(z1-z0)*.5+.68);
  for(let b=j;b<end;b++)for(let l=k;l<hi;l++){
   let h=b*w+l;
   i[p++]=h;i[p++]=h+w;i[p++]=h+w+1;
   i[p++]=h;i[p++]=h+w+1;i[p++]=h+1
  }
 }
 return {a,i,starts,boxes:mat(boxes),planeXZ:true}
}
// Two normalized channels preserve 16-bit beach height and give hardware-
// filtered samples even on WebViews without linear float filtering.
function shoreAtlas(r){
 const g=r.g,W=288,H=g.getParameter(g.MAX_TEXTURE_SIZE)<3408?1704:3408;
 const data=new Uint8Array(W*H*2);
 for(let j=0;j<H;j++){
  let s=j*(568/H)-68,c=centre(s),base=rise(s),span=width(s);
  for(let i=0;i<W;i++){
   let x=i/6-12,k=(j*W+i)*2;
   let raw=round(clamp(roadProfile(s,x-c,x,base,span)*.125+.5)*65535);
   data[k]=raw>>8;data[k+1]=raw&255
  }
 }
 const t=r.T.heights=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
 g.texImage2D(g.TEXTURE_2D,0,g.RG8,W,H,0,g.RG,g.UNSIGNED_BYTE,data);
 for(let k of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);
 for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
}
class Surf{
 constructor(r){
  const g=r.g;
  this.r=r;
  if(!r.P.ocean)r.P.ocean=new Pipeline(g,'tide',GLSL.seaVS,GLSL.sea);
  this.surface=new Geometry(g,seaGrid())
 }
 render(cam,pass){
  if(pass===1)return;
  const r=this.r,offset=2*floor(r.shared.focus[2]*.5+.5);
  r.bind(13,r.T.heights);r.bind(5,r.T.shore);
  r.P.ocean.use().each(r.shared).each({VP:cam.m,observer:cam.p,pass,elevation:13,albedo:5,offsetZ:offset});
  const planes=frustum(cam.m);
  for(let j=0;j<24;j+=4)planes[j+3]+=planes[j+2]*offset;
  r.visibleGround(this.surface,planes)
 }
 drop(){this.surface.drop()}
}

function createCoast(w,r){
 r.extras=new Surf(r);
 const {at,put,define,random:R}=w;
 const tint=()=>mul([R(.87,1.13),R(.93,1.11),R(.78,1.18)],R(.817,1.16));
 define('lighthouse',headlandTower(),196,'prop',23);
 define('pier',pierModel(),166,'prop',26);
 define('lookout',boatHouse(),122,'prop',7.334);
 define('sloop',sailboat(),158,'prop',10.43,true);
 for(let k=0;k<3;k++){
  define('treePalm'+k,coconut(k),121,'prop',7.9);
  define('seaOat'+k,seaGrass(k),49,'prop',1.2);
  define('lily'+k,blossom(k+1),41,'prop',1.08);
  define('agave'+k,broadLeaf(k),54,'prop',1.38)
 }
 for(let k=0;k<=3;k++)define('shell'+k,scallop(k),34,'prop',.327,false);
 let post=new MeshData(),ocher=[.588,.447,.285],rust=[.889,.214,.09];
 mast(post,[0,-.6,0],[0,1.223,0],.113,ocher,6,22,.117);
 ellipsoid(post,[0,1.219,0],[.115,.016,.118],[.498,.346,.184],6,I,24,6);
 hoop(post,[0,1.231,0],.084,.003,[.706,.556,.367],5,27);
 mast(post,[.119,.594,0],[-.119,.594,0],.026,iron,7,9);
 mast(post,[0,1.12,0],[0,1.179,0],.121,rust,7,24);
 for(let j=0;j<4;j++)hoop(post,[0,.751+.064*j,0],.119,.034,railWhite,5,14);
 define('bollard',post,77,'prop',1.7);
 for(let [s,k] of [[-24,.92],[68,1.04],[182,.96],[307,1.21],[413,.958]]){
  put('lookout',at(s,-9.6,-.12),1.37+roadAngle(s),k)
 }
 let tower=at(451.2,-13.6,-.679);
 put('lighthouse',tower,.38,1.);
 w.spec.beacon=mad(tower,up,18.23);
 for(let s of [92,210,382])put('pier',[centre(s)+8.45,0,-s],-.063+roadAngle(s)*.34,.91);
 for(let i=0;i<19;i++){
  let s=i*32+R(-31,-1);
  put('sloop',[R(33,86),.0,-s],R(-2.4,1.8),R(.69,1.11),tint(),6)
 }
 const reserved=(s,d)=>d<0&&([-24,68,182,307,413,445].some(k=>abs(s-k)<5.4)&&d>-13);
 const palms=[];
 for(let i=0;i<204;i++){
  let s=R(-63,513),d=-(6.6+R()**2*32),k=R(.685,1.306);
  if(reserved(s,d)||palms.some(p=>sqnum(s-p[0])+sqnum(d-p[1])<16.35))continue;
  palms.push([s,d]);
  put('treePalm'+i%3,at(s,d,-.39),R(-1.94,2.107),k,tint())
 }
 for(let [s,d] of [[-8,-6.35],[13,-8.27],[23,-6.67],[43,-7.6],[129,-6.78],[234,-7.6],[251,-8.6],[411,-7.73],[438,-16.52]])put('treePalm'+floor(R(0,3)),at(s,d,-.5),.41,1.28,tint());
 for(let i=0;i<1786;i++){
  let s=R(-37,484),d=-(5.56+R()**1.82*16.99),size=R(.29,1.65);
  if(reserved(s,d))continue;
  if(i<133)put('rock'+i%6,at(s,d,-.41*size),R(0,TAU),[size*1.72,size*1.39,size*1.78],mul([1.31,1.174,.91],R(.73,1.37)));
  else if(i<325)put('agave'+i%3,at(s,d,-.21),R(0,TAU),size*1.51,tint());
  else if(i<528)put('lily'+i%3,at(s,d,-.063),R(0,TAU),R(.43,.926),tint());
  else put('seaOat'+i%3,at(s,d,-.108),R(0,TAU),R(.84,2.099),tint())
 }
 for(let i=0;i<2647;i++){
  let s=R(-21,465),d=(R()<.5?-1:1)*R(3.39,7.35),scale=R(.34,1.055);
  if(i<160)d=R(-4.18,3.9);
  if(i<410)put('scree'+i%6,at(s,d,-.023),R(0,TAU),R(.068,.183),mul([1.37,1.248,1.039],R(.756,1.252)));
  else put('shell'+(i%11===0?3:i%3),at(s,d,-.009),R(0,TAU),scale,tint())
 }
 for(let s of [-7,37,119,143,173,248,327,351,397,447]){
  for(let j=0;j<14;j++){
   let z=s+R(-4,4),d=R(7.85,19.81),a=R(.58,3.17);
   put('rock'+j%6,at(z,d,-.35*a),R(0,TAU),[a*1.37,a*1.54,a*1.33],mul([.882,.81,.777],R(.625,1.212)))
  }
 }
 let ropes=new MeshData();
 for(let [s0,L] of [[-14,29],[57,22],[147,48],[245,29],[314,31],[403,29]]){
  let last;
  for(let i=0;i<=L;i+=3.28){
   let p=at(s0+i,-5.734-.187*cos(i*.36));put('bollard',p,R(0,TAU));
   if(last)line(ropes,add(last,[0,.87,0]),add(p,[0,.87,0]),.039,[.79,.69,.517],5,14,.358);
   last=p
  }
 }
 define('coastRail',ropes,520,'prop',460);put('coastRail',zero);
 define('gulls',coastalGull(),115,'prop',12,false);
 for(let s of [41,97,161,218,293,365,427]){
  let count=2+floor(R(0,3));
  for(let j=0;j<count;j++)put('gulls',[R(16.79,28.67),R(4.45,9.34),-s+R(-4.4,4.4)],R(.1,.44),R(.92,1.26),white,5)
 }
 aroundShore(w);
}

// Exposure and salt select low succulents on the crown of the dune and
// driftwood, broken shells and stranded kelp along the last high-water mark.
function dunePlants(id){
 const m=new MeshData(),R=rnd(685421+id*392);
 for(let j=0;j<16;j++){
  let a=j*2.4,r=R(.013,.53),h=R(.075,.56),d=[cos(a),0,sin(a)],b=cross(d,up);
  let root=[d[0]*r,-.096,d[2]*r],tip=mad(mad(root,d,R(.081,.291)),up,h);
  let c=mul(id?[.298,.422,.205]:[.481,.483,.226],R(.61,1.12));
  mast(m,root,tip,.012,c,5,5,.006);
  for(let i=0;i<6;i++){
   let side=i%2?-1:1,p=vlerp(root,tip,.34+i*.129);
   let axis=unit(mad(mad(d,b,side*R(.4,1.75)),up,R(.126,.78)));
   let lateral=unit(cross(up,axis)),l=R(.134,.263),w=R(.028,.068);
   let color=mul(c,R(.742,1.253));
   m.grid(2,3,(u,v)=>{
    let k=2*u-1,s=k*w*(.009+sin(PI*v));
    let q=mad(mad(p,axis,l*v),lateral,s);
    q[1]+=k*k*.028-.067*v*v;
    m.v(q,unit(mad(mad(up,lateral,-k*.42),axis,.515*v)),u,v,mul(color,.691+.535*v),12)
   })
  }
  if(R()<.26)for(let k=0;k<5;k++){
   let a=k*TAU/5,pt=add(tip,[cos(a)*.041,.033,sin(a)*.041]);
   ellipsoid(m,pt,[.031,.018,.027],id?[.92,.577,.122]:[.883,.879,.732],2,I,6,3)
  }
 }
 return m
}
function jetsam(id){
 let m=new MeshData(),R=rnd(72634+id*86),c=[.387,.256,.131];
 if(id===2){
  let a=[-.46,-.014,.037],b=[.116,.058,-.019],d=[.399,.026,.066];
  tube(m,[a,[-.228,.035,-.018],b,d],[.026,.057,.043,.031],11,[.643,.531,.401],6,1,1.26,.43);
  tube(m,[b,[.149,.077,.188],[.247,.039,.244]],[.032,.025,.012],8,[.613,.474,.339],6);
  ellipsoid(m,d,[.01,.029,.032],wood,6,I,8,5)
 }
 for(let i=0;i<(id===2?3:9);i++){
  let root=[R(-.438,.446),-.025,R(-.204,.235)],a=R(0,TAU);
  let d=[cos(a),0,sin(a)],side=cross(up,d),len=R(.056,.253);
  let brown=mul(id?[.392,.257,.114]:[.278,.296,.085],R(.68,1.347));
  let point=t=>mad(mad(mad(root,d,len*t),up,.042*sin(PI*t)+.03*t),side,.021*sin(t*11.71));
  m.grid(2,8,(u,v)=>{
   let s=2*u-1,p=mad(point(v),side,.016*s*cos(11.*v));
   p[1]+=.019*s*sin(9.*v+i);
   m.v(p,unit(mad(up,side,s*.459)),u,v,brown,5)
  });
  if(!id)ellipsoid(m,point(.861),[.018,.012,.014],c,5,I,8,4)
 }
 for(let j=0;j<14;j++){
  let p=[R(-.541,.511),.009,R(-.307,.324)],radius=R(.007,.03);
  ellipsoid(m,p,[radius,.77*radius,.91*radius],mul(railWhite,R(.316,1.09)),11,I,6,4)
 }
 return m
}
function aroundShore(w){
 const R=rnd(411772);
 for(let i=0;i<2;i++)w.define('sandHerbs'+i,dunePlants(i),48,'prop',1.132,true);
 for(let i=0;i<3;i++)w.define('tideWrack'+i,jetsam(i),23.7,'prop',.73,false).closeLayer=true;
 for(let i=0;i<112;i++){
  let s=R(-42,489),d=R(-35.376,-8.47),q=R(.51,1.181);
  if(d>-13.4&&[-24,68,182,307,413,445].some(k=>abs(s-k)<6.3))continue;
  for(let j=0;j<11;j++){
   let x=d+R(-2.79,1.13),y=s+R(-2.52,2.218),k=R(.521,1.976)*q;
   w.put(j%3?'sandHerbs'+j%2:'seaOat'+i%3,w.at(y,x,-.083),R(0,TAU),k,mul(white,R(.687,1.144)))
  }
  if(i%3===0||d< -18){
   let k=R(1.353,3.627);
   w.put('rock'+i%6,w.at(s,d,-.581*k),R(0,TAU),[k*1.82,k,k*1.721],mul([1.28,1.138,.964],R(.88,1.209)))
  }
 }
 for(let i=0;i<214;i++){
  let s=R(-15,454),d=R(4.133,6.823),k=R(.341,.937);
  if(abs(s-92)<2||abs(s-210)<2||abs(s-382)<2)continue;
  if(ground(s,d)<-.05)continue;
  w.put('tideWrack'+(i%8===0?2:i%2),w.at(s,d,-.003),R(.924,2.006),k,mul(white,R(.764,1.257)))
 }
}
// Cockpit coamings, rub rail, forestay, boom, shrouds and batten seams.
function rigging(m,navy,sail){
 const stainless=[.667,.738,.746];
 for(let side of [-1,1]){
  let path=[],guard=[],rad=[];
  for(let j=0;j<=35;j++){
   let t=j/35,a=t*PI,z=cos(a)*4.1;
   let p=[side*1.23*sin(a)*(1.-.353*smooth(0,4,z)),.581+.019*z*z,z];
   path.push(p);guard.push(mad(p,up,.381));rad.push(.044);
   if(j%5===0)mast(m,p,mad(p,up,.421),.023,stainless,7,7)
  }
  tube(m,path,rad,7,navy);
  tube(m,guard,rad.map(()=>.014),4,stainless,7);
  for(let j=0;j<3;j++){
   let pos=[.884*side,.91,-1.521+j*.822];
   ellipsoid(m,pos,[.052,.097,.281],stainless,7,I,11,6);
   ellipsoid(m,mad(pos,right,.046*side),[.027,.076,.236],navy,37,I,11,6)
  }
  line(m,[side*1.163,.602,-.237],[0,8.416,0],.017,iron,7,12,.071);
  mast(m,[0,1.263,.02*side],[0,1.517,3.217*side],.038,iron,7);
  for(let i=1;i<6;i++){
   let v=i/6,path=[];
   for(let j=0;j<=12;j++){
    let u=j/12;
    path.push([(1-v)*sin(u*PI)*.78+.014,1.24+v*(side>0?7.18:7.81)+.264*u,side*(.12+u*(1-v)*(side>0?2.978:3.06))])
   }
   tube(m,path,path.map(()=>.013),4,mul(sail,.701))
  }
 }
 m.grid(24,12,(u,v)=>{
  let z=8.2*(v-.5),w=sqrt(max(0,1-(z/4.1)**2))*1.226*(1.-.353*smooth(0,4,z));
  m.v([w*(2*u-1),.57+.019*z*z,z],up,u,v,wood,6)
 });
 m.grid(12,5,(u,v)=>{
  m.v([u*.862,8.683+.415*v-u*.119,.021*sin(v+u*7.7)],axisZ,u,v,[.772,.216,.069],38)
 })
}

// Fibrous leaf scars encircle the stem. Each rachis carries individually
// folded, twisting leaflets. The oldest fronds and seed sprays droop below it.
function coconut(species){
 const m=new MeshData(),R=rnd(771+species*19),S=rnd(45243+species*37);
 const lean=R(1.08,2.95),h=R(6.56,9.41),stem=[],thick=[];
 const trunk=t=>[lean*t*t*(1.36-.36*t),-.61+(h+.61)*t,.29*sin(t*4.16)];
 const girth=t=>.19+.198*exp(-t*13.91)+.029*sin(t*3.05);
 let steps=round(h*6.621);
 for(let i=0;i<steps;i++){
  let skip=R(.45,.756);
  for(let [q,x] of [[0,.992],[skip,1.037],[.891,1.098],[.958,1.016]]){
   let t=(i+q)/steps;
   let pt=trunk(t);
   stem.push(pt);thick.push(girth(t)*x+S(-.003,.004))
  }
 }
 stem.push(trunk(1));thick.push(.243);
 tube(m,stem,thick,24,[.474,.407,.35],36,.82,.336,1.15);
 const top=trunk(1);
 for(let j=0;j<21;j++){
  const a=2.4*j+S(-.17,.163),D=[cos(a),0,sin(a)],B=[-sin(a),0,cos(a)];
  const c=mul(j<5?[.397,.577,.187]:j<13?[.263,.437,.137]:j<18?[.316,.389,.104]:[.463,.325,.154],S(.713,1.135));
  let rise=S(2.63,3.98)*(1.216-j*.029),fall=S(1.38,1.971)+j*.177,span=S(2.61,4.08)*(j<4?.829:j>17?.686:1.);
  let bow=S(-.41,.46),wave=S(.061,.134),spin=S(-1.08,.985),phase=S(-3,3);
  const P=t=>mad(mad(mad(top,D,span*t),up,rise*t-fall*t*t-.023*j+wave*sin(t*6.23)),B,bow*sin(PI*t)+.067*sin(5.*t+phase));
  let path=Array.from({length:15},(_,i)=>P(i/14));
  tube(m,path,path.map((a,i)=>.008+.073*(1.-i/14)**1.56),8,mul(c,1.263),5);
  let root=mad(mad(top,up,-.732),D,.136);
  tube(m,[root,mad(mad(top,D,.193),up,-.29),P(.094)],[.078,.176,.064],10,[.312,.267,.122],36,1,.19);
  let n=j>=18?18:32;
  for(let side of [-1,1])for(let i=0;i<n;i++){
   const t=.081+(i+S(-.24,.19))*(.9/n),mid=P(t),hue=mul(c,S(.778,1.215));
   const width=S(.042,.079)*(j>17?.743:1.),dist=(.083+.806*pow(max(0,sin(t*PI)),.69))*S(.719,1.153);
   let dip=S(.27,.673)*dist*(j>14?1.51:1.),ahead=S(.263,.792),curl=S(-.162,.149),rib=S(.013,.036);
   let forward=unit(sub(P(t+.008),P(t-.008)));
   const point=q=>{
    let twist=spin*(.54+q*.56)*side;
    let arc=.19*dist*sin(PI*q)-dip*q*q+twist*.183*q;
    let off=mad(mad(mid,B,side*q*dist),D,q*dist*ahead+sin(PI*q)*curl);
    return mad(off,up,arc)
   };
   const colorTip=mul(hue,S(.91,1.192));
   const count=j<14?7:5;
   for(let l=0;l<=count;l++){
    const q=l/count,p=point(q),tangent=unit(sub(point(q+.01),point(q-.01)));
    let normal=unit(cross(tangent,forward));if(normal[1]<0)normal=mul(normal,-1);
    let across=unit(cross(normal,tangent));
    let twist=spin*.376+q*q*.587*sin(t*26.+phase),axis=unit(mad(across,normal,twist));
    const w=width*(1.-.976*q*q)*(.711+.308*sin(PI*q));
    const cc=mul(vlerp(hue,colorTip,q),.672+.426*q);
    for(let k=-1;k<2;k++){
     let n=unit(mad(normal,axis,k*.481));
     let pos=mad(p,axis,k*w);if(k)pos=mad(pos,normal,-(1.-q)*rib);
     const v=m.v(pos,n,k*.5+.5,q,mul(cc,k?.97:1.128),19);
     if(l&&k>-1)m.quad(v-4,v-3,v,v-1,side<0)
    }
   }
  }
 }
 for(let j=0;j<11;j++){
  const u=j*2.4,pos=add(top,[cos(u)*.331,-.351-S(.07,.539),sin(u)*.331]);
  const mm=transform(pos,u,S(-.43,.42),S(-.514,.518));
  mast(m,mad(top,up,-.217),pos,.043,[.514,.424,.123],5,7,.027);
  ellipsoid(m,zero,[.177,.235,.159],j%2?[.417,.396,.146]:[.553,.467,.189],5,mm,13,9);
  ellipsoid(m,[0,-.232,0],[.029,.013,.031],[.174,.113,.058],5,mm,6,4);
  if(j%3===0){
   const d=[cos(u),0,sin(u)];
   let tip=mad(mad(pos,d,.19),up,-.721),b=mad(vlerp(pos,tip,.54),d,.059);
   tube(m,[pos,b,tip],[.029,.018,.006],6,[.351,.234,.078],5);
   for(let k=0;k<24;k++){
    let a=vlerp(b,tip,k/24),q=mad(add(a,[S(-.138,.131),0,S(-.13,.157)]),up,-.113);
    mast(m,a,q,.005,[.447,.277,.066],5,3,.001);
    ellipsoid(m,q,[.018,.023,.016],[.746,.527,.227],5,I,6,4)
   }
  }
 }
 return m.pack()
}
function seaGrass(id){
 let R=rnd(1175+id*78),m=new MeshData(),D=rnd(9821+id*34);
 for(let i=0;i<49;i++){
  let a=R(0,TAU),r=R(.018,.382),d=[cos(a),0,sin(a)],k=[-sin(a),0,cos(a)],p=mul(d,r);
  let h=R(.268,.812),reach=R(.143,.664),w=R(.006,.031),color=mul(id%2?[.44,.506,.238]:[.634,.589,.314],R(.671,1.157));
  let tip,curve=D(.64,1.653),bend=D(-.066,.089);
  for(let j=0;j<=8;j++){
   let t=j/8,n=unit(mad(mul(d,-1),up,2.*t));
   tip=mad(mad(mad(p,up,h*(t-.184*t*t*curve)-.142),d,reach*t*t),k,sin(t*PI)*bend);
   let s=w*(1.-t*.973);
   let index=m.v(mad(tip,k,s),n,0,t,mul(color,.416+.724*t),1);
   m.v(mad(tip,k,-s),n,1,t,mul(color,.619+.479*t),1);
   if(j)m.quad(index-2,index-1,index+1,index)
  }
  if(i%5===0){
   const straw=mul([.801,.661,.389],D(.811,1.195));
   let pt=mad(mad(tip,d,.11),up,.169);
   mast(m,tip,pt,.008,straw,1,5,.003);
   for(let j=0;j<8;j++){
    const p=vlerp(tip,pt,.34+j*.078),s=j%2?1:-1;
    const b=mad(mad(p,up,.041),k,s*.017);
    let q=m.v(mad(p,d,-.012),up,0,0,straw,1);
    m.v(mad(p,d,.013),up,1,0,straw,1);
    m.v(mad(b,d,.006),d,1,1,mul(straw,.933),1);
    m.v(mad(b,d,-.007),d,0,1,mul(straw,1.166),1);
    m.quad(q,q+1,q+2,q+3)
   }
  }
 }
 return m.pack()
}
function scallop(id){
 const m=new MeshData(),R=rnd(621+id*17);
 let shell=[.944,.78,.651],coral=[.941,.348,.146];
 if(id===3){
  for(let j=0;j<5;j++){
   let a=j*TAU/5,v=[cos(a),0,sin(a)];
   const pts=[[0,.017,0],mad([0,.026,0],v,.047),mad([0,.011,0],v,.15)];
   tube(m,pts,[.044,.035,.004],7,coral,5);
   for(let i=0;i<5;i++)ellipsoid(m,mad([0,.062-i*.008,0],v,.04+i*.018),[.004,.005,.004],[1,.76,.476],5,I,4,3)
  }
 }else if(id===2){
  for(let i=0;i<7;i++){
   let r=R(.018,.061);
   ellipsoid(m,[R(-.235,.235),.03,R(-.24,.24)],[r,.61*r,r*1.14],mul([.501,.421,.376],R(.55,1.674)),11,I,7,4)
  }
 }else{
  m.grid(56,11,(u,v)=>{
   let a=mix(-1.16,1.16,u),l=v*(.145+.005*sin(u*PI*20)),h=.053*sin(v*PI)*sin(u*PI)+.009*v*sin(PI*24*u);
   m.v([l*cos(a),h+.012+.006*cos(u*PI*22),l*sin(a)],up,u,v,mul(shell,.819+.093*sin(u*PI*22)+.101*v),41)
  });
  m.recalc()
 }
 return m.pack()
}
function sailboat(){
 let m=new MeshData(),navy=[.092,.247,.292],sail=[.962,.922,.789];
 rigging(m,navy,sail);
 m.grid(52,22,(t,v)=>{
  let a=t*TAU,w=1.23*sin((.32+v*.68)*1.57),z=cos(a)*4.1;
  let out=1.-.353*smooth(0,4,z);
  m.v([w*sin(a)*out,-.714+v*1.295+z*z*.019,z],unit([sin(a),v-1,cos(a)]),t,v,v<.083?navy:v>.784&&v<.874?navy:sail,0)
 });
 box(m,[0,.599,-.62],[1.75,.29,2.644],navy,0);box(m,[0,.884,-.626],[1.84,.303,2.69],sail,0);
 mast(m,[0,.13,0],[0,9.31,0],.061,railWhite,0,8,.037);
 for(let side of [-1,1]){
  m.grid(23,37,(u,v)=>{
   let p=side*(.12+u*(1-v)*(side>0?2.978:3.06)),y=1.24+v*(side>0?7.18:7.81)+.264*u;
   let x=(1-v)*sin(u*PI)*.78;
   m.v([x,y,p],unit([1,.054,side*(u-.5)]),u,v,side>0&&v>.23&&v<.4?[.962,.422,.167]:sail,0)
  });
  line(m,[0,8.6,0],[0,.83,side*3.93],.018,ink,0,9,.076)
 }
 return m.pack()
}

function headlandTower(){
 const m=new MeshData(),red=[.758,.154,.093],plaster=[.879,.825,.68];
 lathe(m,zero,[[-1,2.641],[.58,2.641,iron,11],[.68,2.265],[3.711,2.106],[6.7,1.962,red,11],[9.9,1.79],[12.87,1.626,red,11],[15.83,1.413],[16.35,2.15,ink,8],[16.54,2.15,iron,7],[16.62,1.279],[17.2,1.279,red,7],[19.24,1.241,[1.,.734,.287],9],[19.39,1.658,ink,7],[20.21,.71,red,7],[20.45,.14,red,7],[21.45,.058,ink,7],[21.57,0,iron,7]],plaster,11,112);
 for(let j=0;j<16;j++){
  let a=TAU*j/16,u=cos(a),v=sin(a);
  mast(m,[u*2,16.5,v*2],[u*2,17.69,v*2],.031,ink,8);
  mast(m,[u*1.246,17.15,v*1.246],[u*1.246,19.44,v*1.246],.058,ink,8);
  if(j%2===0)beam(m,[u*1.434,15.86,v*1.434],[u*1.98,16.36,v*1.98],.094,.099,ink,8)
 }
 for(let y of [16.82,17.19,17.68])hoop(m,[0,y,0],2,.039,ink,8,56);
 for(let y of [17.29,18.38,19.24])hoop(m,[0,y,0],1.255,.058,ink,8,56);
 for(let j=0;j<6;j++){
  let y=2.26+j*2.33,r=2.31-y*.054,ang=j%2?.267:1.84,M=transform(zero,ang);
  box(m,[0,y,r],[.596,1.03,.162],iron,7,M);
  box(m,[0,y,r+.101],[.458,.88,.061],[.135,.214,.244],8,M);
  box(m,[0,y-.113,r+.146],[.515,.055,.048],plaster,0,M);
  box(m,[0,y-.512,r+.17],[.701,.084,.258],plaster,0,M)
 }
 let M=transform(zero,.681);
 beaconDetails(m,M,red,plaster);
 box(m,[0,1.98,2.24],[1.53,2.84,.122],ink,8,M);
 box(m,[0,1.96,2.314],[1.25,2.588,.128],red,6,M);
 for(let j=0;j<3;j++)box(m,[0,.111+j*.169,2.929-j*.281],[1.891,.19,1.331-j*.234],iron,11,M);
 return m.pack()
}
// A fitted rescue station, with louvered shutters, corrugated roof, rolled
// hose, weatherproof fittings, a real cloth flag and safety rails.
function stationGear(m,teal,rust){
 const cream=[.869,.83,.719],door=[.113,.391,.425],bolts=[.346,.317,.268];
 const R=rnd(93862);
 for(let side of [-1,1]){
  for(let j=0;j<32;j++){
   let p=transform([0,4.198,.881*side],0,side*.304);
   box(m,[-2.126+j*.137,.106,0],[.029,.071,1.989],mul(rust,R(.781,1.21)),7,p)
  }
  box(m,[0,3.912,1.876*side],[4.452,.177,.106],cream,6);
  box(m,[1.068*side,3.342,1.317],[.92,.666,.045],[.178,.364,.393],37);
  box(m,[1.068*side,3.042,1.366],[1.126,.073,.216],cream,6);
  box(m,[1.068*side,3.757,1.383],[1.111,.096,.194],cream,6);
  for(let i=0;i<8;i++){
   let M=transform([1.081*side,3.692-i*.059,1.376],0,.31);
   box(m,zero,[.923,.037,.084],mul(teal,R(1.12,1.443)),6,M)
  }
  for(let x of [.604,1.553])box(m,[x*side,3.427,1.419],[.054,.739,.071],cream,6);
  box(m,[side*1.82,2.99,2.041],[1.32,.074,.117],rust,6);
  for(let i=0;i<6;i++){
   let x=side*(1.178+i*.249);
   box(m,[x,2.468,2.021],[.065,1.02,.076],cream,6)
  }
  for(let j=0;j<3;j++){
   let p=[side*1.009,.21+j*.845,3.893-j*.862];
   box(m,add(p,[0,.487,0]),[.081,1.072,.088],cream,6);
   mast(m,mad(p,axisZ,-.083),mad(p,axisZ,.087),.026,bolts,7,9)
  }
  let a=[side*1.012,1.191,3.97],b=[side*1.012,3.044,2.026];
  beam(m,a,b,.096,.102,rust,6,right);
  let x=1.917*side;
  for(let z of [-1.45,1.45]){
   let p=[x,1.623,z];
   mast(m,add(p,[0,0,-.151]),add(p,[0,0,.15]),.049,bolts,8,8);
   box(m,[x,.621,z],[.233,.133,.226],bolts,8)
  }
  box(m,[side*1.807,3.341,-.831],[.067,.635,.424],[.122,.293,.382],37)
 }
 box(m,[0,4.527,0],[4.381,.116,.186],rust,7);
 box(m,[0,2.934,1.345],[1.026,1.931,.163],cream,6);
 box(m,[0,2.898,1.444],[.881,1.834,.113],door,6);
 box(m,[0,3.303,1.521],[.723,.719,.029],[.216,.376,.403],37);
 for(let s of [-1,1]){
  box(m,[s*.127,3.32,1.546],[.025,.77,.04],cream,6);
  box(m,[0,3.312+s*.124,1.545],[.772,.031,.041],cream,6)
 }
 for(let j=0;j<6;j++)box(m,[0,2.207+j*.105,1.507],[.739,.095,.048],teal,6);
 mast(m,[.296,2.912,1.502],[.296,2.912,1.598],.029,bolts,7);
 mast(m,[.131,2.912,1.591],[.319,2.912,1.591],.029,bolts,7);
 for(let j=0;j<3;j++)hoop(m,[-1.192,2.483,1.54+j*.043],.288,.031,cream,5,28,1);
 for(let j=0;j<9;j++){
  let x=-2.22+j*.526;
  box(m,[x,1.861,2.06],[.133,.227,.237],wood,6);
  ellipsoid(m,[x,1.873,2.192],[.035,.035,.014],bolts,8,I,9,6)
 }
 for(let j=0;j<9;j++){
  for(let s of [-1,1])
   ellipsoid(m,[.815*s,.286+j*.211,3.89-.218*j],[.023,.009,.023],bolts,7,I,8,4)
 }
 m.grid(26,15,(u,v)=>{
  let p=[-1.754+1.257*u,5.794+.739*v-.18*u*u,.077*sin(u*11.+v*.29)];
  m.v(p,unit([-.799*cos(11.*u+.29*v),0.,1.]),u,v,u<.04?cream:rust,38)
 });
 ellipsoid(m,[-1.788,6.681,0],[.068,.069,.068],cream,7);
 line(m,[-1.75,6.605,0],[-1.772,4.517,.05],.008,railWhite,5,12,.009)
}
function pierGear(m){
 const bronze=[.392,.269,.183],stain=[.169,.287,.237],rubber=[.139,.157,.169];
 let R=rnd(476);
 for(let side of [-1,1]){
  let z=side*1.294;
  for(let j=0;j<92;j++){
   let x=j*.26;
   ellipsoid(m,[x,1.367,z],[.023,.012,.023],bronze,7,I,8,4);
   if(j%4===0)box(m,[x,1.113,0],[.124,.127,3.297],wood,6)
  }
  for(let i=0;i<=8;i++){
   let x=2.974*i;
   ellipsoid(m,[x,2.357,z],[.164,.038,.162],iron,8,I,17,6);
   mast(m,[x,-.733,z],[x,.49+R(-.139,.097),z],.169,stain,6,20,.166);
   for(let y of [.812,.989,1.176])mast(m,[x-.018,y,z-.204],[x-.018,y,z+.204],.029,bronze,7,9);
   if(i%3===1){
    for(let l=0;l<6;l++){
     let a=l*TAU/6,p=[x+.145*cos(a),3.239,z+.145*sin(a)];
     mast(m,p,mad(p,up,.411),.012,iron,7,7)
    }
    hoop(m,[x,3.281,z],.163,.013,bronze,7,16);
    hoop(m,[x,3.609,z],.162,.017,bronze,7,16)
   }
   if(i>1&&i%2===0){
    for(let l of [-1,1]){
     let g=side*1.72;
     line(m,[x+l*.241,1.34,z],[x+l*.156,1.018,g],.026,railWhite,5,6,.029);
     hoop(m,[x,.704,g+.032*l],.369,.096,rubber,0,33,1);
     hoop(m,[x,.704,g+.12*l],.321,.018,ink,0,31,1)
    }
   }
   if(i%3===2){
    box(m,[x+1.21,1.409,z],[.485,.082,.123],iron,7);
    for(let l of [-1,1])mast(m,[x+1.21+.143*l,1.434,z],[x+1.21+.179*l,1.51,z],.029,iron,7);
    mast(m,[x+.916,1.52,z],[x+1.484,1.52,z],.03,iron,7)
   }
  }
  for(let j of [0,4,8]){
   let p=[-.236-j*.294,1.143-j*.153,side*1.124];
   mast(m,[p[0],-1.231,p[2]],mad(p,up,1.026),.077,wood,6,14);
   hoop(m,mad(p,up,.939),.085,.017,railWhite,5,18);
   ellipsoid(m,mad(p,up,1.013),[.082,.016,.082],wood,6,I,10,6)
  }
  beam(m,[-.206,2.135,1.124*side],[-2.621,.894,side*1.124],.074,.088,wood,6);
  beam(m,[-.112,1.038,1.03*side],[-2.863,-.413,1.03*side],.156,.131,wood,6)
 }
}
function beaconDetails(m,M,red,plaster){
 const c=[.53,.456,.358];
 for(let j=0;j<32;j++){
  let a=j*TAU/32,u=cos(a),v=sin(a);
  let b=a+PI/16;
  mast(m,[2.15*u,16.45,2.15*v],[2.15*u,16.556,2.15*v],.041,c,7,8);
  line(m,[1.991*u,16.76,1.991*v],[1.992*cos(b),17.682,1.992*sin(b)],.014,ink,7,4,0.);
  if(j%2)line(m,[1.993*u,17.676,1.993*v],[1.99*cos(b),16.76,1.99*sin(b)],.014,ink,7,4,0.);
  for(let y of [3.769,6.618,9.97,12.865]){
   let l=2.32-y*.055;
   mast(m,[l*u,y,l*v],[(l-.004)*cos(b),y,(l-.004)*sin(b)],.017,plaster,11,7)
  }
 }
 for(let i=0;i<13;i++)hoop(m,[0,17.283+i*.158,0],1.268,.018,c,7,52);
 hoop(m,[0,19.42,0],1.661,.069,ink,7,71);
 hoop(m,[0,.638,0],2.654,.128,plaster,11,74);
 for(let j=0;j<19;j++)box(m,[0,.779+j*.127,2.391],[1.257,.114,.084],red,6,M);
 for(let y of [1.1,2.86])box(m,[0,y,2.456],[1.39,.113,.069],ink,8,M);
 ellipsoid(m,[.453,1.824,2.493],[.074,.083,.074],c,7,M);
 for(let side of [-1,1]){
  for(let z of [2.51,3.577]){
   mast(m,vec(M,[side*.95,-.02,z]),vec(M,[side*.95,1.384-(z-2.51)*.46,z]),.053,ink,7,13)
  }
  mast(m,vec(M,[side*.95,1.396,2.509]),vec(M,[side*.95,.91,3.621]),.051,ink,7,14)
 }
}

function boatHouse(){
 const m=new MeshData(),teal=[.186,.528,.546],rust=[.877,.263,.131],glass=[.088,.258,.291];
 for(let dx of [-1,1])for(let z of [-1,1]){
  box(m,[dx*1.95,.38,z*1.45],[.219,3.368,.217],railWhite,6);
  beam(m,[dx*1.95,.103,z*1.45],[dx*.294,1.872,z*1.45],.114,.121,wood,6)
 }
 for(let j=0;j<29;j++)box(m,[-2.52+.18*j,1.914,.0],[.171,.127,4.331],railWhite,6);
 for(let side of [-1,1]){
  for(let i=0;i<12;i++){
   let y=2.04+.169*i;
   box(m,[0,y,side*1.213],[3.476,.166,.143],i<6?teal:i<10?glass:railWhite,i<6?6:0);
   box(m,[side*1.67,y,0],[.121,.166,2.35],i<6?teal:i<10?glass:railWhite,i<6?6:0)
  }
  for(let j of [-1.642,-.566,.566,1.642])box(m,[j,3.022,side*1.29],[.078,2.135,.119],railWhite,6);
  for(let j of [-1.1,0,1.1])box(m,[side*1.751,3.022,j],[.124,2.136,.091],railWhite,6);
  for(let j=0;j<=4;j++)box(m,[side*2.463,2.436,-2.07+j],[.096,1.056,.096],railWhite,6);
  box(m,[side*2.463,2.958,0],[.13,.099,4.29],rust,6);
  box(m,[0,0,0],[4.35,.163,2.02],rust,10,transform([0,4.198,side*.881],0,side*.304));
  box(m,[side*1.743,3.159,0],[.195,.767,1.204],rust,6);
  box(m,[side*1.861,3.159,0],[.052,.511,.124],white,0);
  box(m,[side*1.865,3.159,0],[.054,.124,.514],white,0);
  beam(m,[side*.842,.037,4.039],[side*.842,1.959,1.99],.142,.164,railWhite,6,right)
 }
 for(let j=0;j<9;j++)box(m,[0,.229+j*.211,3.89-.218*j],[1.923,.108,.286],wood,6);
 mast(m,[-1.788,3.65,0],[-1.788,6.669,0],.039,iron,7,9);
 stationGear(m,teal,rust);
 hoop(m,[1.09,2.582,1.54],.362,.09,rust,0,26,1);
 for(let j=0;j<4;j++)hoop(m,[1.09,2.582,1.54],.362,.092,railWhite,0,6,1,j*PI/2,.324);
 return m.pack()
}
function pierModel(){
 let m=new MeshData(),R=rnd(835);
 const gray=[.512,.436,.344],blue=[.111,.323,.352];
 for(let i=0;i<92;i++)box(m,[i*.26,1.269+R(-.012,.012),0],[.247,.187,3.166],mul(wood,R(.74,1.14)),6);
 for(let z of [-1.294,1.294]){
  box(m,[11.97,.99,z],[24.33,.394,.288],gray,6);
  for(let i=0;i<=8;i++){
   let x=i*2.974;
   mast(m,[x,-5.1,z],[x,2.341,z],.154,gray,6,18);
   mast(m,[x,2.042,z],[x,2.369,z],.161,blue,7);
   for(let j=0;j<4;j++)hoop(m,[x,1.87+j*.055,z],.163,.028,railWhite,6,12);
   if(i>0){
    line(m,[x-2.974,2.01,z],[x,2.01,z],.025,railWhite,6,11,.42);
    beam(m,[x-2.974,-.88,z],[x,1.,z],.136,.156,gray,6)
   }
   if(i%3===1){
    mast(m,[x,2.23,z],[x,3.24,z],.052,iron);
    mast(m,[x,3.24,z],[x,3.63,z],.14,white,39,18);
    mast(m,[x,3.63,z],[x,3.75,z],.213,blue,7,10,.036)
   }
  }
 }
 pierGear(m);
 for(let i=0;i<8;i++)box(m,[-.233-i*.294,1.117-i*.153,0],[.285,.16,2.331],wood,6);
 return m.pack()
}

// A gull banks along the high-water line. Its wings have separate
// upper-arm and primary-feather pivots in the mesh shader.
function coastalGull(){
 const m=new MeshData(),bone=[.918,.919,.866],grey=[.687,.731,.764],wing=[.18,.216,.25];
 ellipsoid(m,[0,0,0],[.084,.086,.231],bone);
 ellipsoid(m,[0,.041,-.185],[.076,.073,.103],bone);
 mast(m,[0,.042,-.248],[0,.034,-.367],.036,[.914,.547,.139],0,8,.009);
 for(let side of [-1,1]){
  ellipsoid(m,[.063*side,.067,-.213],[.011,.011,.009],ink,0,I,6,4);
  m.grid(18,5,(u,v)=>{
   let t=u*.873,span=.232*(1.-.23*u-.731*u**5);
   let sweep=-.111+.346*(u-.41)**2+.097*u**4;
   let q=[side*(.039+t),.031+.069*sin(u*PI)-.044*u+.028*sin(v*PI),sweep+span*v];
   m.v(q,up,u,v,u>.71?wing:grey,25)
  });
  for(let j=0;j<8;j++){
   let t=j/7;
   m.grid(2,5,(u,v)=>{
    let x=.562+.259*t+.046*(u-.5)+v*.021;
    m.v([side*x,.047-.072*t-.03*v,.0+.043*t+.168*v],up,u,v,v>.85?bone:wing,25)
   })
  }
  m.grid(4,3,(u,v)=>m.v([side*u*(.066+.05*v),.018+.035*v,.143+.195*v],up,u,v,bone))
 }
 return m.pack()
}
