function artURL(file){
 return file.startsWith('./')?file:'data:image/webp;base64,'+file
}
function bindGarage(game,files){
 game.images=files;
 const select=(container,row,v,label)=>{
  let b=document.createElement('button');b.dataset.v=v;b.setAttribute('aria-label',label);
  b.onclick=()=>{b.blur();if(game.state==='home')game.selectRide(...row())};
  $(container).appendChild(b);return b
 };
 FLEET.forEach((m,i)=>{
  const b=select('fleet',()=>[game.route,i],i,m.name+' '+m.edition);
  b.innerHTML='<span>'+m.name+'</span><small>'+m.edition+'</small>'
 });
 ROUTES.forEach((r,i)=>{
  const b=select('postcards',()=>[i,game.model],i,r.name);
  b.innerHTML='<img alt=""><div class="caption"><small>0'+(i+1)+'</small><span>'+r.name+'</span></div>';
  b.firstElementChild.src=artURL(files['post'+i+'.webp'])
 });
 for(let id of ['coverInk','endInk']){
  let e=$(id);
  e.onload=()=>e.parentNode.classList.add('inkReady');
  e.onerror=()=>e.parentNode.classList.remove('inkReady')
 }
 $('endInk').src=artURL(files['ink4.webp']);
 updateGarage(game);setDisplay(game)
}
function updateGarage(game){
 const r=ROUTES[game.route],m=FLEET[game.model];
 selected('postcards',game.route);selected('fleet',game.model);
 document.body.dataset.route=r.key;
 const write=(id,t)=>$(id).textContent=t;
 write('stamp',r.eyebrow.toUpperCase());write('headline',r.lead);
 write('homeTitle',r.title);write('loadingTitle',r.title);
 write('postmark',r.to+' 已签收');write('reply',r.received);
 if(game.loaded)write('stampDistance',round(METRES[END])+' m');
 $('coverInk').src=artURL(game.images['ink'+game.route+'.webp']);
 $('view').setAttribute('aria-label','驾驶理想 '+m.name+' '+m.edition+'，从'+r.name+'前往'+r.to);
 $all('#lighting button').forEach((b,i)=>b.textContent=r.lights[i]);
 write('versionLine',r.name+'　·　理想 '+m.name+' '+m.edition+'　·　四季版 2.0.1');
 setIcon('sprig',game.route===0?'sprig':game.route===1?'mail':'ridge')
}
function setDisplay(game){
 const aspect=innerWidth/innerHeight,wide=aspect>=2.35;
 const pos=!wide?2:(game.display||((aspect>=3.14)?3:2));
 game.side=pos-2;
 document.body.dataset.seat=['','left','center','right'][pos];
 $('displayRow').hidden=!wide;
 selected('display',game.display);
 game.dirty=true
}
function offsetView(cam,x=0,y=0){
 if(x||y){
  cam.proj[8]=x;cam.proj[9]=y;
  cam.m=mm(cam.proj,cam.view)
 }
 return cam
}
