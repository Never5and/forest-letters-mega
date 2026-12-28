// Shared primitives for route landmarks.
const axisZ=[0,0,1];
const ink=[.092,.135,.165],wood=[.618,.397,.226],railWhite=[.858,.859,.793],iron=[.333,.364,.389];
function mast(m,a,b,r,c,k=7,n=10,r1=r){tube(m,[a,b],[r,r1],n,c,k)}
function hoop(m,o,r,rd,c,k=7,n=28,plane=0,bend=0,span=TAU){
 let a=[];
 for(let i=0;i<=n;i++){
  let t=bend+i*span/n,u=r*cos(t),v=r*sin(t);
  a.push(add(o,plane===0?[u,0,v]:plane===1?[u,v,0]:[0,u,v]))
 }
 tube(m,a,a.map(()=>rd),6,c,k)
}
function lathe(m,o,sections,c,k=7,n=28){
 for(let j=1;j<sections.length;j++){
  let [y0,r0]=sections[j-1],[y1,r1,col,kind]=sections[j];
  let dr=r0-r1,dy=y1-y0;
  m.grid(n,1,(u,v)=>{
   let x=cos(TAU*u),z=sin(TAU*u),rad=mix(r0,r1,v);
   m.v(add(o,[rad*x,mix(y0,y1,v),rad*z]),unit([dy*x,dr,dy*z]),u*4,mix(y0,y1,v)*.27,col||c,kind??k)
  },true)
 }
}
function line(m,a,b,r,color,kind=7,n=7,sag=.33){
 const path=[];
 for(let i=0;i<=n;i++){let q=i/n;path.push(mad(vlerp(a,b,q),up,-4*q*(1-q)*sag))}
 tube(m,path,path.map(()=>r),6,color,kind)
}
function meshTag(name,m,range=100,k='prop',size=6,shadow=true,surface='boards'){
 return {name,mesh:m instanceof MeshData?m.pack():m,kind:k,radius:size,dist:range,shadow,surface,instances:[]}
}
class Expedition{
 constructor(bank,f){
  this.items={};this.spec={};this.water=null;this.bank=bank;
  const R=this.random=rnd(20260628+MAP*1337);
  this.define=(...args)=>{let o=meshTag(...args);this.items[o.name]=o;return o};
  this.put=(key,p,angle=0,scale=1,color=white,attr=0)=>{
   let size=typeof scale==='number'?[scale,scale,scale]:scale;
   this.items[key].instances.push([...p,angle,...size,R(0,96),...color,attr])
  };
  this.at=(s,d,y=0)=>[centre(s)+d,ground(s,d)+y,-s];
  if(MAP!==NIGHT){
   for(let j=0;j<6;j++){
    this.define('rock'+j,bank['rock'+j],78,'stone',2.61,true,'rock');
    this.define('scree'+j,bank['scree'+j],39,'stone',1.84,true,'rock')
   }
  }
  this.define('letter',messagePaper(),52,'prop',1.68,false);
  this.put('letter',[centre(END),rise(END),-END]);
  this.define('inbox',mailBox(),88,'prop',2.89,true);
  const d=MAP===NIGHT?-6.493:MAP===COAST?-4.71:4.54;
  const dest=this.at(END+1.92,d,MAP===NIGHT?.165:-.06);
  if(MAP!==NIGHT)this.put('inbox',dest,d<0?.68:-.68,1.11);
  this.spec.mail=add(dest,MAP===NIGHT?[.318,1.337,.198]:[d<0?.19:-.19,2.03,.281]);
  if(MAP===COAST)createCoast(this,f);
  if(MAP===WINTER)createAlps(this,f);
  if(MAP===NIGHT)createHongKong(this,f);
  for(let o of Object.values(this.items)){
   if(!['inbox','letter'].includes(o.name)&&o.radius<5.35){
    o.instances=o.instances.filter(a=>hypot(a[0]-dest[0],a[2]-dest[2])>1.19+min(2.32,o.radius*a[4]*.47))
   }
   o.instances.sort((a,b)=>b[2]-a[2])
  }
 }
}
Forest.prototype.routeCompile=function(){
 const g=this.g;
 if(!this.P.weatherSky)this.P.weatherSky=new Pipeline(g,'expedition sky',GLSL.screen,GLSL.weatherSky);
 if(MAP===NIGHT){
  if(!this.P.street)this.P.street=new Pipeline(g,'street',GLSL.mesh,GLSL.street,'#define GROUND\n');
 }else{
  if(!this.P.granular)this.P.granular=new Pipeline(g,'loose earth',GLSL.rutMesh,GLSL.granular,'#define GROUND\n');
  this.traces=new WheelMarks(this)
 }
};
Forest.prototype.routeSoil=function(cam,pass,VP){
 const hk=MAP===NIGHT,cold=MAP===WINTER;
 const P=hk?this.P.street:this.P.granular;
 const layers=hk?['street','streetn','wall','walln']:cold?['powder','powdern','powder','powdern']:['sand','sandn','shore','shoren'];
 layers.forEach((k,i)=>this.bind(i+5,this.T[k]));
 if(!hk)this.bind(10,this.traces.tex);
 if(hk&&this.T.lamps)this.bind(11,this.T.lamps);
 P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,nMap:6,subsoil:7,subsoilN:8,trackField:10,rutDepth:cold?.062:.036,lampMap:11});
};
