// Surface and route use the same metre coordinate for the suspension and the generated mesh.
const END=432,BR=202,SPAN=12.8,CHUNK=12,HILL=-2.4;
function centre(s){
 if(MAP)return corridor(s);
 let p=8.9*sin(s*.034-.45)+4.9*cos(s*.064+.12)-2.4*sin(.107*s+.35)+7.8*sin(.018*s+.2);
 const bridge=smooth(41,14,abs(s-BR)),home=smooth(398,428,s);
 p=mix(p,-3+(s-BR)*.051,bridge);
 return mix(p,14+.066*(s-END),home)
}
function rise(s){
 if(MAP)return altitude(s);
 let y=.94*sin(s*.043-.3)+2.35*sin(s*.021+1.28)+.31*sin(s*.117-.45)+.14*cos(s*.22+.2);
 y=mix(y,0,smooth(37,13,abs(s-BR)));
 return mix(y,0.48,smooth(397,426,s))
}
function roadAngle(s){return -atan((centre(s+.15)-centre(s-.15))/.3)}
function width(s){if(MAP)return MAP===NIGHT?5.94:MAP===COAST?5.81+.32*sin(s*.065):4.41+.43*sin(s*.152)+.21*cos(s*.069);return mix(3.84+.32*cos(.132*s)+.29*sin(.247*s+1)+.42*cos(.046*s),3.28,smooth(21,12,abs(s-BR)))+.71*smooth(410,429,s)}
function spanY(s){return .4*max(0,1-((s-BR)/SPAN)**2)}
const STREAM=-1.83;
function ground(s,d){
 if(MAP)return roadProfile(s,d);
 let a=abs(d),w=width(s),bank=smooth(w-.97,w+3.92,a),x=centre(s)+d,b=abs(s-BR);
 let y=rise(s);
 let track=max(0,1-abs(a-1.08)*1.46);
 let profile=.13*noise(x*.43,s*.28)+.066*noise(x*.91,s*.84)+.039*noise(x*2.29,s*2.21)+.017*noise(x*4.45,s*4.28)-.089*track*track+.012*a;
 let far=smooth(4,21,a);
 let vol=1.18+.89*noise(d*.085,s*.083)+.71*noise(x*.23,s*.193)+.36*noise(d*.54,s*.486)+.126*noise(x*1.49,s*1.38);
 let swell=(2.9+3.9*noise(d*.06,s*.037)+1.63*sin(d*.3+s*.093))*far;
 let clearing=smooth(46,19,abs(s-282))*(d>0?.74:.48);
 let hut=smooth(410,425,s)*smooth(461,448,s)*smooth(18,13,a)*(d>0?1:.3);
 let biome=(vol+swell)*(1-clearing)*(1-hut);
 y+=profile*(.695+.305*bank)+bank*biome;
 let cut=smooth(13+min(5,a*.32),6.8+min(3,a*.105)+1.6*sin(x*.26),b);
 y=mix(y,-2.75+.47*noise(x*.18,s*.42)+.2*noise(x*1.38,s*1.39),cut);
 let abb=smooth(16,SPAN-.4,b)*smooth(3.7,3.25,a);
 y=mix(y,min(y,-.018),abb);
 y=mix(y,.48+profile*.12,hut);
 return y
}
function roadH(x,s){
 let d=x-centre(s);
 if(!MAP&&abs(s-BR)<SPAN&&abs(d)<3.7)return spanY(s)+.005*sin((s-BR)*TAU/.4);
 return ground(s,d)
}
function wet(s,d){
 if(MAP)return MAP===NIGHT?.74+.18*noise(d,s*.57):MAP===COAST?smooth(.25,-.012,ground(s,d)):0;
 let a=abs(d),w=width(s);
 let patch=.48*noise(s*.22,d*.43)+.27*noise(d*.94,s*.54)+.14*noise(s*1.8,d*2.11)+.1*noise(s*4,d*6);
 let p=.28*(1-min(1,abs(a-.97)))+.144+.167*cos(.22*s+.4)+.078*sin(.63*s-.27)+.32*exp(-sqnum((s-6.91)/2.75))+.32*exp(-sqnum((s+4.6)/2.81));
 return clamp((patch+p+.145)*1.07)*smooth(w,w-1,a)*smooth(SPAN,SPAN+2,abs(s-BR))
}
function makeGround(s0,isFar=false){
 return groundRows(s0,isFar,false).next().value
}
function* groundRows(s0,isFar,split){
 if(MAP)return yield* routeGround(s0,isFar,split);
 const steps=isFar?13:112,crossway=[];
 for(let tier of [[0,5,isFar?10:56],[5,10,isFar?5:21],[10,21,isFar?5:12],[21,55,isFar?5:10],[55,104,4]]){
  for(let j=0;j<tier[2];j++)crossway.push(mix(tier[0],tier[1],j/tier[2]));
 }
 crossway.push(104);
 let offsets=[...crossway.slice(1).reverse().map(x=>-x),...crossway];
 let w=offsets.length,r=new SurfaceTile(w-1,steps,false);
 for(let j=0;j<=steps;j++){
  let s=s0+CHUNK*j/steps,c=centre(s),widthHere=width(s),heightHere=rise(s);
  for(let i=0;i<w;i++){
   let d=offsets[i],x=c+d,a=abs(d);
   let h=ground(s,d),bank=smooth(widthHere-1.45,widthHere+1.4,a+.85*noise(x*.87,s*.52)+.34*noise(x*3,s*3));
   if(s>416&&d>0)bank*=mix(1,.16,smooth(416,424,s)*smooth(443,437,s)*smooth(8,4,d));
   let moss=clamp(.64+.55*noise(x*.36,s*.33)+.26*noise(s*1.2,x*1.26));
   let occ=clamp(.83+noise(x*.2,s*.27)*.15+.23*(h-heightHere));
   r.point(x,h,-s,d,s,bank,moss,wet(s,d),occ);
  }
  if(split&&j%3===2)yield
 }
 if(split)yield;

 for(let j of [0,steps]){
  let s=s0+CHUNK*j/steps;
  for(let i=0;i<w;i++){
   let k=12*(j*w+i),x=r.a[k],d=offsets[i],e=max(.088,abs(d)*.021);
   let nx=ground(s,d-e)-ground(s,d+e),nz=ground(s+e,x-centre(s+e))-ground(s-e,x-centre(s-e));
   let N=unit([nx,2*e,nz]);r.a[k+3]=N[0];r.a[k+4]=N[1];r.a[k+5]=N[2]
  }
 }
 if(split)yield;
 yield* r.surface(split);
 return yield* r.indexed(split)
}
// All instanced tree prototypes have a visible twisting buttress base, divergent roots and branches.
function tube(mesh,path,radii,segments,col=[1,1,1],kind=0,scale=1,noisy=0,uvScale=1){
 let tangent,prev=null,run=0,side;const rows=path.length,uRepeat=max(1,round(TAU*radii[0]/uvScale));
 for(let y=0;y<rows;y++){
  if(y)run+=len(sub(path[y],path[y-1]));
  tangent=unit(sub(path[min(rows-1,y+1)],path[max(0,y-1)]));
  if(!prev)prev=abs(tangent[1])>.8?right:up;
  let Z=unit(cross(tangent,prev)),X=unit(cross(Z,tangent));prev=X;
  let radius=radii[y];
  for(let i=0;i<=segments;i++){
   let a=TAU*(i/segments)+y*.024*noisy;
   let N=mad(mul(X,cos(a)),Z,sin(a));
   let rr=radius*(1+noisy*(.084*sin(a*5+.12*y)+.042*sin(9*a-.18*y)+.034*cos(13*a+.31*y)));
   let p=mad(path[y],N,rr);
   let q=mesh.v(p,N,uRepeat*i/segments,-run*scale/uvScale,col,kind);
   if(y&&i)mesh.quad(q-segments-2,q-segments-1,q,q-1)
  }
 }
}
// Smooth trunk taper and the side roots are displaced by the same height
// field in the vertex shader. Independent accent meshes share their owner.
function treeProto(id,accent){
 let R=rnd(3791+id*357),S=rnd(8459+id*135),m=new MeshData(),nodes=[],radii=[],nr=id%2?54:48;
 let lean=R(-1.7,1.7),b=R(-1.35,1.35),ht=R(22,31);
 let loft=[[-1.7,1.38],[-.43,1.26],[.03,1.17],[.43,1.02],[1.2,.86],[2.5,.77],[4.6,.706],[7,.66],[9.3,.57],[11.4,.52],[14.8,.43],[17.3,.34],[20,.25],[23,.14],[27,.003]];
 const center=t=>[lean*t+.47*sin(5*t),t*ht,b*t+.3*sin(8*t)];
 for(let i=0;i<loft.length;i++)loft[i][1]*=R(.973,1.03);
 for(let i=0;i<loft.length-1;i++){
  let [y0,r0]=loft[i],[y1,r1]=loft[i+1],k=i<7?4:2;
  let last=loft[max(0,i-1)],next=loft[min(loft.length-1,i+2)];
  let t0=(r1-last[1])/(y1-last[0])*(y1-y0),t1=(next[1]-r0)/(next[0]-y0)*(y1-y0);
  for(let j=0;j<k;j++){
   let t=j/k,g=t*(1.-t),r=mix(r0,r1,t*t*(3.-2.*t))+g*((1.-t)*t0-t*t1);
   nodes.push(center(mix(y0,y1,t)/27));
   radii.push(r*(1.+.013*sin(i*2.8+t*2.8)))
  }
 }
 nodes.push(center(1));radii.push(.003);
 const shade=[R(.8,1.1),1,1];
 tube(m,nodes,radii,nr,shade,0,1,.882,3.41);
 let count=8+id%3;
 for(let k=0;k<count;k++){
  let a=TAU*(k+.24*R(-1,1))/count,l=R(1.52,3.07),h=R(.8,1.94),size=R(.25,.51),P=[],S0=[];
  const root=t=>{
   let angle=a+.132*sin(t*5+k),r=.514+t*l;
   return [cos(angle)*r,h*pow(1.-t,3.812)-t*t*.801+.081*sin(6.*t+k),sin(angle)*r]
  };
  for(let j=0;j<=16;j++){
   let t=j/16;P.push(root(t));S0.push(size*(1.58-1.551*pow(t,.73)))
  }
  tube(m,P,S0,15,[.95,1,1],0,1,.842,2.13);
  let q=mad(root(.319),up,.053),D=[cos(a),0,sin(a)],B=cross(D,up);
  for(let side of [-1,1]){
   let dir=unit(mad(D,B,side*S(.537,1.67))),y=S(.713,1.66);
   let path=[],rad=[];
   for(let j=0;j<9;j++){
    let t=j/8,p=mad(q,dir,t*y);
    p=mad(p,up,.021*sin(8.*t+k)-.372*t*t);
    path.push(mad(p,B,.081*sin(7.1*t)));rad.push(.172*(1.-.981*pow(t,.87)))
   }
   tube(m,path,rad,8,shade,0,1.44,.86,1.03);
   if(k%3!==0){
    let p=mad(path[2],up,.09),t=[S(.201,.318),S(.344,.451),.063];
    ellipsoid(accent,p,[.281,.071,.217],t,43,I,15,7);
    for(let j=0;j<8;j++){
     let x=add(p,[S(-.164,.164),.026,S(-.164,.164)]),axis=mad(up,B,S(-.48,.47));
     let v=mad(x,axis,S(.033,.107));
     mast(accent,x,v,.007,t,43,4,.002);
     ellipsoid(accent,v,[.011,.019,.012],mul(t,1.39),43,I,5,4)
    }
   }
  }
 }
 for(let j=0;j<17;j++){
  let t=R(.25,.81),angle=(j*2.399+id),length=R(1,5.6)*(t<.43?.6:1);
  let o=center(t),dir=[cos(angle),R(.14,.73),sin(angle)];
  let p=mad(o,dir,length*.53),q=mad(o,dir,length);
  p[1]+=.71;q[1]+=R(.1,1.2);
  let rad=length*.053;
  let middle=mad(vlerp(p,q,.41),up,-.133);
  tube(m,[o,mad(o,dir,.4),p,middle,q],[rad*1.62,rad*1.11,rad*.58,rad*.33,.018],10,[1,1,1],0,1,.41,1.5);
  const lateral=unit(cross(dir,up));
  for(let l=0;l<3;l++){
   let k=l%2?1:-1,pt=vlerp(p,q,l*.367),d=unit(mad(dir,lateral,k*1.07)),L=S(.621,1.64);
   let v=mad(mad(pt,d,L),up,S(.15,.9)),mid=mad(vlerp(pt,v,.52),up,-.187);
   tube(m,[pt,mid,v],[.079,.052,.006],6,shade,0,1,.51,1.3);
   mast(m,mid,mad(mad(v,lateral,-k*.347),up,.149),.025,shade,0,4,.004)
  }
 }
 // Longitudinal ridges follow the actual vertices instead of intersecting a
 // cylinder. A shelf colony grows beneath a shaded knot on alternate trees.
 let raw=m.a,at=(y,x)=>{
  let k=12*(y*(nr+1)+x);
  return [raw[k],raw[k+1],raw[k+2]]
 };
 for(let j=0;j<19;j++){
  let row=floor(S(5,19)),u=floor(S(0,nr)),n=floor(S(3,10)),path=[],rad=[];
  for(let k=0;k<=n;k++){
   let x=at(row+k,u);
   path.push(x);rad.push((.087+.031*sin(j))*pow(.014+sin(k/n*PI),.71))
  }
  tube(accent,path,rad,8,[.321,.236,.144],44,1,.698,1.783)
 }
 for(let j=0;j<6;j++){
  let y=floor(S(9,24)),u=floor(S(0,nr)),origin=at(y,u);
  const D=unit([origin[0],0,origin[2]]),B=cross(up,D),M=basis(B,up,D,origin);
  const count=floor(S(2,5));
  for(let i=0;i<count;i++){
   let x=.117*sin(i*4.71+j*1.32),h=.127*i,w=S(.116,.261);
   accent.grid(21,9,(u,v)=>{
    let a=TAU*u,b=(v-.5)*PI,y=sin(b),k=cos(b),r=1.+.043*cos(7.*a+u);
    let p=[x+cos(a)*k*w*r,h+.062*y+.029*k*sin(3.*a),.104+sin(a)*k*w*r*.861];
    let n=unit([cos(a)*k,y*2.72,sin(a)*k]);
    let c=vlerp([.713,.603,.392],[.372,.168,.071],smooth(-.43,.91,y));
    accent.v(vec(M,p),vec(M,n,0),u,v,c,45)
   },true)
  }
 }
 return m.recalc().pack()
}
function smallStone(id){
 let m=new MeshData(),R=rnd(id+68),w=10+id%5,h=6;
 m.grid(w,h,(u,v)=>{
  let a=u*TAU,k=(v-.5)*PI,n=[cos(a)*cos(k),sin(k),sin(a)*cos(k)],r=1+.114*cos(5*a+2*k)+.216*sin(2*a-k)*cos(k)+.036*sin(8.*a+7.*k);
  m.v([n[0]*r,n[1]*.64*r,n[2]*1.2*r],n,u*.16+id*.061,v*.22,[1,1,1],0)
 },true);return m.recalc().pack()
}
// Clustered blades with separate roots and curved tips.
function grassClump(id){
 const m=new MeshData(),R=rnd(734+id*381);
 for(let i=0;i<(id?18:25);i++){
  let a=R(0,TAU),o=R(0,.35),base=[cos(a)*o,-.075,sin(a)*o];
  let h=R(.17,.47)*(id?.79:1),w=R(.008,.031),d=a+R(-1.9,1.9),s=R(.13,.62),tone=R(.73,1.2);
  const dx=cos(d),dz=sin(d),col=[.371*tone,.48*tone,.139*tone];
  const curl=.43+.379*cos(4.61*i+id);
  for(let j=0;j<=5;j++){
   let t=j*.2,rw=w*(1-.978*t*t);
   let reach=h*t*t*(s+curl*.49);
   let p=add(base,[dx*reach,h*(t-.327*curl*t*t*t),dz*reach]);
   let n=unit([-dx,.13+s*t+curl*t*t,-dz]);
   let k=m.v(mad(p,[dz,0,-dx],rw),n,0,t,mul(col,.33+.76*t),1);
   m.v(mad(p,[dz,0,-dx],-rw),n,1,t,mul(col,.4+.89*t),1);
   if(j)m.quad(k-2,k-1,k+1,k)
  }
 }
 return m.pack()
}

// Finish codes used by the small prop and botanical material.
const MAT={paint:0,grass:1,petal:2,pollen:3,spore:4,stem:5,timber:6,brass:7,iron:8,glow:9,shingle:10,stone:11,leaf:12,post:13,window:14,guide:15};
function box(m,p,w,shade,k=0,M=I,tile=1){
 let axes=[right,up,[0,0,1]];
 for(let i=0;i<3;i++)for(let s of [-1,1]){
  let normal=mul(axes[i],s),j=(i+1)%3,l=(i+2)%3,X=mul(axes[j],s*w[j]),Y=mul(axes[l],w[l]),B=mad(p,normal,w[i]*.5);
  let sw=w[j]<w[l],base=dot(B,[.147,.13,.021]);
  m.grid(1,1,(u,v)=>{
   let a=mad(mad(B,X,u-.5),Y,v-.5);
   m.v(vec(M,a),vec(M,normal,0),base+tile*(sw?v*w[l]:u*w[j])*.278,base+tile*(sw?u*w[j]:v*w[l])*.26,shade,k);
  })
 }
}
function beam(m,a,b,w,h,shade,k=6,zHint=[0,0,1]){
 let X=unit(sub(b,a)),Y=unit(cross(zHint,X)),Z=cross(X,Y);
 box(m,zero,[len(sub(b,a)),w,h],shade,k,basis(X,Y,Z,vlerp(a,b,.5)))
}
function ellipsoid(m,p,r,col,k=0,M=I,n=12,l=7){
 m.grid(n,l,(a,b)=>{
  let h=(b-.5)*PI,nor=[cos(a*TAU)*cos(h),sin(h),sin(a*TAU)*cos(h)];
  let n=unit(nor.map((x,i)=>x/r[i])),x=add(p,nor.map((x,i)=>x*r[i]));
  m.v(vec(M,x),vec(M,n,0),a,b,col,k)
 },true)
}
// Small woodland flowers. Petals curl, cup and overlap independently. Each
// flower has its own receptacle, a calyx below it and pollen-bearing anthers.
function blossom(id){
 const m=new MeshData(),R=rnd(561+id*59),h=R(.539,.973),lean=R(.05,.279);
 const spec=id%4,crown=[lean,h,0],petals=[5,14,8,6][spec],radius=[.112,.083,.099,.074][spec];
 const tone=[[.979,.508,.592],[.982,.951,.831],[.932,.367,.576],[.719,.604,.917]][spec];
 const stem=[.199,.338,.077],sepals=[.267,.427,.109];
 const obs=transform(crown,R(0,TAU),R(-.396,.677),R(-.518,.428));
 const shaft=t=>[lean*t*(.813+.187*t),-.076+(h+.076)*t,.069*sin(PI*t)*cos(t*3.4)];
 let centreline=Array.from({length:10},(_,i)=>shaft(i/9));
 tube(m,centreline,centreline.map((p,i)=>.009-.00047*i),7,stem,5);
 for(let j=0;j<5;j++){
  const a=j*2.401+spec,d=[cos(a),0,sin(a)],b=[-sin(a),0,cos(a)],o=shaft(.257+.117*j),l=R(.154,.268),s=R(.027,.057);
  m.grid(4,7,(u,t)=>{
   let x=2*u-1,r=x*s*pow(max(0,sin(PI*t)),.692)*(1.+.053*sin(t*29.));
   let y=.116*t-.103*t*t+.29*abs(r)+.012*x*sin(t*5.7);
   let p=mad(mad(mad(o,d,l*t),b,r),up,y);
   m.v(p,unit(mad(mad(up,d,t-.569),b,-.524*x)),u,t,mul(sepals,.625+.43*t+.133*abs(x)),12)
  })
 }
 ellipsoid(m,[0,-.008,0],[radius*.237,.021,radius*.241],stem,42,obs,12,6);
 for(let j=0;j<5;j++){
  let a=j*2.4,axis=[cos(a),0,sin(a)],b=cross(axis,up);
  m.grid(2,4,(u,t)=>{
   let p=mad(mul(axis,radius*.681*t),b,.014*(u*2-1)*sin(PI*t));p[1]=-.015+.017*t-.025*t*t;
   m.v(vec(obs,p),vec(obs,unit(mad(up,b,.77*(.5-u))),0),u,t,sepals,12)
  })
 }
 const core=spec===3?[.577,.379,.646]:spec===2?[.597,.167,.219]:[.937,.618,.18];
 for(let j=0;j<petals;j++){
  const phi=(j+R(-.077,.077))*TAU/petals,r=radius*R(.869,1.083);
  const d=[cos(phi),0,sin(phi)],b=[-sin(phi),0,cos(phi)];
  const w=[.688,.231,.455,.542][spec]*r*R(.867,1.072);
  const lift=R(.232,.527),fold=R(.197,.403),bank=R(-.23,.236),wave=R(-2.4,1.74),notch=spec===1?.026:R(.076,.176);
  const tone0=mul(tone,R(.931,1.024));
  const shape=(x,t)=>{
   const radial=t*(1.-notch*exp(-x*x*23.)*t*t);
   const l=r*(.044+.956*radial);
   const lateral=x*w*pow(max(.0001,sin(PI*pow(t,spec===1?1.073:1.413))),.54);
   let y=lift*l+r*(.244*sin(t*PI)-.367*t*t+fold*(x*x-.19)*t+bank*x*t);
   y+=r*(.029*t*sin(8.24*x+wave)+.043*t*t*sin(13.94*x+2.*t+wave));
   return mad(mad(mul(d,l),b,lateral),up,y)
  };
  m.grid(spec===1?5:8,9,(u,v)=>{
   const x=u*2-1,p=shape(x,v),du=sub(shape(x+.018,v),shape(x-.018,v));
   let dv=sub(shape(x,min(1,v+.013)),shape(x,max(0,v-.013)));
   let n=unit(cross(du,dv));if(n[1]<0)n=mul(n,-1);
   let edge=abs(x)**2*v;
   let color=vlerp(core,tone0,smooth(.021,.671,v));
   color=vlerp(color,white,.091*edge+.119*v*v);
   m.v(vec(obs,p),vec(obs,n,0),u,v,mul(color,.78+.21*smooth(.056,.494,v)),2)
  })
 }
 const d=radius*(spec===1?.249:.19),y=radius*.258;
 ellipsoid(m,[0,.009,0],[d,y*.62,d],[.913,.529,.089],3,obs,16,8);
 for(let j=0;j<(spec===1?32:21);j++){
  let a=j*2.39996,rr=sqrt((j+.5)/(spec===1?32:21))*d;
  let p=[cos(a)*rr,.006,sin(a)*rr],height=.011+y*(.51+.391*(1.-rr/d));
  const tip=[p[0]*1.19,height+R(-.002,.003),p[2]*1.19];
  mast(m,vec(obs,p),vec(obs,tip),.00139,[.961,.651,.164],3,4,.00091);
  ellipsoid(m,tip,[.0038,.0044,.0033],j%3?[1,.809,.317]:[.812,.417,.016],3,obs,5,3)
 }
 return m.pack()
}
// Umbrella caps use a continuous radial section, so the corrugations under
// the cap and the scales on top meet the actual undulating surface.
function parasol(id){
 const m=new MeshData(),R=rnd(817+id*35),h=R(.341,.612),r=R(.137,.273),lean=R(-.112,.127);
 const stem=[.804,.72,.526],gill=[.914,.804,.622];
 let path=[],rad=[];
 for(let i=0;i<=14;i++){
  let t=i/14;
  path.push([lean*t*t,-.122+h*t,.028*sin(t*PI)]);
  rad.push((.037+.038*exp(-t*12)+.014*sin(PI*t*1.6))*(id===0?1.27:1))
 }
 tube(m,path,rad,20,stem,42,1,.564);
 const axis=transform([lean,h-.131,0],R(0,6.3),R(-.136,.151),R(-.171,.166));
 const cap=[[.846,.373,.157],[.879,.733,.489],[.817,.265,.101],[.687,.417,.232]][id];
 const ratio=R(.683,1.271),yaw=R(0,6.);
 const pt=(a,q,under=false)=>{
  const rr=r*q*(1.+.029*sin(7.*a+id)+.024*cos(5.*a)+q*.019*sin(13.*a));
  const y=under?-.078*(1.-q*q)-.073*sin(q*PI):.557*ratio*pow(max(0,1.-q*q),.681);
  const curl=q*(.041*sin(a*4.+yaw)+.027*cos(a*9.-1.43*q)+.008*sin(a*27.));
  return [cos(a)*rr,(y+curl)*r,sin(a)*rr]
 };
 for(let j=0;j<2;j++){
  const under=!!j;
  m.grid(64,under?7:15,(u,v)=>{
   const a=TAU*u,q=.0007+.9993*sin(PI*v*.5);
   const p=pt(a,q,under),dq=sub(pt(a,min(1,q+.008),under),pt(a,max(.0001,q-.008),under));
   let n=unit(cross(sub(pt(a+.013,q,under),pt(a-.013,q,under)),dq));
   if(under)n=mul(n,-1);
   let c=under?mul(gill,.491+.459*q):vlerp(cap,gill,.517*smooth(.91,1.,q));
   if(!under)c=mul(c,.75+.253*q+.049*sin(9.*q+15.*a));
   m.v(vec(axis,p),vec(axis,n,0),u,q,c,4)
  },under)
 }
 for(let i=0;i<61;i++){
  let a=TAU*i/61,root=i%2?.289:.536;
  m.grid(1,6,(u,v)=>{
   let q=mix(root,.962,v),phi=a+.065*v,delta=sin(PI*v);
   let p=pt(phi,q,true);
   p[1]-=r*.083*delta*u;
   let n=unit([sin(phi),-.232,-cos(phi)]);
   m.v(vec(axis,p),vec(axis,n,0),v,u,mul(gill,.57+.221*u+.215*v),5)
  })
 }
 if(id%2===0)for(let j=0;j<39;j++){
  const a=j*2.4,q=sqrt((j+.5)/39)*.931,p=pt(a,q),l=r*R(.042,.102);
  ellipsoid(m,p,[l,.009,l*.864],mul(gill,R(.961,1.159)),4,axis,7,4)
 }
 return m.pack()
}
function broadLeaf(id){
 const m=new MeshData(),R=rnd(673+id*49),S=rnd(1361+id*7381);
 const shore=MAP===COAST;
 for(let i=0;i<9;i++){
  const a=i*2.4+R(-.22,.21),l=R(.45,.95),e=R(.27,.83),d=R(.09,.17);
  const shade=[R(.26,.42),R(.41,.59),R(.107,.19)];
  const length=l*S(.87,1.16),bend=S(1.863,2.66),reach=S(.06,.115),sway=S(-.14,.14),phase=S(0,TAU);
  const th=S(-.29,.28),strength=S(.51,1.409),gain=S(.86,1.045),color=shore?[shade[0]*.95,shade[1],shade[2]*1.283]:[shade[0]*.936,shade[1],shade[2]*1.07];
  // Sample the same cambered blade for the surface and its derivatives.
  // Split once more on either side of the midrib. Dried margins roll over.
  const point=(s,t)=>{
   const mid=pow(max(.0004,sin(PI*t)),shore?.589:.724);
   const edge=abs(s),scallop=1+edge*edge*(.037*sin(28.74*t+phase)+.023*cos(51.4*t+phase));
   const w=s*d*mid*scallop*(1+.094*sin(t*7+phase));
   const curl=sin(t*5.27+phase)*.363+th;
   const offset=w+sway*mid*t;
   const distance=length*t*(.933+.093*t)-.129*edge*w*w/d;
   let height=e*sin(t*bend)+reach*t;
   height+=abs(w)*(.357+.094*cos(13*t))+.0072*mid*exp(-s*s*143);
   height+=w*curl+mid*edge*edge*strength*(.0091*sin(28*t+phase)+.00421*sin(55*t+phase)-.019*edge);
   height-=t*t*t*t*.067*strength;
   return [cos(a)*distance+sin(a)*offset,height,sin(a)*distance-cos(a)*offset]
  };
  m.grid(10,23,(u,t)=>{
   const j=round(u*10),s=[-1,-.83,-.52,-.223,-.055,0,.055,.223,.52,.83,1][j];
   const normal=unit(cross(sub(point(s,min(1,t+.008)),point(s,max(0,t-.008))),sub(point(s+.054,t),point(s-.054,t))));
   const tone=(1+.107*(1-abs(s)))*(.381+.687*t)*gain;
   m.v(point(s,t),normal,.5+.5*s,t,mul(color,tone),12)
  })
 }
 return m.pack()
}
function canopy(id,detail=0){
 let m=new MeshData(),R=rnd(91+id*113);
 for(let i=0;i<(detail?33:73);i++){
  let a=R(0,TAU),h=R(-.88,.9),d=R(.13,1),o=[cos(a)*d,h*.51,sin(a)*d],size=R(.185,.439)*(detail?1.3:1);
  let dir=unit([cos(a),R(-1.23,1.23),sin(a)]),side=unit(cross(dir,unit([R(-.8,.8),1,R(-.85,.85)])));
  let normal=unit(mad(cross(side,dir),up,.65)),shade=R(.71,1.19)*(.77+.21*h);
  m.grid(2,3,(u,t)=>{
   let p=mad(mad(o,dir,(t-.15)*size*1.57),side,(u-.5)*size*.86);p[1]+=.097*sin(PI*t)-.148*abs(u-.5)*size;
   m.v(p,unit(mad(mad(normal,side,(u-.5)*.38),dir,-.131*cos(PI*t))),.529+u*.329,.65-.634*t,[shade,shade,shade],t)
  })
 }
 return m.pack()
}
function litterLeaf(id){
 const m=new MeshData(),a=id*.72,R=rnd(635+id*12);
 let tint=[[.598,.321,.089],[.766,.46,.071],[.574,.214,.051],[.334,.358,.066]][id%4];
 const arc=(x,t)=>{
  const radius=.184*pow(max(.001,sin(t*PI)),.781)*(1.+.073*cos(27.*t+a)+.092*sin(t*51.+a));
  const w=x*radius,h=.053*sin(t*PI)+.15*abs(w)+.027*sin(t*6+a)+x*x*.034*cos(PI*t*4.+a);
  return [w+.018*cos(t*7+a),h,-.836*(t-.5)]
 };
 m.grid(4,9,(u,t)=>{
  let x=2*u-1,n=unit(cross(sub(arc(x+.02,t),arc(x-.02,t)),sub(arc(x,t+.01),arc(x,t-.01))));
  let col=mul(tint,.709+.182*abs(x)+R(.0,.147));
  m.v(arc(x,t),n,u,t,col,12)
 });
 const nodes=[-.096,0,.29,.58,.794,.981].map(t=>mad(arc(0,t),up,.009));
 tube(m,nodes,[.014,.013,.009,.007,.004,.002],4,[.562,.303,.105],12);
 return m.pack()
}
function twigs(){
 let R=rnd(961),m=new MeshData();
 tube(m,[[0,0,.85],[.07,.027,.32],[-.09,.012,-.12],[-.1,.075,-.5],[-.075,.083,-.97]],[.05,.046,.043,.039,.021],8,[.286,.189,.112],5);
 tube(m,[[-.09,0,-.12],[.24,.04,-.26],[.42,.052,-.48]],[.032,.024,.006],7,[.329,.214,.134],5);
 return m.pack()
}
