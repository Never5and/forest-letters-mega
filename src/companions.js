// 理想同学 • soft sculpture in local units, facing +Z. The same patterns are
// used at every graphics setting and all car sizes. All stitch work is generated
// once, not rebuilt when switching routes or advancing the animation.
const PAL_HATS=['蘑菇伞','青叶小探险家','柠檬雨帽','蓝制服小邮差','蝴蝶结草帽','海盐水手','雪绒毛线帽','冰川飞行员','垂耳兔','星月魔法帽'];
const PAL_ORDER=[
 [0,1,8,3,2,5,4,7,9,6], [2,3,9,0,8,7,1,6,5,4],
 [4,5,1,2,3,0,9,8,6,7], [6,7,8,9,0,3,2,4,5,1]
];
// Locations in the fixed route coordinate system. Do not attach a waiting
// character to a steering/chase offset. The tram runs along the right lane,
// so all four pick-ups in North Point take place along the pavement at left.
const PICKUPS=[
 [[29,-1],[106,1],[229,-1],[372,1]],
 [[27,-1],[111,-1],[227,-1],[368,-1]],
 [[28,1],[120,-1],[227,1],[367,-1]],
 [[29,-1],[108,1],[226,-1],[369,1]]
];
// Absolute roof samples in body axes, measured on the three vehicle meshes.
// Front passengers sit slightly farther apart to keep both pairs in view.
const ROOF_SAMPLES=[
 [[.485,1.803,-.236],[.381,1.786,1.175]],
 [[.465,1.65,-.057],[.369,1.624,1.133]],
 [[.484,1.784,-.081],[.394,1.819,1.257]]
];
const HAT_FIT=[.601,.581,.58,.62,.604,.59,.548,.59,.502,.53];
const HAT_MID=[.216,.252,.278,.154,.179,.246,.436,.219,.579,.417];
const LEAP_AT=.892,LANDED_AT=1.773,SHOT_END=2.667;
const PAL_COAT=[.994,.985,.982],PAL_EGG=[.989,.929,.936],PAL_PAW=[.277,.27,.273];
const PAL_PAWS=[[-.996,-.551,.074],[.996,-.551,.074]];

class PalTailor{
 constructor(){this.m=new MeshData()}
 // Generic parametric patch. Circular seams share their normals.
 surface(n,h,point,color,tag=6,closed=true){
  const m=this.m,a=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++)a.push(point(i/n,j/h,i,j));
  m.grid(n,h,(u,v,i,j)=>{
   const k=j*(n+1)+i;
   let du=sub(a[k+(i<n?1:closed?1-n:0)],a[k+(i>0?-1:closed?n-1:0)]);
   let dv=sub(a[k+(j<h?n+1:0)],a[k-(j>0?n+1:0)]);
   if(dot(du,du)<1e-14){
    const l=k+(j===h?-1:1)*(n+1);
    du=sub(a[l+(i===n?0:1)],a[l-(i?1:0)])
   }
   const N=unit(cross(du,dv));
   m.v(a[k],N,u,v,typeof color==='function'?color(u,v,i,j):color,tag)
  })
 }
 ball(p,s,c,k=6,n=28,h=16,orient=null){
  const m=this.m;
  m.grid(n,h,(u,v)=>{
   const a=u*TAU,b=(v-.5)*PI,l=[sin(a)*cos(b),sin(b),cos(a)*cos(b)];
   let q=l.map((x,j)=>s[j]*x),N=unit(l.map((x,j)=>x/s[j]));
   if(orient){q=vec(orient,q,0);N=vec(orient,N,0)}
   m.v(add(p,q),N,u,v,c,k)
  })
 }
 // Cross sections are ordered from underside, around the outside and in.
 // [height, side radius, optional depth radius, x, z]
 spin(profile,c,k=6,warp=null,n=56){
  this.surface(n,profile.length-1,(u,v,i,j)=>{
   let [y,r,w=r,x=0,z=0]=profile[j],a=u*TAU;
   const p=[x+r*sin(a),y,z+w*cos(a)];
   return warp?warp(p,a,v,j):p
  },c,k)
 }
 thread(points,r,c,k=6,n=9){
  let T=unit(sub(points[1],points[0])),U=unit(cross(T,abs(T[1])>.88?right:up)),m=this.m;
  const frames=points.map((p,j)=>{
   T=unit(sub(points[min(points.length-1,j+1)],points[max(0,j-1)]));
   U=unit(sub(U,mul(T,dot(T,U))));
   return [U,cross(U,T)]
  });
  m.grid(n,points.length-1,(u,v,i,j)=>{
   const [A,B]=frames[j],N=add(mul(A,sin(u*TAU)),mul(B,cos(u*TAU)));
   m.v(mad(points[j],N,typeof r==='function'?r(v):r),N,u,v,c,k)
  })
 }
 curve(f,r,c,k=6,n=28,rings=8){this.thread(Array.from({length:n+1},(_,j)=>f(j/n)),r,c,k,rings)}
 cord(y,rx,rz,r,c,k=6,f=null,n=52){
  this.curve(t=>{const a=TAU*t,p=[rx*sin(a),y,rz*cos(a)];return f?f(p,a):p},r,c,k,n)
 }
 // A stamped and bevelled badge. The outline runs anticlockwise looking at +Z.
 pin(p,outline,c,k=8,thick=.044,yaw=0,roll=0){
  const m=this.m,M=transform(p,yaw,0,roll),point=(a,b,z)=>vec(M,[a,b,z]);
  const ring=[[.92,-.6],[1,-.21],[1,.43],[.89,.97],[.01,1.07]];
  this.surface(outline.length,4,(u,v,i,j)=>{
   let [x,y]=outline[i%outline.length],[r,z]=ring[j];
   return point(x*r,y*r,z*thick)
  },c,k);
  let disc=m.v(point(0,0,thick*.91),vec(M,[0,0,1],0),.5,.5,c,k);
  for(let [x,y] of outline)m.v(point(x*.89,y*.89,thick*.95),vec(M,[0,0,1],0),.5+x,.5+y,c,k);
  for(let i=0;i<outline.length;i++)m.i.push(disc,disc+1+i,disc+1+(i+1)%outline.length)
 }
 star(p,r,c,roll=0,yaw=0){
  this.pin(p,Array.from({length:10},(_,j)=>{let a=PI*.5+j*PI*.2,l=j%2?r*.49:r;return [cos(a)*l,sin(a)*l]}),c,8,r*.17,yaw,roll)
 }
 body(){
  this.ball(zero,PAL_EGG,PAL_COAT,0,60,38);
  for(let p of PAL_PAWS)this.ball(p,PAL_PAW,PAL_COAT,1,27,17);
  // Eyes have a curved face, an amber lower edge, and raised porcelain lights.
  for(let side of [-1,1]){
   const oval=(glint)=>{
    this.m.grid(40,glint?5:9,(u,v)=>{
     let a=u*TAU,b=(1-v)*(glint?1.53:1.61),t=sin(b);
     let x=side*.345+(glint?.028:0)+t*cos(a)*(glint?.046:.139);
     let y=.041+(glint?.114:0)+t*sin(a)*(glint?.060:.257);
     const edge=sqrt(sqnum((x-side*.345)/.139)+sqnum((y-.041)/.257));
     let z=PAL_EGG[2]*sqrt(max(.001,1-sqnum(x/PAL_EGG[0])-sqnum(y/PAL_EGG[1])));
     z+=glint?.095+.019*cos(b)-.045*edge*edge:.016+.071*cos(b);
     let N=unit([x+.53*cos(a)*t,y+.32*sin(a)*t,.68+.32*cos(b)]);
     this.m.v([x,y,z],N,x-side*.345,(y-.041)/.257,white,glint?3:2)
    })
   };
   oval(false);oval(true)
  }
  return this.m.pack()
 }
 // Rooted triangular locks, brushed down around the cheeks. Fine fibres use
 // the same bone indices as the cloth underneath. No alpha atlas or hair cards.
 pile(count,seed,fine){
  const R=rnd(seed),a=mat(count*36),idx=count*3<65536?new Uint16Array(count*3):new Uint32Array(count*3);
  let w=0,i=0;
  for(let j=0;j<count;j++){
   const part=R(),arm=part>.843,p=arm?PAL_PAWS[+(part>.922)]:zero,s=arm?PAL_PAW:PAL_EGG;
   const y=R(-1,1),u=R(0,TAU),q=sqrt(1-y*y),x=sin(u)*q,z=cos(u)*q;
   if(!arm&&(y>.678||(z>.69&&sqnum((abs(x)-.35)/.146)+sqnum((y-.045)/.283)<1.227)))continue;
   const N=[x,y,z],T=[cos(u),0,-sin(u)],A=cross(N,T);
   const m=(arm?.77:1)*(fine?.91:1),len=R(.018,.058)*m,thick=m*(fine?R(.0027,.0078):R(.009,.020));
   const tilt=R(-1.66,1.66)+.42*sin(u*11.+5*y),a0=R(0,PI),d=R(.83,1.04);
   const origin=[p[0]+x*(s[0]-.009),p[1]+y*(s[1]-.009),p[2]+z*(s[2]-.009)];
   const fwd=add(mul(T,sin(tilt)),mul(A,-cos(tilt))),side=add(mul(T,sin(a0)),mul(A,cos(a0)));
   const normal=unit(mad(N,fwd,R(-.28,.31)));
   for(let k=-1;k<=1;k++){
    const t=+!k;
    for(let z=0;z<3;z++)a[w++]=origin[z]+side[z]*k*thick+t*len*(N[z]+.92*fwd[z]);
    for(let z=0;z<3;z++)a[w++]=normal[z]+side[z]*k*.135;
    a[w++]=u/TAU;a[w++]=t;
    for(let z=0;z<3;z++)a[w++]=PAL_COAT[z]*(d+t*.083);
    a[w++]=arm?5:4;idx[i]=i;i++
   }
  }
  return {a:a.subarray(0,w),i:idx.subarray(0,i),n:i}
 }
 // The patterns deliberately have different profiles from the driver's view.
 hat(id){
  const m=this.m,egg=[1,.948,.778],cream=[1,.99,.95],gold=[1,.724,.205],
   red=[.91,.136,.152],wine=[.492,.057,.063],navy=[.047,.132,.258],blue=[.104,.35,.72],ink=[.097,.063,.077];
  const button=(p,r,c,k=8)=>this.ball(p,[r,r,r],c,k,18,12);
  if(id===0){
   // Fly agaric. Convex red skin with a rolled rim, fluted gills and appliqué dots.
   let rim=(p,a)=>[p[0],p[1]+.037*cos(4*a+.35)+.017*cos(a),p[2]];
   this.spin([[.60,.66],[.478,.92],[.442,1.052],[.456,1.124],[.505,1.146],[.557,1.147]],egg,6,rim,72);
   for(let j=0;j<40;j++){
    let a=j*TAU/40;
    this.curve(t=>rim([(1.095-.29*t)*sin(a),.445+.072*t*t,(1.095-.29*t)*cos(a)],a),t=>.014*sin(PI*t),[.868,.689,.461],6,6,5)
   }
   let crown=(a,b)=>[1.15*cos(b)*sin(a),.525+.868*sin(b)+.036*cos(4*a+.35)*cos(b)**2+.017*cos(a)*cos(b),1.15*cos(b)*cos(a)];
   this.surface(72,24,(u,v)=>crown(TAU*u,v*PI*.5),[.909,.108,.105],7);
   this.cord(.541,1.139,1.139,.024,red,7,rim,72);
   for(const [count,b,phase,r] of [[9,.283,.06,.119],[7,.718,.41,.138],[4,1.128,.22,.128],[1,1.553,0,.117]]){
    for(let j=0;j<count;j++){
     const a=phase+j*TAU/count,t=b+.047*sin(j*2.49),v=r*(.89+.19*sin(1.48*j));
     const p=crown(a,t),pitch=-atan2(1.15*sin(t),.868*cos(t));
     this.ball(p,[v,v,.025],egg,6,20,8,transform(zero,a,pitch))
    }
   }
  }else if(id===1){
   // Felt ranger hat with a leather hatband, brass rivets and two folded leaves.
   const verdant=[.174,.484,.26],dark=[.091,.302,.171],oak=[.53,.258,.091];
   const brim=([x,y,z],a)=>[x,y+.099*sin(a-.56)+.119*sin(a)**2,z];
   this.spin([[.49,.61],[.429,1.04],[.457,1.196],[.495,1.233],[.526,1.195],[.537,1.127],[.544,.68]],verdant,6,brim);
   this.cord(.496,1.228,1.228,.026,dark,6,brim);
   this.spin([[.438,.891],[.616,.86],[.772,.819],[.949,.763],[1.078,.65],[1.188,.518],[1.25,.31],[1.276,.02]],verdant,6,([x,y,z],a,v)=>[x-.17*v*v,y-.052*cos(4*a)*sin(PI*v),z]);
   this.spin([[.535,.897],[.553,.907],[.71,.867],[.727,.843]],oak,7);
   for(let y of [.56,.696])this.cord(y,.911-.22*(y-.53),.911-.22*(y-.53),.012,[.815,.491,.201]);
   for(let i=0;i<12;i++)button([.894*sin(i*PI/6),.627,.894*cos(i*PI/6)],.033,gold);
   for(let j=0;j<2;j++){
    let leaf=(q,t)=>[.512+t*(j?.758:.321)+q*(j?.075:.194),.605+t*(j?.485:.982)-q*(j?.14:.062),.751-.361*t+.167*sin(PI*t)-.084*abs(q)];
    let c=j?[.543,.743,.203]:[.843,.809,.214];
    this.surface(10,22,(u,t)=>leaf((u*2-1)*sin(PI*t)**.64,t),c,6,false);
    this.curve(t=>leaf(0,t),t=>.018-.011*t,egg,6,21);
    for(let i=1;i<6;i++)for(let dir of [-1,1])this.curve(t=>leaf(dir*.79*t*sin(PI*(i*.133+t*.14)),i*.133+t*.14),.005,egg,6,5,4)
   }
   button([.52,.632,.749],.088,gold)
  }else if(id===2){
   // Rain slicker with a little mandarin duck, welded seams and water drops.
   const lemon=[1,.743,.043],saffron=[.996,.488,.029],bill=[1,.312,.049];
   let curve=([x,y,z],a,v)=>[x,y+.036*cos(3*a)+.115*z,z];
   this.spin([[.493,.82],[.343,1.11],[.344,1.198],[.402,1.186],[.59,1.013],[.681,.895]],lemon,7,curve);
   this.cord(.362,1.185,1.185,.035,saffron,7,curve);
   this.spin([[.48,.935],[.648,.914],[.816,.895],[.967,.841],[1.111,.737],[1.239,.588],[1.315,.427],[1.37,.23],[1.396,.02]],lemon,7);
   this.cord(.73,.907,.908,.034,saffron,7);
   for(let side of [-1,1]){
    this.ball([.345*side,1.034,.724],[.078,.093,.055],ink,11,24,14);
    button([.345*side+.014,1.062,.774],.021,cream,13);
    this.ball([side*.52,.863,.720],[.103,.045,.033],[.977,.348,.157],7,20,12)
   }
   this.ball([0,.852,.888],[.239,.093,.234],bill,7);
   this.ball([0,.813,.88],[.214,.065,.19],saffron,7);
   for(let i=0;i<3;i++)this.ball([-.058+i*.083,1.416,-.017],[.071,.121+(i===1?.05:0),.072],lemon,7,19,12,transform(zero,0,-.316,(1-i)*.361));
   for(let i=0;i<11;i++){
    let a=i*2.399+.748,l=.022+.014*sin(5*i);
    this.ball([1.115*sin(a),.42+.036*cos(3*a)+.127*cos(a),1.115*cos(a)],[l,l*.81,l],egg,11,12,7)
   }
  }else if(id===3){
   // Postman's wool cap. A curved patent visor, twisted braid and winged mail.
   const cobalt=[.071,.245,.507],patent=[.041,.079,.142];
   this.spin([[.415,.93],[.51,.941],[.811,.892],[.866,.743]],navy,6);
   this.spin([[.704,.885],[.844,1.021],[.96,1.107],[1.041,1.092],[1.106,.99],[1.138,.816],[1.158,.49],[1.163,0]],cobalt,6,([x,y,z],a,v)=>[x,y+.142*z,z+.046*v]);
   this.cord(.97,1.108,1.108,.022,navy,6,([x,y,z])=>[x,y+.142*z,z]);
   const visor=(u,t)=>{
    let a=(u-.5)*2.9,L=cos(a*1.08),r=.906+(.032+.407*L)*t;
    return [r*sin(a),.468+.072*cos(a)-.131*t*L-.033*sin(a)**2,r*cos(a)]
   };
   this.surface(46,9,visor,patent,11,false);
   this.curve(t=>visor(t,1),.024,patent,11,42);
   this.curve(t=>visor(t,.906),.012,gold,8,42);
   this.curve(t=>[.968*sin((t-.5)*2.75),.621-.047*sin(t*PI),.968*cos((t-.5)*2.75)],.034,gold,8,40);
   for(let s of [-1,1]){
    button([s*.961,.637,.17],.077,gold);
    for(let j=0;j<3;j++)this.ball([s*(.329-j*.036),.947-j*.068,1.001],[.128,.031,.045],gold,8,16,8,transform(zero,s*.32,0,s*.23))
   }
   this.pin([0,.89,1.03],[[-.24,-.142],[.24,-.142],[.24,.142],[-.24,.142]],gold,8);
   this.pin([0,.89,1.071],[[-.2,-.107],[.2,-.107],[.2,.107],[-.2,.107]],cream,6,.015);
   this.thread([[-.198,.986,1.09],[0,.856,1.09],[.198,.986,1.09]],.019,red,6)
  }else if(id===4){
   // Broad woven straw brim, concentric braid, turned satin bow and streamers.
   const honey=[1,.769,.334],straw=[.944,.669,.309],coral=[.915,.146,.203];
   const wave=([x,y,z],a)=>[x,y+(.082*sin(3*a+.4)+.037*sin(4*a-.5))*max(0,hypot(x,z)-.79)*1.59,z];
   const brim=t=>[.588-.121*t-.041*sin(PI*t),.719+t*.68];
   let strip=Array.from({length:15},(_,j)=>brim(1-j/14));
   this.spin([[.438,.722],[.405,1.39],[.437,1.418],...strip],honey,10,wave,76);
   for(let i=0;i<12;i++){
    let [y,r]=brim(1-i/16);
    this.cord(y,r,r,i?.011:.026,i%2?honey:straw,10,wave,68)
   }
   this.spin([[.484,.957],[.778,.902],[1.026,.841],[1.1,.821],[1.148,.731],[1.167,.608],[1.18,.023]],honey,10);
   this.spin([[.515,.977],[.538,.975],[.781,.917],[.81,.903]],coral,6);
   for(let y of [.542,.785])this.cord(y,y<.6?.972:.917,y<.6?.972:.917,.017,wine);
   const bow=transform([.585,.822,.764],.618,0,-.239);
   for(let s of [-1,1]){
    this.surface(24,16,(u,v)=>{
     const a=TAU*u,f=.063+.132*sqrt(v);
     return vec(bow,[s*(.029+v*.447+.028*sin(a)),.166*v+f*cos(a),.093*sin(a)*(.317+.682*v)+.042*v])
    },(u,v)=>v<.11?wine:coral,6);
    this.surface(8,14,(u,v)=>vec(bow,[s*(.252*v+.18*(u-.5)),.027-v*(.212+.037*s)-.059*abs(u-.5)*v**6,.101*sin(v*PI)+.047*v]),red,6,false)
   }
   this.ball(vec(bow,[0,.04,.086]),[.119,.148,.086],red,6,24,15,bow);
   button(vec(bow,[0,.045,.162]),.053,egg,7)
  }else if(id===5){
   // Sailor's cap with rolled white cuff, silk tails, anchor and a red pompon.
   const sea=[.036,.246,.561],chalk=[1,.992,.948];
   for(let s of [-1,1]){
    this.surface(6,25,(u,t)=>[s*(.39+.31*t+.24*sin(5*t)+.26*(u-.5)),.529-.651*t+.135*abs(u-.5)*t**5,-.811-.525*t-.131*sin(9*t)],sea,6,false)
   }
   this.spin([[.45,.897],[.559,.97],[.867,1.088],[.967,1.063],[1.073,.955],[1.17,.73],[1.263,.366],[1.294,.02]],chalk,6);
   this.spin([[.407,.897],[.432,.974],[.509,1.009],[.784,1.084],[.91,1.128],[.939,1.104],[.912,1.02]],chalk,6);
   this.cord(.464,.99,.99,.034,sea,6);
   this.cord(.823,1.104,1.104,.025,sea,6);
   this.cord(.914,1.123,1.123,.027,sea,6);
   for(let j=0;j<8;j++)this.curve(t=>{
    let u=j*PI/4,b=t*1.49;
    return [1.057*sin(u)*cos(b),.962+.331*sin(b),1.057*cos(u)*cos(b)]
   },.009,[.849,.834,.786],6,18,6);
   button([0,1.339,0],.191,red,13);
   this.ball([0,.714,1.062],[.267,.249,.053],sea,6);
   this.curve(t=>[.055*sin(TAU*t),.828+.055*cos(TAU*t),1.127],.017,gold,8,21);
   this.thread([[0,.779,1.136],[0,.56,1.136]],.021,gold,8);
   this.thread([[-.088,.733,1.136],[.088,.733,1.136]],.017,gold,8);
   this.curve(t=>[.159*(t*2-1),.561+.122*(t*2-1)**2,1.136],.022,gold,8,20);
   for(let s of [-1,1])button([s*.156,.681,1.136],.033,gold)
  }else if(id===6){
   // Ribbed double-knit beanie with a Fair Isle band, raised yarn and fuzzy tuft.
   const cranberry=[.846,.063,.156],rose=[.97,.198,.232],ice=[1,.969,.887];
   this.spin([[.489,.958],[.695,.938],[.91,.891],[1.098,.803],[1.245,.647],[1.356,.445],[1.436,.226],[1.469,.02]],cranberry,9,([x,y,z],a,v)=>[x+.109*v*v,y,z]);
   this.spin([[.392,.882],[.39,.961],[.439,1.009],[.517,1.014],[.723,.984],[.79,.961],[.803,.902]],rose,9);
   this.cord(.438,1.004,1.004,.021,wine,9);
   this.cord(.755,.98,.98,.023,ice,9);
   this.cord(.83,.917,.917,.029,ice,9);
   this.cord(1.083,.826,.826,.029,ice,9);
   // Tiny cables and diamonds. Preserve a large clean motif from far away.
   for(let j=0;j<20;j++){
    let a=j*TAU/20;
    const point=(u,y)=>{let r=.888-(y-.951)*.478;return [r*sin(a+u)+.016,y,r*cos(a+u)]};
    this.thread([[0,.86],[.101,.947],[0,1.049],[-.101,.947],[0,.86]].map(([u,y])=>point(u,y)),.025,ice,9,6);
    if(j%2===0)button(point(.149,.956),.039,egg,9)
   }
   for(let j=0;j<42;j++){
    let a=TAU*j/42;
    this.curve(t=>{let b=a+.024*sin(t*TAU),r=1.022-.028*t;return [r*sin(b),.459+.276*t,r*cos(b)]},.017,cranberry,9,7,5)
   }
   const wool=[.106,1.548,0],R=rnd(521);
   button(wool,.244,ice,13);
   for(let i=0;i<62;i++){
    let a=i*2.39996,y=i/31-1,w=sqrt(1-y*y),p=mad(wool,[w*sin(a),y,w*cos(a)],.219);
    this.ball(p,[.047,R(.044,.078),.061],i%3?ice:egg,13,9,6)
   }
  }else if(id===7){
   // Glacier pilot. Lined flaps, tinted curved lenses and solid brass frames.
   const arctic=[.137,.506,.728],leather=[.336,.171,.101],sherpa=[1,.921,.758],bronze=[.975,.615,.219];
   this.spin([[.391,.94],[.654,.929],[.832,.874],[1.045,.743],[1.214,.584],[1.316,.399],[1.373,.155],[1.382,.019]],arctic,6);
   for(let j of [-1,0,1]){
    let a=.58*j;
    this.curve(t=>[sin(a)*.929*cos(PI*t),.558+.842*sin(PI*t),.939*cos(a)*cos(PI*t)],.014,navy,6,38)
   }
   this.cord(.472,.946,.946,.072,sherpa,13);
   this.spin([[.683,.949],[.904,.885]],leather,7);
   this.thread([[-.25,.863,.976],[0,.939,1.012],[.25,.863,.976]],.061,leather,7);
   for(let s of [-1,1]){
    let rot=transform(zero,0,-.13,s*.132);
    this.ball([s*.965,.096,.016],[.199,.523,.408],sherpa,13,30,20,rot);
    this.ball([s*1.027,.151,.014],[.162,.522,.375],arctic,6,28,19,rot);
    button([s*1.062,.13,.349],.071,bronze);
    const M=transform([s*.39,.913,.821],s*.463,-.245,-.083*s);
    this.ball(vec(M,[0,0,-.064]),[.402,.356,.166],leather,7,36,19,M);
    this.ball(vec(M,[0,0,.045]),[.341,.302,.114],[.064,.284,.376],12,36,20,M);
    for(let [r,z,l,c] of [[1,.083,.045,bronze],[.859,.115,.021,navy]]){
     this.curve(t=>vec(M,[.356*r*sin(TAU*t),.307*r*cos(TAU*t),z]),l,c,8,43,9)
    }
    for(let j=0;j<8;j++)button(vec(M,[.358*sin(PI*.25*j),.306*cos(PI*.25*j),.125]),.015,egg);
    this.curve(t=>vec(M,[-.134+t*.245,.188-.056*t+.043*sin(t*PI),.145]),t=>.021*sin(PI*t),cream,11,11)
   }
  }else if(id===8){
   // Rose bunny in a lined hood. One ear stands up, one flops forward.
   const pink=[1,.588,.681],berry=[.891,.249,.406],vanilla=[1,.919,.847];
   this.spin([[.399,.934],[.597,.968],[.769,.929],[.947,.844],[1.111,.698],[1.208,.485],[1.275,.282],[1.301,.01]],pink,13);
   this.cord(.487,.96,.96,.081,vanilla,13);
   for(let s of [-1,1]){
    const frame=(t,q,z)=>{
     let phi=s<0?.053+t*.711:.14+t*t*2.25;
     return [(s<0?-.422-.348*t*t:.428+.257*t+.424*t*t)+q*cos(phi),1.066+(s<0?1.051*t:1.723*t-1.61*t**3)+q*(s<0?1:-1)*sin(phi),.105+.358*t*t+z]
    };
    this.surface(30,30,(u,t)=>{
     let w=.254*sin(t*PI)**.54+.006;
     return frame(t,sin(u*TAU)*w,cos(u*TAU)*w*.69)
    },pink,13);
    this.surface(16,19,(u,v)=>{
     let t=.131+.787*v,w=.254*sin(t*PI)**.54+.006,a=(u-.5)*1.19*sin(PI*v)**.53;
     return frame(t,sin(a)*w,cos(a)*(w*.69+.016))
    },[1,.797,.769],6,false)
   }
   for(let j=0;j<7;j++){
    let a=j*TAU/7;
    this.ball([.46+sin(a)*.142,.757+cos(a)*.146,.858],[.076,.137,.06],cream,6,18,11,transform(zero,.375,0,-a))
   }
   this.ball([.485,.755,.923],[.116,.117,.07],gold,6);
   this.cord(.603,.969,.969,.011,berry,6)
  }else{
   const plum=[.326,.178,.604],iris=[.45,.265,.789],indigo=[.164,.102,.359];
   const wave=([x,y,z],a)=>[x,y+.094*sin(2*a+.89)+.046*sin(a*3.-.09),z];
   this.spin([[.469,.765],[.387,1.216],[.413,1.312],[.448,1.343],[.501,1.296],[.577,.767]],plum,6,wave,72);
   this.cord(.447,1.341,1.341,.026,gold,8,wave,72);
   this.spin([[.445,.99],[.649,.927],[.817,.764],[1.069,.624,.607,-.015],[1.147,.611,.59,-.023],[1.19,.576,.551,-.027],[1.361,.474,.444,-.066],[1.541,.371,.347,-.143],[1.741,.259,.243,-.294],[1.853,.194,.173,-.446],[1.898,.145,.128,-.622],[1.855,.092,.069,-.802],[1.74,.012,.01,-.951]],iris,6);
   this.spin([[.547,.984],[.636,.971],[.868,.792],[.876,.764]],indigo,7);
   this.cord(.601,.978,.978,.019,gold,8);
   this.cord(.847,.814,.814,.017,gold,8);
   this.star([.025,.761,.953],.239,gold,-.108);
   for(let j=0;j<9;j++){
    const a=j*TAU/9+.36,y=.988+.137*(j%3),r=.663-.628*(y-1.);
    this.star([-.039+r*sin(a),y,r*cos(a)],j%2?.071:.112,gold,1.83*j,a)
   }
   this.curve(t=>[-.932-.092*t,1.759-.244*t,.078*t],.018,gold,8,8);
   this.star([-1.024,1.45,.079],.177,gold,.316);
   this.curve(t=>{
    let a=.683+t*(TAU-1.25);
    return [-.176+.143*cos(a),1.486+.151*sin(a),.388-.077*sin(a)]
   },t=>.061*sin(t*PI),gold,8,24)
  }
  return m.pack()
 }
}

// The face, hands and hats have separate pivots. Squash is volume preserving.
// Passes share exactly one pose for the main image, mirrors and photo samples.
const PAL_VERT=`
layout(location=0) in vec3 pointIn;
layout(location=1) in vec3 normalIn;
layout(location=2) in vec2 uvIn;
layout(location=3) in vec4 tintIn;
uniform mat4 VP,pose;
uniform vec4 act,sway;
out vec3 P,nor,local,col;
out vec2 st;
flat out int kind;
void main(){
 kind=int(tintIn.w+.5);
 vec3 p=pointIn,N=normalIn;
 local=p;st=uvIn;col=tintIn.xyz;
 if(kind==1||kind==5){
  float side=sign(p.x),wave=side>0.?act.w:sway.z;
  vec2 v=p.xy-vec2(side*.765,-.328);
  float a=wave*side;
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  p.xy+=rot*v-v;
  p.z+=.129*side*sway.w+.112;
  N.xy=rot*N.xy;
 }else if(kind==2||kind==3){
  p.y=.041+(p.y-.041)*act.z;
  p.z+=.052*(1.-act.z);
  p.y+=.025*(1.-act.z)*(sq(p.x-sign(p.x)*.345)*51.-.4);
  if(kind==3&&act.z<.28)p.z-=.21;
 }else if(kind>=6){
  float a=sway.x;
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  p.y-=.51;p.xy=rot*p.xy;p.y+=.51+sway.y;N.xy=rot*N.xy;
 }
 vec3 squash=vec3(inversesqrt(act.y),act.y,inversesqrt(act.y));
 p*=squash;
 nor=mat3(pose)*(N/squash);
 P=(pose*vec4(p*act.x,1.)).xyz;
 gl_Position=VP*vec4(P,1.);
}
`;
const PAL_FRAG=GLSL.env+GLSL.shadows+`
in vec3 P,nor,local,col;
in vec2 st;
flat in int kind;
uniform vec3 observer;
uniform sampler2D lampMap;
uniform float pass,planeY;
out vec4 frag;
// Triplanar textile nap. The derivative filter dissolves individual fibres
// below one pixel so stitches and beads remain still on moving cameras.
float rnd3(vec3 v){
 vec3 p=fract(v*vec3(.1013,.1031,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float dust(vec3 s){
 vec3 q=floor(s),t=fract(s);t=t*t*(3.-2.*t);
 vec3 e=vec3(0.,1.,0.);
 return mix(mix(mix(rnd3(q),rnd3(q+e.yxx),t.x),mix(rnd3(q+e),rnd3(q+e.yyx),t.x),t.y),
            mix(mix(rnd3(q+e.xxy),rnd3(q+e.yxy),t.x),mix(rnd3(q+e.xyy),rnd3(q+e.yyy),t.x),t.y),t.z);
}
void main(){
 if(pass>.5&&P.y<planeY-.11)discard;
 vec3 N=unitv(nor),V=unitv(observer-P);
 if(dot(N,V)<0.&&kind>=6)N=-N;
 float facing=sat(dot(N,V)),edge=1.-facing,detail=1.-smoothstep(.012,.044,length(fwidth(local)));
 float vis=climate==1?1.:visibility(P,N);
 vec3 c=col;
 bool fleece=kind<2||kind==4||kind==5||kind==13;
 bool fabric=fleece||kind==6||kind==9||kind==10;
 float ao=1.;
 if(fabric&&detail>.001){
  vec3 s=local;
  float f=dust(s*vec3(14.,10.,14.));
  float v=dust(s*vec3(134.,56.,138.)+f*4.);
  float grain=rnd3(floor(s*428.));
  float weave=0.;
  if(kind==9){
   vec2 uv=vec2(60.*st.x,local.y*12.);
   float rib=abs(fract(uv.x)-.5);
   weave=cos(2.*PI*(uv.y-.63*rib))*.103-.22*smoothstep(.29,.49,rib);
  }
  if(kind==10){
   float u=st.x*165.,d=35.*(length(local.xz)*.71-local.y);
   weave=.078*cos(2.*PI*d)+.076*sin(2.*PI*(u+fract(d)*.71));
  }
  float fibre=(v-.5)*(fleece?.37:.225)+(f-.5)*.134+(grain-.5)*.154+weave;
  c*=1.+detail*fibre;
  N=unitv(N+detail*vec3(f-.5,v-.5,grain-.5)*(fleece?.279:.129));
 }
 if(kind==0||kind==4){
  // The brow sits just inside the hatband and the eyes sit in the nap.
  float eye=length((vec2(abs(local.x),local.y)-vec2(.345,.041))/vec2(.143,.26));
  float orbit=(1.-smoothstep(1.,1.38,eye))*step(.61,local.z);
  ao*=1.-.42*orbit;
  ao*=1.-.499*smoothstep(.132,.454,local.y);
  ao*=1.-.316*smoothstep(.694,.943,abs(local.x))*(1.-smoothstep(-.554,-.258,local.y));
  ao*=1.-.129*detail*(1.-smoothstep(.0,.022,abs(local.x)))*smoothstep(.0,.35,local.y);
 }else if(kind==1||kind==5){
  ao*=.587+.413*smoothstep(.776,1.12,abs(local.x));
 }else if(kind==2){
  c=mix(vec3(.41,.181,.051),vec3(.05,.023,.039),smoothstep(-.99,.456,st.y));
  c*=1.-.33*smoothstep(.78,1.,length(st*vec2(7.1,1.)));
 }else if(kind==3){
  frag=vec4(vec3(1.68,1.62,1.59),1.);return;
 }else if(kind>=6){
  ao*=.82+.18*smoothstep(.43,1.08,local.y);
  if(fabric)ao*=.82+.18*smoothstep(-.85,.04,N.y);
 }
 float top=sat(.5+.5*N.y);
 vec3 sky=skyCol*(.174+.946*top);
 vec3 bounce=climate==3?vec3(.468,.492,.528):climate==2?vec3(.42,.291,.145):vec3(.27,.233,.174);
 vec3 key=lightCol*(.67*vis);
 vec3 fill=sky+bounce*(1.-top)*.465+vec3(.086,.079,.084);
 vec3 side=vec3(0.);
 if(climate==1){
  vec2 uv=(vec2(P.x,-P.z)+vec2(17.,64.))/vec2(34.,560.);
  vec3 lamps=textureLod(lampMap,uv,0.).rgb;
  vec3 nearSign=lamps*lamps*4.;
  side=mix(vec3(.516,.089,.102),vec3(.076,.311,.476),sat(N.x*.5+.5));
  fill+=min(nearSign*.331,vec3(.534))*(.49+.51*top)+vec3(.034)+side*(.217+.625*edge);
 }else if(climate==3){
  fill+=vec3(.094,.073,.056);
 }
 float wrap=fleece?.38:.179;
 float lambert=sat((dot(sun,N)+wrap)/(1.+wrap));
 vec3 base=srgb(max(c,vec3(.001)));
 vec3 irradiance=fill+key*lambert;
 vec3 result=base*irradiance*ao;
 if(kind!=2)result*=1.-.27*edge;
 if(fabric){
  result+=.103*sq(edge)*c*(fill+.73*key)*ao;
  if(fleece)result*=mix(.537,1.06,smoothstep(.01,.684,top));
 }else{
  float metal=kind==8?1.:0.;
  float power=kind==2?116.:kind==7?39.:83.;
  float lobe=pow(sat(dot(N,unitv(V+sun))),power);
  float spec=kind==2?.014:kind==8?.736:kind==11?.383:.203;
  vec3 R=reflect(-V,N);
  vec3 refl=mix(fill*.216,skyCol+.62*side,smoothstep(-.26,.59,R.y));
  float strip=smoothstep(.439,.613,R.y)*.37;
  vec3 f=mix(vec3(1.),base,metal);
  result+=f*spec*(key*lobe*1.75+(sq(edge)+strip)*refl);
  if(kind==12)result+=mix(vec3(.015,.048,.075),.571*skyCol+.21*side,smoothstep(-.1,.204,R.y));
 }
 frag=vec4(max(vec3(0.),result),1.);
}
`;

// Local occlusion under each ball supplements the true dynamic cast shadows.
// The receiving patch follows slopes and cambers, including the bridge deck.
const PAL_SHADE_V=`
layout(location=0) in vec3 p;
layout(location=4) in vec4 anchor;
layout(location=5) in vec4 span;
layout(location=6) in vec4 gradient;
uniform mat4 VP;
out vec2 delta;
out vec3 P;
out float alpha;
void main(){
 vec2 v=vec2(p.x*span.z,p.z*span.w);
 vec2 offset=vec2(span.x*v.x-span.y*v.y,span.y*v.x+span.x*v.y);
 P=anchor.xyz+vec3(offset.x,dot(gradient.xy,offset),offset.y);
 delta=p.xz;
 alpha=anchor.w;
 gl_Position=VP*vec4(P,1.);
 gl_Position.z-=.000031*gl_Position.w;
}
`;
const PAL_SHADE_F=`
in vec2 delta;
in vec3 P;
in float alpha;
out vec4 frag;
void main(){
 float r=dot(delta,delta);
 if(r>=1.)discard;
 frag=vec4(.008,.007,.013,alpha*sq(1.-r));
}
`;

class RoadPals{
 constructor(renderer){
  this.r=renderer;const g=renderer.g,maker=new PalTailor();
  this.costume=new Pipeline(g,'wool & millinery',PAL_VERT,PAL_FRAG);
  this.cast=new Pipeline(g,'companion shadows',PAL_VERT,`void main(){}`);
  this.decal=new Pipeline(g,'soft landing',PAL_SHADE_V,PAL_SHADE_F);
  this.coat=new Geometry(g,maker.body());
  this.locks=new Geometry(g,maker.pile(7900,442,false));
  this.hats=PAL_HATS.map((name,i)=>new Geometry(g,new PalTailor().hat(i)));
  const patch=new MeshData();
  patch.grid(1,1,(u,v)=>patch.v([2*u-1,0,2*v-1],up));
  this.shade=new Geometry(g,patch.pack(),Array(10));
  this.live=[];this.turns=[0,0,0,0];this.seats=mat(16);this.clear();
  this.nap=new Geometry(g,maker.pile(71500,2157,true))
 }
 castDepth(VP){
  if(MAP===NIGHT)return;
  const P=this.cast.use().set('VP',VP),r=this.r;
  for(let pal of this.live){
   if(abs(pal.slot)>13)continue;
   P.set('pose',pal.pose).set('act',pal.act).set('sway',pal.sway);
   r.solid(this.coat);r.solid(this.hats[pal.id])
  }
 }
 // Each drive takes a fresh group from the route's ring of ten. Only
 // crossed stops are consumed. Braking and reversing do not change seats.
 clear(){
  this.plan=[];this.live.length=0;this.seats.fill(0);
  this.active=null;this.count=0;this.time=-1;this.noticeUntil=0;this.memory=PAL_HATS.map(()=>({}));
  this.car=null;this.route=-1
 }
 begin(car,route,id){
  this.clear();
  this.car=car;this.route=route;
  const turn=this.turns[route]++%5;
  const order=PAL_ORDER[route],front=PICKUPS[route][0][1];
  this.plan=PICKUPS[route].map(([s,side],i)=>{
   const slot=i&1?-front:front;
   const hat=order[(turn*4+i)%order.length],size=car.rad*HAT_FIT[hat];
   let w=width(s);
   const d=route===NIGHT?5.147:route===COAST?w-1.56:route===WINTER?w-1.089:max(2.22,w-.938);
   const x=centre(s)+side*d;
   const [sx,y,z]=ROOF_SAMPLES[id][i>>1];
   return {i,id:hat,side,slot,s,size,base:[x,roadH(x,s),-s],seat:[slot*sx,y,z]}
  });
  this.trackHud(true)
 }
 trackHud(reset=false){
  const tag=$('riderCount');
  if(!tag)return;
  tag.textContent=this.count+' / 4';
  const nodes=$('stops').children,total=METRES[END];
  for(let i=0;i<4;i++){
   if(reset)nodes[i].style.left=(100*progressAt(this.plan[i].s)/total).toFixed(3)+'%';
   nodes[i].classList.toggle('on',i<this.count)
  }
  $('riderMeter').setAttribute('aria-label','车顶伙伴 '+this.count+' 位，共 4 位');
  $('catchName').textContent='';
  $('catchNote').classList.remove('show');
  if(!reset&&this.active){
   $('catchName').textContent=PAL_HATS[this.active.stop.id];
   $('catchTotal').textContent=this.count+' / 4';
   $('catchNote').classList.add('show')
  }
 }
 progress(game,dt){
  const c=game.car;
  if(this.car!==c||this.route!==MAP)return dt;
  if(this.noticeUntil&&game.elapsed>=this.noticeUntil){
   this.noticeUntil=0;$('catchNote').classList.remove('show')
  }
  if(!this.active&&this.count<4){
   let p=this.plan[this.count];
   // Restore the appropriate seats when seeking in the scene inspector.
   if(REVIEW&&c.s>p.s+3){
    while(this.count<4&&c.s>this.plan[this.count].s+3)this.count++;
    this.trackHud(true);p=this.plan[this.count]
   }
   if(p&&c.v>=0&&c.s>=p.s-3.214-max(0,c.v)*.224){
    this.active={stop:p,time:0,landed:false};
    game.audio.palCue('find',p)
    this.frontAngle=null;
    $('notice').classList.remove('on')
   }
  }
  const f=this.active;if(!f)return dt;
  const before=f.time;f.time+=dt;
  if(before<LEAP_AT&&f.time>=LEAP_AT)game.audio.palCue('leap',f.stop);
  if(!f.landed&&f.time>=LANDED_AT){
   f.landed=true;this.count=f.stop.i+1;this.noticeUntil=game.elapsed+2.12;this.trackHud();
   game.audio.palCue('land',f.stop)
  }
  if(f.time>=SHOT_END){
   this.active=null;return dt
  }
  // Stretch the moment of contact, not the input loop. World and wheels
  // slow together; the close camera and the leap keep their own clock.
  const k=smooth(0,.294,f.time)*(1.-smooth(1.67,2.642,f.time));
  return dt*mix(1.,.084,k)
 }
 // One analytic trajectory feeds the lens, mesh, ground contact and shadow.
 // Lateral motion starts after lift-off; gravity brings the toy down on a
 // moving seat, with a small damped second hop and a settling hat.
 motion(stop,car,time){
  const {id,base,seat,size,i}=stop;
  const film=this.active&&this.active.stop===stop?this.active:null;
  const t=film?film.time:i<this.count?10:-1;
  const span=LANDED_AT-LEAP_AT;
  const u=clamp((t-LEAP_AT)/span),v=u*u*(3.-2.*u);
  const flying=u>0&&u<1,riding=u>=1;
  const under=vec(car.body,seat);
  const age=t-LANDED_AT;
  const crouch=smooth(.601,.802,t)*(1.-smooth(.802,.914,t));
  const shock=age>=0?exp(-8.6*age)*sin(age*23.83+.61):0;
  const lift=clamp(age/.294),after=smooth(.19,.56,age);
  const flutter=.003+.064*smooth(0,9.4,abs(car.v));
  const phase=TAU*(time*(1.425+.047*i)+.328*i)+id;
  const dance=.5-.5*cos(phase);
  const idle=sin(time*3.748+id*1.31);
  const height=riding?(.082*4*lift*(1-lift))+after*flutter*dance:
   flying?1.537*4*u*(1-u):.023*(.5+.5*idle)*(1-crouch);
  const press=1-.178*crouch-.144*shock+.062*sin(PI*u)+
   (riding?after*.028*(2*dance-1):.023*idle*(1.-v));
  const foot=vlerp(base,under,v),pos=foot.slice();
  pos[1]=mix(base[1],under[1],u)+size*(.963*press)+height;
  const aim=add(pos,[0,size*HAT_MID[id],0]);
  return {stop,t,u,v,flying,riding,press,shock,phase,foot,height,pos,aim}
 }
 // Dolly in from the driver's current shot, follow the arc, then hand
 // back to the original camera. Logarithmic radius gives a gentle settle
 // on the close-up even when the player was using the overhead view.
 tracking(base,game){
  if(!this.active||game.state==='photo')return base;
  const car=game.car,aspect=base.aspect,p=this.active.stop;
  const a=this.motion(p,car,game.time),t=a.t;
  const weight=smooth(0,.669,t)*(1.-smooth(2.003,SHOT_END,t));
  if(weight<=0)return base;
  const angle=roadAngle(p.s),scope=aspect*(game.side?.5:1);
  if(this.frontAngle==null){
   const p0=vec(car.inv,base.p);this.frontAngle=p0[2]<-1.25
  }
  const front=this.frontAngle;
  const follow=smooth(.902,1.797,t);
  const viewYaw=car.yaw+near(car.yaw,angle)*(1.-follow)+(front?PI:0);
  const throughRow=front===(p.i>=2);
  let yaw=viewYaw+mix(-.286*p.side,(throughRow?.484:.323)*p.slot,follow)*(front?-1:1);
  const aim=a.aim;
  const q=smooth(.783,1.365,t)*(1.-smooth(1.38,1.91,t));
  const pitch=.117+q*.177+follow*(throughRow?.349:.297);
  const reach=p.size*(8.07+q*2.22+follow*1.39)*max(1,.867/scope);
  const zoom=2*atan(2.274/8.07);
  const source=sub(base.p,base.look);
  const spin=atan2(source[0],source[2]),bank=atan2(source[1],hypot(source[0],source[2]));
  const dist=len(source),boom=Math.pow(reach/dist,weight)*dist;
  const arc=4*weight*(1.-weight);
  // Lead the eye around occupied seats before descending, with a
  // slightly taller arc if the driver is hugging the same shoulder.
  const arriving=1.-follow;
  const towards=vec(car.inv,p.base)[0]*p.side;
  const tight=smooth(2.59,.78,towards);
  let focus=vlerp(base.look,aim,weight+.169*arc*arriving);
  const az=spin+near(spin,yaw)*weight,el=mix(bank,pitch,weight)+.192*arc;
  const dir=[sin(az)*cos(el),sin(el),cos(az)*cos(el)];
  let eye=mad(focus,dir,boom);
  const swing=arriving*arc;
  const around=clamp(p.side*(p.base[0]-eye[0]),0,2.48)*p.side*.4*swing;
  eye[0]+=around*cos(angle);eye[2]-=around*sin(angle);
  eye[1]+=swing*(.552+1.236*tight);
  // At the road edge keep the short lens in front of the bumper. This
  // accounts for steering as well as the lateral offset of all three cars.
  const local=vec(car.inv,eye);
  if(local[1]<2.78&&abs(local[0])<1.847&&abs(local[2])<3.77){
   const floor=smooth(1.847,1.076,abs(local[0]))*smooth(3.77,2.794,abs(local[2]));
   eye[1]+=floor*((2.272+.508*swing)-local[1])
  }
  eye[1]=max(eye[1],roadH(eye[0],-eye[2])+.207);
  const cam=viewScene(eye,focus,mix(base.angle,zoom,weight),aspect,151,up,mix(.14,.041,weight));
  cam.companion=weight>.624;cam.closeFocus=weight;
  cam.focusZ=max(.13,len(sub(eye,focus))+mix(base.focusZ-dist,-.694*p.size,weight));
  cam.aperture=mix(base.aperture,game.dof*.827,weight);cam.tilt=mix(base.tilt,.126,weight);cam.exposure=base.exposure;
  return offsetView(cam,base.proj[8],base.proj[9])
 }
 options(){
  return this.live.filter(p=>p.riding||p.flying||abs(p.slot)<13.4||p.stop===this.active?.stop)
 }
 // Orbit a frozen pose. Keep the lens above the roof when the model is
 // already seated and on the road side of the verge for a waiting friend.
 portrait(lens,aspect,game){
  const pal=this.live.find(a=>a.id===lens.subject);
  if(!pal)return;
  const target=pal.aim;
  const yaw=atan2(pal.pose[8],pal.pose[10])+lens.orbitX*RAD;
  const pitch=clamp(.103+.398*pal.pose[9]+lens.orbitY*RAD,pal.riding?.122:-.09,1.27);
  const dir=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
  const frame=pal.size*max(2.322,1.994/aspect)*lens.zoom;
  const dist=pal.size*7.81*lens.zoom;
  const a=vec(game.car.inv,target),b=vec(game.car.inv,dir,0);
  let near=dist;
  for(let j=1;j<=16;j++){
   const t=dist*j/16;
   const s=-target[2]-dir[2]*t,x=target[0]+t*dir[0];
   const shoulder=x-centre(s);
   let blocked=!pal.riding&&abs(a[0]+t*b[0])<1.233&&abs(a[2]+t*b[2])<2.794&&a[1]+t*b[1]<1.94;
   if(MAP===NIGHT)blocked||=shoulder< -5.812||shoulder>1.29;
   else blocked||=abs(shoulder)>width(s)-.16;
   if(pal.riding){
    const v=mad(target,dir,t);
    blocked||=this.live.some(o=>o!==pal&&o.riding&&len(sub(o.aim,v))<o.size*1.44);
   }
   if(blocked){near=max(.614,t-dist/16);break}
  }
  const eye=mad(target,dir,near);
  eye[1]=max(eye[1],roadH(eye[0],-eye[2])+.142);
  const cam=viewScene(eye,target,2*atan(frame/near),aspect,107,up,.045);
  cam.companion=true;
  cam.focusZ=max(.21,len(sub(target,eye))-pal.size*.71+lens.refocus*.147);
  cam.aperture=game.dof;cam.tilt=.173;cam.exposure=game.exposure;
  return cam
 }
 step(cam,car,t,config){
  const current=this.live;
  if(['photo','pause','prefs'].includes(config.state)&&current.length&&this.time===t&&car===this.car&&this.route===MAP)return;
  current.length=0;
  this.seats.fill(0);
  if(this.car!==car||this.route!==MAP||!this.plan.length)return;
  const dt=max(0,t-this.time);this.time=t;
  for(let stop of this.plan){
   const {id,i,seat,base,side}=stop;
   const crossing=this.active?.stop===stop,ds=stop.s-car.s;
   if(i>=this.count&&!crossing&&(ds>26.1||ds< -3.9))continue;
   const a=this.motion(stop,car,t),mem=this.memory[id];
   const {u,pos,aim,height,foot,press,shock,phase,riding,flying}=a;
   const size=stop.size*(riding||crossing?1:smooth(26.1,20.5,ds));
   const toEye=sub(cam.p,pos),seed=id*2.39996;
   const gaze=atan2(toEye[0],toEye[2]),dev=atan2(toEye[1],hypot(toEye[0],toEye[2]));
   let yaw=gaze+.074*sin(t*2.647+seed);
   if(!riding&&!crossing){
    const face=atan2(car.p[0]-pos[0],car.p[2]-pos[2]);
    yaw+=.362*near(yaw,face)
   }
   if(mem.yaw!=null&&dt>0&&dt<.25&&!crossing)yaw=mem.yaw+near(mem.yaw,yaw)*(1-exp(-dt*18.6));
   mem.yaw=yaw;
   const pitch=-clamp(dev*.794,-.157,.786)+.04*sin(phase+.37);
   const roll=.065*sin(.5*phase)+.049*cos(4.1*t+seed)+.23*side*sin(TAU*u)+.23*shock;
   const blink=abs(((t+id*.751)%(3.763+.383*sin(seed)))-1.636);
   const lid=crossing?1-.923*(1-smooth(.004,.078,abs(a.t-.772))):.075+.925*smooth(.011,.092,blink);
   const wing=.204+.187*sin(phase+.77)+.965*sin(PI*u)-.371*shock;
   const wave=riding?.78*smooth(.56,.984,cos(1.347*t+seed)):.891+.164*cos(5.9*t);
   const hello=wave*(.691+.384*sin(12.73*t+seed))*(1.-sin(PI*u));
   const sway=[-.47*roll-.043*sin(phase-.48),.016*sin(phase-1.37)+.039*shock,wing-.174*sin(phase)+(side>0?hello:0),sin(3.53*t+seed)];
   const pal={id,i,side,stop,slot:riding||flying?seat[2]:ds,aim,foot,pos,height,size,pose:transform(pos,yaw,pitch,roll),act:[size,press,lid,wing+(side<0?hello:0)],sway,riding,flying,u};
   current.push(pal);
   if(riding||u>.78){
    this.seats.set([seat[0],seat[1],seat[2],smooth(.78,1.,u)/(1.+6.4*height)],i*4)
   }
  }
 }
 shadows(cam){
  const r=this.r,g=r.g,m=this.shade,b=m.buf;
  const [lx,ly,lz]=r.sun,l=max(.001,hypot(lx,lz)),ux=lx/l,uz=lz/l;
  let n=0;
  const patch=(x,z,alpha,w,h)=>{
   const y=roadH(x,-z),j=12*n++;
   const a=(roadH(x+.155,-z)-roadH(x-.155,-z))/.31;
   const c=(roadH(x,-z-.155)-roadH(x,-z+.155))/.31;
   b.set([x,y+(MAP===NIGHT?.010:.027),z,alpha,ux,uz,w,h,clamp(a,-.38,.38),clamp(c,-.38,.38),0,0],j)
  };
  for(const pal of this.visible){
   if(pal.riding||pal.u>.52)continue;
   const [x,y,z]=pal.foot,k=pal.size,h=pal.height+pal.u*1.59;
   patch(x,z,(MAP===NIGHT?.914:.773)/(1.+3.58*h),k*1.99+h*.473,k*1.87+h*.454)
  }
  if(!n)return;
  this.decal.use().each(r.shared).set('VP',cam.m);
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
  m.setInstances(b,n);r.solid(m,n);
  g.depthMask(true);g.disable(g.BLEND)
 }
 draw(cam,pass){
  const r=this.r,g=r.g;
  let vis=this.visible||(this.visible=[]);vis.length=0;
  for(let pal of this.live){
   const [u,v,z]=project(cam,pal.pos),q=2.29*pal.size;
   if(z<=.066||abs(u)>1+q*cam.proj[0]/z||abs(v)>1+q*cam.proj[5]/z)continue;
   if(pass&&MAP!==NIGHT&&pal.pos[1]<r.shared.planeY-.8)continue;
   pal.px=pal.size*r.height*cam.proj[5]/z;
   vis.push(pal)
  }
  if(!vis.length)return;
  if(!pass)this.shadows(cam);
  const P=this.costume.use().each(r.shared).each({VP:cam.m,observer:cam.p,pass,lampMap:11});
  for(let pal of vis){
   P.set('pose',pal.pose).set('act',pal.act).set('sway',pal.sway);
   r.solid(this.coat);
   if(!pass&&pal.px>18)r.solid(this.locks);
   if(!pass&&pal.px>116){
    r.solid(this.nap)
   }
   r.solid(this.hats[pal.id])
  }
 }
}
