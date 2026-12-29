// Layered radial boughs, hanging sub-branches and shaped snow caps.
// Bark, needles, covered upper surfaces and the white birch bark are distinct
// materials. No flat whole-tree sprites are used on the driving route.
const frost=[.84,.889,.97],evergreen=[.094,.227,.162],cedarBark=[.372,.262,.158];
function fir(id,detail){
 const detailR=rnd(762551+id*1197);
 const m=new MeshData(),R=rnd(71963+id*153),H=R(10.5,14.91),heavy=id%3!==0;
 const lean=R(-.65,.55),trunk=[],rad=[];
 for(let i=0;i<16;i++){
  let k=i/15;trunk.push([lean*k*k,H*k-.38,.09*sin(k*7)]);
  rad.push(.27*(1-k)+.019+.13*exp(-i*1.9))
 }
 tube(m,trunk,rad,16,cedarBark,6,1,.81,1.8);
 const tiers=heavy?12:14;
 for(let j=0;j<tiers;j++){
  let t=j/(tiers-1),h=1.06+(H-1.29)*t;
  let spokes=max(4,8-floor(3*t));
  let reach=.37+2.73*pow(1-t,.87);
  let rotation=j*2.38+R(-.49,.49);
  for(let b=0;b<spokes;b++){
   let ang=rotation+TAU*(b+R(-.147,.147))/spokes;
   let D=[cos(ang),0,sin(ang)],B=[-sin(ang),0,cos(ang)],length=reach*R(.728,1.145);
   let cap=(heavy||R()<.61)&&R()>.053;
   let crown=.12+.518*(1.-t),base=[lean*(h/H)**2,h+R(-.23,.252),sin(7*t)*.09];
   let sag=R(.21,.589)+.46*(1-t),tip=R(.154,.419);
   const point=u=>mad(mad(base,D,u*length),up,tip*u*u*u-sag*(u*.6+.44*sin(PI*u*.74))+.198*t*u);
   let shade=mul(evergreen,R(.611,1.243));
   if(j<7){
    let k=1.-.56*t;
    tube(m,[point(-.014),point(.258),point(.554),point(.762),point(.961)],[.068*k,.056*k,.041*k,.029*k,.011*k],7,cedarBark,6);
   }else mast(m,point(0),point(.61),.034,cedarBark,6,5,.008)
   for(let q=0;q<6;q++){
    let s=.12+.141*q,p=point(s),w=crown*(1-.56*s);
    for(let side of [-1,1]){
     let sp=R(.94,1.44),dir=unit(mad(mul(B,side),D,R(.41,1.18)));
     let d=mad(mad(p,dir,sp*w),up,-w*sp*.99);
     let d2=mad(mad(d,dir,.12*w),up,-.29*w);
     let norm=unit(mad(up,dir,.53));
     let a=m.v(mad(p,D,-w*.34),norm,.05,.01,mul(shade,.838),21);
     let b0=m.v(mad(p,D,w*.73),norm,.89,.12,mul(shade,.743),21);
     let c=m.v(mad(d,D,w*.314),dir,.833,.83,mul(shade,1.19),21);
     let d1=m.v(mad(d,D,-w*.143),dir,.082,.861,mul(shade,.965),21);
     let e=m.v(d2,dir,.41,1,mul(shade,1.32),21);
     m.quad(a,b0,c,d1);m.i.push(c,e,d1)
    }
   }
   let weight=R(.63,1.29),w0=crown*weight;
   // Asymmetric snow pillow over the needles, tapered toward the branch tip.
   const inner=R(.061,.242),reachB=R(.856,1.07);
   snowyBough(m,detail,point,D,B,inner,reachB,w0,t,shade,cap,detailR);
  }
 }
 ellipsoid(m,[lean,H-.162,0],[.193,.466,.207],frost,20,I,8,5);
 return m.pack()
}
function birch(id){
 let m=new MeshData(),R=rnd(7522+id*632),H=R(9.44,16.7);
 const body=[],radii=[],lean=R(-1.2,.33),bark=[.812,.786,.711];
 for(let j=0;j<=13;j++){
  let v=j/13;
  body.push([v*lean+.108*sin(6*v),v*H-.45,.24*cos(8*v)]);
  radii.push(.183*(1-v)+.02+.064*exp(-14.*v))
 }
 tube(m,body,radii,15,bark,23,1,.43,1.7);
 for(let j=2;j<13;j++){
  let v=j/13,p=body[j];
  for(let b=0;b<3;b++){
   let a=2.399*j+b*2.187+R(-.42,.42),d=[cos(a),0,sin(a)],s=[-sin(a),0,cos(a)],length=R(1.541,3.28)*(1.2-v*.65);
   let tip=mad(mad(p,d,length),up,R(.81,3.47)),mid=mad(vlerp(p,tip,.5),up,-.32);
   tube(m,[p,mid,tip],[.051,.032,.008],6,cedarBark,6);
   if(R()<.67)mast(m,mad(p,up,.062),mad(mid,up,.05),.033,frost,20,5,.019);
   for(let k=0;k<6;k++){
    let pos=vlerp(mid,tip,k/6),end=mad(mad(mad(pos,up,R(.16,.952)),d,R(.219,1.156)),s,R(.16,.867)*(k%2?1:-1));
    tube(m,[pos,end],[.015,.002],4,ink,6);
    if(k%2===0)mast(m,vlerp(pos,end,.23),mad(end,s,-.33),.009,ink,6,3,.002);
    if(k%3!==0)for(let l=0;l<4;l++){
     let v=.31+.154*l,dir=l%2?1:-1,st=vlerp(pos,end,v);
     let pt=mad(mad(mad(st,d,.19+.13*sin(6.3*v+j)),s,dir*(.178+.119*cos(k*.787))),up,.15*sin(b+v*8)+.204);
     mast(m,st,pt,.008,ink,6,4,.0016);
     mast(m,vlerp(st,pt,.664),mad(mad(pt,d,-.125),up,.076),.004,cedarBark,6,3,.0013)
    }
   }
  }
 }
 return m.pack()
}
function berries(id){
 const m=new MeshData(),R=rnd(4116+id*134);
 for(let j=0;j<7;j++){
  let p=[R(-.3,.3),-.16,R(-.3,.3)],a=2.4*j,d=[cos(a),0,sin(a)],k=mul([.396,.186,.091],R(.68,1.129));
  let tip=mad(mad(p,up,R(.57,1.37)),d,R(.31,.87));
  tube(m,[p,vlerp(p,tip,.54),tip],[.026,.011,.004],5,k,5);
  for(let v=0;v<4;v++){
   let s=R(.432,.91),x=vlerp(p,tip,s);
   let pos=add(x,[R(-.234,.26),R(.122,.285),R(-.123,.193)]);
   mast(m,x,pos,.012,k,5,4,.004);
   if(R()<.652){
    for(let l=0;l<4;l++)ellipsoid(m,add(pos,[cos(l*1.66)*.041,R(-.038,.028),sin(l*1.66)*.041]),[.024,.029,.024],R()<.51?[.884,.174,.063]:[.732,.082,.067],0,I,6,4);
    ellipsoid(m,mad(pos,up,.052),[.079,.029,.074],frost,20,I,7,4)
   }
  }
 }
 return m.pack()
}

// The cross section rolls down at the eave. Each half is joined to the
// ridge with a little extra cover so no triangles float above the rafters.
function driftRoof(m,M,side,seed,R){
 const at=(x,z)=>{
  let a=.024*sin(x*4.55+z*1.92+seed)+.038*noise(x*1.37+seed,z*.75)+.008*noise(x*6,z*7);
  const lip=smooth(2.72,3.63,x);
  return .41+a+.108*lip+.056*lip*sin(z*4.6+seed)+.048*noise(x*.79,z*.461)
 };
 const top=(u,v)=>{
  const x=mix(-3.677,3.579,u),z=9.538*(v-.5);
  let p=[x,at(x,z),z];
  const roll=(axis,t,y)=>{
   let a=t*(PI*.5+.361),w=.18+.026*sin(y*6.+seed);
   p[axis]+=sign(p[axis])*w*sin(a);p[1]+=(cos(a)-1)*w*1.29
  };
  if(u>.94)roll(0,(u-.94)/.06,z);
  if(abs(v-.5)>.465)roll(2,(abs(v-.5)-.465)/.035,x);
  p[0]*=side;
  return p
 };
 box(m,[0,.188,0],[7.23,.194,9.593],frost,20,M);
 m.grid(48,66,(u,v)=>{
  const pt=top(u,v),du=sub(top(u+.005,v),top(u-.005,v)),dv=sub(top(u,v+.005),top(u,v-.005));
  const n=mul(unit(cross(dv,du)),side);
  m.v(vec(M,pt),vec(M,n,0),u,v,mul(frost,.961+.044*n[1]+.03*noise(pt[0],pt[2])),20)
 },side>0);
 for(const z of [-4.773,4.773]){
  box(m,[0,-.045,z],[7.27,.317,.148],cedarBark,6,M);
  box(m,[0,-.159,z+sign(z)*.089],[7.297,.082,.064],[.613,.383,.233],6,M);
  for(let j=0;j<24;j++){
   let x=side*(j*.302-3.517),offset=R(.125,.271);
   ellipsoid(m,[x,.186,z+.041*sign(z)],[R(.193,.294),offset,R(.11,.207)],mul(frost,R(.933,.993)),20,M,11,6);
   let p=vec(M,[x,-.022,z+sign(z)*.082]);
   mast(m,p,mad(p,vec(M,axisZ,0),sign(z)*.06),.024,iron,7,7);
   if(z>0&&x*side>.93&&R()<.71){
    let a=vec(M,[x,.088,z+.109]),h=R(.156,.452);
    tube(m,[a,mad(a,up,-.41*h),mad(a,up,-h)],[.036,.023,.002],9,[.643,.81,.91],22)
   }
  }
 }
}
// An alcove behind each sash with warm panes, pleated curtains, mullion
// shadows, a sill, and small objects standing in the light.
function windowNiche(m,M,w,h,R,upstairs){
 const pane=mul(R()<.67?[1,.723,.415]:[.945,.618,.319],R(.606,1.132));
 const brass=[.556,.347,.119],pine=[.056,.133,.102],cream=[.927,.793,.499];
 m.grid(4,4,(u,v)=>{
  const p=[w*(u-.5),h*(v-.5),.106];
  m.v(vec(M,p),vec(M,axisZ,0),u,v,pane,33)
 });
 for(let side of [-1,1]){
  box(m,[side*w*.485,0,.151],[.041,h,.15],[.28,.119,.053],6,M);
  box(m,[0,side*h*.476,.143],[w,.029,.147],[.29,.134,.077],6,M);
  let f=R(.119,.257),y=R(.208,.458);
  m.grid(26,10,(s,v)=>{
   const wave=s*TAU*4.33+.61*v,W=f-.064*sin(PI*v)-.067*exp(-(((v-y)*5.8)**2))+.037*v;
   let p=[side*w*(.484-W*s),h*(v-.5)*.957+.017*cos(wave),.135+.019*sin(wave)];
   let n=unit([-side*.78*cos(wave),.06*sin(v*PI),1.]);
   m.v(vec(M,p),vec(M,n,0),s,v,mul(cream,.56+.181*sin(wave)),34)
  });
  box(m,[side*w*(.477-.35*f),h*(y-.5),.156],[w*f*.64,.032,.021],brass,7,M)
 }
 if(!upstairs&&R()<.74){
  const x=R(-.22,.24),y=-h*.477;
  const A=(u,v,z=.164)=>vec(M,[x+u,y+v,z]);
  mast(m,A(0,0),A(0,.164),.089,[.347,.117,.064],6,14,.14);
  mast(m,A(0,.132),A(0,.172),.149,brass,7,14);
  for(let j=0;j<15;j++){
   let a=j*2.4,k=R(.12,.251),tip=A(k*cos(a),.176+R(.091,.391));
   mast(m,A(0,.14),tip,.017,pine,5,5,.006);
   ellipsoid(m,[x+k*cos(a),tip[1]-M[13],.165],[.039,.064,.036],pine,12,M,7,4)
  }
 }
}
function homeDetails(m,R){
 const red=[.491,.09,.063],copper=[.63,.377,.141],shadow=[.183,.083,.027];
 // Snowmelt at either side of the front steps, handrails and small boots.
 for(let i=0;i<5;i++)for(let s of [-1,1]){
  const v=R(.116,.368);
  ellipsoid(m,[s*(1.01-v*.48),.64-i*.172,5.612+i*.321],[v,.046,.201],frost,20,I,14,6);
  if(i%2===0)mast(m,[s*.944,.5-i*.172,5.612+i*.321],[s*.944,1.405-i*.172,5.612+i*.321],.047,cedarBark,6,10)
 }
 for(let s of [-1,1]){
  let a=[.944*s,1.422,5.469],b=[.944*s,.624,6.991];
  mast(m,a,b,.068,wood,6,12);
  mast(m,mad(a,up,.073),mad(b,up,.073),.047,frost,20,12);
  for(let q=0;q<2;q++){
   let x=s*(.803+.153*q);
   mast(m,[x,.675,4.32],[x,.973,4.32],.063,q?ink:red,0,12,.074);
   ellipsoid(m,[x,.719,4.413],[.072,.067,.138],q?ink:red,0)
  }
  for(let j=0;j<4;j++){
   let p=[s*2.923,3.29-j*.271,4.439+j*.032];
   if(j<3)box(m,p,[.276,.207,.848-j*.146],cedarBark,6)
  }
 }
 // Copper lintel, door surround, recessed door panels.
 for(let s of [-1,1]){
  box(m,[s*.713,1.747,4.052],[.134,2.398,.113],wood,6);
  box(m,[s*.253,1.204,4.046],[.451,.828,.074],shadow,6);
  box(m,[s*.253,1.204,4.092],[.402,.768,.051],red,6)
 }
 box(m,[0,2.931,4.074],[1.723,.144,.219],copper,7);
 box(m,[0,.685,4.394],[1.28,.049,.628],[.204,.108,.059],6);
 // Stacked firewood with bark, cut ends and heartwood.
 for(let j=0;j<5;j++)for(let q=0;q<8-j;q++){
  let x=-2.14+(q-(7-j)*.5)*.209,y=.748+j*.167,z=R(4.49,4.608),r=R(.086,.102);
  mast(m,[x,y,z-.501],[x,y,z],r,mul(shadow,R(.712,1.509)),6,10);
  ellipsoid(m,[x,y,z],[r*.897,.89*r,.01],mul(wood,R(.794,1.28)),0,I,12,6);
  ellipsoid(m,[x+.013,y,z+.008],[r*.541,.552*r,.008],mul(wood,.79),6,I,9,4)
 }
 for(let j=0;j<9;j++){
  const x=(j-4)*.453,h=.1+.069*sin(j*.543);
  let a=[x,.665,5.308];
  if(abs(x)>1.18)ellipsoid(m,a,[.312,h,.218],frost,20,I,13,5)
 }
 // Non-uniform clinker bricks and a collared stove pipe.
 for(let j=0;j<12;j++)for(let l=0;l<3;l++){
  let c=mul([.428,.28,.204],R(.6,1.22)),y=5.37+j*.187;
  box(m,[1.96+.266*(l-1),y,-1.553],[.258,.181,.044],c,11);
  box(m,[2.374,y,-1.965+.271*(l-1)],[.039,.177,.261],c,11)
 }
 lathe(m,[1.96,7.539,-1.966],[[.014,.263],[.217,.26],[.241,.227],[.453,.216],[.525,.315],[.579,.26,frost,20],[.653,.023,frost,20]],iron,8,23)
}

// Board-by-board A-frame lodge with a split gable, inset lantern windows,
// balcony rails, fascia, stone chimney and cap snow.
function chalet(id){
 const S=rnd(1012+id*11591);
 const m=new MeshData(),R=rnd(2496+id*421),body=id?[.329,.189,.109]:[.466,.264,.124],cedar=[.66,.394,.204];
 const glass=[.961,.581,.191],trim=id?[.307,.288,.261]:[.522,.171,.072];
 const paint=[.162,.153,.128];
 box(m,[0,.011,0],[7.127,2.18,7.72],iron,11);
 for(let j=0;j<28;j++){
  const y=.641+j*.24,w=7.12*clamp((7.74-y)/4.68,.08,1);
  for(let s of [-1,1]){
   box(m,[0,y,3.75*s],[w,.238,.184],mul(body,R(.784,1.248)),6);
   if(y<3.194)box(m,[s*3.481,y,0],[.199,.238,7.773],mul(body,R(.86,1.17)),6)
  }
 }
 function windowAt(x,y,z,width,height,side=false){
  const M=transform([x,y,z],side?PI*.5*sign(x):0);
  const bar=(p,r,c=paint,k=6)=>box(m,p,r,c,k,M);
  bar(zero,[width+.182,height+.18,.18]);
  windowNiche(m,M,width,height,S,y>3);
  for(let v of [-1,1]){
   bar([v*width*.514,0,.202],[.091,height+.106,.093],cedar);
   bar([0,v*height*.527,.211],[width+.158,.099,.117],cedar)
  }
  for(let a of [-.184,.184])bar([a*width,0,.206],[.045,height,.058]);
  bar([0,height*.051,.207],[width,.056,.07]);
  bar([0,-height*.59,.221],[width+.31,.151,.311],cedar);
  bar([0,-height*.51,.304],[width+.29,.084,.296],frost,20)
 }
 for(let x of [-2.16,2.16])windowAt(x,1.958,3.87,1.56,1.37);
 for(let x of [-1.04,1.04])windowAt(x,4.446,3.87,1.48,1.631);
 for(let s of [-1,1])for(let z of [-2.31,0,2.31])windowAt(s*3.59,1.912,z,1.39,1.184,true);
 box(m,[0,1.737,3.944],[1.422,2.328,.145],trim,6);
 box(m,[0,2.202,4.058],[.944,.855,.054],glass,9);
 for(let x of [-.424,0,.424])box(m,[x,2.21,4.09],[.043,.93,.06],paint,6);
 box(m,[0,2.237,4.12],[.945,.062,.061],paint,6);
 ellipsoid(m,[.43,1.56,4.13],[.071,.076,.082],wood,7);
 for(let s of [-1,1]){
  let a=[0,7.85,0],b=[s*4.259,2.17,0],t=atan2(a[1]-b[1],abs(b[0]));
  let center=vlerp(a,b,.5),M=transform(center,0,0,-s*t);
  for(let j=0;j<33;j++){
   let q=4.584-j*.286;
   box(m,[0,-.061,q],[7.196,.274,.273],mul(body,R(.81,1.136)),6,M);
  }
  box(m,[0,.044,0],[7.234,.173,9.626],trim,10,M);
  driftRoof(m,M,s,41.375+7*s+10*id,S);
  for(let j=0;j<48;j++){
   let p=R(-4.745,4.745);
   ellipsoid(m,[s*3.671,.221,p],[R(.123,.24),.164,R(.126,.358)],frost,20,M,9,4);
   if(j%2){
    let a=vec(M,[s*3.711,.141,p]);
    mast(m,a,mad(a,up,-R(.25,.954)),R(.024,.054),[.656,.79,.942],22,11,.002)
   }
  }
  for(let dx of [2.866,3.117])box(m,[s*dx,1.621,4.734],[.166,3.472,.178],paint,6);
  box(m,[s*2.167,1.401,5.088],[2.51,.114,.168],cedar,6);
  for(let j=0;j<11;j++)box(m,[s*(.962+j*.233),1.027,5.088],[.081,.863,.091],cedar,6);
  box(m,[s*2.167,1.51,5.088],[2.53,.126,.19],frost,20)
 }
 box(m,[0,.527,4.611],[7.02,.268,1.731],body,6);
 for(let i=0;i<5;i++)box(m,[0,.546-i*.172,5.612+i*.321],[2.031,.165,.384],cedar,6);
 box(m,[0,3.415,4.571],[6.84,.163,1.381],body,6);
 box(m,[0,3.538,4.577],[6.92,.19,1.52],frost,20);
 box(m,[1.959,5.576,-1.965],[.811,4.163,.815],iron,11);
 box(m,[1.96,7.543,-1.965],[1.02,.152,1.012],frost,20);
 mast(m,[1.96,7.45,-1.966],[1.96,8.152,-1.966],.201,paint,8,24);
 homeDetails(m,S);
 return m.pack()
}
function winterLight(){
 let m=new MeshData(),green=[.077,.138,.115],shiny=[.537,.347,.154];
 lathe(m,zero,[[-.63,.196],[.134,.197],[.32,.11],[2.62,.062],[2.723,.201],[2.808,.179,shiny,7],[3.26,.252,[1.,.771,.479],35],[3.331,.293],[3.51,.08],[3.68,.007]],green,8,28);
 lathe(m,zero,[[.068,.263],[.114,.26],[.183,.222],[.204,.22,shiny,7],[.232,.132],[.62,.114],[.689,.129],[.718,.129,shiny,7],[.77,.114],[.846,.087]],green,8,22);
 for(let [y,d] of [[.838,.098],[2.44,.093],[2.62,.119],[2.744,.199],[2.812,.194],[3.253,.26],[3.299,.287]])hoop(m,[0,y,0],d,.016,shiny,7,22);
 for(let j=0;j<8;j++){
  let a=j*PI/4;
  mast(m,[.217*cos(a),.113,.217*sin(a)],[.217*cos(a),.166,.217*sin(a)],.023,shiny,7,6);
  ellipsoid(m,[.229*cos(a),3.353,.229*sin(a)],[.092,.063,.092],frost,20,I,10,5)
 }
 for(let j=0;j<6;j++){
  let a=j*PI/3;
  mast(m,[.173*cos(a),2.81,.173*sin(a)],[.244*cos(a),3.29,.244*sin(a)],.019,green,7,6)
 }
 ellipsoid(m,[0,3.438,0],[.286,.166,.288],frost,20,I,24,10);
 return m.pack()
}

function createAlps(w,r){
 if(r)spruceTexture(r);
 w.spec.lights=[];w.spec.chimneys=[];
 const {at,put,define,random:R}=w, cool=()=>mul([.945,.98,1.031],R(.899,1.061));
 define('lodgeA',chalet(0),164,'prop',9.8);
 define('lodgeB',chalet(1),163,'prop',9.8);
 define('lantern',winterLight(),99,'prop',3.85);
 for(let j=0;j<4;j++){
  const detail=new MeshData();
  const trunk=define('treeFir'+j,fir(j,detail),124,'prop',4.55);
  const needles=define('treeLace'+j,detail,19.7,'prop',4.55,false);
  needles.instances=trunk.instances;needles.closeLayer=true
 }
 for(let j=0;j<2;j++){
  define('treeBirch'+j,birch(j),108,'prop',4.381);
  define('berry'+j,berries(j),49,'prop',1.57)
 }
 const houses=[[443,9.24,1.014],[441,-16.9,.878],[28,-14.58,.816],[74,14.51,1.039],[123,-13.68,.89],[187,-11.98,1.089],[216,-12.81,.89],[232,-17.1,.928],[333,-13.438,.889],[356,13.93,.912]];
 for(let i=0;i<houses.length;i++){
  let [s,d,k]=houses[i];
  let p=at(s,d,-.21);
  if(d>0&&i===0)p[1]=rise(END)-.03;
  let a=roadAngle(s)-sign(d)*(i===0?.711:R(.944,1.332));
  put(i%2?'lodgeB':'lodgeA',p,a,k);
  w.spec.chimneys.push(vec(transform(p,a),mul([1.96,8.15,-1.966],k)));
  w.spec.lights.push([...add(p,[sin(a)*3.98,1.93,cos(a)*3.98]),1.713])
 }
 function lot(s,d){return houses.some(([t,x,k])=>sqnum(t-s)+sqnum(x-d)<sqnum(7.42*k))}
 let grove=[];
 for(let j=0;j<5;j++)for(let side of [-1,1])for(let s=-73+R(-1,1);s<513;s+=R(4.235,8.1)*(j>=3?1.263:1)){
  let d=side*(width(s)+R(1.57,5.96)+j*7.842);
  if(d>0&&s>236&&s<341&&d<48||lot(s,d))continue;
  if(abs(d)<11&&s>424&&s<452)continue;
  let b=R()<(s>88&&s<173?.57:.114),k=R(.56,1.32)*(.93+j*.127);
  if(grove.some(p=>sqnum(s-p[0])+sqnum(d-p[1])<sqnum((k+p[2])*1.59)))continue;
  grove.push([s,d,k]);put((b?'treeBirch':'treeFir')+floor(R(0,b?2:4)),at(s,d,-.27),R(0,TAU),[k,k*R(.981,1.34),k],cool())
 }
 for(let i=0;i<382;i++){
  let s=R(-25,472),d=(R()<.5?1:-1)*(width(s)+R(.34,11.1));
  if(lot(s,d)||d>8&&s>241&&s<346)continue;
  let k=R(.163,.582);
  put('treeFir'+i%4,at(s,d,-.21),R(0,TAU),k,cool())
 }
 for(let i=0;i<846;i++){
  let s=R(-56,472),d=(R()<.5?1:-1)*(width(s)+R(.081,6.79));
  if(lot(s,d)||d>8&&s>241&&s<346)continue;
  if(i%3)put('berry'+i%2,at(s,d,-.06),R(0,TAU),R(.49,1.59),cool());
  else{
   let k=R(.43,2.162);
   put('rock'+floor(R(0,6)),at(s,d,-.392*k),R(0,TAU),[k*1.23,k,k],cool())
  }
 }
 // Boundary fence follows the rise of each bank, including split rails.
 const logs=new MeshData();
 for(let [s0,last,side]of [[-13,44,1],[68,96,-1],[157,224,1],[248,322,1],[337,375,-1],[401,437,-1]]){
  let prev;
  for(let s=s0;s<last;s+=2.891){
   let p=at(s,(width(s)+.153)*side,-.17);
   let top=mad(p,up,1.206);
   box(logs,add(p,[0,.462,0]),[.143,1.46,.177],cedarBark,6);
   ellipsoid(logs,top,[.145,.088,.167],frost,20,I,16,7);
   for(let y0 of [.527,.963]){
    let a=mad(p,up,y0);
    mast(logs,mad(a,right,-.106),mad(a,right,.106),.031,iron,7,9);
    for(let k of [-1,1])ellipsoid(logs,mad(a,right,.106*k),[.01,.025,.025],ink,7,I,7,4)
   }
   if(prev)for(let a of [.527,.963]){
    let pa=mad(p,up,a),pb=mad(prev,up,a);
    beam(logs,pa,pb,.194,.131,cedarBark,6,right);
    beam(logs,mad(pa,up,.136),mad(pb,up,.136),.102,.159,frost,20,right);
    let axis=unit(sub(pb,pa)),crossRail=unit(cross(axis,up));
    logs.grid(23,8,(u,v)=>{
     const angle=(v-.5)*3.8,drift=noise(s*.27+u,a+v)*.037+.019*sin(u*15+s);
     let p=mad(mad(vlerp(pa,pb,u),crossRail,sin(angle)*(.102+drift)),up,.135+(.07+drift)*cos(angle));
     let n=unit(mad(mul(crossRail,sin(angle)),up,1.12*cos(angle)));
     logs.v(p,n,u,v,frost,20)
    })
   }
   prev=p
  }
 }
 define('splitRail',logs,540,'prop',505);put('splitRail',zero);
 for(let s=-20,i=0;s<465;s+=16,i++){
  let d=(i%2?1:-1)*(width(s)+.451);
  put('lantern',at(s,d,-.118),0,1);
  w.spec.lights.push([...at(s,d,2.76),1])
 }
 // Ice fills the basin below the trail, with protruding shoreline rocks.
 let lake=new MeshData();
 lake.grid(24,49,(u,t)=>lake.v([mix(3.,116.,u),-3.211,-mix(236.,347.,t)],up,u,t,[.357,.584,.737],24));
 define('iceLake',lake,526,'prop',495,false);put('iceLake',zero);
 for(let j=0;j<37;j++){
  let s=R(244,339),d=R(17,22),k=R(.482,2.64);
  put('rock'+j%6,[centre(s)+d,-3.624,-s],R(0,TAU),[k,k*.81,k*1.22],cool())
 }
 // Four overlapping granite ridges close the basin, down to the ice edge.
 // Crests use the same geometry for reflections as for the main pass.
 let range=new MeshData();
 for(let j=0;j<4;j++){
  const end=34+j*4;
  range.grid(63,206,(u,v)=>{
   let s=188+v*212,dl=(s-288)*.04;
   let y=4.45+2.62*sin(dl*3.1+j)+noise(dl*1.6,j+7.3)*6.75;
   let ridge=12.+j*4.7+y+10.6*abs(sin(s*.067+j*7.785))**5;
   let start=41.3+j*14.19+6.6*sin(dl*.83+3.*j)+4.98*noise(dl,j);
   let d=start+u*end;
   let peak=smooth(.01,.781,u)*(1.-smooth(.797,1.,u));
   let det=abs(noise(.206*d,.146*s))+.431*abs(noise(.413*d,.417*s));
   let erosion=.52*abs(noise(.672*d,.724*s))+.291*abs(noise(1.19*d,1.223*s));
   let height=-5.1+peak*(ridge+det*6.7-2.63+erosion)+det*2.13;
   range.v([d,height,-s],up,d*.1,s*.1,mul([.669,.719,.801],.719+.317*det),26);
  })
 }
 range.recalc();
 define('basin',range,403,'prop',494,false);put('basin',zero);
 // A wind-swept spruce line at the base of the opposite mountains.
 for(let i=0;i<71;i++){
  let s=R(222,361),d=47.7+7.1*sin(.0336*(s-288))+R(-1,7.8);
  put('treeFir'+(i%4),[d,-3.87,-s],R(0,TAU),R(.32,.81),cool())
 }
 frozenShoulder(w);
}

// Rime on last summer's stalks, scattered at the broken snow line.
function winterWeeds(id){
 const R=rnd(319214+id*531),m=new MeshData();
 for(let i=0;i<24;i++){
  const angle=i*2.4,reach=R(.037,.413),rise=R(.174,.526)*(id?.88:1.);
  let P=[R(-.243,.243),-.109,R(-.163,.163)],X=[cos(angle),0,sin(angle)],B=cross(X,up);
  let k=R(.18,.91),t=R(.016,.118),w=R(.009,.019);
  const at=v=>mad(mad(mad(P,X,v*v*reach),B,t*sin(PI*v)),up,rise*v-k*Math.pow(v,4)*.18);
  let tint=mul([.604,.414,.243],R(.711,1.27));
  if(i<6){
   tube(m,[at(0),at(.375),at(.676),at(1)],[.007,.006,.004,.0015],4,tint,5);
   for(let j=0;j<5;j++){
    let a=at(.637+j*.075),b=mad(mad(a,up,.051),B,(j%2?-1:1)*R(.019,.054));
    mast(m,a,b,.006,mul(tint,1.09),5,4,.0014);
    if(R()<.62)ellipsoid(m,b,[.018,.012,.014],frost,20,I,5,3)
   }
  }else{
   m.grid(1,5,(u,v)=>{
    let n=unit(mad(X,up,v*.718)),p=mad(at(v),B,(u-.5)*w*(1.-.86*v));
    m.v(p,n,u,v,vlerp(tint,frost,.71*v*v),1)
   })
  }
 }
 // Broken edges of kick-up, pressed into the surrounding terrain.
 for(let i=0;i<6;i++){
  let d=R(.04,.138);
  ellipsoid(m,[R(-.417,.481),-.032,R(-.329,.343)],[d*1.31,d*.71,d],mul(frost,R(.9,1.043)),20,I,9,5)
 }
 return m
}
function frozenShoulder(w){
 const R=rnd(6142013);
 for(let i=0;i<2;i++)w.define('rime'+i,winterWeeds(i),24.7,'prop',1.028,false).closeLayer=true;
 for(let j=0;j<353;j++){
  let s=R(-12,453),d=(width(s)+R(-.641,2.54))*(R()<.5?-1:1);
  if(abs(d)<3.74||s>427&&s<447&&d>0&&d<6.7)continue;
  let n=floor(R(1,4.2)),q=R(.601,1.14);
  for(let i=0;i<n;i++){
   let c=R(.712,1.316);
   w.put('rime'+j%2,w.at(s+R(-1,1),d+R(-.209,.221),-.023),R(0,TAU),[q,q*c,q],mul(white,R(.867,1.069)))
  }
 }
}

// A reusable branchlet atlas. Every needle is generated along a real twig,
// then filtered with its alpha and used for both the visible and depth passes.
function spruceTexture(r){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 let ctx=canvas.getContext('2d');ctx.scale(768,768);ctx.lineCap='round';
 const R=rnd(448);
 const stroke=(x,y,d,e,r,color)=>{
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(d,e);ctx.lineWidth=r;ctx.strokeStyle=color;ctx.stroke()
 };
 function frond(x,y,u,v,sc,sh){
  stroke(x,y,x+u,y+v,.009*sc,'#54442b');
  let h=hypot(u,v),ux=u/h,uy=v/h;
  let n=ceil(133*h);
  for(let j=0;j<n;j++)for(let side of [-1,1]){
   let a=j/n,l=R(.021,.064)*(1.-a*.4)*sc;
   let k=R(.42,1.1),p=x+u*a,q=y+v*a;
   let shade=clamp(floor(R(59,143)*sh),0,233);
   stroke(p,q,p+l*(ux*k-side*uy),q+l*(uy*k+side*ux),R(.00148,.00486),'rgb('+floor(shade*.706)+','+shade+','+floor(shade*.8)+')')
  }
 }
 frond(.48,.0,.047,.936,1.31,.81);
 for(let j=0;j<16;j++)for(let side of [1,-1]){
  let y=.039+.052*j+R(-.026,.021),x=.48+y*.057;
  let u=side*R(.257,.417)*pow(1.-y,.48),v=R(.128,.268)*(1.-y*.58);
  for(let k=0;k<3;k++)frond(x+u*(.19+k*.19),y+v*(.19+k*.19),u*R(.08,.27),v*R(.418,.818),.84,R(.68,1.094));
  frond(x,y,u,v,1.11,R(.73,1.078))
 }
 let g=r.g,t=r.T.needles=g.createTexture();
 g.bindTexture(g.TEXTURE_2D,t);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,canvas);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 g.generateMipmap(g.TEXTURE_2D)
}

// Load-bearing snow forms a rounded arc over each bough. The crest, sag
// and opposed lobes vary along its length, including partial melt at edges.
// The separate twigs have their own curved sprays and individual needles.
function snowyBough(m,detail,p,axis,lateral,root,span,width,t,shade,heavy,R){
 const roll=R(-.171,.171),seed=R(3.,241.),slope=R(-.17,.12),k0=R(.78,1.14);
 const rim=(v,side)=>{
  const r=.056+.85*pow(max(0,sin(v*PI)),.588);
  return max(.013,width*r*(.874+.104*sin(v*17.+seed)+.121*cos(29.*v+2.*side+seed)+.141*side*sin(12.1*v+seed)))
 };
 const station=v=>mad(p(mix(root,span,v)),lateral,.105*width*sin(4.*v+seed));
 const drift=(v,u)=>{
  const c=cos(u),d=sin(u),radius=rim(v,d),k=d*radius;
  let puff=radius*(.58+.12*sin(seed+.35*u+v*11.1))+.046;
  const under=c<0?-.026*c:.0;
  let pos=mad(station(v),lateral,k);
  pos[1]+=.041+(.713*c-.267)*puff*k0+roll*k+slope*v*width+under;
  pos[1]+=.014*sin(18.*v+seed+u*3.)+.017*cos(31.*v-2.4*u)*d;
  return pos
 };
 if(heavy){
  let col=mul(frost,R(.901,1.024));
  m.grid(8,8,(u,v)=>{
   let a=(u-.5)*4.83;
   let pt=drift(v,a),du=sub(drift(v,a+.16),drift(v,a-.16));
   let dv=sub(drift(min(1,v+.028),a),drift(max(0,v-.028),a));
   let n=unit(cross(du,dv));
   let ao=(.721+.279*smooth(-.84,.976,n[1]))*(.813+.179*smooth(0,.46,v));
   m.v(pt,n,u,v,mul(col,ao),20)
  })
 }else{
  m.grid(4,4,(u,v)=>{
   let a=(u-.5)*2.43;
   m.v(drift(v,a),unit(mad(up,lateral,a*.68)),u,v,mul(shade,.819+.282*v),21)
  })
 }
 // Coherent, tapered, shadowed snow lobes on the leading edge. The wind
 // strips occasional gaps and leaves the branchlets exposed between them.
 const count=t>.87?2:t>.52?3:5;
 for(let i=0;i<count;i++){
  let side=i%2?1:-1,v=(i+.64)/count,H=R(.67,1.08);
  let a=drift(v,.671*side),b=drift(v,.961*side);
  const span0=rim(v,side),w=max(.05,span0*R(.198,.389));
  const sprig=unit(mad(mul(lateral,side),axis,R(.156,1.34)));
  let start=mad(b,up,-.024),end=mad(mad(start,sprig,H*span0*.834),up,-(.135+span0*.91)*H);
  if(heavy&&R()<.774){
   let atop=mad(a,up,w*.16);
   let M=basis(sprig,up,cross(sprig,up),zero);
   let u=R(.876,1.054);
   detail.grid(8,5,(x,y)=>{
    let k=(y-.5)*PI,rad=cos(k),l=cos(TAU*x)*rad,z=sin(TAU*x)*rad,h=sin(k);
    let dir=vec(M,[l*1.27,h*.617,z*u],0);
    dir[1]-=l*.451;
    let pos=mad(atop,dir,w);
    let n=unit(vec(M,[l*.69+h*.557,h*1.38,z/u],0));
    detail.v(pos,n,x,y,mul(frost,.79+.159*h+.033*l),20)
   },true)
  }
  // Small fir shoots radiate out of the load. The silhouettes include real
  // needles in addition to the alpha-tested sprays.
  if(i%2===0){
   let mid=vlerp(start,end,.51);mid[1]+=.043;
   tube(detail,[start,mid,end],[.016,.008,.002],5,cedarBark,6);
   let tangent=unit(sub(end,start)),crosswise=unit(cross(tangent,up));
   for(let q=0;q<13;q++){
    const ratio=(q+.43)/13,u=R(.047,.132)*(1.-.336*ratio),side=q%2?1:-1;
    let a0=mad(vlerp(start,end,ratio),up,.041*sin(PI*ratio));
    let d=unit(mad(mad(tangent,crosswise,side*R(.483,1.78)),up,R(-.21,.71)));
    let tint=mul(shade,R(.88,1.71));
    let j=detail.v(mad(a0,tangent,-.018),d,0,0,tint,32);
    detail.v(mad(a0,tangent,.023),d,1,0,shade,32);
    detail.v(mad(a0,d,u),unit(mad(d,up,.476)),.49,1,mul(tint,1.26),32);
    detail.i.push(j,j+1,j+2)
   }
  }
  let spread=unit(cross(sprig,up));
  for(let k of [-1,1]){
   let base=vlerp(start,end,.27),tip=mad(mad(end,axis,R(.02,.19)),spread,k*.146);
   let w=R(.113,.237)*(.74+.39*width);
   detail.grid(2,3,(x,y)=>{
    let X=2.*x-1,pos=mad(vlerp(base,tip,y),spread,w*X);
    pos[1]+=.088*sin(y*PI)-.072*X*X;
    detail.v(pos,unit(mad(mad(sprig,spread,X*.55),up,.447)),x,y,mul(shade,.817+.551*y),21)
   })
  }
 }
}
