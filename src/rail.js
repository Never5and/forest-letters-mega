// Street-level details for the tram corridor. All shop furniture is actual
// depth-tested geometry in the eye, planar and car-paint views.
function streetStall(type){
 const m=new MeshData(),R=rnd(2267+type*313);
 const jadePaint=[.087,.446,.329],rust=[.757,.172,.071],steel=[.664,.663,.623],paper=[1,.927,.793],silver=[.472,.54,.603];
 const board=[.682,.462,.238],sepia=[.332,.176,.091];
 const B=(x,y,z,w,h,d,c,k=44)=>box(m,[x,y,z],[w,h,d],c,k);
 const canopy=[jadePaint,rust,[.142,.326,.635]][type];
 const fruit=type===0,flower=type===1;
 const pitch=fruit?.31:flower?.236:.03;
 // Folded canvas canopy with scalloped edge, ribs, fluorescent lamp and posts.
 const cloth=(u,v)=>{
  let ox=u*3.06-1.53,z=.85*v;
  return [ox,2.871-.548*v+.039*cos(u*Math.PI*18)-.036*(1.-sqnum(u*2-1)),z-.57]
 };
 for(let i=0;i<9;i++){
  let panel=i%2?mul(canopy,.924):fruit?canopy:mul(paper,.873);
  m.grid(4,3,(u,v)=>{
   let pt=cloth((i+u)/9,v),n=unit([.798*sin(u*TAU),.8,.578]);
   m.v(pt,n,u,v,panel,44)
  });
  m.grid(6,1,(u,v)=>{
   let pt=mad(cloth((i+u)/9,1),up,-v*(.178+.064*sin(PI*u)));
   m.v(pt,axisZ,u,v,panel,44)
  })
 }
 for(let x of [-1.391,1.391]){
  mast(m,[x,.093,-.41],[x,2.841,-.41],.028,silver,7,8);
  mast(m,[x,2.74,-.42],[x,2.348,.289],.022,silver,7,8);
  mast(m,[x,1.854,-.408],[x,2.416,.166],.015,silver,7,7)
 }
 B(0,2.391,-.309,2.802,.092,.19,ink,33);
 B(0,2.327,-.309,2.68,.071,.12,fruit?[1.,.74,.42]:paper,53);
 B(0,.519,.025,2.676,.678,.986,canopy);
 for(let i=0;i<11;i++)B(-1.27+i*.256,.557,.526,.025,.61,.037,mul(canopy,.721));
 for(let x of [-1.177,1.177])for(let s of [-1,1]){
  const q=[x,.204,s*.369];
  mast(m,add(q,[0,0,-.056]),add(q,[0,0,.056]),.207,ink,33,14);
  mast(m,add(q,[0,0,.059]),add(q,[0,0,.081]),.129,steel,7,13)
 }
 B(0,.919,.019,2.873,.145,1.123,fruit?board:steel,fruit?33:7);
 for(let x of [-1.275,1.275])B(x,.483,.525,.077,.729,.051,steel,7);
 if(fruit||flower){
  const palette=fruit?[[1.,.411,.054],[.697,.814,.113],[.912,.102,.067]]:[[.983,.533,.639],[1.,.796,.366],[.976,.584,.986]];
  for(let j=0;j<3;j++){
   let x0=(j-1)*.935;
   let color=palette[j];
   let M=transform([x0,1.091,.015],0,pitch);
   box(m,zero,[.922,.071,.849],sepia,33,M);
   for(let s of [-1,1]){
    box(m,[.451*s,.088,0],[.039,.142,.871],board,33,M);
    box(m,[0,.088,.41*s],[.917,.136,.046],board,33,M)
   }
   for(let x=0;x<5;x++)for(let y=0;y<4;y++){
    let p=vec(M,[(x-2)*.164+R(-.014,.014),.134,(y-1.5)*.181+R(-.014,.014)]);
    if(fruit){
     let k=R(.069,.092);
     ellipsoid(m,p,[k,k*(j===1?1.14:.967),k],mul(color,R(.791,1.174)),56,I,8,5);
     if(R()<.36)ellipsoid(m,mad(p,up,k),[k*.51,.016,.031],jadePaint,33,I,6,3)
    }else{
     let q=mad(p,up,R(.19,.416));
     mast(m,p,q,.056,[.131,.323,.109],33,5,.016);
     ellipsoid(m,q,[.089,.097,.088],mul(color,R(.871,1.073)),56,I,7,4);
     ellipsoid(m,mad(q,up,.062),[.051,.063,.05],mul(paper,.813),56,I,6,3)
    }
   }
   box(m,[x0+.196,1.214,.44],[.228,.152,.011],paper,33);
   box(m,[x0+.204,1.217,.449],[.161,.034,.008],rust,33)
  }
 }else{
  // A trolley with bamboo steamers, handles and a stack of porcelain bowls.
  for(let k=0;k<4;k++){
   let p=[(k-1.5)*.672,.98,0],h=1+(k*5)%4;
   for(let i=0;i<h;i++){
    let y=i*.162;
    mast(m,mad(p,up,y),mad(p,up,y+.169),.309,mul(board,.891+R()*.148),33,18);
    hoop(m,mad(p,up,y+.064),.309,.014,sepia,33,18)
   }
   let top=mad(p,up,.161*h);
   mast(m,top,mad(top,up,.059),.322,board,33,18);
   hoop(m,mad(top,up,.059),.083,.021,sepia,33,9,1,0,PI)
  }
  for(let x of [-.74,.74])for(let j=0;j<5;j++){
   let p=[x,.99+j*.068,.391];
   mast(m,p,mad(p,up,.114),.074,paper,44,10,.143);
   hoop(m,mad(p,up,.104),.14,.007,[.212,.316,.691],44,12)
  }
 }
 return m.pack()
}
function columnPost(){
 const m=new MeshData(),body=[.096,.477,.374],gilt=[.917,.733,.353],grey=[.143,.185,.198];
 lathe(m,zero,[[-.08,.438],[.14,.448,grey,7],[.231,.343],[1.517,.343],[1.625,.441],[1.755,.445],[1.941,.066]],body,44,26);
 for(let h of [.242,1.51,1.676])hoop(m,[0,h,0],h>1.6?.444:.348,.016,gilt,7,24);
 box(m,[0,1.337,.328],[.497,.169,.09],ink,33);
 box(m,[0,1.421,.385],[.55,.057,.189],body,44);
 box(m,[0,.821,.333],[.421,.649,.067],body,44);
 box(m,[0,.867,.378],[.316,.282,.017],[.944,.866,.706],33);
 for(let j=0;j<6;j++)box(m,[0,.951-j*.037,.388],[.24-j*.005,.011,.004],ink,33);
 for(let s of [-1,1])beam(m,[s*.111,1.141,.38],[0,1.061,.38],.012,.014,gilt,7,axisZ)
 return m.pack()
}
// Deep delivery counter, window frames, parcel shelves, mail slots.
function postInterior(){
 let m=new MeshData(),bottle=[.063,.368,.289],pearl=[.813,.861,.768],timber=[.536,.335,.174],shadow=[.121,.161,.154],metal=[.536,.568,.534];
 const B=(x,y,z,w,h,d,c,k=33)=>box(m,[x,y,z],[w,h,d],c,k);
 const makeParcel=(x,y,z,w,h,c)=>{
  B(x,y,z,w,h,.314,c);B(x,y,z+.161,.057,h,.019,[.856,.677,.451]);
  B(x+w*.26,y+.037,z+.165,.133,.073,.013,pearl)
 };
 const R=rnd(3908);
 for(let j=-1;j<=1;j++){
  const x=j*3.872;
  B(x,1.984,-.157,3.481,3.202,.153,[.647,.777,.706],57);
  B(x,.14,.51,3.58,.141,1.537,pearl,31);
  B(x,3.049,.574,3.6,.584,.439,bottle,44);
  B(x,2.847,.83,3.541,.069,.046,[.944,.872,.671],53);
  if(j===1){
   for(let k=0;k<6;k++){
    let X=x-1.363+k*.546;
    for(let y=0;y<6;y++){
     const H=.489+y*.328;
     B(X,H,.019,.523,.31,.117,y<2?bottle:metal,44);
     B(X,H+.076,.085,.237,.043,.043,shadow);
     B(X+.156,H-.022,.086,.066,.052,.042,pearl);
    }
   }
  }else{
   for(let row=0;row<3;row++){
    let y=1.28+row*.48;
    B(x,y,.076,3.13,.064,.482,timber);
    for(let k=0;k<5;k++){
     let h=R(.228,.41);
     makeParcel(x-1.245+k*.621,y+.032+h*.5,.097,R(.418,.598),h,mul(timber,R(.823,1.52)))
    }
   }
   B(x,.622,.464,3.19,.925,.681,bottle,44);B(x,1.083,.492,3.31,.079,.941,pearl);
   for(let k of [-1,1]){
    B(x+k*.85,1.377,.623,.058,.589,.062,metal,7);
    B(x+k*.85,1.537,.617,.563,.356,.053,shadow);
    B(x+k*.85,1.53,.651,.505,.294,.031,[.359,.616,.626],43)
   }
  }
  for(let k of [-1.664,-.544,.544,1.664]){
   B(x+k,1.468,.969,.073,2.54,.066,bottle,7)
  }
  B(x,2.37,.965,3.42,.084,.064,bottle,7);
  B(x,.679,.966,3.414,.073,.083,bottle,7);
  B(x,1.392,.993,.137,.369,.036,metal,7)
 }
 return m.pack()
}
// Double-sided projecting neon emblems with actual bent tube geometry.
function nightBadge(id){
 let m=new MeshData(),bracket=[.241,.222,.211];
 let bright=id===0?[.997,.262,.142]:[.392,.771,.993],rim=id===0?[1.,.62,.167]:[.926,.094,.563];
 for(let y of [-.611,.611])box(m,[.886,y,0],[1.873,.056,.108],bracket,7);
 for(let side of [-1,1]){
  let z=side*.078;
  const path=(xz,col=bright,size=.027)=>{
   let p=xz.map(([x,y])=>[x,y,z]);tube(m,p,p.map(()=>size),7,col,59)
  };
  hoop(m,[0,0,z],.918,.032,rim,59,41,1);
  hoop(m,[0,0,z],.84,.017,bright,59,39,1);
  if(id===0){
   path([[-.56,.097],[-.52,-.11],[-.43,-.32],[-.25,-.42],[.23,-.42],[.41,-.319],[.5,-.11],[.54,.097],[-.56,.097]]);
   path([[.51,.069],[.63,.049],[.691,-.024],[.64,-.175],[.454,-.204]],rim);
   for(let x of [-.253,.017,.284])path([[x,.186],[x-.047,.264],[x-.016,.399],[x+.053,.482],[x,.603]],rim,.022);
   path([[-.447,-.532],[.447,-.532]],bright,.021)
  }else{
   path([[-.579,.41],[-.579,-.41],[.579,-.41],[.579,.41],[-.579,.41]],rim);
   path([[-.555,.373],[0,-.077],[.555,.372]]);
   for(let x of [-1,1])path([[x*.556,-.37],[x*.183,.056]],bright,.022)
  }
 }
 return m.pack()
}

// Footcrossing above the tram cables. Ribbed roof, twin lift cores,
// service conduits, balustrades and luminous station signs.
function footway(){
 const m=new MeshData(),blue=[.176,.371,.416],paint=[.521,.674,.684],concrete=[.565,.564,.543],bulb=[.982,.906,.709];
 const B=(p,s,c,k=33)=>box(m,p,s,c,k);
 B([0,8.534,0],[17.55,.669,3.074],concrete,30);
 for(let z of [-1.42,0,1.42])B([0,8.323,z],[17.66,.421,.229],blue,7);
 for(let i=-6;i<=6;i++){
  let x=i*1.308;
  B([x,8.209,0],[.11,.184,2.93],paint,7);
  if(i%2)continue;
  for(let z of [-1.351,1.351]){
   B([x,10.124,z],[.112,2.617,.122],paint,7);
   beam(m,[x,10.47,z],[x,11.35,0],.098,.111,blue,7,right);
  }
  B([x+.652,11.081,0],[1.026,.06,.191],bulb,43);
  B([x+.311,8.181,1.02],[.701,.082,.308],[.98,.775,.431],43)
 }
 for(let side of [-1,1]){
  const x=side*7.799;
  B([x,5.812,0],[1.976,11.4,3.4],blue,31);
  B([x,11.591,0],[2.541,.266,3.91],paint,7);
  for(let d of [-1,1]){
   B([x,5.938,d*1.744],[1.476,10.753,.151],[.217,.387,.438],45);
   for(let h=0;h<7;h++)B([x,.518+h*1.718,d*1.834],[1.63,.071,.086],paint,7);
   for(let k of [-1,0,1])B([x+k*.734,5.83,d*1.826],[.068,10.881,.078],paint,7);
   B([x,.456,d*1.694],[2.16,.767,.453],concrete,39)
  }
  for(let k of [-1,1])B([x-side*1.03,5.793,k*1.601],[.095,10.86,.145],aqua,46);
  B([x-side*1.032,1.625,0],[.188,2.77,1.431],iron,40);
  B([x-side*1.142,3.09,0],[.121,.145,1.477],bulb,55);
  let z=side*1.451;
  B([0,9.372,z],[13.89,.923,.095],blue,44);
  for(let h of [8.987,9.63,9.9])mast(m,[-7,h,z],[7,h,z],.04,paint,7,7);
  for(let i=-32;i<=32;i++)B([i*.208,9.721,z],[.036,.384,.031],iron,7);
  B([0,11.415,z],[17.331,.21,.27],blue,7);
  B([0,11.338,z+side*.144],[16.191,.041,.043],aqua,53);
  B([0,8.52,z+side*.103],[13.746,.33,.251],blue,44);
  B([0,8.381,z+side*.227],[13.745,.036,.047],bulb,43);
  mast(m,[-7,8.094,z*.68],[7,8.094,z*.68],.053,iron,7)
 }
 for(let j=-10;j<11;j++)B([0,11.72-.0031*j*j,j*.174],[18.242,.079,.21],j%2?blue:paint,7);
 for(let x of [-4.314,4.314])lightBox(m,[x,9.316,0],4.47,1.2,3.095,1,x<0?9:12,I,true,60);
 lightBox(m,[0,9.327,0],2.585,1.226,3.126,3,4,I,true,37);
 return m.pack()
}
// Silk lanterns with brass collars, ribs and tassels.
function hangingLights(){
 const m=new MeshData(),fabric=[1,.143,.062],brass=[.861,.414,.098];
 let point=t=>[t*10.047,7.881+t*t*2.18,0];
 for(let i=-20;i<20;i++)mast(m,point(i/20),point((i+1)/20),.021,iron,7,6);
 for(let i=-8;i<=8;i++){
  let p=point(i/9),base=add(p,[0,-.577,0]),c=i%3?fabric:[1.,.412,.081];
  mast(m,p,base,.017,ink,7,5);
  ellipsoid(m,base,[.296,.364,.296],c,61,I,16,12);
  for(let v of [-.327,.331])mast(m,mad(base,up,v-.066),mad(base,up,v+.027),.113,brass,7,13);
  for(let n=0;n<3;n++){
   let k=base[0]+(n-1)*.044;
   mast(m,[k,base[1]-.36,0],[k+.029,base[1]-.587-.071*(n%2),.028],.026,c,42,6)
  }
 }
 return m.pack()
}

// A parked red street cab in the side lanes. Local front faces +Z.
function streetCab(){
 const m=new MeshData(),red=[.865,.071,.052],silver=[.845,.885,.881],
   black=[.039,.044,.049],glass=[.069,.181,.25],trim=[.495,.574,.618];
 const B=(p,s,c=red,k=44)=>box(m,p,s,c,k);
 // Rounded shoulders, a gentle fall toward each bumper and the wheel wells.
 const arch=z=>{
  let q=abs(abs(z)-1.39);
  return q<.366?.299+sqrt(.366*.366-q*q):.224
 };
 const cabin=[[.904,.856,1.365,-1.672],[.973,.846,1.27,-1.579],[1.402,.719,.671,-1.133],[1.46,.69,.593,-1.052]];
 for(let dir of [-1,1]){
  m.grid(88,7,(u,v,i,j)=>{
   let z=(u-.5)*4.514;
   let k=smooth(1.98,2.27,abs(z));
   let width=[.827,.858,.877,.883,.879,.867,.828,.737][j]*(1.-k*.069);
   let h=[arch(z),mix(arch(z),.694,.41),.707,.776,.838,.883,.912,.953][j]-.09*k;
   m.v([width*dir,h,z],unit([dir,2.*v**4,sign(z)*k]),u,v,red,44)
  });
  let z=dir*2.259;
  B([0,.604,z],[1.551,.566,.067]);
  B([0,.345,z],[1.642,.203,.142]);
  B([0,.38,z+dir*.081],[1.588,.018,.016],trim,7);
  B([0,.668,z+dir*.052],[1.594,.213,.082],black,33);
  B([0,.523,z+dir*.097],[.523,.132,.032],dir===1?silver:yellow,56);
  for(let k=-2;k<=2;k++)B([0,.68+k*.029,z+dir*.099],[.838,.014,.018],trim,7);
  for(let x of [-.623,.623]){
   B([x,.688,z+dir*.122],[.316,.139,.032],dir===1?[1,.897,.701]:hot,dir===1?53:55);
   B([x*1.186,.696,z+dir*.141],[.051,.162,.019],amber,42);
   B([x,.303,z+dir*.077],[.192,.056,.023],black,7)
  }
  for(let [a,b,h,kind]of [[-2.252,-1.536,.938,44],[1.24,2.252,.935,44]]){
   m.grid(10,6,(u,v)=>{
    let z=mix(a,b,v);
    m.v([dir*.831*u,h-.092*smooth(1.62,2.265,abs(z))-.022*u*u,z],up,u,v,red,kind)
   })
  }
  m.grid(16,3,(u,v,i,j)=>{
   let p=cabin[j];
   m.v([dir*p[1],p[0],mix(p[3],p[2],u)],[dir,0,0],u,v,glass,45)
  });
  m.grid(12,3,(u,v,i,j)=>{
   let p=cabin[j];m.v([p[1]*(2*u-1),p[0],dir>0?p[2]:p[3]],unit([0,.72,dir]),u,v,glass,45)
  });
  for(let i of [2,3]){
   const b=cabin[0],t=cabin[3];
   beam(m,[dir*b[1],b[0],b[i]],[dir*t[1],t[0],t[i]],.092,.09,silver,7,right)
  }
  beam(m,[dir*.855,.924,-.194],[dir*.713,1.446,-.183],.089,.127,black,7);
  B([dir*.861,.903,-.081],[.029,.041,2.922],trim,7);
  B([dir*.878,.556,-.081],[.018,.034,1.84],black,7);
  for(let z of [-.894,.061])B([dir*.883,.803,z],[.046,.042,.212],silver,7);
  ellipsoid(m,[dir*.957,.979,1.152],[.126,.067,.077],black,44);
  for(let z of [-1.39,1.39]){
   const hub=[dir*.824,.319,z];
   mast(m,[dir*.611,.319,z],hub,.319,black,33,32);
   mast(m,hub,[dir*.866,.319,z],.315,black,33,32,.283);
   mast(m,[dir*.865,.319,z],[dir*.879,.319,z],.2,trim,7,28);
   mast(m,[dir*.878,.319,z],[dir*.89,.319,z],.074,silver,7,20);
   for(let j=0;j<8;j++){
    let y=.319+.132*sin(PI*.25*j),q=z+.132*cos(PI*.25*j);
    mast(m,[dir*.878,y,q],[dir*.882,y,q],.031,black,7,7)
   }
  }
 }
 // Silver roof and individual strokes of the illuminated roof flag.
 B([0,1.46,-.237],[1.411,.073,1.711],silver,7);
 B([0,1.582,.042],[.578,.16,.224],[1.,.957,.853],43);
 const marks=['111010010010010','010101111101101','101101010101101','111010010010111'];
 for(let i=0;i<4;i++)for(let j=0;j<15;j++){
  if(marks[i][j]==='1')B([(i-1.5)*.117+(j%3-1)*.021,1.581+(2-floor(j/3))*.024,.158],[.023,.025,.01],[.499,.011,.008],33)
 }
 B([0,.258,0],[1.445,.131,4.212],black,33);
 return m.pack()
}
