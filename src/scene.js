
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
   define('tree'+i,treeProto(i),'bark',3.8,115,true,i%2?'bark2':'bark');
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
  for(let o of Object.values(this.items)){
   if(o.kind==='scan'||o.name.startsWith('herb')){
    o.instances=o.instances.filter(a=>abs(-a[2]-BR)>16||a[1]>STREAM-.264)
   }
   o.instances.sort((a,b)=>b[2]-a[2])
  }
 }
}

// Hand-built crossing with individual planks, pins, braces, posts and lamp boxes.
function viaduct(){
 const m=new MeshData(),R=rnd(891),sp=SPAN,wood=[.83,.692,.506],wood2=[.675,.487,.317],dark=[.17,.163,.138];
 const deck=(s,x,y=0)=>[centre(s)+x,spanY(s)+y,-s];
 for(let i=0;i<64;i++){
  let s=BR-sp+.2+i*.4,dy=R(-.009,.009),warm=R(.84,1.16);
  let M=transform(deck(s,0,-.111+dy),R(-.004,.004),atan((spanY(s+.1)-spanY(s-.1))*5));
  box(m,zero,[R(6.72,6.92),.22,.391],mul(wood,warm),6,M,.96);
  for(let side of [-1,1])for(let offset of [-.088,.088])
   ellipsoid(m,[side*2.81,.111,offset],[.041,.012,.041],dark,8,M,6,3)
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
 return m.pack()
}
function beacon(m,p,s=1){
 let frame=[.169,.177,.146];
 const at=(y,w,h,l,c,k)=>box(m,add(p,[0,y*s,0]),[w*s,h*s,l*s],c,k);
 at(.045,.42,.09,.42,frame,8);at(.294,.29,.46,.29,[1,.54,.132],9);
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
function station(){
 let m=new MeshData(),R=rnd(307),logs=[.862,.514,.283],boards=[.665,.388,.206],sash=[.917,.786,.546],blue=[.116,.241,.213],roof=[.169,.292,.252],warm=[.99,.684,.298],iron=[.131,.121,.113],am=[.97,.752,.315],rose=[.657,.168,.048];
 function b(x,y,z,w,h,d,col=logs,k=6){box(m,[x,y,z],[w,h,d],col,k)}
 b(0,.15,0,8.4,1.13,6.6,[.46,.458,.37],11);
 for(let i=0;i<25;i++)b(0,.762+.158*i,0,8.11,.159,6.225,mul(logs,R(.78,1.14)));
 for(let i=0;i<21;i++)b(0,4.69+i*.149,0,8.15*(1-i/21),.158,6.23,mul(boards,R(.78,1.18)));
 for(let side of [-1,1]){
  for(let d of [-1,1])b(4.025*side,2.556,3.079*d,.214,4.54,.224,blue,0);
  let phi=-side*.674,M=transform([side*2.4,6.12,0],0,0,phi);
  box(m,zero,[6.26,.187,7.92],roof,10,M);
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
  frame(0,0,.097,w,h,.133,warm,14);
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
 for(let j=0;j<14;j++){
  let a=j*PI/14,b=(j+1)*PI/14;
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
   tube(wood,[[x,y,z-.787],[x,y,z],[x,y,z+.751]],[r,r*1.018,r*.988],10,[.413,.264,.127],6,1,.24);
   ellipsoid(wood,[x,y,z+.755],[r*.979,r*.969,.018],[.865,.692,.413],5,I,12,5);
   ellipsoid(wood,[x-.012,y,z+.774],[r*.36,r*.38,.005],[.557,.344,.171],5,I,8,3)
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
