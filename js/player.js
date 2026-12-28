'use strict'
let player=null, speed=1
const pathFor=i=>window.CINE_PATHS[i.id]
function shotTitle(i){
 return `<div class="titlegroup"><span class="chapter">${i.mine?'自添':esc(i.id)}</span><h2 id="dialog-title">${esc(i.title)}</h2><span class="alt">${esc(i.en)}</span></div>`
}
function screen(i){
 return `<div class="viewer"><video src="${esc(i.video)}" poster="${esc(i.poster)}" muted playsinline preload="auto" aria-label="${esc(i.title)}动态演示"></video><button class="hit" data-action="play" aria-label="播放或暂停"><span>${icon('play',26)}</span></button></div>`
}
function transport(compare=false){
 return `<div class="transport">
 <input type="range" min="0" max="10000" value="0" step="1" aria-label="播放进度" id="seek">
 <div class="line"><div class="playgroup">${btn('play','播放','play')}${btn('backframe','上一帧','backframe')}${btn('frame','下一帧','frame')}<span class="timing"></span></div>
 <div class="playgroup"><select id="speed" aria-label="播放速度">${options([.25,.5,.75,1,1.5,2].map(k=>[k,k+'×']),speed)}</select>${btn('replay','从头播放','restart')}${btn('full','全屏','fullscreen')}</div></div></div>`
}
function diagram(i){
 if(!pathFor(i))return ''
 return `<div class="diagram" data-path="${i.id}">
 <div class="line"><h3>${i.id==='148'?'左侧机位轨迹':'机位轨迹'}</h3><div class="proj"><button data-proj="0">俯视</button><button data-proj="1">侧视</button></div></div>
 <canvas width="660" height="266" role="img" aria-label="播放时同步显示相机轨迹和主体位置"></canvas>
 <div class="legend"><span>机位</span><span>主体</span><span class="readout"></span></div></div>`
}
function graph(el){
 const fn=window.CINE_PATHS[el.dataset.path]
 const sample=Array.from({length:101},(_,i)=>({...fn(i/100),t:i/100}))
 const spread=arr=>Math.max(...arr)-Math.min(...arr)
 const span=[0,1,2].map(i=>spread(sample.map(p=>p.cam[i])))
 const axis=Math.max(...sample.map(p=>Math.abs(p.cam[0]-p.x)))>Math.max(...sample.map(p=>Math.abs(p.cam[2]-p.z)))?0:2
 const movesY=span[1]>Math.max(span[0],span[2])*.55||spread(sample.map(p=>p.aim[1]))>2
 let side=!!movesY||el.dataset.path==='129'
 const cv=$('canvas',el),ctx=cv.getContext('2d')
 const w=330,h=133
 const subject=f=>[f.x,['004','007','012','025','029','034','040','048','052','055','056','057','058','059','061','063','070','077','089','090','099','101','119','122','129','132','136','137','138','139','142','144','148','149'].includes(el.dataset.path)?.78:el.dataset.path==='128'?2.36:['102','104','107','108','110','116','141','146'].includes(el.dataset.path)?1.54:1.06,f.z]
 let last=0,project
 function setup(){
   $$('button',el).forEach(b=>b.setAttribute('aria-pressed',(+b.dataset.proj===Number(side))+''))
   const basis=v=>side?[axis===2?-v[2]:v[0],-v[1]]:[v[0],v[2]]
   const ps=sample.flatMap(f=>[basis(f.cam),basis(subject(f))])
   let xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1])
   const scale=Math.min((w-54)/Math.max(2,spread(xs)),(h-40)/Math.max(2,spread(ys)))
   let cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2
   project=p=>{let [x,y]=basis(p);return [w/2+(x-cx)*scale,h/2+(y-cy)*scale]}
 }
 function paint(t){
  last=t;const f=fn(t)
  const [x,y]=project(f.cam),[a,b]=project(f.aim)
  let theta=Math.atan2(b-y,a-x),phi=f.fov*Math.PI/360
  if(!side)phi=Math.atan(Math.tan(phi)*(f.second?8:16)/9)
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h)
  const line=(pts,style,width,dash=[])=>{
    ctx.beginPath();ctx.strokeStyle=style;ctx.lineWidth=width;ctx.setLineDash(dash)
    for(const [x,y] of pts)ctx.lineTo(x,y)
    ctx.stroke();ctx.setLineDash([])
  }
  const dot=(p,r,color)=>{ctx.beginPath();ctx.fillStyle=color;ctx.arc(...p,r,0,Math.PI*2);ctx.fill()}
  if(sample.some(p=>p.x||p.z))line(sample.map(p=>project(subject(p))),'#999',1,[3,4])
  // Draw each take separately. Never draw a camera move across an edit.
  const part=p=>p.segment??p.layer??0
  for(const cut of new Set(sample.map(part))){
    const section=sample.filter(p=>part(p)===cut)
    line(section.map(p=>project(p.cam)),'#888b92',1.4,[4,3])
    const done=section.filter(p=>p.t<=t).map(p=>project(p.cam))
    if(cut===part(f))done.push([x,y])
    line(done,'#ff693b',1.7)
    if(cut!==part(f)&&section.length)dot(project(section[0].cam),2.4,'#9d9ea4')
  }
  const r=Math.min(86,Math.max(43,Math.hypot(a-x,b-y)))
  const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#ff673d95');grad.addColorStop(1,'#ff702908')
  if(Math.hypot(b-y,a-x)>.45){
   ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,theta-phi,theta+phi);ctx.closePath();ctx.fill()
   for(let k of [-1,1])line([[x,y],[x+r*Math.cos(theta+k*phi),y+r*Math.sin(theta+k*phi)]],'#fc8c5c99',1)
  }
  dot(project(subject(f)),6,'#101114');dot(project(subject(f)),4.2,'#f1f2f5')
  ctx.translate(x,y);ctx.rotate(theta);ctx.fillStyle='#ff683b';ctx.strokeStyle='#201c1a';ctx.lineWidth=1.3
  ctx.beginPath();ctx.roundRect(-7,-5.5,11,11,2);ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.moveTo(4,-2.1);ctx.lineTo(9,-5.3);ctx.lineTo(9,5.3);ctx.lineTo(4,2.1);ctx.fill();ctx.stroke()
  if(f.roll!==0){ctx.rotate(-theta+f.roll*Math.PI/180);line([[-17,0],[-10,0]],'#fff',2);line([[10,0],[17,0]],'#fff',2)}
  $('.readout',el).textContent=(f.segment!=null||f.layer!=null?'镜头 '+(part(f)+1)+' · ':'')+'垂直视角 '+Math.round(f.fov)+'°'+(Math.abs(f.roll)>.1?' · 滚转 '+Math.round(f.roll)+'°':'')
 }
 $$('[data-proj]',el).forEach(b=>b.onclick=()=>{side=!!+b.dataset.proj;setup();paint(last)})
 setup()
 return paint
}
function originalFile(i){
 if(location.protocol==='file:'&&!i.mine)return `<a class="download" href="${esc(i.video)}" target="_blank" rel="noopener" title="新标签页打开原片" aria-label="打开原片">${icon('external',17)}<span>打开原片</span></a>`
 return `<a class="download" href="${esc(i.video)}" download="${esc(i.mine?'个人':i.id)}-${esc(i.title)}.${i.file?.type==='video/webm'?'webm':'mp4'}" title="保存演示视频" aria-label="保存演示视频">${icon('download',17)}<span>保存视频</span></a>`
}
function cinemaInfo(i){
 if(!i.kind||(!i.film&&!i.source))return ''
 const ref=i.ref||{url:i.source,label:'查看参考资料'}
 const link=/^https:\/\//.test(ref.url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(ref.url)+'">'+esc(ref.label||'参考资料')+icon('external',13)+'</a>':''
 return '<section class="film"><h3>'+esc(i.film||i.kind)+'</h3>'+(ref.note?'<p>'+esc(ref.note)+'</p>':'')+
 (i.also?'<p class="aliases">亦称　'+esc(i.also)+'</p>':'')+link+'</section>'
}
function relatedClips(i){
 const others=(i.related||[]).map(byID).filter(Boolean)
 if(!others.length)return ''
 return '<div class="more-clips"><h3>相关示范</h3>'+others.map(j=>'<button data-action="pick" data-id="'+esc(j.id)+'"><span>'+esc(j.id)+'</span>'+esc(j.title)+icon('next',14)+'</button>').join('')+'</div>'
}
function showShot(i){
 document.title=i.title+' · CineMove'
 const nav=filtered.some(x=>x.id===i.id)?filtered:all()
 const canNav=nav.length>1
 display('detail',`
 <div class="dialog-head line">${shotTitle(i)}<div class="line">${favButton(i)}${btn('close','关闭','close')}</div></div>
 <div class="detail-body"><div class="media-area">
 <div class="player-box">${screen(i)}${transport()}</div>
 <div class="line clip-actions"><div>${canNav?btn('prev','上一条','prev')+btn('next','下一条','next'):''}<span class="scene-label">${esc(i.scene)} · ${clock(i.seconds)}</span></div>
 <div>${originalFile(i)}<button data-action="compare">${icon('compare',16)}镜头对比</button><button data-action="copy">${icon('copy',16)}复制说明</button></div></div>${cinemaInfo(i)}</div>
 <aside>
 <div class="line"><div class="tag">${esc(i.kind||i.category)}</div><span class="muted">${i.mine?'本地视频':pathFor(i)?'3D 演示 · 24 fps':'视频演示'}</span></div>
 ${i.instruction?'<h3>'+(i.kind?'手法演示':'镜头怎么动')+'</h3><p>'+esc(i.instruction)+'</p>':''}
 ${i.detail?'<h3>画面效果</h3><p>'+esc(i.detail)+'</p>':''}
 ${diagram(i)}${relatedClips(i)}
 ${i.mine?'<div class="line manage"><button data-action="edit" class="secondary">'+icon('edit',16)+'编辑运镜</button><button id="remove" class="danger">删除</button></div>':''}
 </aside></div>`)
 if(i.mine)$('#remove').onclick=()=>removeClip(i)
 mountPlayer([i],nav)
}
function showPair(a,b){
 document.title=a.title+' 与 '+b.title+' · 镜头对比'
 saveLocal('pair',[a.id,b.id])
 const items=[a,b]
 const select=(i,n)=>`<div class="choice"><span>${n?'B':'A'}</span><select aria-label="选择镜头 ${n?'B':'A'}" id="sel${n}">${options(all().map(j=>[j.id,(j.mine?'自添':j.id)+'  '+j.title+' · '+j.en]),i.id)}</select></div>`
 display('compare',heading('镜头对比')+`
 <div class="chooser">${select(a,0)}${btn('swap','交换两侧','swap')}${select(b,1)}</div>
 <div class="player-box"><div class="duo">${items.map(screen).join('')}</div>${transport(true)}</div>
 <div class="synced">按进度同步 · ${clock(a.seconds)} / ${clock(b.seconds)}</div>
 <div class="duo pair-notes">${items.map(i=>`<div><h3>${esc(i.title)} <span class="en">${esc(i.en)}</span></h3><p>${esc(i.instruction)}</p>${diagram(i)}</div>`).join('')}</div>`)
 items.forEach((i,n)=>$('#sel'+n).onchange=e=>{
   let sel=items.map(i=>i.id);sel[n]=e.target.value
   if(sel[0]===sel[1])sel[1-n]=i.id
   go('pair/'+sel.join('/'))
 })
 mountPlayer(items)
}
function mountPlayer(items,nav=[]){
 const movies=$$('video',modal),first=movies[0],i=items[0],pair=movies.length===2
 const playKey=$('.playgroup [data-action="play"]'),line=$('#seek'),box=$('.player-box'),plots=$$('.diagram',modal).map(graph)
 let destroyed=false,isPlaying=false,anim=0,lastTime=-1,drag=false,was=false,bad=false
 let duration=()=>first.duration||i.seconds
 const position=()=>Math.max(0,Math.min(first.currentTime/duration(),1))
 function ui(){
  box.classList.toggle('playing',isPlaying)
  playKey.innerHTML=icon(isPlaying?'pause':'play');playKey.title=isPlaying?'暂停':'播放';playKey.setAttribute('aria-label',playKey.title)
 }
 function update(force=false){
  if(destroyed)return
  const t=position()
  if(force||lastTime!==t){
   box.classList.toggle('studying',t>0.002);line.value=Math.round(t*10000);line.style.setProperty('--played',t*100+'%')
   const time=pair?Math.round(t*100)+'%':timecode(first.currentTime)+' / '+clock(duration())
   $('.timing',box).textContent=time
   line.setAttribute('aria-valuetext',time)
   for(const paint of plots)paint(t)
   lastTime=t
  }
 }
 function tick(){
   if(!isPlaying||destroyed)return
   update()
   if(pair&&movies[1].readyState>1){
    let v=movies[1],t=position()
    if(!v.seeking&&Math.abs(t*v.duration-v.currentTime)>.096)v.currentTime=t*v.duration
    if(v.paused&&!v.ended&&t<.985&&!first.paused)v.play().catch(()=>{})
   }
   anim=requestAnimationFrame(tick)
 }
 function pause(){
  isPlaying=false;cancelAnimationFrame(anim);movies.forEach(v=>v.pause());ui();update()
 }
 function seek(t){
  t=Math.max(0,Math.min(1,t))
  movies.forEach((v,k)=>{v.currentTime=t*(v.duration||items[k].seconds)})
  update(true)
 }
 function rates(){
  movies.forEach((v,k)=>{v.playbackRate=Math.min(16,Math.max(.0625,speed*(v.duration||items[k].seconds)/duration()))})
 }
 async function play(){
  if(destroyed||bad||isPlaying)return
  if(position()>.999)seek(0)
  rates();isPlaying=true;ui();tick()
  try{await Promise.all(movies.map(v=>v.play()))}catch(e){if(!destroyed&&e.name!=='AbortError'){pause();if(!bad)toast('当前浏览器未能自动播放，请点击播放')}}
 }
 function action(a){
  if(a==='play'){isPlaying?pause():play()}
  if(a==='restart'){seek(0);play()}
  if(a==='frame'||a==='backframe'){pause();seek(position()+(a==='frame'?1:-1)/(24*duration()))}
  if(a==='copy')copyText([i.title+(i.en?' '+i.en:'')+'（'+Number(i.seconds.toFixed(2))+' 秒）',i.instruction,i.detail,i.film,i.ref?.note,i.ref?.url].filter(Boolean).join('\n'))
  if(a==='swap')go('pair/'+items[1].id+'/'+i.id)
  if(a==='prev'||a==='next'){
   const n=(nav.indexOf(i)+(a==='next'?1:-1)+nav.length)%nav.length
   go('shot/'+nav[n].id)
  }
  if(a==='fullscreen'){
    if(document.fullscreenElement)document.exitFullscreen()
    else if(box.requestFullscreen)box.requestFullscreen().catch(()=>first.webkitEnterFullscreen?.()||toast('当前浏览器不支持全屏'))
    else if(first.webkitEnterFullscreen)first.webkitEnterFullscreen()
    else toast('当前浏览器不支持全屏')
  }
 }
 line.onpointerdown=()=>{drag=true;was=isPlaying;pause()}
 line.oninput=()=>{const v=line.valueAsNumber/10000;if(!drag)pause();seek(v)}
 function release(){if(drag){drag=false;if(was)play()}}
 line.onchange=release;line.onlostpointercapture=release;line.onpointerup=release;line.onpointercancel=release
 $('#speed').onchange=e=>{speed=Number(e.target.value);rates()}
 first.onended=()=>{if(isPlaying){seek(0);movies.forEach(v=>v.play().catch(()=>{}))}}
 movies.forEach(v=>{
  v.onloadedmetadata=()=>{rates();update(true)}
  v.onseeked=()=>update()
  v.onerror=()=>{
   if(destroyed)return
   pause();bad=true;v.parentNode.insertAdjacentHTML('beforeend','<div class="unavailable">视频不可用，请检查文件或浏览器格式支持。</div>')
  }
 })
 player={action,pause}
 cleanup=()=>{destroyed=true;cancelAnimationFrame(anim);for(const v of movies){v.onerror=v.onseeked=v.onloadedmetadata=v.onended=null;v.pause();v.removeAttribute('src');v.load()}player=null}
 ui();update(true)
 if(!reduced.matches)play()
}
