// Arcades and shop interiors. Coordinates are in each building's own frame:
// +Z is towards the tracks. Windows are separate, so that they can reflect
// the opposite frontage without blocking the opaque racks or passing trams.
function shopKit(index){
 const m=new MeshData(),pane=new MeshData(),R=rnd(52432+index*365);
 const brass=[.779,.559,.303],black=[.096,.118,.127],bean=[.293,.165,.086],
  tile=[.823,.752,.619],ceramic=[.937,.903,.785],silver=[.548,.567,.553],sage=[.237,.447,.389],
  red=[.724,.123,.068],paper=[.923,.835,.552],pine=[.181,.271,.211];
 const B=(x,y,z,w,h,d,c,k=64)=>box(m,[x,y,z],[w,h,d],c,k);
 const pole=(x,y,z,h,r,c,k=64,n=9,top=r)=>mast(m,[x,y,z],[x,y+h,z],r,c,k,n,top);
 const jars=[red,brass,tile,[.189,.357,.452],black,[.81,.32,.158],sage,bean,ceramic];
 for(let i=0;i<3;i++){
  if(i===2&&index%5===3)continue;
  const x=i*3.877-3.879,t=(index*3+i)%8;
  const cafe=t===0||t===2||t===6,records=t===3||t===7,bread=t===4||t===5;
  const trim=[sage,black,red,bean,brass,red,bean,silver][t],lamp=records?[.692,.891,.979]:[1,.737,.497];
  const P=(u,v,w)=>[x+u,v,w];
  // Recessed tile reveals, threshold, rails, handles and hydraulic arm.
  B(x,.167,-1.627,3.844,.168,2.855,silver,30);
  B(x,3.531,-1.618,3.844,.139,2.868,bean,64);
  for(let sign of [-1,1]){
   B(x+sign*1.846,1.89,-1.842,.128,3.357,2.473,trim,64);
   B(x+sign*1.753,1.79,-.645,.048,2.706,.032,brass,7);
   B(x+sign*1.756,1.486,-1.77,.061,.072,2.083,tile,64);
   pole(x+.486*sign,1.12,-.623,.531,.021,brass,7,10);
   for(let h of [1.145,1.621])B(x+.486*sign,h,-.668,.042,.043,.146,brass,7)
  }
  B(x,2.602,-.632,1.096,.092,.149,black,33);
  beam(m,P(.33,2.549,-.599),P(.593,2.516,-.806),.026,.034,iron,7);
  B(x,.448,-.571,3.675,.057,.314,trim,7);
  B(x,1.247,-.701,3.553,.033,.028,brass,7);
  for(let v of [-1.194,.019,1.211]){
   pane.grid(1,1,(u,f)=>pane.v(P(v+(u-.5)*1.143,.477+2.891*f,-.722),axisZ,u,f,trim,67));
   B(x+v,2.941,-.76,.971,.027,.032,black,7);
  }
  // Overhead lamps with spun shades and recessed bulbs.
  const h=3.07+R(-.088,.066);
  for(let v of [-1.11,.978]){
   pole(x+v,h,-1.343,3.55-h,.012,black,7,6);
   lathe(m,P(v,h,-1.343),[[.15,.041],[.086,.073],[.05,.102],[-.05,.196],[-.07,.198],[-.073,.147,ceramic,43],[-.026,.004,brass,43]],trim,64,14);
   ellipsoid(m,P(v,h-.076,-1.343),[.071,.048,.071],lamp,53,I,10,4);
  }
  B(x,3.411,-1.988,2.87,.039,.088,lamp,43);
  if(cafe){
   // Glazed tile ice-room counter and four footrail stools.
   B(x,.667,-1.96,3.405,.878,.631,trim);
   B(x,1.122,-1.92,3.534,.111,.836,tile,65);
   B(x,1.081,-1.496,3.529,.027,.026,brass,7);
   for(let j=0;j<20;j++)B(x-1.62+j*.17,.66,-1.626,.031,.801,.047,bean);
   for(let j=0;j<4;j++){
    let u=(j-1.5)*.81;
    lathe(m,P(u,.244,-1.15),[[0,.206],[.044,.169],[.085,.052],[.434,.038],[.497,.128],[.501,.225],[.56,.226,red,64],[.584,.188,red,64],[.587,.001,red,64]],silver,7,14);
    hoop(m,P(u,.482,-1.15),.129,.014,brass,7,12);
    pole(x+u,1.181,-1.706,.09,.058,ceramic,64,10,.081);
    pole(x+u,1.265,-1.706,.008,.079,bean,64,11,.001);
    pole(x+u-.196,1.173,-1.827,.169,.063,red,64,9,.066);
    for(let k=0;k<4;k++)mast(m,P(u-.211+k*.015,1.333,-1.827),P(u-.241+k*.039,1.459+R(0,.047),-1.818),.007,paper,64,5)
   }
   B(x,1.928,-2.181,3.44,.037,.38,bean);
   B(x,1.887,-2.105,3.31,.028,.021,lamp,53);
   for(let j=-3;j<=3;j++){
    const v=x+.46*j;
    B(v,2.352,-2.16,.417,.698,.081,j%2?trim:bean);
    for(let l=0;l<5;l++)B(v,2.53-l*.093,-2.112,R(.124,.297),.021,.009,paper,56);
   }
  }else if(bread){
   // Stepped bakery case. Loaves sit in separate metal trays.
   B(x,.519,-1.743,3.246,.547,1.063,bean);
   for(let u of [-1.58,0,1.58])B(x+u,1.277,-1.341,.051,1.993,.053,brass,7);
   for(let j=0;j<3;j++){
    let y=.858+j*.525,z=-1.536-.213*j;
    B(x,y,z,3.271,.054,.854,silver,7);
    B(x,y-.047,z+.401,3.192,.043,.052,paper,43);
    for(let f=-3;f<=3;f++){
     ellipsoid(m,P(f*.432,y+.127,z+.138),[.189,.106,.133],mul([.84,.46,.143],R(.824,1.19)),64,I,8,5);
     B(x+.433*f,y+.084,z+.407,.108,.062,.018,ceramic,56)
    }
   }
   B(x,2.436,-1.718,3.376,.097,.669,trim);
   B(x,2.37,-1.568,3.192,.038,.128,lamp,53);
   for(let j=0;j<9;j++)B(x-1.409+.351*j,2.679,-1.636,.3,R(.14,.46),.274,jars[(j+t)%9],64)
  }else{
   // Merchandise against individual metal uprights. Different depths,
   // paper bands, handles and warm kick lights keep the parallax readable.
   for(let k of [-1,1]){
    let u=x+1.158*k;
    B(u,1.56,-2.337,1.188,2.441,.2,trim);
    for(let sign of [-1,1])B(u+.598*sign,1.581,-1.88,.056,2.542,.526,silver,7);
    for(let j=0;j<5;j++){
     let h=.476+j*.466;
     B(u,h,-1.962,1.197,.057,.741,trim);
     B(u,h-.047,-1.644,1.067,.024,.046,lamp,43);
     for(let x0=0;x0<7;x0++){
      const X=u-.5+x0*.166,d=R(-2.028,-1.749),c=jars[floor(R(0,9))],H=R(.177,.394);
      B(X,h+.031+H*.5,d,R(.113,.165),H,.142,mul(c,R(.77,1.07)));
      if(R()<.78)B(X,h+.034+H*.69,d+.073,.106,.049,.014,j%2?ceramic:brass,56)
     }
    }
   }
   B(x,.591,-1.339,.904,.721,.386,sage);
   B(x,.989,-1.33,.95,.077,.432,brass,7);
   B(x,1.147,-1.271,.271,.321,.157,black,33);
   B(x,1.163,-1.172,.233,.231,.042,records?aqua:paper,42)
  }
 }
 return [m.pack(),pane.pack()]
}
// Cast brackets, punched grille, compressor, fan and condensate drain.
// Instanced at the actual compressors on the lower street-facing levels.
function roomAir(m,X,Y){
 const metal=[.557,.568,.544],dark=[.107,.136,.144],p=[X+.096,Y,.709];
 const pipe=(x1,y1,x2,y2,r,c=metal,z=.719)=>mast(m,[X+x1,Y+y1,z],[X+x2,Y+y2,z],r,c,7,7);
 for(let y of [-.185,.18])pipe(-.23,y,.391,y,.009);
 for(let u of [-.223,.406])pipe(u,-.183,u,.183,.011);
 const ctr=add(p,[.003,0,.003]);
 for(let k=0;k<4;k++){
  const t=k*PI*.5;
  ellipsoid(m,zero,[.089,.037,.007],dark,7,transform(add(ctr,[cos(t)*.091,sin(t)*.091,0]),0,0,t+.29),8,3)
 }
 for(let k=0;k<=11;k++)pipe(-.205+k*.054,-.182,-.205+k*.054,.182,.0067);
 for(let i=0;i<5;i++)pipe(-.217,-.145+.072*i,.404,-.145+.072*i,.0069);
 for(const s of [-.344,.342]){
  beam(m,[X+s,Y-.31,.653],[X+s,Y-.621,.046],.037,.04,iron,7,right);
  box(m,[X+s,Y-.349,.076],[.064,.632,.049],metal,7)
 }
 tube(m,[[X-.45,Y,.459],[X-.539,Y-.054,.453],[X-.567,Y-.209,.327],[X-.637,Y-.329,.123],[X-.781,Y-.458,-.07]],[.024,.025,.024,.022,.022],7,dark,7)
}
// Service pipes, cantilever brackets, improvised washing poles and coax.
function arcadeTrim(m,id){
 const dark=[.126,.14,.139],tin=[.526,.599,.579],wood=[.423,.307,.194],rust=[.422,.224,.132];
 let R=rnd(6872+id*2999);
 for(let u of [-5.54,5.54]){
  let a=u+.21*sign(u);
  tube(m,[[a,.06,.93],[a,3.03,.93],[a,3.428,1.32],[a,4.837,1.32],[a,5.54,.284],[a,13.947,.284]],[.067,.067,.068,.068,.068,.069],12,tin,7);
  for(let h of [.561,1.74,2.56,4.195,6.81,9.604,12.64])hoop(m,[a,h,h<3?.932:h<5?1.322:.284],.071,.013,rust,7,12)
 }
 for(let x of [-4.51,-1.66,1.41,4.03]){
  line(m,[x-1.56,5.584,.36],[x+1.521,5.335,.425],.014,dark,7,11,R(.364,.87));
  line(m,[x-1.56,5.559,.36],[x+1.451,5.463,.41],.012,dark,7,11,R(.153,.56));
  for(let u of [-.793,.772]){
   beam(m,[x+u,5.031,1.293],[x+u,5.26,.36],.045,.062,rust,7,right);
   box(m,[x+u,4.989,.917],[.061,.057,1.618],tin,7)
  }
 }
 for(let x of [-3.88,0,3.88]){
  const height=3.561;
  for(let s of [-1,1]){
   box(m,[x+s*1.463,height,.029],[.038,.394,.042],tin,33)
  }
  box(m,[x,height-.203,.036],[3.09,.078,.216],dark,7);
  box(m,[x,height-.248,.037],[2.956,.038,.16],id%2?[.8,.957,1.]:[1.,.824,.609],53)
 }
 for(let j=0;j<2;j++){
  let x=(j?1:-1)*(3.853+.133*(id%3)),h=6.92+j*2.89;
  if((j+id)%3!==0){
   for(let u of [-1.211,1.211])mast(m,[x+u,h,.069],[x+u,h,1.36],.024,tin,7,8);
   line(m,[x-1.211,h,1.36],[x+1.211,h,1.36],.019,wood,7,16,.061);
   for(let i=0;i<3;i++){
    let base=R(.28,.57),k=i/3;
    let c=[[.623,.479,.354],[.461,.638,.714],[.856,.791,.69],[.315,.425,.429]][(i+id)%4];
    const d=R(.61,1.16);
    m.grid(10,4,(u,v)=>{
     const q=(u-.5)*base,xx=x-.712+1.415*k+q,ph=i+.87*id+u*13.;
     m.v([xx,h-.055-v*d+.017*sin(4.*u+i),1.359+.031*sin(ph)+.097*v*v],
      unit([-.47*cos(ph),.061,1.]),u,v,c,68)
    });
    for(let side of [-1,1])box(m,[x-.712+1.415*k+side*.37*base,h-.028,1.39],[.036,.113,.038],wood,64)
   }
  }
 }
}
// Drain covers, access plates and tactile surfacing are all independent
// of the road markings. The dark recess remains visible between the slats.
function ironwork(){
 let m=new MeshData(),zinc=[.376,.431,.429],dark=[.077,.096,.093];
 const B=(x,y,z,a,b,c,s,k=7)=>box(m,[x,y,z],[a,b,c],s,k);
 B(0,.016,0,.278,.026,.691,dark,33);
 for(let s of [-1,1]){
  B(.134*s,.032,0,.015,.016,.696,zinc);
  B(0,.032,.334*s,.267,.012,.029,zinc)
 }
 for(let j=-6;j<=6;j++)B(0,.03,j*.05,.264,.016,.021,j%3?zinc:iron);
 B(0,.039,0,.016,.009,.638,zinc);
 return m.pack()
}
function tactile(){
 let m=new MeshData(),c=[.774,.509,.122],q=[.615,.391,.107];
 for(let k=0;k<4;k++){
  let z=-.751+k*.5;
  box(m,[0,.005,z],[.386,.022,.49],q,50);
  for(let l=-1;l<=1;l++)box(m,[l*.114,.017,z],[.046,.015,.415],c,65)
 }
 return m.pack()
}

// Dolly out of the arcade and out of the way of an approaching tram.
// Work in road space regardless of which half of a wide screen is active.
function guardStreet(cam,r){
 const eye=cam.p,at=r.focus,road=centre(-eye[2]);
 let dy=eye[1]-at[1],offset=clamp(eye[0]-road,-5.18,5.18);
 let clearance=0;
 if(offset>-.425){
  // Evaluate the sightline where it crosses the near edge of the track.
  // Projecting by Z becomes singular when the lens looks squarely sideways.
  const lane=at[0]-centre(-at[2]);
  const crossAt=clamp((1.51-lane)/max(.001,offset-lane));
  const view=smooth(7.42,4.31,at[1]+1.32+max(.0,dy-1.32)*crossAt);
  const lo=min(at[2],eye[2]),hi=max(at[2],eye[2]);
  // Ease out of a side-on shot over the closing time of the two vehicles.
  const lead=clamp(8.4+1.24*(5.17+r.vehicle.v),15.4,25.);
  for(let vehicle of r.extras.trams){
   const v=vehicle.geo.list[0];
   const range=max(0,lo-v[2],v[2]-hi);
   const near=smooth(lead,5.03,range);
   clearance=max(clearance,near*view)
  }
  if(clearance>0&&offset>.216){
   // Interpolate an angle on the dolly arc. A straight X lerp changes
   // elevation very quickly near a horizontal view as a tram leaves.
   const span=eye[0]-at[0],radius=hypot(span,dy/sqrt(.737));
   const reach=x=>Math.acos(clamp((road+x-at[0])/max(.01,radius),-1,1));
   offset=at[0]-road+radius*cos(mix(reach(offset),reach(.216),clearance*smooth(-.41,1.42,offset)))
  }
 }
 const x=road+offset;
 if(abs(x-eye[0])<.0001)return cam;
 const h2=max(0,sqnum(eye[0]-at[0])-sqnum(x-at[0]));
 const h=at[1]+sqrt(dy*dy+.737*h2);
 const next=viewScene([x,h,eye[2]],cam.look,cam.angle,cam.aspect,cam.far,up,cam.near);
 next.focusZ=max(.37,cam.focusZ+dot(sub(at,next.p),next.dir)-dot(sub(at,eye),cam.dir));
 next.tilt=cam.tilt;next.aperture=cam.aperture;next.exposure=cam.exposure;next.closeFocus=cam.closeFocus;
 return offsetView(next,cam.proj[8],cam.proj[9])
}
// Double-deck car: skirt vents, poles, window stops, tread plates,
// destination board, rope pulley, bodyside pinstripe and rounded guards.
function tramDetail(m,colour,cream,chrome){
 const brass=[.679,.522,.273],nickel=[.627,.669,.663],dark=[.068,.083,.091],amber=[.922,.465,.126];
 let B=(x,y,z,w,h,d,c,k=7)=>box(m,[x,y,z],[w,h,d],c,k);
 for(let side of [-1,1]){
  const x=side*1.051;
  for(let y of [.814,1.347,2.411,3.001,4.133,4.524])B(x,y,0,.037,.035,8.412,y===.814?brass:nickel,7);
  for(let j=0;j<=9;j++){
   let z=-3.632+j*.807;
   for(let y of [1.643,3.448]){
    B(x*.977,y+.329,z,.058,.024,.713,colour,44);
    B(x*.946,y+.19,z,.044,.06,.661,[.464,.271,.113],64);
    B(x*.987,y-.249,z,.056,.046,.765,nickel);
    if(j%3===1)B(x*.984,y+.041,z+.067,.033,.36,.468,[.135,.231,.281],68)
   }
   for(let y of [.779,1.217,4.209]){
    ellipsoid(m,[x*.993,y,z],[.019,.016,.016],nickel,7,I,7,4)
   }
   B(x*.996,.971,z-.331,.034,.414,.019,chrome,7)
  }
  for(let z of [-3.432,3.426]){
   B(x,.871,z,.081,.115,1.264,dark,8);
   for(let j=0;j<5;j++)B(x*1.041,.828+j*.02,z,.015,.008,1.213,chrome)
  }
  for(let y of [1.359,2.398,3.077,4.053]){
   B(0,y,side*4.18,1.992,.056,.077,nickel);
   for(let a of [-.61,.61])B(a,y+.064,side*4.189,.213,.034,.033,dark)
  }
  for(let a of [-.79,.79]){
   let p=[a,1.444,side*4.301],q=add(p,[a*.51,-.012,side*.167]);
   mast(m,p,q,.021,chrome,7,10);
   ellipsoid(m,q,[.119,.169,.043],dark,44,I,14,8);
   ellipsoid(m,mad(q,axisZ,side*.039),[.091,.141,.011],chrome,7,I,14,6);
   mast(m,[a,1.348,side*4.214],[a,2.348,side*4.216],.017,brass,7,10);
   mast(m,[a,.405,side*4.41],[a,.764,side*4.276],.028,dark,7,10);
   for(let i=0;i<4;i++)B(a*.864,.874+i*.051,4.263*side,.431,.023,.025,dark)
  }
  for(let y of [1.421,3.229]){
   beam(m,[-.41,y,side*4.21],[.272,y+.456,side*4.21],.025,.027,dark,7);
   beam(m,[.092,y+.187,side*4.228],[.538,y+.561,side*4.228],.047,.043,dark,7)
  }
  for(let z of [-3.392,-1.621,.083,1.808,3.582]){
   box(m,[side*.702,4.847,z],[.211,.162,1.041],dark,7);
   for(let l=0;l<6;l++)B(side*.702,4.931,z+(l-2.5)*.158,.245,.046,.023,nickel)
  }
  for(let z of [1.851,-1.851]){
   B(side*.988,.389,z,.16,.118,1.46,dark);
   for(let j=-2;j<=2;j++)B(side*1.044,.478,z+j*.26,.089,.094,.053,nickel)
  }
  // Characteristic multi-piece curved timber bumpers
  for(let y of [.18,.284,.388]){
   let path=[];
   for(let i=0;i<=10;i++){
    let t=i*.1*PI;
    path.push([1.039*cos(t),y,(4.36+.259*sin(t))*side])
   }
   tube(m,path,path.map(()=>.036),8,chrome,7)
  }
 }
}
// Radial flower heads for the stalls under the striped awnings.
function marketRose(m,p,s,col,R){
 const leaf=[.154,.414,.143];
 for(let l=0;l<3;l++){
  let a=R(0,TAU),c=cos(a),d=sin(a);
  m.grid(2,3,(u,v)=>{
   const w=sin(PI*v)*(u-.5)*.09;
   m.v(add(p,[.133*c*v-w*d,-.142+.116*v,.133*d*v+c*w]),unit([c,.533,d]),u,v,leaf,66)
  })
 }
 for(let j=0;j<13;j++){
  const a=j*2.4+R(-.21,.21),c=cos(a),d=sin(a),o=.31+.054*j,k=R(.826,1.077);
  m.grid(3,2,(u,v)=>{
   let z=(u-.5)*s*(.13+.68*v)*o;
   let w=s*(.14+.73*o*v+.91*sqnum(u-.5)*v);
   let h=s*(v*(1.48-.881*o)-.29+.11*cos(u*TAU));
   m.v(add(p,[c*w-d*z,h,d*w+c*z]),unit([c*(1.-v),.28+.75*v,d*(1.-v)]),u,v,mul(col,k*(.67+.33*v)),66)
  })
 }
 ellipsoid(m,p,[s*.45,s*.83,s*.45],mul(col,.87),66,I,7,4)
}
