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
 const steps=isFar?9:66,crossway=[];
 for(let tier of [[0,5,isFar?8:31],[5,10,isFar?4:14],[10,21,isFar?4:10],[21,55,isFar?4:8],[55,104,3]]){
  for(let j=0;j<tier[2];j++)crossway.push(mix(tier[0],tier[1],j/tier[2]));
 }
 crossway.push(104);
 let offsets=[...crossway.slice(1).reverse().map(x=>-x),...crossway];
 let r=new MeshData(),w=offsets.length;
 for(let j=0;j<=steps;j++){
  let s=s0+CHUNK*j/steps,c=centre(s);
  for(let i=0;i<w;i++){
   let d=offsets[i],x=c+d,a=abs(d),widthHere=width(s);
   let h=ground(s,d),bank=smooth(widthHere-1.45,widthHere+1.4,a+.85*noise(x*.87,s*.52)+.34*noise(x*3,s*3));
   if(s>416&&d>0)bank*=mix(1,.16,smooth(416,424,s)*smooth(443,437,s)*smooth(8,4,d));
   let moss=clamp(.64+.55*noise(x*.36,s*.33)+.26*noise(s*1.2,x*1.26));
   let occ=clamp(.83+noise(x*.2,s*.27)*.15+.23*(h-rise(s)));
   r.v([x,h,-s],up,d,s,[bank,moss,wet(s,d)],occ);
   if(j&&i){let k=j*w+i;r.quad(k-w-1,k-w,k,k-1)}
  }
  if(split&&j%3===2)yield
 }
 if(split)yield;
 r.recalc();
 if(split)yield;
 for(let j of [0,steps]){
  let s=s0+CHUNK*j/steps;
  for(let i=0;i<w;i++){
   let k=12*(j*w+i),x=r.a[k],d=offsets[i],e=max(.12,abs(d)*.027);
   let nx=ground(s,d-e)-ground(s,d+e),nz=ground(s+e,x-centre(s+e))-ground(s-e,x-centre(s-e));
   let N=unit([nx,2*e,nz]);r.a[k+3]=N[0];r.a[k+4]=N[1];r.a[k+5]=N[2]
  }
 }
 if(split)yield;
 return groundPatches(r,w-1,steps)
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
function treeProto(id){
 let R=rnd(3791+id*357),m=new MeshData(),nodes=[],radii=[],nr=id%2?34:26;
 let lean=R(-1.7,1.7),b=R(-1.35,1.35),ht=R(22,31);
 let loft=[[-1.7,1.38],[-.43,1.26],[.03,1.17],[.43,1.02],[1.2,.86],[2.5,.77],[4.6,.706],[7,.66],[9.3,.57],[11.4,.52],[14.8,.43],[17.3,.34],[20,.25],[23,.14],[27,.003]];
 for(let i=0;i<loft.length;i++){
  let [y,r]=loft[i],t=y/27;
  nodes.push([lean*t+.47*sin(5*t),y*ht/27,b*t+.3*sin(8*t)]);
  radii.push(r*R(.973,1.03))
 }
 tube(m,nodes,radii,nr,[R(.8,1.1),1,1],0,1,1.25,3.4);
 let count=8+id%3;
 for(let k=0;k<count;k++){
  let a=TAU*(k+.24*R(-1,1))/count,l=R(1.52,3.07),h=R(.8,1.94),size=R(.25,.51),P=[],S=[];
  for(let j=0;j<=9;j++){
   let t=j/9,o=a+.132*sin(t*5+k),r=.54+t*l;
   P.push([cos(o)*r,h*pow(1-t,4.3)-t*t*.966+.085*sin(6*t+k),sin(o)*r]);
   S.push(size*(1.6-1.58*pow(t,.67)))
  }
  tube(m,P,S,11,[.95,1,1],0,1,.93,1.9)
 }
 for(let j=0;j<17;j++){
  let t=R(.25,.81),angle=(j*2.399+id),length=R(1,5.6)*(t<.43?.6:1);
  let o=[lean*t+.47*sin(5*t),t*ht,b*t+.3*sin(8*t)],dir=[cos(angle),R(.14,.73),sin(angle)];
  let p=mad(o,dir,length*.53),q=mad(o,dir,length);
  p[1]+=.71;q[1]+=R(.1,1.2);
  let rad=length*.053;
  tube(m,[o,mad(o,dir,.4),p,q],[rad*1.62,rad*1.11,rad*.58,.018],7,[1,1,1],0,1,.41,1.5)
 }
 return m.recalc().pack()
}
function smallStone(id){
 let m=new MeshData(),R=rnd(id+68),w=5+id%4,h=4;
 m.grid(w,h,(u,v)=>{
  let a=u*TAU,k=(v-.5)*PI,n=[cos(a)*cos(k),sin(k),sin(a)*cos(k)],r=1+.08*cos(5*a+2*k)+.24*sin(2*a-k)*cos(k);
  m.v([n[0]*r,n[1]*.64*r,n[2]*1.2*r],n,u*.16+id*.061,v*.22,[1,1,1],0)
 },true);return m.recalc().pack()
}
// Clustered blades with separate roots and curved tips.
function grassClump(id){
 const m=new MeshData(),R=rnd(734+id*381);
 for(let i=0;i<(id?18:25);i++){
  let a=R(0,TAU),o=R(0,.35),base=[cos(a)*o,-.075,sin(a)*o];
  let h=R(.17,.47)*(id?.79:1),w=R(.008,.031),d=a+R(-1.9,1.9),s=R(.13,.62),tone=R(.73,1.2);
  const dx=cos(d),dz=sin(d),col=[.40*tone,.5*tone,.12*tone];
  for(let j=0;j<3;j++){
   let t=j*.5,rw=w*(1-.978*t*t);
   let p=add(base,[dx*h*t*t*s,h*t,dz*h*t*t*s]);
   let n=unit([-dx,.13+s*t,-dz]);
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
function blossom(id){
 let m=new MeshData(),R=rnd(561+id*59),h=R(.61,1.03),lean=R(.05,.29);
 let crown=[lean,h,0],petals=[5,8,6,7][id%4],rad=[.245,.175,.196,.148][id%4];
 let shade=[[1,.52,.61],[.99,.89,.65],[1,.46,.72],[.765,.649,.98]][id%4];
 let obs=transform(crown,R(0,TAU),R(-.52,.76),R(-.49,.48));
 tube(m,[zero,[lean*.38,h*.4,.07],[lean*.6,h*.82,0],crown],[.018,.016,.013,.012],5,[.23,.38,.09],5);
 for(let j=0;j<4;j++){
  let a=j*2.402+id,o=[lean*j*.18,h*(.18+.115*j),.035];
  m.grid(3,4,(u,t)=>{
   let l=.225*t,b=(u-.5)*.175*pow(max(0,sin(PI*t)),.66);
   let p=add(o,[cos(a)*l+sin(a)*b,.123*t-.15*t*t+abs(b)*.29,sin(a)*l-cos(a)*b]);
   m.v(p,unit([.18*cos(a),1,.18*sin(a)]),u,t,[.33,.478,.115],12)
  })
 }
 for(let j=0;j<petals;j++){
  let a=(j+R(-.062,.062))*TAU/petals,r=rad*R(.89,1.08),tilt=R(.09,.45),w=R(.45,.64)*6/petals;
  m.grid(4,5,(u,v)=>{
   let r0=r*(.04+.96*v),b=(u-.5)*w*2*r*pow(max(.001,sin(PI*pow(v,1.76))),.59);
   let p=[cos(a)*r0+sin(a)*b,(tilt*r0+.029*sin(v*PI)-.046*v*v+.036*(2*u-1)**2*v),sin(a)*r0-cos(a)*b];
   let n=unit([-.39*cos(a)+sin(a)*(.5-u),1,-.39*sin(a)-cos(a)*(.5-u)]);
   m.v(vec(obs,p),vec(obs,n,0),u,v,vlerp([1,.62,.12],shade,smooth(0,.58,v)),2)
  })
 }
 ellipsoid(m,[0,.019,0],[rad*.265,.044,rad*.265],[1,.64,.085],3,obs,9,5);
 for(let j=0;j<11;j++){
  let a=j*2.391,d=.014+.0025*j;
  ellipsoid(m,[cos(a)*d,.067-d*.45,sin(a)*d],[.008,.012,.008],[1,.85,.37],3,obs,4,3)
 }
 return m.pack()
}
function parasol(id){
 let m=new MeshData(),R=rnd(817+id*35),h=R(.65,1.25),r=R(.36,.7),lean=R(-.27,.22);
 let path=[],rad=[];
 for(let i=0;i<=8;i++){
  let t=i/8;
  path.push([lean*t*t,.025+h*t-.13, .05*sin(t*PI)]);
  rad.push((.081+.082*exp(-t*12)+.027*sin(PI*t*1.6))*(id===0?1.27:1))
 }
 tube(m,path,rad,12,[.87,.79,.62],5,1,.35);
 let axis=transform([lean,h-.15,0],R(0,6.3),R(-.16,.18),R(-.19,.17));
 let cap=[[.897,.43,.193],[.921,.79,.536],[.855,.295,.131],[.767,.482,.255]][id];
 let profile=[[.01,-.06],[.35,-.074],[.91,-.046],[1,0],[.985,.041],[.818,.21],[.67,.337],[.47,.452],[.25,.531],[.02,.544],[.001,.542]];
 let ratio=R(.75,1.62);
 m.grid(32,profile.length-1,(u,v,i,j)=>{
  let a=TAU*u,rr=r*profile[j][0]*(1+.017*sin(7*a+id)+.021*cos(5*a)),yy=profile[j][1]*r*ratio;
  let p=[cos(a)*rr,yy+rr*.037*sin(4*a),sin(a)*rr],n=unit([cos(a)*rr,j<3?-.42:j===3?0:.62-rr*.74,sin(a)*rr]);
  let col=j<4?[.96,.849,.669]:vlerp(cap,[.61,.31,.12],(j-4)*.032);
  m.v(vec(axis,p),vec(axis,n,0),u,v,col,4)
 },true);
 if(id%2===0)for(let j=0;j<21;j++){
  let w=R(0,TAU),d=R(.18,.9),l=r*d,rr=R(.018,.052);
  ellipsoid(m,[cos(w)*l,r*ratio*(.537-.61*d*d)+l*.03*sin(4*w),sin(w)*l],[rr,.013,rr],[.955,.86,.618],4,axis,6,3)
 }
 return m.pack()
}
function broadLeaf(id){
 let m=new MeshData(),R=rnd(673+id*49);
 for(let i=0;i<9;i++){
  let a=i*2.4+R(-.22,.21),l=R(.45,.95),e=R(.27,.83),d=R(.09,.17);
  let shade=[R(.26,.42),R(.41,.59),R(.107,.19)];
  m.grid(6,9,(u,t)=>{
   let s=u*2-1,r=pow(max(.001,sin(PI*t)),.71),w=s*d*r,B=l*t;
   let h=e*sin(t*1.98)+abs(w)*.45+sin(t*51)*w*.045;
   let n=unit([-.71*cos(a)*cos(t*2)+s*sin(a)*.53,1,-.71*sin(a)*cos(t*2)-s*cos(a)*.53]);
   m.v([cos(a)*B+sin(a)*w,h,sin(a)*B-cos(a)*w],n,u,t,mul(shade,(1+.16*(1-abs(s)))*(.46+.63*t)),12)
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
  m.grid(1,2,(u,t)=>{
   let p=mad(mad(o,dir,(t-.15)*size*1.57),side,(u-.5)*size*.86);p[1]+=.097*sin(PI*t);
   m.v(p,normal,.529+u*.329,.65-.634*t,[shade,shade,shade],t)
  })
 }
 return m.pack()
}
function litterLeaf(id){
 let m=new MeshData(),a=id*.72;
 m.grid(3,6,(u,t)=>{
  let w=(u-.5)*.46*pow(max(.001,sin(t*PI)),.74),h=.075*sin(t*PI)+.09*abs(w)+.024*sin(t*6+a);
  m.v([w,h,-.85*(t-.5)],unit([(.5-u)*.38,1,.32*cos(t*PI)]),u,t,[.71,.358,.079],12)
 });
 return m.pack()
}
function twigs(){
 let R=rnd(961),m=new MeshData();
 tube(m,[[0,0,.85],[.07,.027,.32],[-.09,.012,-.12],[-.1,.075,-.5],[-.075,.083,-.97]],[.05,.046,.043,.039,.021],8,[.286,.189,.112],5);
 tube(m,[[-.09,0,-.12],[.24,.04,-.26],[.42,.052,-.48]],[.032,.024,.006],7,[.329,.214,.134],5);
 return m.pack()
}
