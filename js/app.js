'use strict'
const list=$('#catalog'),search=$('#q'),tabs=$('#tabs'),filterBox=$('#filters')
let built=window.CINE_CATALOG,custom=[],favorites=new Set(local('saved',[])),filtered=[],view=local('view','grid')==='list'?'list':'grid'
let state={},active=null,preview=null,timer=null,previewLink=null,lastRandom=null,ready=false
const all=()=>[...built,...custom]
const byID=id=>all().find(i=>i.id===id)
const categories=()=>[...new Set([...window.CINE_CATEGORIES,...all().map(v=>v.category)])]
const fresh=()=>({saved:false,classics:false,cat:'',q:'',scene:'',duration:'',origin:'',sort:''})
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim()
const compact=s=>norm(s).replace(/[\s·•&‘’'".\-《》、()式]/g,'')
const content=i=>compact([i.id,i.title,i.en,i.category,i.instruction,i.detail,i.scene,i.tags,i.kind,i.film,i.also].join(' '))
const classicTypes=()=>[...new Set(['导演风格','经典运镜','长镜调度','机位构图','光学焦点','时间特效','剪辑转场',...all().map(i=>i.kind).filter(Boolean)])]
const highlight=['010','101','106','103','108','111','126','102','110','117','112','149','070','105','104','113','128','109','121','123']
const preferred=new Map(highlight.map((x,i)=>[x,i]))
const pageName=()=>state.saved?'我的收藏':state.classics?'影视经典':'运镜图鉴'
const available=()=>all().filter(i=>state.classics?!!i.kind:!state.saved||favorites.has(i.id))
const filterFields=['scene','duration','origin','sort']
const params=()=>{
 const p=new URLSearchParams()
 for(const k of ['q','cat',...filterFields])if(state[k])p.set(k,state[k])
 return (state.saved?'saved':state.classics?'classics':'library')+(p.size?'?'+p:'')
}
function saveRoute(){history.replaceState({},'','#'+params())}
function closeFilter(){
 filterBox.hidden=true;$('#filter').setAttribute('aria-expanded','false')
}
function go(action,replace=false){
 stopPreview();closeFilter()
 if(!modal.open){history.replaceState({scroll:window.scrollY},'','#'+params())}
 const next='#'+action+'|'+params()
 if(location.hash===next)return
 history[replace||modal.open?'replaceState':'pushState']({overlay:modal.open?!!history.state?.overlay:true},'',next)
 route()
}
function closeDialog(){
 if(history.state?.overlay)history.back()
 else{saveRoute();route()}
}
function route(){
 if(!ready)return
 const hash=location.hash.slice(1)||'library'
 const parts=hash.split(/\||%7c/i)
 const base=parts[parts.length-1],kind=base.split('?')[0],query=new URLSearchParams(base.split('?')[1]||'')
 let dest=parts.length>1?parts[0]:null
 if(!dest&&/^(shot|pair)\//.test(kind))dest=kind
 const cfg=fresh();cfg.saved=kind==='saved';cfg.classics=kind==='classics'
 for(const k of ['q','cat',...filterFields])cfg[k]=query.get(k)||''
 const changed=JSON.stringify(cfg)!==JSON.stringify(state)
 const wasModal=modal.open
 if(!dest&&wasModal)dismiss()
 if(changed){state=cfg;render();if(!dest&&!wasModal)window.scrollTo(0,0)}
 if(!dest){
  active=null;document.title=pageName()+' · CineMove'
  if(history.state?.scroll!=null)window.scrollTo(0,history.state.scroll)
  return
 }
 const [type,a,b]=dest.split('/')
 active={type,a,b}
 if(type==='shot'&&byID(a))return showShot(byID(a))
 if(type==='pair'&&byID(a)&&byID(b)&&a!==b)return showPair(byID(a),byID(b))
 if(type==='new'||type==='edit'&&byID(a)?.mine)return showForm(type==='new'?null:byID(a))
 if(type==='backup')return backupPanel()
 if(type==='about')return showAbout()
 display('small',heading('未找到这条运镜')+'<div class="pad"><p>此条目可能属于另一台设备的本地素材，或已经移除。</p><button class="secondary" data-action="close">返回目录</button></div>')
}
function labelFav(id){return favorites.has(id)?'取消收藏':'收藏'}
function favButton(i){return btn('bookmark',labelFav(i.id)+' · '+i.title,'fav','data-id="'+i.id+'" aria-pressed="'+favorites.has(i.id)+'"').replace('icon-btn','icon-btn fav')}
function syncSaved(){
 $('#favTotal').textContent=favorites.size||''
}
function toggleFav(id){
 if(favorites.has(id))favorites.delete(id);else favorites.add(id)
 saveLocal('saved',[...favorites]);syncSaved()
 for(const e of $$('[data-action="fav"]'))if(e.dataset.id===id){
   e.setAttribute('aria-pressed',String(favorites.has(id)))
   e.title=labelFav(id)+' · '+byID(id).title;e.setAttribute('aria-label',e.title)
 }
 if(state.saved)render()
}
function card(i,n){
 const title=esc(i.title),id=esc(i.id),num=i.mine?'自添':id
 const [work,...author]=(i.film||'').split(' · ')
 const caption=state.classics&&work?esc(work)+(author.length?'<span class="film-author"> · '+esc(author.join(' · '))+'</span>':''):esc(i.en)
 return `<article class="card" data-id="${id}">
 <a href="#shot/${id}|${esc(params())}" class="card-main" aria-label="播放 ${title} ${esc(i.en)}">
 <div class="frame"><img alt="" width="800" height="450" ${n<8?'':'loading="lazy"'} src="${esc(i.poster)}"><span class="num">${num}</span><span class="duration">${icon('play',11)}${clock(i.seconds)}</span><div class="preview-progress"></div></div>
 <div class="card-info"><div class="card-name"><span class="cn">${title}</span> <span class="en${state.classics?' byline':''}">${caption}</span></div>
 <span class="summary">${esc(i.instruction)}</span><span class="meta">${esc(i.category)} · ${esc(i.scene)}</span></div></a>${favButton(i)}</article>`
}
function updateView(){
 list.classList.toggle('rows',view==='list')
 $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)))
}
function render(){
 stopPreview()
 const base=available(),q=norm(state.q).replace(/\bdolly\s+zoom\b/g,'dollyzoom').split(/\s+/).map(compact)
 if(search.value!==state.q)search.value=state.q
 $('#clear').hidden=!state.q
 syncSaved()
 for(let n of ['saved','library','classics']){
  let e=$('#nav-'+n);if(n===(state.classics?'classics':state.saved?'saved':'library'))e.setAttribute('aria-current','page');else e.removeAttribute('aria-current')
 }
 $('h1').innerHTML=pageName()+'<span class="period"></span>'
 $('.picks').hidden=state.saved
 $('.kicker').innerHTML='<span></span>'+(state.classics?'CINEMA CLASSICS':'CAMERA MOVEMENT ATLAS')
 $('#intro').textContent=state.classics?'精选 '+base.length+' 条影视手法，按导演、影片或经典名号查找。':state.saved?(base.length?'已收藏 '+base.length+' 种运镜，随时回看或并排对比。':'点击镜头下方的书签，收藏喜欢的运镜。'):'收录 '+all().length+' 条动态演示，从基础运镜到电影经典。'
 $('#scene').innerHTML=options([['','全部场景'],...[...new Set((state.classics?base:all()).map(i=>i.scene))].map(x=>[x,x])],state.scene)
 for(let k of filterFields)$('#'+k).value=state[k]
 filtered=base.filter(i=>(!state.cat||(state.classics?i.kind:i.category)===state.cat)&&(!state.scene||i.scene===state.scene)&&
 (!state.origin||(state.origin==='mine')===!!i.mine)&&
 (!state.duration||state.duration===(i.seconds<6?'short':i.seconds<8?'mid':'long'))&&
 (q.length===1&&/^#?\d{3,}$/.test(q[0])&&byID(q[0].replace('#',''))?i.id===q[0].replace('#',''):q.every(w=>!w||content(i).includes(w))))
 if(!state.sort&&!state.saved&&(state.classics||!state.cat))filtered.sort((a,b)=>(preferred.get(a.id)??999)-(preferred.get(b.id)??999))
 if(state.sort==='short')filtered.sort((a,b)=>a.seconds-b.seconds)
 if(state.sort==='long')filtered.sort((a,b)=>b.seconds-a.seconds)
 if(state.sort==='new')filtered.reverse()
 let left=tabs.scrollLeft
 tabs.innerHTML=['',...(state.classics?classicTypes():categories())].map(c=>`<button data-cat="${esc(c)}" class="${state.cat===c?'active':''}" aria-pressed="${state.cat===c}">${c?esc(c):'全部<span>'+base.length+'</span>'}</button>`).join('')
 tabs.scrollLeft=state.cat?left:0
 const ca=$('.active',tabs)
 if(ca){let a=ca.getBoundingClientRect(),b=tabs.getBoundingClientRect();if(a.right>b.right-14)tabs.scrollLeft+=a.right-b.right+28;if(a.left<b.left)tabs.scrollLeft-=b.left-a.left+10}
 if(tabs.scrollWidth>tabs.clientWidth&&tabs.scrollLeft===0)tabs.classList.add('scrollable')
 const conditional=filterFields.some(k=>state[k])
 $('#filter').classList.toggle('on',conditional)
 $('#results').hidden=!(state.cat||state.q||conditional)
 $('#results span').textContent=[state.cat,state.scene,state.origin==='mine'?'我添加的':'',state.q?'“'+state.q+'”':'','共 '+filtered.length+' 条演示'].filter(Boolean).join('  /  ')
 const savedEmpty=state.saved&&!base.length
 list.innerHTML=filtered.length?filtered.map(card).join(''):`<div class="empty">${icon(savedEmpty?'bookmark':'search',38)}<h3>${savedEmpty?'还没有收藏':'没有找到匹配的运镜'}</h3><p>${savedEmpty?'在运镜库点击书签，喜欢的镜头就会出现在这里。':'试试“跟拍”“追车”或“Zoom”，也可以清除筛选条件。'}</p><button class="secondary" data-action="${savedEmpty?'library':'reset'}">${savedEmpty?'浏览运镜库':'清除条件'}</button></div>`
 $$('img',list).forEach(x=>x.onerror=()=>{x.hidden=true;x.parentNode.insertAdjacentHTML('beforeend','<span class="unavailable">封面不可用 · 点击查看</span>')})
 updateView()
}
function stopPreview(){
 clearTimeout(timer);previewLink=null
 if(preview){let v=preview;preview=null;v.pause();v.removeAttribute('src');v.load();let line=$('.preview-progress',v.parentNode||document);if(line)line.style.width='0';v.remove()}
}
function startPreview(link){
 if(previewLink===link||reduced.matches||modal.open||document.hidden||!link)return
 stopPreview();previewLink=link
 timer=setTimeout(()=>{
  const i=byID(link.parentElement.dataset.id),frame=$('.frame',link),bar=$('.preview-progress',frame)
  let v=preview=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.src=i.video
  v.onplaying=()=>v.classList.add('shown')
  v.ontimeupdate=()=>{if(v.duration)bar.style.width=(v.currentTime/v.duration*100)+'%'}
  frame.prepend(v);v.play().catch(()=>{})
 },240)
}
function reset(){
 state={...fresh(),saved:state.saved,classics:state.classics};saveRoute();render();closeFilter()
}
function openPair(a,b){
 const prev=local('pair',['001','008'])
 if(!a&&!b&&prev[0]!==prev[1]&&prev.every(byID))return go('pair/'+prev.join('/'))
 a=a||byID(prev[0])?.id||'001'
 b=b||({'001':'008','008':'001','010':'070','070':'010','003':'005','005':'003','006':'020','020':'006','004':'027','027':'004','002':'065','065':'002','074':'092','092':'074','101':'138','102':'107','107':'102','103':'050','104':'001','105':'111','106':'125','108':'141','109':'124','110':'130','111':'105','112':'125','113':'083','114':'042','115':'017','116':'112','117':'131','118':'150','119':'025','120':'011','121':'135','122':'149','123':'124','124':'123','125':'112','126':'085','127':'083','128':'010','129':'063','130':'129','131':'117','132':'129','133':'117','134':'105','135':'121','136':'066','137':'138','138':'137','139':'138','140':'147','141':'101','142':'138','143':'144','144':'143','145':'022','146':'104','147':'140','148':'149','149':'122','150':'118','022':'145','066':'015','083':'113','084':'126'}[a])||byID(prev[1])?.id||'008'
 if(b===a)b=a==='001'?'008':'001'
 go('pair/'+a+'/'+b)
}
function randomShot(){
 let pool=filtered.length>0?filtered:all()
 if(pool.length>1)pool=pool.filter(i=>i.id!==(active?.a||lastRandom))
 lastRandom=pool[Math.floor(Math.random()*pool.length)].id;go('shot/'+lastRandom)
}
function showAbout(){
 display('small',heading('使用说明与来源')+`<div class="pad prose"><h3>浏览和播放</h3><p>鼠标停在卡片上可预览，点击进入详情。按 / 搜索，空格播放或暂停，方向键左右逐帧查看，Esc 关闭。开启系统的减少动态效果后，点击播放才开始演示。</p><h3>理解运镜</h3><p>内置的 ${built.length} 条演示含基础动作、变体、组合运镜及相关的光学、时间和剪辑手法。打开「影视经典」可以按导演或影片搜索。先对比 010 与 070，看看背景向哪个方向变化。</p><p>影片与创作者用作学习索引。所有演示均为独立制作的三维示意，部分手法经过模拟和简化。导演名下的风格称呼用于检索，不代表某导演首创或独有。每条经典示范附有资料链接，打开外部延伸阅读时需要网络。</p><p>轨迹图的橙色标记表示机位，白色圆点表示主体，浅色扇形表示视野方向。点按视图切换俯视和侧视。对比模式按两段视频的相对进度同步。</p><h3>数据与素材</h3><p>收藏和自添视频保存在当前浏览器，清理浏览器数据、更换设备或移动网站目录前请使用「数据备份」。没有外部上传。</p><h3>参考与署名</h3><p><a href="https://www.studiobinder.com/camera-shots/camera-movements/" target="_blank" rel="noopener">StudioBinder 运镜分类</a> · <a href="https://support.dji.com/help/content?customId=en-us03400006483&amp;documentType=artical&amp;encryptId=bbfZ8NJ5CR9kiuNrmPjjRw%25253D%25253D&amp;lang=en&amp;paperDocType=paper&amp;re=US&amp;spaceId=34" target="_blank" rel="noopener">DJI 航拍路径</a></p><p>场景使用 NASA、Poly Haven 和 Eric Chadwick / Darmstadt Graphics Group GmbH 的 Car Concept 等资源。<a href="credits.txt" target="_blank" rel="noopener">完整来源与授权</a></p><button class="secondary" data-action="backup">数据备份</button></div>`)
}
function initEvents(){
 $('.brand').onclick=e=>{e.preventDefault();state=fresh();saveRoute();render();window.scrollTo(0,0);document.title='运镜图鉴 · CineMove'}
 $$('nav a').forEach(e=>e.onclick=event=>{event.preventDefault();closeFilter();history.pushState({},'',e.hash);route();window.scrollTo(0,0)})
 search.oninput=()=>{state.q=search.value;saveRoute();render()}
 $('#clear').onclick=()=>{search.value='';search.oninput();search.focus()}
 $('#reset').onclick=reset
 tabs.onclick=e=>{let b=e.target.closest('button');if(!b)return;state.cat=b.dataset.cat;saveRoute();render();$('[aria-pressed=true]',tabs)?.focus({preventScroll:true})}
 $('#filter').onclick=()=>{
  if(!filterBox.hidden)return closeFilter()
  for(let k of filterFields)$('#'+k).value=state[k]
  filterBox.hidden=false;$('#filter').setAttribute('aria-expanded','true')
 }
 $('#reset-filter').onclick=()=>{for(let k of filterFields)$('#'+k).value='';$('#apply').click()}
 $('#apply').onclick=()=>{for(let k of filterFields)state[k]=$('#'+k).value;saveRoute();render();closeFilter()}
 $$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;saveLocal('view',view);updateView()})
 list.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')startPreview(e.target.closest('.card-main'))})
 list.addEventListener('pointerout',e=>{if(previewLink&&!previewLink.contains(e.relatedTarget))stopPreview()})
 list.addEventListener('click',e=>{let link=e.target.closest('.card-main');if(!link||e.metaKey||e.ctrlKey)return;e.preventDefault();go('shot/'+link.parentNode.dataset.id)})
 $('#up').onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
 window.addEventListener('scroll',()=>{$('#up').hidden=window.scrollY<650;if(previewLink){let b=previewLink.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight)stopPreview()}},{passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview();player?.pause()}})
 document.addEventListener('click',e=>{
  if(!e.target.closest('#filters,#filter'))closeFilter()
  const el=e.target.closest('button[data-action]')
  if(!el)return
  const action=el.dataset.action
  switch(action){
   case 'random':return randomShot()
   case 'pick':return go('shot/'+el.dataset.id)
   case 'library':location.hash='library';return
   case 'reset':return reset()
   case 'fav':return toggleFav(el.dataset.id)
   case 'new':case 'about':case 'backup':return go(action)
   case 'edit':return go('edit/'+active.a)
   case 'compare':return openPair(active?.a)
   case 'close':return closeDialog()
   default:player?.action(action)
  }
 })
 modal.oncancel=e=>{e.preventDefault();closeDialog()}
 let down=false
 modal.onpointerdown=e=>{down=e.target===modal}
 modal.addEventListener('click',e=>{if(down&&e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()}down=false})
 document.addEventListener('keydown',e=>{
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&!filterBox.hidden){closeFilter();$('#filter').focus();return}
  if(e.target.matches('input,textarea,select'))return
  if(!modal.open&&e.key==='/'){e.preventDefault();search.focus();search.scrollIntoView({block:'center'})}
  if(player&&[' ','ArrowLeft','ArrowRight'].includes(e.key)){
   if(e.key===' '&&e.target.matches('button:focus-visible:not([data-action="close"],[data-action="play"])'))return
   e.preventDefault();player.action(e.key===' '?'play':e.key==='ArrowLeft'?'backframe':'frame')
  }
 })
 window.addEventListener('hashchange',route)
 window.addEventListener('popstate',()=>{if(!location.hash.includes('|')||!modal.open)route()})
}
async function start(){
 initEvents()
 try{await loadCustom()}catch{toast('浏览器禁用了本地素材库，仍可浏览内置运镜')}
 ready=true;route()
}
start()
