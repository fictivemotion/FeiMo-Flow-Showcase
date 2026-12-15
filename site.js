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
 $('figcaption').textContent=narrow.matches?btn.querySelector('span span').textContent:'0'+(k+1)+' / 04　'+['选择原文','首段就绪','跨页播放','逐句定位'][k]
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
all('[data-v]').forEach((btn,j)=>btn.onclick=()=>choose(j))
choose(1)

