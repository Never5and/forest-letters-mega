function inverseRigid(m){
 let x=[m[0],m[1],m[2]],y=[m[4],m[5],m[6]],z=[m[8],m[9],m[10]],p=[m[12],m[13],m[14]];
 return basis([x[0],y[0],z[0]],[x[1],y[1],z[1]],[x[2],y[2],z[2]],[-dot(p,x),-dot(p,y),-dot(p,z)])
}
class Ride{
 constructor(wheels,spec=FLEET[0]){this.wheels=wheels;this.spec=spec;this.rad=spec.rad;this.base=spec.base;this.jump(0)}
 jump(s,d=MAP===NIGHT?-1.886:0){
  this.turn=0;this.s=s;this.d=d;this.yaw=roadAngle(s);this.spin=0;this.steer=0;this.brake=0;this.v=0;
  this.roll=this.pitch=this.thrust=this.h=this.vy=this.vr=this.vp=0;
  this.updatePose(0,true)
 }
 updatePose(dt,snap=false){
  let s=this.s,x=centre(s)+this.d,yaw=this.yaw;
  let base=transform([x,0,-s],yaw);
  this.wheelXYZ=[];this.axles=[];let heights=[];
  for(let j=0;j<4;j++){
   let a=vec(base,this.wheels[j]);let y=roadH(a[0],-a[2]);
   y=.65*y+.175*(roadH(a[0],-a[2]+.182)+roadH(a[0],-a[2]-.182));
   heights.push(y);a[1]=y+this.rad-.011-(MAP===WINTER?.038:MAP===COAST?.024:0);
   this.wheelXYZ.push(...a,1);
   this.axles.push(transform(a,yaw+(j<2?this.steer:0),this.spin,0))
  }
  let [a,b,c,d]=heights,h=(a+b+c+d)*.25;
  let pitch=atan((a+b-c-d)/(2*this.base))+this.thrust*.004;
  let roll=atan((b+d-a-c)/3.44)-clamp(this.steer*this.v*this.v*.0028,-.057,.057);
  if(snap){this.h=h;this.pitch=pitch;this.roll=roll}
  else{
   this.vy+=(h-this.h)*dt*213;this.vy*=exp(-dt*19);this.h+=this.vy*dt;
   this.vp+=(pitch-this.pitch)*dt*146;this.vp*=exp(-dt*13);this.pitch+=this.vp*dt;
   this.vr+=(roll-this.roll)*dt*129;this.vr*=exp(-dt*12);this.roll+=this.vr*dt
  }
  let chassis=h+.024+clamp((this.h-h)*.38,-.035,.048),pa=pitch+clamp((this.pitch-pitch)*.48,-.027,.026),ra=roll+clamp((this.roll-roll)*.54,-.029,.029);
  let B=transform([x,chassis,-s],yaw,pa,ra),sink=0;
  for(let j=0;j<4;j++)sink=max(sink,this.wheelXYZ[4*j+1]-vec(B,this.wheels[j])[1]);
  chassis+=max(0,sink-.046);
  this.p=[x,chassis,-s];this.body=transform(this.p,yaw,pa,ra);this.inv=inverseRigid(this.body)
 }
}
function frameCar(car,angle=0,elev=24,distance=12,fov=39,aspect=16/9,lead=1,shift=0,focus=.87,aperture=1.1,tilt=1.4){
 let a=car.yaw+angle*RAD,b=elev*RAD,C=add(car.p,[0,focus,0]),rightward=[cos(a),0,-sin(a)];
 let eye=mad(C,[sin(a)*cos(b),sin(b),cos(a)*cos(b)],distance);
 let aim=mad(mad(C,[-sin(car.yaw),0,-cos(car.yaw)],lead),rightward,shift);
 let cam=viewScene(eye,aim,fov*RAD,aspect);
 cam.focusZ=dot(sub(C,eye),cam.dir);cam.tilt=tilt;cam.aperture=aperture;return cam
}

// The route's world length includes bends. Progress always uses this table.
let METRES=[];function setMetres(){let a=[0];for(let s=0;s<END;s++)a.push(a[s]+hypot(1,centre(s+1)-centre(s),rise(s+1)-rise(s)));METRES=a}setMetres();
const progressAt=s=>mix(METRES[clamp(floor(s),0,END)],METRES[clamp(ceil(s),0,END)],s-floor(s));
const remaining=s=>METRES[END]-progressAt(s);
const region=s=>current().areas[s<88?0:s<179?1:s<226?2:s<325?3:s<402?4:5];
Ride.prototype.step=function(dt,input,cruise,assisted){
 let s=this.s,v=this.v,dir=sign(v)||1,road=roadAngle(s),delta=near(road,this.yaw),speed=abs(v);
 let curve=(roadAngle(s+1.55)-roadAngle(s-1.55))/3.1;
 let b=abs(s-BR),r=remaining(s),bridge=MAP?0:smooth(21,13,b);
 let limit=mix(max(.96,(width(s)-1.31)*(1-.32*abs(sin(road)))),1.65,bridge);
 let low=MAP===NIGHT?-4.511:-limit,high=MAP===NIGHT?.02:limit;
 let cliff=clamp((abs((this.d-(low+high)*.5)/((high-low)*.5))-.701)*3.35);
 let steer=clamp(input.steer,-1,1);
 this.turn=damp(this.turn||0,steer,9,dt);
 let bias=cruise?.165*sin(.073*s)+.124*cos(.141*s):0;
 if(MAP===NIGHT)bias-=1.886;
 else if(s>414)bias=mix(bias,.45,smooth(414,END,s));
 let correction=dir*atan((this.d-bias)*.179);
 let guide=(cruise?1:assisted?.936:.33);
 let desired=correction*guide*(1-.69*abs(this.turn))-dir*this.turn*(.354+.147*exp(-speed*.13));
 let match=atan(this.base*curve*cos(this.yaw));
 let rate=clamp((desired-delta)*(cruise?1.24:1.21)*dir+guide*match,-.48,.48);
 this.steer=damp(this.steer,rate,11.8,dt);
 let accel=0,slip=0;
 if(cruise){
  let safe=6.33-min(.87,abs(curve)*24)-bridge*.93+.34*sin(.086*s+.6);
  let focus=max(1.03,min(safe,r*.77));
  accel=clamp((focus-v)*1.41,-3.3,2.66);
 }else{
  let thrust=input.gas,slow=input.slow;
  if(input.stop||(slow&&v>.16)||(thrust&&v<-.16)){
   accel=-dir*min(speed/dt,7.25*(input.stop?1.3:1));
  }else if(thrust>0)accel=(3.65*(1-.78*(v/13.26)**2))*thrust;
  else if(slow>0)accel=v> -4.11?-2.21*slow:0;
  else accel=-dir*min(speed/dt,.67+.046*speed);
  accel-=dir*(cliff*1.5*speed+.011*speed*speed);
  if(!thrust&&!slow&&speed<.042)accel=-v/dt;
 }
 this.thrust=damp(this.thrust,accel,6,dt);
 this.brake=damp(this.brake,((accel*dir< -2.2||input.stop||input.slow&&v>=0)?1:0),8,dt);
 v=clamp(v+dt*accel,-4.41,13.68);
 if(v<0&&s<=0)v=0;
 if(v>0)v=min(v,max(1.1,sqrt(4.86*r)));
 let rot=v/this.base*tan(this.steer);
 let yaw=this.yaw+rot*dt;
 let biasA=near(road,yaw);
 yaw=road+clamp(biasA,-.614,.614);
 let path=clamp(s+cos(yaw)*v*dt,0,END);
 let xd=centre(s)+this.d-sin(yaw)*v*dt-centre(path);
 if(xd<low||xd>high){
  xd=clamp(xd,low,high);
  if(sign(xd)*dir*near(road,yaw)<0)yaw=damp(yaw,road+.036*sign(xd)*dir,10,dt);
  v*=exp(-dt*.99);slip=1
 }
 let flex=MAP?0:smooth(17.9,13.1,b);
 if(flex&&abs(xd)>1.47)xd=mix(xd,1.47*sign(xd),flex);
 this.yaw=yaw;this.d=xd;this.s=path;this.v=v;this.hit=slip;
 this.spin=(this.spin-dt*v/this.rad)%TAU;
 this.updatePose(dt);
 return path>=END-.004
};
// Each route combines the follow camera with a set of travelling shots.
// All have a common target near the car. Manual steering always restores a rear view.
function tourShot(s,look,basic){
 let t=(a,b)=>clamp((s-a)/(b-a));
 if(MAP===COAST){
  if(s>=82.5&&s<109.8){
   let k=t(82.5,109.8);
   return [-37+12*k+look*.41,16.8+7.2*k,12.72+2.1*k,37.8,1.47,0,1.12,.79,1.08]
  }
  if(s>=280&&s<310){
   let k=t(280,310);
   return [-49+20*k+look*.44,27-8.3*k,17.2-3.1*k,39.6,2.28,0,1.29,.84,.924]
  }
  if(s>=384&&s<416.8){
   let k=t(384,416.8);
   return [19-7.7*k+look*.51,8.7+5.79*k,10.36+3.21*k,42.1,2.64+.74*k,0,1.73,.63,.64]
  }
 }
 if(MAP===WINTER){
  if(s>=131&&s<169){
   let k=t(131,169);
   return [look*.48+22-12*k,10.77-.71*sin(k*PI),8.84-.62*k,37.1,.55,0,.827,.724,.746]
  }
  if(s>=273&&s<308){
   let k=t(273,308);
   return [-42-24*sin(PI*k)+look*.4,18.9+4.26*k,14.58+2.36*sin(PI*k),42.6,1.22,0,1.7,.62,.64]
  }
  if(s>=323&&s<355){
   let k=t(323,355);
   return [look*.7+18-21*k,14+4.1*k,10.78+.91*k,37.24,1.52,0,.98,.804,.86]
  }
 }
 if(s>=41&&s<79){
  let k=t(41,79);
  return [-151+16*k+look*.53,14.8+4.9*k,10.83+.86*k,35.41-.86*k,.32,0,1.04,.97,.965]
 }
 if(s>=131&&s<169){
  let k=t(131,169);
  return [look*.53-19+12*k,12.2-.67*sin(k*PI),10.76-.85*k,37.4,.96,0,.97,.954,.905]
 }
 if(s>=191.1&&s<212.8){
  let k=t(191.1,212.8);
  return [-117+58*k,28.1+6.4*sin(k*PI),17.42+3.48*sin(k*PI),33.22,1.66-1.18*k,0,.82,1.14,1.57]
 }
 if(s>=237&&s<267){
  let k=t(237,267);
  return [148+16*k+look*.54,16.2-3.8*k,11.47-1.19*k,35.79,.46,0,1.03,.95,.75]
 }
 if(s>=323&&s<355){
  let k=t(323,355);
  return [look-23+8*k,13.5+2.7*k,10.02+.97*k,35.82,.85,0,.81,1.12,1.]
 }
 return basic
}
// The home shot & the immediately visible selection image share one
// physical lens. Horizontal framing uses an off-axis projection, so the
// car never changes shape when the viewport crosses a media breakpoint.
function homeLens(aspect,night,plate=false){
 const tall=aspect<=1.2;
 const x=tall?.5:.728,y=tall?.517:.4885;
 const w=tall?1.20:3.24,h=tall?1.38:1.20;
 const span=plate?h:tall?clamp((night?.563:.506)/aspect,1,h):clamp(1.44/aspect,1,h)*min(1,w/aspect);
 const angle=(tall?(night?45:47.2):(night?36:36.5))*RAD;
 return {x,y,w:w/span,h:h/span,fov:2*atan(span*tan(angle*.5))/RAD,tall}
}
class Lens{
 constructor(){this.set(0);this.reset();this.seat=null}
 reset(){this.raw=null;this.arrival=null;this.heading=null;this.lift=null;this.orbitX=this.orbitY=0;this.moving=false;this.wait=0;this.zoom=1}
 set(i){this.preset=i>=0&&i<=4?i:0;this.wait=0;this.zoom=1;this.orbitX=this.orbitY=0;this.seat=null}
 drag(x,y){this.orbitX+=x;this.orbitY=clamp(this.orbitY+y,-47,53);this.wait=2.7}
 zoomBy(k){this.zoom=clamp(this.zoom*k,.634,1.65);this.wait=3.5}
 view(game,dt,aspect){
  let c=game.car,z=c.s,time=game.time,photo=game.state==='photo',home=game.state==='home'||game.state==='load'||game.state==='album'||game.state==='reading'||game.state==='prefs'&&game.menuFrom==='home';
  if(photo&&this.subject!=null){
   let portrait=game.renderer.pals.portrait(this,aspect,game);
   if(portrait)return portrait
  }
  let narrow=aspect<1.05,superWide=aspect>2.7;
  const preview=home&&homeLens(aspect,MAP===NIGHT,game.plateShot);
  let speed=abs(c.v),auto=game.cruise,at=game.state==='arrive'||game.state==='done';
  let direction=roadAngle(clamp(z-4,0,END));
  if(this.heading==null){this.heading=c.yaw;this.lift=c.p[1]}
  if(!photo){
   this.heading+=near(this.heading,c.yaw+near(c.yaw,direction)*.34)*(1-exp(-5.2*dt));
   this.lift=damp(this.lift,c.p[1],7.85,dt);
   if(!this.moving){
    this.wait=max(0,this.wait-dt);
    if(this.wait<=0){
     this.orbitX=damp(near(0,this.orbitX*RAD)/RAD,0,3.31,dt);
     this.orbitY=damp(this.orbitY,0,3.31,dt);
     this.zoom=damp(this.zoom,1,2.61,dt)
    }
   }
  }
  const look=near(c.yaw,this.heading)/RAD;
  let offset=auto?14*sin(.031*z+.62)+4*sin(z*.082):2;
  const bridge=MAP?0:smooth(28,9,abs(z-BR)),bend=clamp((roadAngle(z+4)-roadAngle(z-5))*1.97,-1,1);
  const poses=[
   [look+offset-bend*8,20.3+min(3,speed*.32)+bridge*3.2,12.32+speed*.091,35.8+speed*.144,1.7+min(1.1,.115*speed),0,.83,1,1.26],
   [look+14,36.6,18.45,32.82,2.2,0,.78,1.32,1.89],
   [look-14,11.5,10.28,38.7,1,0,1,.82,.75],
   [look-151,16,11.68,33.55,-.38,0,1,.93,.89]
  ];
  let next=poses[this.preset===4?0:this.preset],chase=true;
  if(auto&&(this.preset===0||this.preset===4)){
   let top=.65*smooth(28,6,abs(z-117))+.79*smooth(24,5,abs(z-287));
   next[0]+=bridge*9;next[1]+=top*12.5+3.6*sin(.042*z+.74);next[2]+=top*3.53+1.06*cos(z*.037);next[4]=1.83;
   if(this.preset===4){
    let shot=tourShot(z,look,next);chase=shot===next;next=shot
   }
  }
  if(this.preset===3&&z>408&&!photo){
   let k=smooth(408,425,z);
   next=next.map((x,i)=>mix(x,[-32,22,13.3,36.8,1.4,0,1.06,1.1,1.14][i],k))
  }
  if(home){
   let drift=sin(.149*time);
   next=aspect<=1.2?[-145+2.8*drift,20.5,11.42,47.2,.08,0,1.96,1.11,.89]:[-139+3.8*drift,14.6+.9*cos(.213*time),10.8+.23*cos(.19*time),36.5,0,0,1.28,1.036,.96]
  }else if(at){
   if(!this.arrival)this.arrival=(this.raw||next).slice();
   const u=smooth(.04,3.46,game.finishTime);
   const offset=superWide&&game.side?0:1;
   let landing=[
    [-26,19.8,16.48,39.8,2.49,narrow?1.08:-.4,2.43,.79,.57],
    [72,13.5,10.31,46.1,.46,narrow?-.16:-2.26*offset,2.01,.52,.43],
    [54,7.2,17.86,55.6,.77,narrow?0:-3.96*offset,6.69,.49,.24],
    [-26,20.5,15.9,40.1,2.49,narrow?.43:-1.*offset,2.43,.74,.57]
   ][MAP];
   if(narrow){landing[2]*=1.19;landing[3]+=9.3}
   if(narrow&&MAP===NIGHT)landing=[53,16.4,16.3,58,.75,-.22,2.22,.55,.48];
   next=this.arrival.map((x,i)=>mix(x,landing[i],u));
  }else if(photo&&this.frozen){
   next=this.frozen.slice()
  }
  if(MAP===NIGHT){
   if(home)next=aspect<=1.2?[146,12.8,10.8,45,0,0,1.98,.79,.64]:[143+2.85*sin(.17*time),11.84,10.548,36,0,0,1.286,.76,.768];
   else if(!at&&!photo){
    let u=next.slice();
    let front=abs(u[0])>86;
    u[0]=front?149+4*sin(z*.043):clamp(u[0],-12,19);
    if(this.preset!==1){
     u[1]=front?10.8:clamp(u[1]*.61,8.9,14.3);
     u[2]=min(11.62,u[2]);u[3]=38.;u[4]=front?-.18:2.661;
     if(!front&&this.preset===0){let k=smooth(2.29,1.62,aspect*(game.side?.5:1));u[5]+=.629*k;u[3]+=2.24*k}
    }
    u[7]*=.742;u[8]*=.836;
    if(auto&&this.preset===4){
     // Follow the passing tram in a single shot, clear of its roof and wires.
     if(z>=191.1&&z<212.8){
      const k=clamp((z-191.1)/21.7);
      u=[147+12*k+look*.37,10.28+4.34*k,10.3+.86*k,38.1,.14,0,.958,.65,.63]
     }else if(z>=131&&z<169){
      let k=(z-131)/38;
      u=[look*.55-12+22*k,8.4+2.94*k,9.52+1.55*k,39.33,1.52,0,.865,.592,.58]
     }else if(z>=237&&z<267){
      let k=(z-237)/30;
      u=[-153-11.4*k+look*.65,13.81-5.12*k,10.6-1.55*k,37.71,.18,0,.984,.701,.637]
     }else if(z>=323&&z<355){
      let k=(z-323)/32;
      u=[14+11*k+look*.55,12.09-4.18*k,9.96-.73*k,37.71,.83,0,.915,.693,.65]
     }
    }
    next=u
   }
  }
  if(home){
   next[3]=preview.fov;next[5]=0;
   if(preview.tall){next[2]*=1.057;next[6]=.95}
  }
  let pose=next;
  if(!home&&!photo&&!at&&game.launch<1.52){
   let f=smooth(0,1.52,game.launch);
   pose=next.map((x,i)=>mix([-26,23.85,14.3,35.36,1.42,.61,1.04,.96,1.2][i],x,f))
  }
  if(narrow&&!home&&!photo&&!at){pose=pose.slice();pose[3]+=9.7;pose[2]*=1.09}
  if(!home&&!at&&!photo&&this.preset!==3&&chase){
   const a=aspect*(game.side?.5:1);
   if(a<1.926){
    pose=pose.slice();
    const k=smooth(1.16,.451,a);
    pose[0]*=1.-.76*k;
    pose[1]+=k*(MAP===NIGHT?8:3.26);
    pose[2]*=1.+.174*k;
    if(MAP===NIGHT){
     const o=smooth(1.926,.92,a);
     pose[5]=mix(pose[5],-c.d,o);
     pose[3]+=smooth(1.88,1.3,a)*3.34;
    }
    const span=MAP===NIGHT?6.08:MAP===COAST?5.79:MAP===WINTER?5.17:4.78;
    const need=2*atan(span/(max(6.5,pose[2]-2.2)*a))/RAD;
    pose[3]=max(pose[3],min(104,need));
   }
  }
  if(!home&&!at&&!photo&&this.preset===0&&!game.cruise){
   const lane=MAP===NIGHT?-1.886:0;
   pose[5]+=clamp((lane-c.d)*.55,-2.45,2.45)*smooth(.0,1.52,game.launch)
  }
  if(!photo&&!at){this.raw=pose.slice();this.wasChasing=chase}
  let [az,elev,d,fov,lead,shift,focus,aperture,tilt]=pose;
  if(!home&&!at){
   let delta=abs(this.orbitX)+abs(this.orbitY)*.53,k=smooth(0,32,delta);
   az+=this.orbitX;elev=clamp(elev+this.orbitY,5.2,74);d*=this.zoom;lead*=1-k*.95;shift*=1-k
  }
  if(!home&&!at&&this.preset!==3&&abs(this.orbitX)<24&&(photo?this.wasChasing:chase)){
   // Keep the normal chase camera between the trees as the road turns.
   let r=d*cos(elev*RAD),y=c.yaw+az*RAD,dist=cos(y)*r;
   let off=c.p[0]+sin(y)*r-centre(z-dist),edge=max(2.92,width(z-dist)-.27);
   let adj=abs(off)-edge;
   if(adj>0)az-=sign(off)*min(54,adj*59/r)*smooth(24,1.8,abs(this.orbitX))
  }
  let cam=frameCar(c,az,elev,d,fov,aspect,lead,shift,focus,aperture*game.dof,tilt);
  let clearance=roadH(cam.p[0],-cam.p[2])+.89;
  let lift=home?0:this.lift-c.p[1];
  let eye=add(cam.p,[0,lift,0]),aim=add(cam.look,[0,lift,0]);
  if(!home||abs(clearance-eye[1])<1.5)eye[1]=max(clearance,eye[1]);
  // Trackside camera clearance is applied at render time, after traffic moves.
  cam=viewScene(eye,aim,cam.angle,aspect,151);
  cam.focusZ=dot(sub(add(c.p,[0,.95,0]),cam.p),cam.dir)+(photo?this.refocus||0:at?1.64:0);
  cam.aperture=aperture*game.dof;cam.tilt=tilt;cam.exposure=game.exposure;
  let side=home?2*preview.x-1:(game.side||0)*.5;
  // Offset the projection instead of translating the camera through a tree or a shop.
  offsetView(cam,-side,home?2*preview.y-1:0);
  return game.renderer.pals.tracking(cam,game)
 }
}
