
class Grove{
 constructor(bank){
  this.items={};this.land=[];this.water=null;this.fogSprites=[];this.points=[];this.sunflowers=[];
  const define=(name,mesh,kind='prop',radius=2,dist=39,shadow=true,surface='',cast=0)=>{
   this.items[name]={name,mesh,kind,radius,dist,shadow,surface,instances:[],cast}
  };
  for(let [name,g] of Object.entries(bank)){
   let a=g.atlas,leaf=['fern','shrub','moss'].includes(a);
   define(name,g,leaf?'scan':'stone',{fern:.65,moss:.048,rock:2.25,root:1.04,shrub:1.7,stump:1}[a],
          name.startsWith('scree')?30:({fern:57,rock:54,moss:19,shrub:43,root:33,stump:49}[a]),a!=='moss',a)
  }
  for(let i=0;i<4;i++){
   const detail=new MeshData();
   define('tree'+i,treeProto(i,detail),'bark',3.8,115,true,i%2?'bark2':'bark');
   define('treeLichen'+i,detail.pack(),'prop',3.8,25.4,false,i%2?'bark2':'bark');
   this.items['treeLichen'+i].closeLayer=true;
   define('crown'+i,canopy(i,i>1),'crown',1.87,88,true,'leaf');
   define('cap'+i,parasol(i),'prop',1.62,38);
   define('flower'+i,blossom(i),'prop',1.37,32);
   define('pebble'+i,smallStone(i),'stone',1.6,32,true,'rock');
   define('dry'+i,litterLeaf(i),'prop',1.3,24,false)
  }
  for(let i=0;i<2;i++){
   define('herb'+i,broadLeaf(i),'prop',1.39,36);
   define('tuft'+i,grassClump(i),'prop',.79,24,true)
  }
  define('twig',twigs(),'prop',1.35,23,true);
  define('bridge',viaduct(),'prop',16,105,true);
  define('house',station(),'prop',10,125,true);
  define('inbox',mailBox(),'prop',2.4,69);
  define('post',footpost(),'prop',2.9,55);
  let trunk=new MeshData();
  tube(trunk,[[0,0,-.52],[.009,0,-.07],[.022,0,.21],[0,0,.52]],[.139,.135,.124,.115],20,white,0,1,.9,.88);
  define('fallen',trunk.recalc().pack(),'bark',.83,49,true,'bark');
  let log=new MeshData();ellipsoid(log,[0,0,0],[.13,.13,.011],[.666,.436,.221],6,I,20,8);
  define('heartwood',log.pack(),'prop',.17,37);
  let m=new MeshData();m.grid(90,24,(u,v)=>m.v([mix(-97,97,u),STREAM,-mix(BR-18,BR+18,v)],up,u,v));
  this.water=m.pack();
  define('letter',messagePaper(),'prop',2.5,55,true);
  for(let id=0;id<3;id++)define('wings'+id,butterfly(id),'prop',.456,27,false);
  this.place(define)
 }
 place(define){
  let R=rnd(11192026),pick=n=>floor(R(0,n));
  const put=(name,p,a=0,s=1,c=white,attr=0)=>{
   let spec=this.items[name],S=typeof s==='number'?[s,s,s]:s;
   spec.instances.push([...p,a,...S,R(0,100),...c,attr]);
  };
  const loc=(s,d,y=0)=>[centre(s)+d,ground(s,d)+y,-s];
  let tint=(v=1)=>mul([R(.91,1.115),R(.962,1.11),R(.82,1.096)],v);
  const reserved=(s,d,r)=>s<-3&&abs(d)<6.3+r||s<9&&s>-15&&abs(d)<5.25+r||s>414&&s<452&&d>-4.75-r&&d<15+r||abs(s-BR)<SPAN+2&&abs(d)<5+r;
  put('bridge',zero);
  put('house',[centre(END)+7.1,.468,-END-8.3],-.564,1.08);
  put('inbox',[centre(END)+3.63,.42,-END-1.9],-.72,1.15);
  for(let i of [18,87,148,181,222,298,363,411]){
   let side=(i===18||i===222||i===363)?1:-1;
   let p=loc(i,(width(i)+.11)*side,-.117);
   put('post',p,roadAngle(i)-side*.33,1,[.98,1,.97]);this.points.push(p)
  }
  const trunks=[];
  function tree(s,d,scale,v){
   let p=loc(s,d,-.31);
   trunks.push([s,p[0],scale]);
   put('tree'+v,p,R(0,TAU),[scale,scale*R(.95,1.29),scale],tint(R(.74,1.08)),1);
   for(let j=0;j<(abs(d)>29?2:3);j++){
    let t=j*2.46+R(-.4,.4),r=R(.92,3.6),y=(j===0?R(8.2,11.2):R(12,19))*max(.85,scale*.89),l=R(2.9,5.33);
    let a=add(p,[cos(t)*r,y,sin(t)*r]);
    put('crown'+pick(4),a,R(0,TAU),[l,l*.85,l],tint(R(.69,1.116)))
   }
  }
  for(let i of [[17,7.84,1.4],[10,-6.87,1.45],[-7,-8.75,1.61],[-8,9,1.74],[32,6.68,.98],[52,-7,1.5],[63,7.5,1.65],[98,-8.25,1.85],[138,8.2,1.71],[150,-7.9,1.85],[186,9.2,1.45],[221,-9.6,1.73],[247,8.71,1.76],[311,-7.5,1.6],[356,7.38,1.54],[389,-8.51,1.73],[424,-8.53,2.01],[447,15,1.7]])tree(...i,pick(4));
  for(let lane=0;lane<7;lane++)for(let side of [-1,1]){
   for(let s=-85+R(0,4);s<523;s+=R(5.1,11.8)*(lane>3?1.38:1)){
    let scale=R(.67,1.79)*(lane>=3?1.32:1),d=side*(width(s)+scale*2.25+R(.23,5.47)+lane*6.46);
    if(abs(s-BR)<12||abs(s)<16&&abs(d)<9.36||reserved(s,d,scale*1.85)||(abs(s-282)<27&&side===1&&lane<=2))continue;
    if(lane===0&&abs(roadAngle(s))>.44)d+=side*1.28;
    if(trunks.some(([ss,x,s0])=>abs(ss-s)<4&&hypot(centre(s)+d-x,s-ss)<1.45*(scale+s0)))continue;
    tree(s,d,scale,pick(4))
   }
  }
  // Layered forest floor, with clearances at the bridge, porch and camera reveal.
  for(let i=0;i<6200;i++){
   let s=R(-33,481),side=R()<.5?-1:1,w=width(s),v=R(),d=side*(w-.04+v*v*20.6),size=R(.27,1.51)*(.73+v);
   if(abs(s)<13&&abs(d)<7&&size>1.33||reserved(s,d,.31)&&s>410||abs(s-BR)<SPAN+1&&abs(d)<5.15)continue;
   if(i<850&&v>.31){
    put('rock'+pick(6),loc(s,d,-.17*size),R(0,TAU),[size*1.52,size*R(.85,1.95),size*1.41],tint(R(.66,1.16)));
   }else if(i<1790){
    let r=R(.142,.56);
    put('scree'+pick(6),loc(s,d,-.016),R(0,TAU),[r,r*R(.58,1.51),r],tint(R(.64,1.18)));
   }else if(v<.72){
    if(i%7===0&&abs(d)>w+.74)put('shrub'+pick(4),loc(s,d,-.25),R(0,TAU),R(.67,2.44),tint(R(.75,1.063)));
    else if(i%2){
     let big=v>.32&&v<.58,sc=big?R(3.85,7.9):R(1.05,3.92);
     if(abs(s-BR)<15)sc*=.68;
     put('fern'+(big?pick(2):pick(4)),loc(s,d,-.11),R(0,TAU),[sc,sc*R(.98,1.36),sc],tint(R(.77,1.216)));
    }else put('herb'+pick(2),loc(s,d,-.044),R(0,TAU),R(.58,1.48)*size,tint(R(.86,1.22)))
   }
  }
  for(let i=0;i<134;i++){
   let s=R(-18,464),side=R()<.5?-1:1,d=side*(width(s)+R(1.73,6.84)),size=R(.99,3.95);
   if(reserved(s,d,size*.54)||abs(s-BR)<11)continue;
   if(i%3===0)put('stump0',loc(s,d,-.092),R(0,TAU),size,tint());
   else if(i%3===1)put('root0',loc(s,d,-.042),R(0,TAU),[size,1.84*size,size],tint());
   else{
    let a=R(-.75,.75),p=loc(s,d,.152),L=R(3.8,7.6),w=R(1.81,3.77);
    put('fallen',p,a,[w,w,L],tint());put('heartwood',mad(p,[sin(a),0,cos(a)],.52*L),a,[w,w,1.5])
   }
  }
  // Daisies, rose sorrel, violets, mushroom colonies.
  for(let i=0;i<474;i++){
   let s=R(-22,464),side=R()<.5?-1:1,d=side*(width(s)+R(-.41,3.32)),kind=pick(4),mush=i<108;
   if(s>419&&s<442&&d>1)d=R(4.22,6);
   if(abs(s-BR)<13.4)continue;
   let rich=abs(s-281)<27||s<22;
   for(let j=0;j<(mush?3:rich?12:6);j++){
    let x=d+R(-.45,.45),p=s+R(-1.24,1.24),size=R(.35,1.38)*(mush?1.13:1);
    if(abs(x)<width(p)-.64)continue;
    if(!mush&&R()<.132)kind=pick(4);
    let angle=R(0,TAU),t=tint(R(.961,1.18));
    let scale2=mush?(p>81&&p<165?.57:p>320&&p<400?.72:1):p>90&&p<150?.52:1;
    if(mush&&abs(p)<8&&x<0)scale2=.52;
    put((mush?'cap':'flower')+kind,loc(p,x,-.087),angle,size*scale2,t)
   }
  }
  // Pebbles, twigs, leaf litter, low moss and tussocks catch light right to the wheel tracks.
  for(let i=0;i<39100;i++){
   let s=R(-24,470),side=R()<.5?-1:1,w=width(s);
   if(abs(s-BR)<13.32)continue;
   if(i<19600){
    let d=side*(w+R(-.96,3.32));
    if(s>417&&s<444&&d>0&&R()<.68)continue;
    if(i<11500)put('tuft'+pick(2),loc(s,d,-.016),R(0,TAU),R(.53,1.44),tint(R(.71,1.12)));
    else put('moss'+pick(7),loc(s,d,-.043),R(0,TAU),R(8.5,25.9),tint(R(.66,1.07)));
   }else{
    let d=side*R(0,w+.31);
    let r=R(.022,.16)*(abs(d)<2.1?.61:1.29),p=loc(s,d,.008);
    if(i<33700)put('pebble'+pick(4),p,R(0,TAU),[r,r*R(.49,.97),r*R(.85,1.52)],tint(R(.63,1.47)));
    else if(i<37360)put('dry'+pick(4),p,R(0,TAU),R(.15,.415),tint(R(.58,1.11)));
    else put('twig',p,R(0,TAU),R(.24,.79),tint(R(.64,1.02)))
   }
  }
  for(let i=0;i<74;i++){
   let s=BR+R(-7,7),d=R(-42,42),w=R(.21,1.44);if(abs(d)<4)continue;
   put('rock'+pick(6),[centre(s)+d,STREAM-R(.03,.29),-s],R(0,TAU),[w,w*.93,w],tint(.89))
  }
  mileposts(put,define);
  put('letter',[17,2,-432]);
  for(let i=0;i<74;i++){
   let s=i===0?3.4:i<26?R(240,307):R(-4,416);
   let p=loc(s,(i%2?1:-1)*R(2.36,5.81),R(1.23,2.07));
   put('wings'+i%3,p,R(0,6.284),R(.75,1.4),white,1)
  }
  define('drift',litterLeaf(2),'prop',5.7,28,false);
  for(let i=0;i<138;i++){
   let s=R(-16,420),d=R(-8,6);
   if(abs(s-BR)<SPAN||s>411)continue;
   put('drift',loc(s,d,-.021),R(0,TAU),R(.128,.315),[1.14,R(.94,1.68),.83],2)
  }
  for(let i=0;i<4;i++)this.items['treeLichen'+i].instances=this.items['tree'+i].instances.map(x=>[...x.slice(0,11),7]);
  for(let o of Object.values(this.items)){
   if(o.kind==='scan'||o.name.startsWith('herb')){
    o.instances=o.instances.filter(a=>abs(-a[2]-BR)>16||a[1]>STREAM-.264)
   }
   o.instances.sort((a,b)=>b[2]-a[2])
  }
 }
}

// Splayed timber deck. The rounded leading arrises, individual splits
// between boards and the end grain are geometry, including at water level.
function deckTimber(m,M,w,c){
 const section=[[-.196,-.103],[-.196,.083],[-.193,.094],[-.183,.106],[-.166,.111],[.166,.111],[.183,.106],[.193,.094],[.196,.083],[.196,-.103],[.188,-.111],[-.188,-.111],[-.196,-.103]];
 const R=rnd(floor(-M[14]*72));
 m.grid(18,section.length-1,(u,v,j,i)=>{
  let [z,y]=section[i],p=section[i?i-1:11],q=section[(i+1)%12];
  let n=unit([0,q[0]-p[0],p[1]-q[1]]),x=(u-.5)*w;
  let h=y+.0018*sin(u*12.46+M[14])+.0011*sin(35.2*u+M[12]);
  let col=mul(c,i>0&&i<8?R(.928,1.052):.702);
  m.v(vec(M,[x,h,z]),vec(M,n,0),.263*x+M[14]*.124,(z+y)*.347+M[12]*.15,col,46)
 });
 for(let side of [-1,1]){
  const X=w*.5*side;
  for(let i=1;i<section.length;i++){
   const n=vec(M,[side,0,0],0);
   let q=m.v(vec(M,[X,0,0]),n,.5,.5,c,47);
   for(let j of [i-1,i]){
    const [z,y]=section[j];
    m.v(vec(M,[X,y,z]),n,z*2.4+.5,y*3.+.5,c,47)
   }
   m.i.push(q,q+1,q+2)
  }
 }
}
function ivy(m,points,scale=1,seed=137){
 const R=rnd(seed);
 tube(m,points,points.map((p,i)=>scale*mix(.012,.004,i/points.length)),5,[.296,.264,.073],5);
 for(let i=1;i<points.length;i++)for(let side of [-1,1]){
  let p=points[i],q=add(p,[R(-.063,.063)*scale,-.072*scale,side*.088*scale]);
  let a=R(-1.75,1.68),M=transform(q,a,R(.14,1.282),R(-.643,.543));
  let length=scale*R(.097,.208),color=mul([.284,.461,.127],R(.636,1.144));
  mast(m,p,q,.0045,[.317,.286,.109],5,4);
  m.grid(4,5,(u,v)=>{
   let k=2.*u-1.,r=max(.00001,sin(pow(v,.731)*PI));
   let x=k*length*.431*pow(r,.688)*(1.+.17*sin(v*15.));
   let y=length*(.187*abs(k)*r-v*v*.37);
   let z=length*(v-.172*r*k*k);
   m.v(vec(M,[x,y,z]),vec(M,unit([-.444*k,1,.476*v]),0),u,v,mul(color,.59+.423*v),12)
  })
 }
}
function bridgeWear(m,deck){
 const R=rnd(422734),iron=[.153,.133,.117],bronze=[.494,.311,.117];
 for(let side of [-1,1])for(let i=0;i<=10;i++){
  const s=BR-SPAN+i*2.56,p=deck(s,side*3.05);
  for(let h of [.379,1.039,1.217]){
   let centre=add(p,[0,h,0]);
   mast(m,mad(centre,right,-.167),mad(centre,right,.167),.027,bronze,7,10);
   for(let x of [-1,1]){
    let a=mad(centre,right,.155*x);
    ellipsoid(m,a,[.017,.034,.034],iron,8,I,10,6);
    ellipsoid(m,mad(a,right,.013*x),[.009,.016,.016],bronze,7,I,8,4)
   }
  }
  if(i%5===0){
   for(let y=0;y<10;y++){
    let col=mul([.391,.397,.343],R(.86,1.173));
    box(m,add(p,[0,-.097-.31*y,0]),[R(.656,.751),.294,R(.684,.732)],col,11)
   }
   for(let k of [-1,1]){
    beam(m,mad(p,up,-1.417),add(p,[0,-.347,k*1.268]),.164,.221,iron,6,right)
   }
  }
  if(i<10){
   let a=deck(s,side*3.05,1.158),b=deck(s+2.56,side*3.05,1.158);
   mast(m,a,b,.067,[.468,.269,.134],46,14);
   for(let j=0;j<6;j++){
    let p=deck(s+R(.091,2.461),side*R(2.163,2.948),.024);
    let angle=R(0,TAU),M=transform(p,angle),l=R(.059,.17);
    let col=mul(j%3?[.611,.308,.073]:[.354,.423,.126],R(.679,1.242));
    m.grid(4,6,(u,t)=>{
     let x=(u-.5)*l*.642*sin(t*PI);
     m.v(vec(M,[x,.032*sin(t*PI)+.016*abs(u-.5),l*(t-.5)]),up,u,t,col,12)
    })
   }
   if(i%3===0||R()<.264){
    const off=R(.147,2.379);
    let pts=[];
    for(let j=0;j<13;j++)pts.push(deck(s+off+.093*sin(j*.846),side*(3.116+.132*cos(j*.587)),1.209-.137*j));
    ivy(m,pts,R(.671,.963),i*42+side*6)
   }
  }
 }
}
function lanternCap(m,p,s){
 const metal=[.167,.186,.154],brass=[.627,.387,.116];
 const t=(x,y,z)=>add(p,[s*x,s*y,s*z]);
 for(let y of [.092,.175,.453,.52])box(m,t(0,y,0),[.339*s,.017*s,.334*s],y<.113?metal:brass,7);
 for(let i of [-1,1])for(let j of [-1,1]){
  mast(m,t(i*.208,.554,j*.208),t(i*.036,.716,j*.036),s*.017,brass,7,8);
  mast(m,t(i*.145,.087,j*.146),t(i*.145,.547,j*.146),s*.02,metal,8,9);
  let a=t(i*.146,.173,j*.151),b=t(0,.316,j*.151),d=t(i*.146,.452,j*.151);
  tube(m,[a,b,d],[.009*s,.009*s,.009*s],5,metal,7);
  a=t(j*.151,.173,i*.146);b=t(j*.151,.316,0);d=t(j*.151,.452,i*.146);
  tube(m,[a,b,d],[.009*s,.009*s,.009*s],5,metal,7)
 }
 mast(m,t(0,.699,0),t(0,.805,0),s*.044,brass,7,12,.022*s);
 ellipsoid(m,t(0,.829,0),[.039*s,.059*s,.039*s],metal,7,I,12,8)
}

// Hand-built crossing with individual planks, pins, braces, posts and lamp boxes.
function viaduct(){
 const m=new MeshData(),R=rnd(891),sp=SPAN,wood=[.83,.692,.506],wood2=[.675,.487,.317],dark=[.17,.163,.138];
 const deck=(s,x,y=0)=>[centre(s)+x,spanY(s)+y,-s];
 for(let i=0;i<64;i++){
  let s=BR-sp+.2+i*.4,dy=R(-.009,.009),warm=R(.84,1.16);
  let M=transform(deck(s,0,-.111+dy),R(-.004,.004),atan((spanY(s+.1)-spanY(s-.1))*5));
  deckTimber(m,M,R(6.72,6.92),mul(wood,warm));
  for(let side of [-1,1])for(let offset of [-.088,.088])
   ellipsoid(m,[side*2.81,.111,offset],[.039,.013,.039],dark,8,M,11,5)
 }
 for(let side of [-1,1]){
  for(let i=0;i<=10;i++){
   let s=BR-sp+2.56*i,x=side*3.05;
   let p=deck(s,x),post=add(p,[0,.304,0]);
   box(m,post,[.244,1.89,.269],wood2,6);
   for(let h of [.38,1.035,1.218])box(m,add(p,[0,h,0]),[.259,.042,.284],dark,8);
   box(m,add(p,[0,1.274,0]),[.295,.058,.327],[.25,.188,.125],7);
   if(i%5===0){
    beacon(m,add(p,[0,1.31,0]),.95);
    box(m,add(p,[0,-1.65,0]),[.619,3.76,.678],[.618,.562,.447],11)
   }
   if(i<10){
    let t=s+2.56;
    for(let h of [.41,1.06,-.36])beam(m,deck(s,x,h),deck(t,x,h),h<0?.34:.144,h<0?.42:.158,h<0?wood2:wood,6,right);
    for(let j of [-1,1])beam(m,deck(s,x,.725+.28*j),deck(t,x,.725-.28*j),.083,.083,wood2,6,right)
   }
  }
 }
 bridgeWear(m,deck);
 return m.pack()
}
function beacon(m,p,s=1){
 let frame=[.169,.177,.146];
 const at=(y,w,h,l,c,k)=>box(m,add(p,[0,y*s,0]),[w*s,h*s,l*s],c,k);
 at(.045,.42,.09,.42,frame,8);at(.294,.29,.46,.29,[1,.657,.272],48);
 lanternCap(m,p,s);
 for(let i of [-1,1])for(let j of [-1,1])box(m,add(p,[.147*i*s,.29*s,.147*j*s]),[.036*s,.46*s,.036*s],frame,8);
 at(.55,.47,.083,.47,frame,8);at(.633,.32,.09,.32,frame,8);at(.706,.188,.077,.188,frame,8)
}
function relief(m,p,w,h,d,ink){
 for(let j of [-1,1]){
  box(m,add(p,[0,h*.5*j,0]),[w,d,d],ink,7);
  box(m,add(p,[w*.5*j,0,0]),[d,h,d],ink,7);
  beam(m,add(p,[w*.5*j,h*.49,0]),add(p,[0,-h*.094,0]),d,d,ink,7)
 }
}
function footpost(){
 const m=new MeshData();
 box(m,[0,.972,0],[.154,2.38,.164],[.84,.65,.42],6);
 box(m,[0,1.52,0],[1.48,.487,.081],[.468,.317,.209],6);
 let ink=[.986,.845,.59];
 for(let j of [-1,1])beam(m,[.42,1.52+.155*j,.052],[.62,1.52,.052],.049,.043,ink,0);
 beam(m,[.216,1.52,.052],[.6,1.52,.052],.049,.045,ink,0);
 relief(m,[-.236,1.52,.055],.506,.288,.035,ink);
 beacon(m,[0,2.14,0],.75);return m.pack()
}
// Hand-cut roof boards, crown flashing, drip rail and weathered fascias.
// A separate random stream keeps the original cabin's position and framing.
function shingleCourse(m,M,side,seed,roof){
 const R=rnd(seed);
 for(let i=0;i<19;i++){
  let x=side*(3.-i*.331);
  for(let j=0;j<25;j++){
   let z=(j-12)*.313+(i%2?-.049:.026),t=R(1.14,1.641);
   let p=[x,.153+R(-.005,.006),z];
   let tile=mul(roof,t),l=R(.362,.387);
   let q=mm(M,transform(p,R(-.009,.009),R(-.008,.008),-side*.059));
   box(m,zero,[l,.057,.308],tile,49,q,.931);
   box(m,[side*l*.493,.01,0],[.022,.023,.307],mul(tile,.68),49,q)
  }
 }
 for(let j=0;j<17;j++){
  let p=vec(M,[side*3.08,-.262,(j-8)*.455]);
  box(m,[side*2.964,-.224,(j-8)*.455],[.597,.342,.117],[.522,.324,.154],6,M);
  mast(m,p,mad(p,up,-.06),.028,iron,7,8)
 }
}
function porchDetails(m,shade,logs,sash,blue,rose){
 const R=rnd(62189),stain=[.359,.217,.111],gold=[.667,.401,.119],black=[.157,.128,.109];
 // Timber shingles and rain gutter on the porch.
 for(let j=0;j<26;j++)for(let k=0;k<10;k++){
  let x=(j-12.5)*.361,z=(k-4.5)*.355;
  let q=mm(shade,transform([x,.176+R(-.006,.006),z],.0,.042));
  box(m,zero,[.354,.062,.371],mul(blue,R(1.12,1.93)),49,q)
 }
 for(let s of [-1,1]){
  let x=4.463*s;
  let path=[[x,3.563,6.184],[x,3.417,6.161],[x,3.168,5.944],[x,3.039,5.61],[x,1.087,5.61],[x,.781,5.61],[x,.64,5.732],[x,.639,6.033]];
  tube(m,path,path.map(()=>.074),14,black,7);
  for(let y of [3.211,2.4,1.29,.833]){
   hoop(m,[x,y,y>3?5.952:5.61],.079,.011,gold,7,17)
  }
  let post=s*1.789;
  for(let y of [.81,1.917,3.153])box(m,[post,y,5.16],[.222,.079,.22],black,8);
  for(let z of [3.51,5.176]){
   beam(m,[s*4.02,3.06,z],[s*4.417,3.599,z],.126,.107,stain,6)
  }
  // Small terracotta planter with several stems and a few white blooms.
  let p=[s*1.446,.711,4.886];
  lathe(m,p,[[0,.175],[.301,.222],[.314,.259],[.367,.266],[.392,.213],[.369,.176,stain,6],[.366,.003,black,5]],mul(rose,1.013),0,25);
  for(let j=0;j<17;j++){
   let a=j*2.4,d=[cos(a),0,sin(a)],edge=cross(d,up),h=R(.207,.517);
   let root=mad(p,up,.357),tip=mad(mad(root,d,R(.083,.315)),up,h);
   mast(m,root,tip,.009,[.23,.37,.143],42,5,.004);
   for(let k of [-1,1]){
    let q=vlerp(root,tip,k===1?.551:.743),X=unit(mad(d,edge,k*.734)),B=cross(X,up);
    m.grid(4,6,(u,t)=>{
     let l=(u-.5)*.083*sin(t*PI),p=mad(mad(mad(q,X,t*.173),B,l),up,.113*t-.122*t*t);
     m.v(p,unit(mad(up,X,t-.32)),u,t,[.19,.366,.094],12)
    })
   }
   if(j%2)for(let l=0;l<5;l++){
    let v=TAU*l/5;
    let c=add(tip,[.037*cos(v),.01,.037*sin(v)]);
    ellipsoid(m,c,[.027,.016,.028],j%4===1?[.934,.604,.511]:[.922,.846,.642],2,I,7,4)
   }
  }
 }
 // Correspondence counter. Letters, a tin, a task lamp and two stools.
 box(m,[-2.549,1.494,3.931],[1.886,.101,.581],logs,6);
 for(let side of [-1,1]){
  box(m,[-2.549+side*.784,1.082,3.931],[.113,.81,.539],stain,6);
  lathe(m,[-2.54+side*.469,.692,4.489],[[0.,.184],[.044,.168],[.146,.054],[.487,.041],[.514,.233],[.569,.242,logs,6],[.582,.014,logs,6]],blue,7,18)
 }
 for(let j=0;j<6;j++){
  box(m,zero,[.264,.011,.177],[.867,.739,.452],0,transform([-2.266,1.557+.013*j,3.914],R(-.21,.279)))
 }
 lathe(m,[-3.262,1.539,3.907],[[.01,.116],[.057,.114],[.067,.023],[.319,.023],[.381,.119,[1.,.677,.327],48],[.447,.127],[.547,.046]],gold,7,18);
 lathe(m,[-1.892,1.543,3.97],[[0,.068],[.168,.081],[.189,.086],[.19,.071],[.148,.067],[.146,.003,black,5]],blue,7,12);
 for(let i=0;i<6;i++){
  mast(m,[-1.892,1.652,3.963],[-1.892+R(-.092,.086),R(1.821,1.942),3.963+R(-.044,.044)],.009,i%2?rose:gold,0,7)
 }
 // Slatted parcel bench.
 for(let j=0;j<6;j++)box(m,[2.807,1.18,3.77+j*.088],[1.837,.07,.076],mul(logs,R(.78,1.194)),6);
 for(let j=0;j<4;j++)box(m,[2.807,1.274+j*.109,3.712-j*.019],[1.84,.103,.073],logs,6);
 for(let j of [-1,1]){
  let x=2.806+j*.789;
  beam(m,[x,.721,3.727],[x,1.724,3.64],.064,.079,black,8);
  beam(m,[x,.72,4.241],[x,1.489,4.148],.067,.079,black,8);
  box(m,[x,1.472,3.928],[.131,.052,.623],blue,6)
 }
 for(let j=0;j<2;j++){
  let p=[3.269-j*.087,1.361+j*.231,3.978];
  box(m,p,[.422,.211,.38],mul(logs,.817),0);
  box(m,p,[.427,.217,.029],sash,5);
  box(m,p,[.04,.22,.384],sash,5)
 }
 // Decorative storm brackets and warm bulbs on a catenary.
 for(let j=0;j<2;j++){
  let x=j?-2.159:2.159;
  let a=[x-1.93,3.419,6.188],b=[x+1.937,3.411,6.188];
  line(m,a,b,.01,black,8,23,.27);
  for(let i=1;i<11;i++){
   let u=i/11,q=mad(vlerp(a,b,u),up,-.27*4*u*(1.-u));
   mast(m,q,mad(q,up,-.052),.021,black,8,8);
   ellipsoid(m,mad(q,up,-.077),[.036,.052,.036],[.963,.719,.437],48,I,10,6)
  }
 }
 for(let x of [1.781,-3.974,3.972]){
  let points=[];
  for(let j=0;j<16;j++){
   let t=j/15;points.push([x+.091*sin(j*.927),3.421-2.62*t,5.276+.097*cos(j*.937)])
  }
  ivy(m,points,1.187,round(x*167))
 }
 for(let j=0;j<13;j++){
  let y=6.464+j*.217;
  for(let s of [-1,1])for(let i=0;i<3;i++){
   const c=mul([.477,.249,.176],R(.806,1.147));
   box(m,[2.46+s*.382,y,-1.4+.286*(i-1)],[.042,.209,.277],c,11);
   box(m,[2.46+.253*(i-1),y,-1.4+s*.438],[.246,.206,.039],c,11)
  }
 }
 box(m,[0,1.153,3.418],[1.041,.688,.053],stain,6);
 for(let s of [-1,1])box(m,[s*.249,1.156,3.451],[.442,.559,.093],rose,6);
 for(let j=0;j<4;j++)ellipsoid(m,[.565,1.118+j*.454,3.463],[.022,.021,.024],gold,7);
 for(let j=0;j<12;j++){
  let y=.714,z=5.512-.049*j;
  box(m,[0,y,z],[1.678,.03,.044],j%3===0?blue:stain,6)
 }
}

function station(){
 const details=rnd(3178);
 let m=new MeshData(),R=rnd(307),logs=[.862,.514,.283],boards=[.665,.388,.206],sash=[.917,.786,.546],blue=[.116,.241,.213],roof=[.169,.292,.252],warm=[.99,.684,.298],iron=[.131,.121,.113],am=[.97,.752,.315],rose=[.657,.168,.048];
 function b(x,y,z,w,h,d,col=logs,k=6){box(m,[x,y,z],[w,h,d],col,k)}
 b(0,.15,0,8.4,1.13,6.6,[.46,.458,.37],11);
 for(let i=0;i<25;i++)b(0,.762+.158*i,0,8.11,.159,6.225,mul(logs,R(.78,1.14)));
 for(let i=0;i<21;i++)b(0,4.69+i*.149,0,8.15*(1-i/21),.158,6.23,mul(boards,R(.78,1.18)));
 for(let side of [-1,1]){
  for(let d of [-1,1])b(4.025*side,2.556,3.079*d,.214,4.54,.224,blue,0);
  let phi=-side*.674,M=transform([side*2.4,6.12,0],0,0,phi);
  box(m,zero,[6.26,.187,7.92],roof,10,M);
  shingleCourse(m,M,side,4102+side*63,roof);
  for(let i=0;i<20;i++)box(m,[0,.114,-3.86+i*.405],[6.26,.045,.043],mul(roof,.74),10,M);
  for(let j of [-1,1]){
   box(m,[0,-.121,j*3.92],[6.29,.325,.174],sash,6,M);
   box(m,[0,-.32,j*3.84],[6.36,.134,.138],blue,6,M)
  }
 }
 b(0,8.11,0,.273,.207,8.12,blue,10);
 b(2.46,7.05,-1.4,.742,4.28,.86,[.461,.276,.175],11);
 for(let i=0;i<12;i++)b(2.46,6.4+i*.229,-1.4,.758,.036,.887,[.292,.247,.171],11);
 b(2.46,9.19,-1.4,1.01,.21,1.11,iron,8);
 for(let i=0;i<20;i++)b(0,.638,3.13+.125*i,8.67,.152,.123,mul(boards,R(.91,1.12)));
 b(0,.374,5.6,8.67,.57,.24,boards);
 for(let i=0;i<3;i++)b(0,.082+i*.197,6.729-i*.388,3.38,.195,.413,logs);
 for(let i of [-1,1]){
  b(i*3.97,2.352,5.16,.215,3.37,.216,blue);
  b(i*1.79,2.352,5.16,.197,3.37,.198,blue);
  for(let y of [.92,1.73])b(i*2.92,y,5.254,2.41,.11,.13,sash);
  for(let j=0;j<8;j++)b(i*(1.953+.26*j),1.325,5.25,.063,.774,.063,sash);
  for(let j of [1.76,3.99])for(let k of [-1,1])beam(m,[i*j,3.051,5.172],[i*j+.706*k,3.757,5.172],.136,.125,boards)
 }
 let shade=transform([0,4.075,4.433],0,.294);
 box(m,zero,[9.37,.22,3.674],roof,10,shade);
 for(let i=-10;i<=10;i++)box(m,[i*.443,.123,0],[.044,.073,3.671],blue,10,shade);
 b(0,3.484,6.168,9.505,.21,.224,sash);
 porchDetails(m,shade,logs,sash,blue,rose);
 b(0,3.236,3.167,2.423,.606,.158,blue);
 b(0,1.802,3.224,1.514,2.37,.158,sash);
 b(0,1.829,3.342,1.312,2.164,.131,rose);
 b(0,2.269,3.415,.983,.926,.084,warm,14);
 for(let k of [-1,0,1])b(.48*k,2.262,3.473,.052,.954,.066,sash);
 for(let k of [-1,1])b(0,2.262+.458*k,3.472,1.016,.064,.066,sash);
 ellipsoid(m,[.452,1.555,3.447],[.11,.11,.109],am,7);
 function windowAt(x,y,z,w,h,side=0){
  let M=transform([x,y,z],side*PI*.5);
  function frame(a,b,d,e,f,g,c,k=6){box(m,[a,b,d],[e,f,g],c,k,M)}
  frame(0,0,0,w+.246,h+.235,.123,blue);
  windowNiche(m,M,w,h,details,y>4);
  for(let s of [-1,1]){
   let x=(w*.5+.216)*s;
   frame(x,0,.132,.279,h+.112,.071,blue);
   for(let j=0;j<13;j++){
    let q=[x,(-.465+j*.078)*h,.201];
    box(m,zero,[.254,.062,.084],mul(blue,details(1.04,1.36)),6,mm(M,transform(q,0,-.23)))
   }
  }
  for(let i of [-1,0,1])frame(i*w*.5,0,.193,.073,h+.11,.11,sash);
  for(let i of [-1,0,1])frame(0,i*h*.5,.205,w+.127,.077,.111,sash);
  frame(0,-.5*h-.148,.21,w+.32,.12,.399,boards)
 }
 for(let side of [-1,1]){
  windowAt(side*2.48,2.083,3.135,1.942,1.469);
  for(let j of [-1,1])windowAt(side*4.078,2.365,j*1.46,2.114,1.84,side);
  beacon(m,[side*1.235,1.961,3.38],1.121)
 }
 windowAt(0,5.803,3.172,1.44,1.365);
 relief(m,[0,3.232,3.276],.732,.342,.057,am);
 return m.pack()
}
function mailBox(){
 let m=new MeshData(),red=[.712,.202,.057],metal=[.235,.315,.269],ink=[.975,.775,.431];
 box(m,[0,.768,0],[.192,1.666,.176],[.736,.457,.285],6);
 box(m,[0,1.378,0],[.988,.154,.828],[.761,.474,.253],6);
 box(m,[0,1.669,0],[.817,.559,.752],red);
 for(let j=0;j<44;j++){
  let a=j*PI/44,b=(j+1)*PI/44;
  let p=t=>[.415*cos(t),1.883+.362*sin(t),0];
  beam(m,p(a),p(b),.069,.804,red);
  let q=m.v([0,1.881,.381],[0,0,1],0,0,red);
  m.v(add(p(a),[0,0,.381]),[0,0,1],0,0,red);
  m.v(add(p(b),[0,0,.381]),[0,0,1],0,0,red);m.i.push(q,q+1,q+2)
 }
 box(m,[0,1.853,.397],[.601,.085,.066],[.06,.065,.051]);
 relief(m,[0,1.604,.394],.386,.186,.023,ink);
 box(m,[.468,2.084,0],[.042,.71,.082],metal,8);
 box(m,[.469,2.373,.146],[.048,.216,.281],ink,7);
 for(let d of [-1,1]){
  let z=.396*d;
  hoop(m,[0,1.874,z],.379,.017,metal,8,44,1,0,PI);
  box(m,[0,1.921,z],[.673,.047,.157],red,0,transform(zero,0,0,0));
  for(let x of [-1,1]){
   mast(m,[x*.398,1.481,z],[x*.398,1.88,z],.016,metal,7,9);
   ellipsoid(m,[x*.359,1.52,z],[.023,.024,.017],ink,7,I,9,5)
  }
 }
 for(let j=0;j<4;j++){
  let y=1.714+.063*j;
  box(m,[-.414,y,.132],[.031,.031,.306],metal,7);
  box(m,[.414,y,.132],[.031,.031,.306],metal,7)
 }
 mast(m,[.389,1.817,0],[.516,1.817,0],.077,ink,7,16);
 ellipsoid(m,[.519,1.817,0],[.029,.047,.047],metal,8,I,12,6);
 for(let side of [-1,1]){
  box(m,[.176*side,1.326,0],[.14,.053,.521],metal,7);
  beam(m,[.054*side,.963,0],[.36*side,1.343,0],.066,.074,[.519,.31,.162],6)
 }
 return m.pack()
}

// Specific specimens for the slopes, meadow and the cabin garden.
function mileposts(put,define){
 const R=rnd(711532),col=[.634,.463,.303];
 const at=(s,d,off=0)=>[centre(s)+d,ground(s,d)+off,-s];
 const amber=[1.16,.987,.731],dark=[.793,.98,.849];
 let fences=new MeshData();
 for(let segment of [[251,286,1],[290,306,1],[410,426,-1],[431,454,-1]]){
  const [start,end,side]=segment;
  let last=null;
  for(let i=start;i<=end;i+=3.2){
   let y=R(1.41,1.74),q=at(i,side*(width(i)+1.97));
   box(fences,add(q,[0,.475,0]),[.22,y+.379,.243],col,6,transform(zero,0,0,0));
   let top=add(q,[0,.61+y*.5,0]);
   ellipsoid(fences,top,[.114,.062,.128],[.466,.318,.214],6,I,7,4);
   if(last)for(let h of [.417,1.07])beam(fences,add(q,[0,h,0]),add(last,[0,h,0]),.146,.122,[.888,.659,.477],6,right);
   last=q
  }
 }
 define('fence',fences.pack(),'prop',130,155,true);
 put('fence',[0,0,0]);
 for(let i=0;i<780;i++){
  let s=R(236,311),side=R()<.63?1:-1;
  let d=side*(width(s)+R(.24,9.99)),p=at(s,d,-.045);
  if(i<420)put('tuft1',p,R(0,TAU),R(1.5,3.28),amber);
  else put('flower'+(R()<.8?'1':'3'),p,R(0,TAU),R(.36,1.19),[1.01,1.08,1.01])
 }
 for(let i=0;i<127;i++){
  let s=R(87,169),d=(R()<.5?1:-1)*(width(s)+R(1.47,7.98));
  let k=R(3.5,8.8);
  put('fern'+(i%2),at(s,d,-.12),R(0,TAU),[k*.89,k*1.09,k],dark)
 }
 for(let i=0;i<96;i++){
  let s=R(314,397),d=(R()<.5?1:-1)*(width(s)+R(1.95,7.25));
  let k=R(.88,2.1);
  put('rock'+(i%6),at(s,d,-.51),R(0,TAU),[k,k*1.22,k],dark)
 }
 // Stacked kindling at the house, shingled shed roof and a little ridge window.
 let wood=new MeshData();
 for(let j=0;j<6;j++){
  for(let i=0;i<7-(j>3?j-3:0);i++){
   let x=-1.02+i*.334+.071*(j%2),y=.14+j*.253,z=R(-.093,.082),r=R(.136,.169);
   tube(wood,[[x,y,z-.787],[x,y,z],[x,y,z+.751]],[r,r*1.018,r*.988],17,[.373,.219,.112],6,1,.79);
   ellipsoid(wood,[x,y,z+.755],[r*.979,r*.969,.018],[.762,.577,.362],47,I,16,6);
   ellipsoid(wood,[x-.012,y,z+.774],[r*.36,r*.38,.005],[.413,.277,.132],47,I,13,5)
  }
 }
 box(wood,[0,1.764,.0],[2.678,.141,1.98],[.386,.308,.195],6);
 for(let i of [-1,1])box(wood,[i*1.202,.815,.633],[.11,1.84,.12],[.371,.246,.123],6);
 define('kindling',wood.pack(),'prop',3.2,61,true);
 put('kindling',[24.54,.499,-434.06],-.55,1.134);
 for(let i=0;i<503;i++){
  let s=R(422,449),d=R(5.58,16.71);
  if(s>431.9&&s<446&&d<12.1)continue;
  let p=at(s,d,-.095);
  if(i<28)put('rock'+i%6,p,R(0,TAU),R(.24,.84),dark);
  else if(i<138)put('fern'+i%4,p,R(0,TAU),R(1.12,4.1),dark);
  else put(i%3===0?'herb0':'flower'+i%3,p,R(0,TAU),R(.41,1.21),white)
 }
 // Flowering plants and creek bank gravel.
 for(let side of [-1,1])for(let j=0;j<41;j++){
  let i=BR+side*R(8.29,11.93),d=R(4.4,16.6)*(j%2?1:-1);
  put('rock'+j%6,at(i,d,-.094),R(0,TAU),R(.33,.84),dark)
 }
}
function messagePaper(){
 let m=new MeshData(),cream=[1,.959,.787],brass=[.758,.429,.158];
 box(m,[0,0,0],[1.298,.832,.042],cream,16);
 for(let side of [-1,1]){
  beam(m,[side*.647,.406,.029],[0,-.087,.03],.031,.016,brass,7);
  beam(m,[side*.646,-.412,.028],[side*.132,.004,.028],.022,.011,brass,7)
 }
 ellipsoid(m,[0,-.055,.058],[.127,.127,.04],[.902,.115,.034],0,I,22,6);
 ellipsoid(m,[0,-.055,.1],[.074,.077,.009],[1,.537,.054],7);
 for(let i of [-1,1])ellipsoid(m,[i*.51,.26,-.036],[.066,.082,.011],brass,7);
 return m.pack()
}
function butterfly(species){
 let m=new MeshData(),body=[.107,.071,.048];
 ellipsoid(m,[0,0,0],[.012,.019,.104],body,0,I,7,6);
 for(let side of [-1,1]){
  for(let k of [0,1]){
   let c=[[1.,.741,.071],[.93,.97,.788],[.51,.832,1.]][species];
   m.grid(14,9,(u,t)=>{
    let theta=k?mix(-.21,1.38,t):mix(-1.23,-.016,t),q=k?.137:.21;
    let outer=.27+.73*pow(sin(t*PI)*.999+.0001,.46);
    let reach=u*outer*q*(1+.018*sin(t*PI*17.));
    let color=vlerp(c,[.211,.117,.06],.74*smooth(.78,.996,u)+.48*(1-smooth(0,.26,u)));
    if(u>.83&&t>.084&&t<.95&&round(t*9)%2)color=[1,.93,.63];
    m.v([side*reach*cos(theta),.023*sin(t*PI)*u,reach*sin(theta)+(k?.039:-.023)],up,u,t,color,17)
   })
  }
 }
 return m.pack()
}
