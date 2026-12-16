const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const viewer=$('#viewer'), movie=$('#player')
let opener
all('[data-film]').forEach(button=>button.onclick=()=>{
  opener=button
  const id=button.dataset.film, card=$('.reel [data-film="'+id+'"]')
  const version=id==='short'?'103':'102'
  const label=card.querySelector('strong').textContent
  $('#filmname').textContent=label
  movie.poster=card.querySelector('img').src
  movie.src='media/'+id+'.mp4?v='+version
  const track=document.createElement('track')
  Object.assign(track,{kind:'captions',label:'中文',srclang:'zh',src:'media/'+id+'.vtt?v='+version})
  movie.replaceChildren(track)
  $('#direct').href=movie.src
  $('#captions').href='media/'+id+'.srt?v='+version
  $('#captions').download='FeiMo Flow · '+label+'.srt'
  viewer.showModal()
  if(button.dataset.time) movie.currentTime=Number(button.dataset.time)
  movie.play().catch(()=>{})
})
$('#close').onclick=()=>viewer.close()
viewer.onclick=e=>{
  if(e.target!==viewer)return
  const r=viewer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close()
}
viewer.onclose=()=>{
  movie.pause()
  movie.removeAttribute('src')
  movie.replaceChildren()
  movie.load()
  opener?.focus({preventScroll:true})
}
function controls(key,change){
  const buttons=all('button[data-'+key+']')
  buttons.forEach((btn,i)=>btn.onclick=()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
    change(btn.dataset[key],i,btn)
    if(key==='step' && stack.matches && (btn.getBoundingClientRect().top<0 || $('.capture').getBoundingClientRect().bottom>innerHeight))btn.scrollIntoView({block:'start'})
  })
}
function picture(img,path,alt){
  img.src='media/'+path
  img.alt=alt
  if(!reduced.matches)img.animate([{opacity:.52},{opacity:1}],{duration:300,easing:'ease-out'})
}
const scenes=['记忆与参考期限','为早报选择相关记忆','本机订阅与下次执行时间','云端服务设置与任务说明']
const desc=['记忆列表中的研究方向与阅读偏好，分别有期限和长期保留','仅勾选与城市公共空间有关的记忆，未选读书偏好','已订阅的城市设计早报，每天八点执行','定时助手同步页，显示自定义云端服务选项，本次演示使用本机']
const stack=matchMedia('(max-width:850px)')
function placeExample(){
 const figure=$('.capture')
 if(stack.matches) $('.steps button[aria-pressed="true"]').after(figure)
 else $('.case').append(figure)
}
stack.addEventListener('change',placeExample)
placeExample()
controls('step',(name,i)=>{
  placeExample()
  picture($('#example'),name+'.jpg',desc[i])
  $('#example-label').textContent='0'+(i+1)+'　/　'+scenes[i]
})
function showFace(name,i){
  const asset=reduced.matches?(name==='listening'?'still':name):name==='listening'?name:name+'-motion'
  picture($('#face'),asset+'.webp',['戴着耳机倾听','举起放大镜查找','戴上耳机做记录','举起打勾清单'][i]+'的 FeiMo')
}
controls('face',showFace)
if(reduced.matches)showFace('listening',0)
reduced.addEventListener('change',()=>$('.character [aria-pressed=true]').click())
controls('sky',(name,i,btn)=>picture($('#environment'),name+'.jpg',btn.textContent+'下的油画登录页'))
controls('lens',(name,i,btn)=>picture($('#lens'),'lens'+name+'.webp',btn.textContent+'玻璃文字样式面板'))
function expandExperiment(){
  if(location.hash!=='#eval')return
  $('#eval').open=true
  requestAnimationFrame(()=>$('#eval').scrollIntoView())
}
window.addEventListener('hashchange',expandExperiment)
expandExperiment()

const names=['固定字数，只截取材料开头','“步行桥的坡度和坐标是多少”','“这座人行天桥倾斜几度”']
const responses=[[15],Array.from({length:30},(_,i)=>15+i*30),[225,465,705]]
function choose(k){
 const hits=responses[k]
 all('[data-v]').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===k)))
 $('#query').textContent=names[k]
 $('#hits').textContent=hits.length
 $('#blocks').replaceChildren()
 for(let j=0;j<30;j++){
  const el=document.createElement('i'),loc=15+j*30
  el.className=hits.includes(loc)?'hit':''
  el.title='第 '+loc+' 页 · '+(el.className?'命中':'遗漏')
  $('#blocks').append(el)
 }
 $('#blocks').setAttribute('aria-label',names[k]+'，30 个位置命中 '+hits.length+' 个')
}
all('[data-v]').forEach((btn,j)=>btn.onclick=()=>{stopRun();choose(j)})
choose(1)


const note=$('#notice'),defaults=note.textContent,submit=$('#runner button')
let worker=null
function stopRun(){
 worker?.terminate();worker=null
 submit.disabled=false;note.textContent=defaults
}
$('#runner').onsubmit=event=>{
 event.preventDefault()
 const q=$('#prompt').value.trim()
 stopRun()
 if(!q){note.textContent='输入一个要搜索的问题。';return}
 if(location.protocol==='file:'){note.textContent='自定义实验需要在在线作品页运行。也可在本地执行 eval/scripts/eval-flow.mjs。';return}
 submit.disabled=true
 note.textContent='正在本机生成材料并检索…'
 const failed=()=>{stopRun();note.textContent='当前浏览器无法运行实验。可用上方三个条件查看原始结果，或从 GitHub 下载脚本复现。'}
 try{
  const w=new Worker('./experiment.js',{type:'module'})
  worker=w
  w.onerror=failed
  w.onmessage=({data})=>{
    if(worker!==w)return
    const [count,found]=data
    if(count<30){note.textContent='正在本机检索第 '+count+' 个位置，共 30 个。';return}
    stopRun()
    names[3]='“'+q+'”';responses[3]=found;choose(3)
    note.textContent='已完成。30 个位置中保留了 '+found.length+' 个。均匀采样也可能命中线索，这里只统计原文保留情况。'
  }
  w.postMessage(q)
 }catch{failed()}
}

const pages=all('[data-screen]')
const rail=$('.screen-picker'), preview=$('.panorama')
let selected=0, swipe=null
function showPair(i){
  selected=(i+pages.length)%pages.length
  const b=pages[selected], key=b.dataset.screen, label=b.textContent
  pages.forEach(item=>item.setAttribute('aria-pressed',String(item===b)))
  const url='screens/'+key+'.jpg'
  picture($('#pair'),url,label+' · 桌面与手机完整界面')
  preview.href='media/'+url
  preview.setAttribute('aria-label','放大查看'+label+'双端全图')
  $('#pair-caption').textContent=b.dataset.caption
  $('#pair-count').textContent=String(selected+1).padStart(2,'0')+' / '+pages.length
  rail.scrollTo({left:b.offsetLeft+(b.clientWidth-rail.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
}
pages.forEach((b,i)=>b.onclick=()=>showPair(i))
$('#pair-prev').onclick=()=>showPair(selected-1)
$('#pair-next').onclick=()=>showPair(selected+1)
$('#screens').addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return
  e.preventDefault()
  showPair(selected+(e.key==='ArrowLeft'?-1:1))
  if(rail.contains(document.activeElement))pages[selected].focus({preventScroll:true})
})
preview.addEventListener('touchstart',e=>{
  swipe=e.touches.length===1?e.touches[0]:null
},{passive:true})
preview.addEventListener('touchend',e=>{
  if(!swipe)return
  const end=e.changedTouches[0],dx=end.clientX-swipe.clientX,dy=end.clientY-swipe.clientY
  swipe=null
  if(Math.abs(dx)>45 && Math.abs(dx)>1.6*Math.abs(dy)){
    if(e.cancelable)e.preventDefault()
    showPair(selected+(dx<0?1:-1))
  }
},{passive:false})
