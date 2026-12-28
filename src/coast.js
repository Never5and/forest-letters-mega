// Horizontal water in metres. Four crossed wave bands travel toward shore.
// The same tidal elevation drives wet sand, foreshore and the foam line.
GLSL.seaVS=`
layout(location=0) in vec3 position;
uniform mat4 VP;
uniform float tick;
uniform vec3 focus;
out vec3 wp;
out vec2 slope;
out float crest;
void wave(vec2 dir,float k,float speed,float scale){
 float x=dot(wp.xz,dir)*k+tick*speed;
 float a=sin(x),b=cos(x);
 wp.y+=scale*(a+.18*a*a);
 slope+=scale*k*dir*b*(1.+.36*a);
 wp.xz-=dir*(scale*.34)*b;
 crest+=max(0.,a)*scale;
}
void main(){
 wp=position;
 wp.z+=floor(focus.z/14.)*14.;
 crest=0.;slope=vec2(0.);
 float farW=smoothstep(5.,32.,wp.x);
 float gain=.48+1.07*farW;
 wave(vec2(.985,.173),1.276,1.53,.129*gain);
 wave(vec2(.953,-.303),1.95,1.773,.062*gain);
 wave(vec2(.609,-.793),3.44,2.086,.024*gain);
 wave(vec2(.812,.584),.48,.876,.041*gain);
 wp.y+=.046*sin(tick*.62+wp.z*.147)+.018*sin(wp.z*.386+tick*1.12);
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
 return texture(elevation,(vec2(p.x,-p.y)*2.+vec2(144.5,136.5))/vec2(288.,1136.)).r;
}
void main(){
 vec3 V=unitv(observer-wp);
 vec2 a=wp.xz;
 vec2 b=texture(randTex,a*vec2(.106,.051)+vec2(.036*tick,-.015*tick)).rg-.5;
 vec2 c=texture(randTex,a*vec2(.241,.086)+vec2(.083*tick,.007*tick)+b*.11).rg-.5;
 vec2 f=texture(randTex,a*vec2(.476,.217)+vec2(.117*tick,.012*tick)+c*.117).rg-.5;
 vec2 f2=texture(randTex,a*.87+vec2(.151*tick,.003*tick)+b*.273).rg-.5;
 vec3 N=unitv(vec3(-slope.x,1.,-slope.y)+vec3((b*.145+c*.23+f*.129+f2*.051),0.).xzy);
 float depth=clamp(wp.y-bed(a),0.,3.);
 float foreshore=1.-smoothstep(.004,.137,depth+.036*b.y+.054*f2.x);
 float shallow=1.-smoothstep(.154,1.61,depth);
 float far=smoothstep(13.,44.,wp.x);
 vec3 shallowColor=vec3(.041,.422,.371);
 vec3 seaColor=mix(mix(vec3(.009,.155,.212),vec3(.007,.084,.162),far),shallowColor,shallow);
 vec3 ray=refract(-V,N,.749);
 vec3 ground=srgb(texture(albedo,(a+ray.xz*depth)*.112+c*.032).rgb);
 float glint=smoothstep(.426,.981,1.-abs(sin((f.x+.55*f2.y+b.x*.62)*7.3)));
 ground*=vec3(1.19,1.41,1.35)*(.838+.41*glint);
 vec3 water=mix(seaColor,ground*vec3(.927,1.,.951),exp(-depth*4./max(.53,-ray.y)));
 vec3 R=reflect(-V,N);
 vec3 horizon=skyCol*vec3(.887,1.,1.156)+sunGlow*pow(sat(dot(R,sun)),7.)*.581;
 vec3 mirrorCol=mix(horizon,probe(R,2.1),.32);
 if(pass<.5&&mirrorOn>.5){
  vec4 m=reflectVP*vec4(wp+R*9.,1.);
  vec2 uv=m.xy/max(.001,m.w)*.5+.5;
  float blend=1.-smoothstep(.408,.496,max(abs(uv.x-.5),abs(uv.y-.5)));
  mirrorCol=mix(mirrorCol,texture(mirror,clamp(uv,.001,.999)).rgb,blend*.87);
 }
 float ks=.087+.835*pow(1.-sat(dot(N,V)),4.);
 float shade=visibility(wp,vec3(0.,1.,0.));
 float L=sat(dot(R,sun));
 vec3 color=mix(water*(.57+.49*shade),mirrorCol,ks);
 color+=sunGlow*(pow(L,134.)*.382+pow(L,1452.)*4.76+pow(L,5709.)*12.)*shade;
 float wash=foreshore*.599+(1.-smoothstep(.041,.42,depth))*smoothstep(.056,.152,crest)*.701;
 float breaking=smoothstep(.12,.29,crest-b.x*.09)*(.74+.26*shallow);
 vec2 froth=texture(randTex,a*.388+tick*vec2(.037,-.022)+.111*f+.082*c+.184*b).rg-.5;
 float rim=1.-smoothstep(.012,.126,abs(froth.x*.87+f2.x*.68+f.g*.411));
 float skin=smoothstep(.01,.281,abs(f2.r+c.g*.57));
 float foam=smoothstep(.218,.757,wash+.724*breaking+.817*c.x+.574*f.r+.399*f2.g+.172*rim-.262);
 float lace=(1.-smoothstep(.012,.135,depth))*(.159+.842*rim);
 foam=max(foam,lace)*(.535+.328*skin+.138*rim);
 foam+=.163*smoothstep(.078,.322,breaking)*rim;
 color=mix(color,(vec3(.748,.891,.929)*(.673+.373*shade))*(.81+.24*skin),foam);
 frag=vec4(color,1.);
}
`;
class Surf{
 constructor(r){
  const g=r.g;
  this.r=r;
  if(!r.P.ocean)r.P.ocean=new Pipeline(g,'tide',GLSL.seaVS,GLSL.sea);
  let mesh=new MeshData();
  mesh.grid(159,336,(u,t)=>{
   let x=u<.65?-2.+u*47.:28.55+pow((u-.65)/.35,1.45)*146;
   let z=(t-.5)*2;
   mesh.v([x,0,z*53.+pow(z,5)*117.],up)
  });
  this.surface=new Geometry(g,mesh.pack())
 }
 render(cam,pass){
  if(pass===1)return;
  let r=this.r;
  r.bind(13,r.T.heights);r.bind(5,r.T.shore);
  r.P.ocean.use().each(r.shared).each({VP:cam.m,observer:cam.p,pass,elevation:13,albedo:5});
  r.solid(this.surface)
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
 mast(post,[0,-.6,0],[0,1.223,0],.113,ocher,6,11,.117);
 mast(post,[0,1.12,0],[0,1.179,0],.121,rust,7);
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
}

// A ringed, leaning palm stem and hanging segmented fronds. Individual
// leaflets are folded about the vein, with irregular spacing and lengths.
function coconut(species){
 let m=new MeshData(),R=rnd(771+species*19);
 let lean=R(1.08,2.95),h=R(6.56,9.41),trunk=[],thick=[];
 for(let i=0;i<=52;i++){
  let t=i/52,y=-.61+(h+.61)*t;
  trunk.push([lean*t*t*(1.36-.36*t),y,sin(t*4.16)*.29]);
  thick.push(.19+.198*exp(-t*13.91)+.029*sin(t*3.05)+R(-.009,.006)+(i%2?0:.024))
 }
 tube(m,trunk,thick,15,[.461,.347,.25],6,1,.39,2);
 let top=trunk.at(-1);
 for(let j=0;j<16;j++){
  let a=2.4*j+R(-.21,.21),D=[cos(a),0,sin(a)],B=[-sin(a),0,cos(a)];
  let c=mul(j<4?[.48,.627,.177]:j<12?[.24,.416,.097]:[.321,.414,.124],R(.68,1.34));
  let rise=R(2.61,3.86)*(1.26-j*.029),fall=R(1.31,1.97)+j*.209,span=R(2.68,3.93)*(j<4?.85:1.);
  let P=t=>add(mad(top,D,span*t),[B[0]*sin(PI*t)*.16,rise*t-fall*t*t-.023*j,B[2]*sin(PI*t)*.16]);
  let path=Array.from({length:10},(_,i)=>P(i/9));
  tube(m,path,path.map((a,i)=>.059-i*.0058),5,mul(c,1.44),5);
  for(let side of [-1,1])for(let i=0;i<21;i++){
   let t=.091+i*.0431+R(-.014,.013),mid=P(t);
   let w=R(.048,.087),dist=(.139+.689*pow(sin(t*PI),.85))*R(.74,1.1),dip=R(.255,.56)*dist;
   let hue=mul(c,R(.764,1.24)),ahead=R(.218,.675);
   for(let z=0;z<=3;z++){
    let q=z/3,off=.12*dist*sin(PI*q)-dip*q*q;
    let pt=mad(mad(mad(mid,B,side*q*dist),D,q*dist*ahead),up,off);
    let face=unit(add(mul(B,side*(.16+q*.84)),[-cos(a)*(rise-2*t*fall)/span,1,-sin(a)*(rise-2*t*fall)/span]));
    const l=w*(1-.99*q*q);
    let start=m.v(mad(pt,D,-l),face,.08,q,mul(hue,.58+.34*q),19);
    m.v(mad(pt,D,l),face,.92,q,mul(hue,1.068+.145*q),19);
    if(z)m.quad(start-2,start-1,start+1,start,side<0)
   }
  }
 }
 for(let j=0;j<7;j++)ellipsoid(m,add(top,[cos(j*2.4)*.29,-.32-R(0,.37),sin(j*2.4)*.29]),[.167,.224,.16],j%2?[.404,.391,.146]:[.554,.471,.214],5,I,9,6);
 return m.pack()
}
function seaGrass(id){
 let R=rnd(1175+id*78),m=new MeshData();
 for(let i=0;i<46;i++){
  let a=R(0,TAU),r=R(.018,.382),d=[cos(a),0,sin(a)],k=[-sin(a),0,cos(a)],p=mul(d,r);
  let h=R(.26,.85),reach=R(.136,.641),w=R(.004,.025),color=mul(id%2?[.44,.511,.226]:[.681,.628,.342],R(.74,1.32));
  let tip;
  for(let j=0;j<=5;j++){
   let t=j/5,n=unit(add(mul(d,-1),[0,1.74*t,0]));
   tip=mad(mad(p,up,h*(t-.18*t*t)-.147),d,reach*t*t);
   let s=w*(1-t*.97);
   let index=m.v(mad(tip,k,s),n,0,t,mul(color,.416+.774*t),1);
   m.v(mad(tip,k,-s),n,1,t,mul(color,.681+.538*t),1);
   if(j)m.quad(index-2,index-1,index+1,index)
  }
  if(i%4===0)mast(m,tip,add(tip,[.057,.153,.017]),.009,[.826,.701,.395],1,4,.003)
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
  m.grid(28,7,(u,v)=>{
   let a=mix(-1.16,1.16,u),l=v*(.145+.005*sin(u*PI*20)),h=.062*sin(v*PI)*sin(u*PI);
   m.v([l*cos(a),h+.012+.006*cos(u*PI*22),l*sin(a)],up,u,v,mul(shell,.831+.109*sin(u*PI*22)+.091*v),11)
  });
  m.recalc()
 }
 return m.pack()
}
function sailboat(){
 let m=new MeshData(),navy=[.092,.247,.292],sail=[.962,.922,.789];
 m.grid(26,14,(t,v)=>{
  let a=t*TAU,w=1.23*sin((.32+v*.68)*1.57),z=cos(a)*4.1;
  let out=1.-.353*smooth(0,4,z);
  m.v([w*sin(a)*out,-.714+v*1.295+z*z*.019,z],unit([sin(a),v-1,cos(a)]),t,v,v<.083?navy:v>.784&&v<.874?navy:sail,0)
 });
 box(m,[0,.599,-.62],[1.75,.29,2.644],navy,0);box(m,[0,.884,-.626],[1.84,.303,2.69],sail,0);
 mast(m,[0,.13,0],[0,9.31,0],.061,railWhite,0,8,.037);
 for(let side of [-1,1]){
  m.grid(10,14,(u,v)=>{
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
 lathe(m,zero,[[-1,2.641],[.58,2.641,iron,11],[.68,2.265],[3.711,2.106],[6.7,1.962,red,11],[9.9,1.79],[12.87,1.626,red,11],[15.83,1.413],[16.35,2.15,ink,8],[16.54,2.15,iron,7],[16.62,1.279],[17.2,1.279,red,7],[19.24,1.241,[1.,.734,.287],9],[19.39,1.658,ink,7],[20.21,.71,red,7],[20.45,.14,red,7],[21.45,.058,ink,7],[21.57,0,iron,7]],plaster,11,56);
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
 box(m,[0,1.98,2.24],[1.53,2.84,.122],ink,8,M);
 box(m,[0,1.96,2.314],[1.25,2.588,.128],red,6,M);
 for(let j=0;j<3;j++)box(m,[0,.111+j*.169,2.929-j*.281],[1.891,.19,1.331-j*.234],iron,11,M);
 return m.pack()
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
 box(m,[-1.249,6.189,0],[1.058,.716,.038],rust,0);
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
   mast(m,[x,-5.1,z],[x,2.341,z],.154,gray,6);
   mast(m,[x,2.042,z],[x,2.369,z],.161,blue,7);
   for(let j=0;j<4;j++)hoop(m,[x,1.87+j*.055,z],.163,.028,railWhite,6,12);
   if(i>0){
    line(m,[x-2.974,2.01,z],[x,2.01,z],.025,railWhite,6,11,.42);
    beam(m,[x-2.974,-.88,z],[x,1.,z],.136,.156,gray,6)
   }
   if(i%3===1){
    mast(m,[x,2.23,z],[x,3.24,z],.052,iron);
    mast(m,[x,3.24,z],[x,3.63,z],.14,white,9);
    mast(m,[x,3.63,z],[x,3.75,z],.213,blue,7,10,.036)
   }
  }
 }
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
