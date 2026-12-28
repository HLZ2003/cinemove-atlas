'use strict'
// Only locally added records live in IndexedDB. The bundled catalog stays read-only.
let dbHandle
async function database(){
 if(dbHandle)return dbHandle
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('CineMove.local.1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('clips',{keyPath:'id'})
  req.onsuccess=()=>{dbHandle=req.result;resolve(dbHandle)}
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(Error('请先关闭其他打开图鉴的窗口。'))
 })
}
async function transact(mode,apply){
 const db=await database()
 return new Promise((resolve,reject)=>{
  let tx=db.transaction('clips',mode)
  let req=apply(tx.objectStore('clips'))
  tx.oncomplete=()=>resolve(req?.result)
  tx.onabort=tx.onerror=()=>reject(tx.error||Error('存储未完成'))
 })
}
async function loadCustom(){
 const records=await transact('readonly',s=>s.getAll())
 for(let i of custom){URL.revokeObjectURL(i.video);URL.revokeObjectURL(i.poster)}
 custom=records.sort((a,b)=>a.created-b.created).map(i=>({...i,mine:true,video:URL.createObjectURL(i.file),poster:URL.createObjectURL(i.thumb)}))
}
function inspectVideo(file){
 return new Promise((resolve,reject)=>{
  const v=document.createElement('video')
  v.muted=true;v.playsInline=true;v.preload='auto'
  let url=URL.createObjectURL(file)
  const timer=setTimeout(()=>done(),24000)
  function done(value){
    clearTimeout(timer);v.onerror=v.onloadedmetadata=v.onseeked=null
    URL.revokeObjectURL(url);v.removeAttribute('src');v.load()
    if(value)resolve(value);else reject(Error('未能读取视频，请选择浏览器能播放的 MP4 或 WebM 文件。'))
  }
  v.onloadedmetadata=()=>{
   if(!(Number.isFinite(v.duration)&&v.duration>0&&v.videoWidth>0))return done()
   v.currentTime=v.duration*.35
  }
  v.onseeked=()=>{
   const seconds=v.duration
   const c=document.createElement('canvas');c.width=800;c.height=450
   let r=Math.max(800/v.videoWidth,450/v.videoHeight),w=v.videoWidth*r,h=v.videoHeight*r
   c.getContext('2d').drawImage(v,(800-w)/2,(450-h)/2,w,h)
   c.toBlob(thumb=>done(thumb&&{thumb,seconds}),'image/jpeg',.9)
  }
  v.onerror=()=>done()
  v.src=url
 })
}
function safeFields(obj){
 const result={}
 for(let k of ['title','en','category','instruction','detail','tags','scene','kind','film','source']){
  result[k]=typeof obj[k]==='string'?obj[k].trim():''
 }
 if(!result.title||!result.category)throw Error('请填写运镜名称与分类。')
 result.scene=result.scene||'自定义场景'
 if(result.source&&!/^https:\/\/[^\s/]+/i.test(result.source))throw Error('参考资料请使用 https 链接。')
 return result
}
function showForm(i){
 const textField=(key,label,placeholder,limit,more='')=>`<label>${label}<input name="${key}" placeholder="${placeholder}" value="${esc(i?.[key])}" maxlength="${limit}" ${more}></label>`
 const area=(key,label,hint)=>`<label>${label}<textarea name="${key}" rows="2" placeholder="${hint}" maxlength="1500">${esc(i?.[key])}</textarea></label>`
 display('small editor',heading(i?'编辑运镜':'添加运镜')+`
 <form id="editor" class="pad">
 <p class="note">视频只保存在当前浏览器。你可以在「数据备份」中导出或恢复。</p>
 <label class="pick">${icon('upload',24)}<span>${i?'保留现有视频，或点此替换':'选择演示视频'}</span>
 <small>MP4 / WebM · 自动截取封面</small><input type="file" name="file" aria-label="选择演示视频" accept="video/mp4,video/webm,.mp4,.webm"></label>
 <div class="fields">
 ${textField('title','运镜名称 *','例如，贴墙侧移',58,'required')}
 ${textField('en','英文名称','可选',92)}
 ${textField('category','分类 *','选择或输入新分类',20,'list="cats" required')}
 <datalist id="cats">${categories().map(c=>'<option value="'+esc(c)+'"></option>').join('')}</datalist>
 ${textField('scene','场景','例如，雨夜小巷',36)}
 </div>
 ${area('instruction','镜头怎么动','描述机位、朝向和速度')}
 ${area('detail','画面效果','描述画面变化和适用场景')}
 ${textField('tags','关键词','可选，用空格分隔',200)}
 <details class="film-edit" ${(i?.kind||(!i&&state.classics))?'open':''}>
 <summary>收录到「影视经典」<span>可选</span></summary>
 <label>专题分类<select name="kind">${options([['','不加入专题'],...classicTypes().map(k=>[k,k])],i?.kind||'')}</select></label>
 ${textField('film','相关影片或导演','例如，《迷魂记》 · 希区柯克',100)}
 ${textField('source','参考资料','https://…',500,'type="url"')}
 </details>
 <div class="form-error" role="alert" hidden></div>
 <div class="line"><button type="button" data-action="backup" class="small-link">数据备份</button><button class="primary" type="submit">保存运镜</button></div>
 </form>`)
 const form=$('#editor'),msg=$('.form-error',form),save=$('[type=submit]',form)
 const file=form.elements.file
 file.onchange=()=>{$('.pick span',form).textContent=file.files[0]?.name||'选择演示视频';msg.hidden=true}
 form.onsubmit=async e=>{
  e.preventDefault();msg.hidden=true;save.disabled=true;save.textContent='保存中…'
  try{
   const fields=safeFields(Object.fromEntries(new FormData(form)))
   const chosen=file.files[0]
   if(!i&&!chosen)throw Error('请选择一个视频文件。')
   const {thumb,seconds}=chosen?await inspectVideo(chosen):i
   if(!form.isConnected)return
   const id=i?.id||'c'+crypto.randomUUID()
   const record={...fields,id,thumb,seconds,file:chosen||i.file,created:i?.created||Date.now()}
   await transact('readwrite',s=>s.put(record))
   await loadCustom();render()
   if(form.isConnected){go('shot/'+id);toast('已保存到本地运镜库')}
  }catch(err){msg.textContent=err.name==='QuotaExceededError'?'浏览器空间不足，请换用较小的视频。':(err.message||'未保存，请检查浏览器的本地存储设置。');msg.hidden=false}
  finally{save.disabled=false;save.textContent='保存运镜'}
 }
}
function removeClip(i){
 if(!i.mine)return
 player?.pause()
 const manage=$('.manage')
 manage.innerHTML='<span>删除此条本地运镜？</span><div><button id="keep">取消</button><button class="danger" id="yes-remove">确定删除</button></div>'
 $('#keep').onclick=()=>showShot(i)
 $('#yes-remove').onclick=async()=>{
  try{
   await transact('readwrite',s=>s.delete(i.id));favorites.delete(i.id);saveLocal('saved',[...favorites])
   await loadCustom();render();closeDialog()
  }catch{toast('删除失败，请检查浏览器的存储设置。')}
 }
}
// A single portable file. UTF-8 manifest followed by the original media bytes.
async function exportData(){
 const items=await transact('readonly',s=>s.getAll())
 const clips=items.map(({file,thumb,...i})=>({...i,size:file.size,mime:file.type}))
 const text=new TextEncoder().encode(JSON.stringify({version:1,clips,saved:[...favorites]}))
 const blob=new Blob(['CMV1',String(text.length).padStart(12,'0'),text,...items.map(i=>i.file)],{type:'application/octet-stream'})
 const link=document.createElement('a');link.href=URL.createObjectURL(blob)
 link.download='CineMove-'+new Date().toISOString().slice(0,10)+'.cinemove'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function restoreData(file){
 const header=await file.slice(0,16).text()
 const start=Number(header.slice(4))+16
 if(!/^CMV1\d{12}$/.test(header)||start>file.size||start>64*1024*1024)throw Error('文件格式不匹配或已损坏。')
 const {version,clips,saved}=JSON.parse(await file.slice(16,start).text())
 if(version!==1||!Array.isArray(clips)||!Array.isArray(saved))throw Error('无法识别备份版本。')
 const ids=new Set(all().map(i=>i.id)),add=[]
 let at=start
 for(const i of clips){
  if(!/^c[0-9a-f-]{36}$/i.test(i.id)||!Number.isSafeInteger(i.size)||i.size<=0||at+i.size>file.size)throw Error('视频数据不完整。')
  const clip=file.slice(at,at+i.size,i.mime==='video/webm'?'video/webm':'video/mp4')
  at+=i.size
  if(ids.has(i.id))continue
  const record={...safeFields(i),id:i.id,file:clip,created:Number(i.created)||Date.now(),...await inspectVideo(clip)}
  ids.add(record.id);add.push(record)
 }
 if(at!==file.size)throw Error('视频数据与备份清单不一致。')
 await transact('readwrite',s=>{for(let item of add)s.add(item)})
 saved.filter(id=>ids.has(id)).forEach(id=>favorites.add(id))
 saveLocal('saved',[...favorites]);await loadCustom();render()
 return add.length
}
function backupPanel(){
 display('small',heading('数据备份')+`<div class="pad prose">
 <h3>导出本地资料</h3><p>备份包含 ${custom.length} 条自添视频及其说明、${favorites.size} 个收藏记录。内置演示随网站提供。</p>
 <button class="primary" id="export">${icon('download',18)}导出备份</button>
 <h3>从备份恢复</h3><p>选择 .cinemove 文件，将新增的条目和收藏合并到当前设备。同一编号的运镜保留本地版本。</p>
 <button class="secondary" id="import">${icon('upload',18)}选择备份文件</button>
 <input id="restore" type="file" accept=".cinemove" hidden><p role="status" id="status" hidden></p>
 </div>`)
 const file=$('#restore'),out=$('#status'),exp=$('#export'),imp=$('#import')
 $('#export').onclick=async()=>{try{await exportData()}catch{toast('无法导出，请检查本地存储权限。')}}
 $('#import').onclick=()=>file.click()
 file.onchange=async()=>{
  if(!file.files[0])return
  out.hidden=false;out.textContent='正在校验备份…';imp.disabled=exp.disabled=true
  try{const n=await restoreData(file.files[0]);if(out.isConnected){backupPanel();toast('已恢复收藏，新增 '+n+' 条运镜')}}
  catch(err){out.textContent='未能恢复，请检查备份是否完整和浏览器剩余空间。'}
  finally{imp.disabled=exp.disabled=false;file.value=''}
 }
}
