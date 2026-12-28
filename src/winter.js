// Layered radial boughs, hanging sub-branches and shaped snow caps.
// Bark, needles, covered upper surfaces and the white birch bark are distinct
// materials. No flat whole-tree sprites are used on the driving route.
const frost=[.84,.889,.97],evergreen=[.094,.227,.162],cedarBark=[.372,.262,.158];
function fir(id){
 const m=new MeshData(),R=rnd(71963+id*153),H=R(10.5,14.91),heavy=id%3!==0;
 const lean=R(-.65,.55),trunk=[],rad=[];
 for(let i=0;i<16;i++){
  let k=i/15;trunk.push([lean*k*k,H*k-.38,.09*sin(k*7)]);
  rad.push(.27*(1-k)+.019+.13*exp(-i*1.9))
 }
 tube(m,trunk,rad,11,cedarBark,6,1,.81,1.8);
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
   let shade=mul(evergreen,R(.56,1.369));
   if(j<5&&b%2===0){
    tube(m,[point(.05),point(.43),point(.821)],[.061,.043,.014],5,cedarBark,6);
   }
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
   for(let k=0;k<=6;k++){
    let v=k/6,p=point(mix(inner,reachB,v));
    let w=(.123+.944*pow(max(0,sin(PI*v)),.526))*w0*R(.823,1.133);
    let high=(.018+.62*w)*R(.88,1.14),thick=.134+w*.19;
    let fold=R(-.093,.093);
    for(let l=0;l<=4;l++){
     let u=l*.5-1,e=1.-u*u,offset=(abs(u)>.911?R(.812,1.029):1.);
     let rim=cap?pow(abs(u),3.)*thick*.86:0;
     let pt=mad(mad(p,B,u*w*offset),up,high*e-.175*w+fold*u+.044-rim);
     let n=unit(mad(mad(mul(up,.3+e),B,u),D,.21+.34*v-.238*t));
     let col=cap?mul(frost,R(.945,1.047)):mul(shade,R(.931,1.19));
     let ix=m.v(pt,n,u*.49+.5,v,col,cap?20:21);
     if(l&&k)m.quad(ix-6,ix-5,ix,ix-1)
    }
   }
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
    if(k%2===0)mast(m,vlerp(pos,end,.23),mad(end,s,-.33),.009,ink,6,3,.002)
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

// Board-by-board A-frame lodge with a split gable, inset lantern windows,
// balcony rails, fascia, stone chimney and cap snow.
function chalet(id){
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
  bar([0,0,.114],[width,height,.103],glass,9);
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
  box(m,[0,.266,0],[7.462,.356,9.77],frost,20,M);
  for(let j=0;j<48;j++){
   let p=R(-4.745,4.745);
   ellipsoid(m,[s*3.671,.221,p],[R(.123,.24),.164,R(.126,.358)],frost,20,M,9,4);
   if(j%2){
    let a=vec(M,[s*3.711,.141,p]);
    mast(m,a,mad(a,up,-R(.25,.954)),R(.024,.054),[.656,.79,.942],22,6,.004)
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
 mast(m,[1.96,7.45,-1.966],[1.96,8.152,-1.966],.201,paint,8);
 return m.pack()
}
function winterLight(){
 let m=new MeshData(),green=[.077,.138,.115],shiny=[.537,.347,.154];
 lathe(m,zero,[[-.63,.196],[.134,.197],[.32,.11],[2.62,.062],[2.723,.201],[2.808,.179,shiny,7],[3.26,.252,[1.,.771,.479],9],[3.331,.293],[3.51,.08],[3.68,.007]],green,8,11);
 for(let j=0;j<6;j++){
  let a=j*PI/3;
  mast(m,[.173*cos(a),2.81,.173*sin(a)],[.244*cos(a),3.29,.244*sin(a)],.019,green,7,6)
 }
 ellipsoid(m,[0,3.438,0],[.286,.166,.288],frost,20,I,15,6);
 return m.pack()
}

function createAlps(w,r){
 spruceTexture(r);w.spec.lights=[];w.spec.chimneys=[];
 const {at,put,define,random:R}=w, cool=()=>mul([.945,.98,1.031],R(.899,1.061));
 define('lodgeA',chalet(0),164,'prop',9.8);
 define('lodgeB',chalet(1),163,'prop',9.8);
 define('lantern',winterLight(),99,'prop',3.85);
 for(let j=0;j<4;j++)define('treeFir'+j,fir(j),124,'prop',4.55);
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
   ellipsoid(logs,top,[.141,.096,.156],frost,20,I,8,4);
   if(prev)for(let a of [.527,.963]){
    let pa=mad(p,up,a),pb=mad(prev,up,a);
    beam(logs,pa,pb,.194,.131,cedarBark,6,right);
    beam(logs,mad(pa,up,.136),mad(pb,up,.136),.106,.189,frost,20,right)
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
  range.grid(35,117,(u,v)=>{
   let s=188+v*212,dl=(s-288)*.04;
   let y=4.45+2.62*sin(dl*3.1+j)+noise(dl*1.6,j+7.3)*6.75;
   let ridge=12.+j*4.7+y+10.6*abs(sin(s*.067+j*7.785))**5;
   let start=41.3+j*14.19+6.6*sin(dl*.83+3.*j)+4.98*noise(dl,j);
   let d=start+u*end;
   let peak=smooth(.01,.781,u)*(1.-smooth(.797,1.,u));
   let det=abs(noise(.206*d,.146*s))+.431*abs(noise(.413*d,.417*s));
   let height=-5.1+peak*(ridge+det*6.7-2.63)+det*2.13;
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
  stroke(x,y,x+u,y+v,.012*sc,'#54442b');
  let h=hypot(u,v),ux=u/h,uy=v/h;
  let n=ceil(133*h);
  for(let j=0;j<n;j++)for(let side of [-1,1]){
   let a=j/n,l=R(.021,.064)*(1.-a*.4)*sc;
   let k=R(.42,1.1),p=x+u*a,q=y+v*a;
   let shade=clamp(floor(R(59,143)*sh),0,233);
   stroke(p,q,p+l*(ux*k-side*uy),q+l*(uy*k+side*ux),R(.0023,.0079),'rgb('+floor(shade*.706)+','+shade+','+floor(shade*.8)+')')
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
