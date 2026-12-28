'use strict'
const $ = (s,el=document)=>el.querySelector(s)
const $$ = (s,el=document)=>Array.from(el.querySelectorAll(s))
const esc = val=>String(val??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons = {
 external:'M13 3h8v8M21 3 10 14M9 5H4v15h15v-6',
 plus:'M12 5v14M5 12h14',
 search:'M18.1 10.55a7.55 7.55 0 1 1-15.1 0 7.55 7.55 0 0 1 15.1 0ZM16 16l5 5',
 shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2.2 0 3.4-1.75 4.5-3.35M14.5 9.3C15.7 7.3 16.7 6 18 6h3m-3-3 3 3-3 3',
 sliders:'M3 7h3m4 0h11M3 17h10m4 0h4M10 7a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM17.5 17a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M8.5 5h12M8.5 12h12M8.5 19h12M3 5h.6M3 12h.6M3 19h.6',
 heart:'M20.78 5.8a5.54 5.54 0 0 0-7.84 0L12 6.74l-.94-.94a5.54 5.54 0 0 0-7.84 7.84L12 22l8.78-8.36a5.54 5.54 0 0 0 0-7.84Z',
 bookmark:'M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4.2L6 21Z',
 play:'M6 4.2Q6 2 8 3.2l13 7.65q2 1.15 0 2.3L8 20.8Q6 22 6 19.8Z',
 pause:'M5 4h5v16H5zM14 4h5v16h-5z',
 close:'m6 6 12 12M6 18 18 6',
 up:'M12 20V4M5 11l7-7 7 7',
 next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
 compare:'M3 4h7v16H3zM14 4h7v16h-7z',
 copy:'M9 9h11v12H9zM15 6V3H4v12h2',
 full:'M3 9V4h5M3 15v5h5m8 0h5v-5M16 4h5v5',
 replay:'M3 11a9 9 0 1 1 2.2 7M3 4v7h7',
 minus:'M5 12h14',
 backframe:'M6 5v14M19 5 9 12l10 7z',frame:'M18 5v14M5 5l10 7-10 7z',
 upload:'M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M12 16V3M6 9l6-6 6 6',
 download:'M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M12 3v13m6-6-6 6-6-6',
 edit:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',check:'m4 12 5 5L20 6',swap:'M3 7h17l-4-4m5 14H4l4 4'
}
function icon(name,size=20,fill=false){
 const solid=fill||['play','pause'].includes(name)
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(solid?1:1.85)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
}
const btn=(name,label,action,more='')=>'<button class="icon-btn" data-action="'+action+'" title="'+esc(label)+'" aria-label="'+esc(label)+'" '+more+'>'+icon(name)+'</button>'
const options=(arr,active)=>arr.map(([k,v])=>'<option value="'+esc(k)+'" '+(k===active?'selected':'')+'>'+esc(v)+'</option>').join('')
const timecode=t=>String(Math.floor((t||0)/60)).padStart(2,'0')+':'+String(Math.floor((t||0)%60)).padStart(2,'0')
const clock=t=>timecode(Math.round(t))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const modal=$('#modal')
let toastTimer, cleanup=()=>{},returnFocus=null
function toast(message){
 const item=$('#toast')
 if(modal.open)modal.append(item)
 else document.body.append(item)
 item.textContent=message;item.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>item.hidden=true,2600)
}
function clearDialog(){
 cleanup();cleanup=()=>{}
 document.body.append($('#toast'));$('#toast').hidden=true
 modal.replaceChildren()
}
function display(type,html){
 if(!modal.open)returnFocus=document.activeElement
 clearDialog();modal.className=type;modal.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 document.body.classList.add('focused')
 modal.querySelector('[data-action="close"]')?.focus({preventScroll:true})
}
function dismiss(){
 clearDialog();modal.close();document.body.classList.remove('focused')
 if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
 returnFocus=null
}
function heading(s){return '<div class="dialog-head line"><h2 id="dialog-title">'+s+'</h2>'+btn('close','关闭','close')+'</div>'}
function local(key,def){
 try{return JSON.parse(localStorage.getItem('cm1.'+key)??'null')??def}catch{return def}
}
function saveLocal(key,value){
 try{localStorage.setItem('cm1.'+key,JSON.stringify(value));return true}catch{toast('浏览器无法保存设置，本次更改仅当前页面可用');return false}
}
async function copyText(value){
 try{await navigator.clipboard.writeText(value);toast('运镜说明已复制')}
 catch{
  const text=document.createElement('textarea');text.value=value;modal.append(text);text.select()
  if(document.execCommand('copy')){text.remove();toast('运镜说明已复制')}else{toast('请手动复制选中的文字')}
 }
}
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
