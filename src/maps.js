// The game uses -Z as travel direction. Terrain, body suspension and the
// wheel atlas all use the same road coordinates, s forward and d across.
function corridor(s){
 if(MAP===NIGHT)return 1.78*sin(s*.024-.44)+.98*sin(s*.052+.3)-.46*cos(.081*s);
 if(MAP===COAST)return 3.1*sin(s*.037+.92)+1.55*sin(.075*s-.63)+.66*cos(s*.102)+1.38*sin(s*.042);
 return 5.9*sin(.042*s-.57)+3.38*cos(.071*s+.6)+6.89*sin(.02*s+.4)+1.39*sin(.12*s+1.53)
}
function altitude(s){
 if(MAP===NIGHT)return 0;
 if(MAP===COAST)return .356+.045*sin(.129*s)+.072*sin(.073*s+1.97);
 return mix(1.31+2.21*sin(s*.038-.47)+1.15*sin(s*.085+.63)+.35*cos(s*.156),2.3,smooth(396,431,s))
}
function roadProfile(s,d){
 if(MAP===NIGHT)return 0;
 let x=centre(s)+d,base=rise(s),a=abs(d);
 let ripple=.042*noise(x*.73,s*.62)+.019*noise(x*1.84,s*1.39)+.012*noise(x*3.62,s*3.47);
 if(MAP===COAST){
  let dune=smooth(4.84,13.4,-d),ridge=smooth(10,45,-d);
  let bay=smooth(1.42,7.2,d);
  let shelf=base-.0345*d-.084*bay+(.027*noise(x*.36,s*.21)+ripple*.48)*(1-.63*bay);
  let drift=.72+.73*sin(s*.075+.334*d)+1.2*noise(x*.151,s*.098)+.24*noise(x*.6,s*.69);
  let bluff=(2.46+6.*smooth(.18,.79,noise(d*.035,s*.029)))*(1.02+.93*noise(d*.053,s*.069));
  let cut=1.-.89*smooth(21,8,abs(s-434))*smooth(21,13,a);
  return shelf+cut*(dune*drift+bluff*ridge)+.25*noise(s*.15,d*.18)*smooth(9,13,d)-smooth(8,21,d)*1.85
 }
 let w=width(s),bank=smooth(w-.63,w+1.32,a),high=smooth(w+1.02,w+10.1,a);
 let open=smooth(48,18,abs(s-291))*(d>0?.89:.023);
 let lodge=smooth(19,6,abs(s-437))*smooth(25,12,a)*(d>0?.93:0);
 let wave=.096*noise(x*.31,s*.18)+ripple+.011*a;
 let shoulder=.64+.41*sin(.085*s+sin(x*.3))+.49*noise(x*.41,s*.25)+.14*noise(x*1.23,s*1.54);
 let slope=1.26+2.55*noise(d*.063,s*.054)+.53*cos(d*.784+s*.075)+.25*noise(x*.64,s*.61);
 let mountain=smooth(12,56,a)*(4.72+10.5*noise(d*.03,s*.024)+1.75*cos(s*.085+d*.33)+.8*noise(x*.35,s*.39));
 let earth=base+wave+(shoulder*bank+high*slope+mountain)*(1-open)*(1-lodge);
 if(d>0)earth=mix(earth,-4.18+.18*noise(s*.22,d*.14),smooth(68,33,abs(s-292))*smooth(8,19,d));
 return earth
}
function* routeGround(s0,far,split){
 let m=new MeshData();
 if(MAP===NIGHT){
  m.grid(4,12,(u,t)=>{
   let s=s0+t*CHUNK,d=mix(-36,36,u);m.v([centre(s)+d,0,-s],up,d,s,white,1)
  });
  return m.pack()
 }
 let half=[],bands=[[0,6,far?12:75],[6,10,far?6:18],[10,19,far?5:12],[19,48,far?5:10],[48,115,5]];
 for(let [start,stop,count]of bands)for(let j=0;j<count;j++)half.push(mix(start,stop,j/count));
 half.push(115);
 let coords=half.slice(1).reverse().map(x=>-x).concat(half);
 if(MAP===COAST)coords=coords.filter(d=>d<=21);
 const nx=coords.length-1,nz=far?16:134;
 for(let j=0;j<=nz;j++){
  const t=j/nz;
  for(let i=0;i<=nx;i++){
   let s=s0+t*CHUNK,d=coords[i],x=centre(s)+d,y=roadProfile(s,d),a=abs(d);
   let edge=smooth(width(s)-.56,width(s)+1.87,a);
   m.v([x,y,-s],up,d,s,[edge,noise(x*.36,s*.24),0],clamp(.94+.12*(y-rise(s)),.56,1));
   if(i&&j){const k=j*(nx+1)+i;m.quad(k-nx-2,k-nx-1,k,k-1)}
  }
  if(split&&j%3===2)yield
 }
 if(split)yield;
 m.recalc();
 if(split)yield;
 for(let j of [0,nz]){
  let s=s0+j*CHUNK/nz;
  for(let i=0;i<=nx;i++){
   let k=12*(j*(nx+1)+i),x=m.a[k],d=coords[i],e=max(.117,abs(d)*.02);
   let N=unit([roadProfile(s,d-e)-roadProfile(s,d+e),2*e,roadProfile(s+e,x-centre(s+e))-roadProfile(s-e,x-centre(s-e))]);
   m.a[k+3]=N[0];m.a[k+4]=N[1];m.a[k+5]=N[2]
  }
 }
 // Seal the fine/coarse boundary on distant slopes.
 for(let j of [0,nz]){
  let k=m.a.length/12;
  for(let i=0;i<=nx;i++){
   let base=j*(nx+1)+i;
   let v=m.a.slice(base*12,base*12+12);
   v[1]-=max(1.74,abs(v[6])*.076);m.a.push(...v);
   if(i)m.quad(base-1,base,k+i,k+i-1)
  }
 }
 if(split)yield;
 return groundPatches(m,nx,nz)
}

// Keep every triangle and vertex. Reorder only complete grid rectangles
// into contiguous runs and cache conservative world bounds for each run.
// The vertical margin includes both rut displacement and the raised rim.
function groundPatches(mesh,nx,nz){
 const bytes=mesh.pack(),a=bytes.a,i=bytes.i;
 if(nx*nz<1700)return bytes;
 const sx=nx>=180?16:14,sz=nz>98?22:20;
 const boxes=[],starts=[],out=new i.constructor(i.length);
 let k=0;
 for(let z=0;z<nz;z+=sz)for(let x=0;x<nx;x+=sx){
  const east=min(nx,x+sx),south=min(nz,z+sz);
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  starts.push(k);
  for(let j=z;j<=south;j++){
   const idx=j*(nx+1);
   for(let l=x;l<=east;l++){
    let t=12*(idx+l),u=a[t],v=a[t+1],w=a[t+2];
    x0=min(x0,u);y0=min(y0,v);z0=min(z0,w);
    x1=max(x1,u);y1=max(y1,v);z1=max(z1,w)
   }
   if(j<south){
    let u=(j*nx+x)*6,n=(east-x)*6;
    out.set(i.subarray(u,u+n),k);k+=n
   }
  }
  boxes.push(.5*(x0+x1),.5*(y0+y1),.5*(z0+z1),.5*(x1-x0)+.08,.5*(y1-y0)+.12,.5*(z1-z0)+.08)
 }
 // Skirts are always retained. They fill the cracks between adjacent grids.
 if(k!==nx*nz*6||k>i.length)throw Error('Ground patch range');
 starts.push(k);out.set(i.subarray(k),k);bytes.i=out;
 bytes.boxes=mat(boxes);bytes.starts=new Int32Array(starts);
 return bytes
}
