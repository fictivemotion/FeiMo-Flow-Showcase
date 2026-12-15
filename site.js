const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const viewer=$('#viewer'), movie=$('#player')
for(let j=0;j<88;j++){
 const bar=document.createElement('i')
 bar.style.height=10+85*Math.abs(Math.sin(j*.26)*Math.cos(j*.51))+'%'
 bar.style.animationDelay=-.17*j+'s'
 $('.dial').append(bar)
}
let initiator
all('[data-film]').forEach(button=>button.onclick=()=>{
 initiator=button
 const id=button.dataset.film,short=id==='short'
 viewer.classList.toggle('portrait',short)
 $('#filmname').textContent=short?'30 秒速览':'产品演示与检索实验'
 movie.src='media/'+id+'.mp4'
 movie.poster='media/'+(short?'cover-sm':'cover')+'.jpg'
 $('#direct').href=movie.src
 viewer.showModal()
 movie.currentTime=Number(button.dataset.time||0)
 movie.play().catch(()=>{})
})
$('#close').onclick=()=>viewer.close()
viewer.onclick=ev=>{if(ev.target===viewer){const r=viewer.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY>r.bottom||ev.clientY<r.top)viewer.close()}}
viewer.onclose=()=>{movie.pause();movie.removeAttribute('src');movie.load();initiator?.focus({preventScroll:true})}
let current=0
const narrow=matchMedia('(max-width:640px)')
const steps=all('[data-shot]')
function shot(k){
 current=k
 steps.forEach((el,j)=>el.setAttribute('aria-pressed',String(k===j)))
 const btn=steps[k], label=btn.querySelector('u').textContent
 $('#screen').src='media/'+btn.dataset.shot+'.webp'
 $('#screen').alt=label
 $('.device figcaption').textContent=narrow.matches?btn.querySelector('span span').textContent:'0'+(k+1)+' / 04　'+['选择原文','首段就绪','跨页播放','逐句定位'][k]
}
steps.forEach((btn,k)=>btn.onclick=()=>shot(k))
narrow.addEventListener('change',()=>shot(current))
shot(0)
const edit=$('#rewrite'),output=$('#output'),raw='今天午饭花了 28.5 元'
function check(){
 try{
  const result=checkedPolish(raw,JSON.stringify({text:edit.value}))
  output.className='good'
  output.textContent='通过数字和长度检查，下一步核对记录。实际含义仍需由人确认。'
 }catch(e){
  output.className='bad'
  output.textContent=e instanceof SyntaxError?'无法读取，请重试。':e.message+'，停止自动提交。保留原话「'+raw+'」。'
 }
}
$('#verify').onclick=check
edit.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing)check()}
edit.oninput=()=>{output.className='';output.textContent='修改已就绪，可模拟提交。'}
$('#swap').onclick=()=>{
 const restore=edit.value!==raw+'。'
 edit.value=restore?raw+'。':'今天午饭花了 285 元。'
 $('#swap').textContent=restore?'再试 285 元':'改回 28.5 元'
 check()
}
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
    note.textContent='已完成。30 个位置中保留了 '+found.length+' 个。命中可能来自均匀采样，不意味着系统理解了问题。'
  }
  w.postMessage(q)
 }catch{failed()}
}

const skies = all('button[data-sky]')
function updateSky(button) {
 const time=button.dataset.sky
 skies.forEach(item=>item.setAttribute('aria-pressed',String(item===button)))
 const scene=$('#environment')
 scene.src='media/'+time+'.jpg'
 scene.alt='FeiMo Flow '+(time==='day'?'日光':'星夜')+'下的油画登录页'
}
skies.forEach(button=>button.addEventListener('click',()=>updateSky(button)))
function openDemo(){
 const target=document.getElementById(location.hash.slice(1))
 const details=target?.closest('details.demo')
 if(!details)return
 details.open=true
 requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
}
window.addEventListener('hashchange',openDemo)
all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
 if(location.hash===a.hash)openDemo()
}))
openDemo()
