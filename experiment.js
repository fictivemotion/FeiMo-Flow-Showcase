import { passages } from './eval/core/relevance.mjs'
self.onmessage = ({data}) => {
 const q = String(data).trim().slice(0,52)
 const filler = ' 例行注释。'.repeat(278)
 const results=[]
 for (let k=0;k<30;k++) {
  const target=15+30*k
  const collector=passages(q,45000)
  for(let i=1;i<=900;i++){
   collector.add((i===target?'步行桥坡度与 NT-17 坐标的关系':'林下的长椅与照明')+filler,'第'+i+'页')
  }
  const text=collector.finish().text
  if(text.includes('第'+target+'页\n') && text.includes('NT-17'))results.push(target)
  self.postMessage([k+1,results])
 }
}
