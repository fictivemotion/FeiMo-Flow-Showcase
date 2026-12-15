// Deliberately simple control: fixed evidence, varying only its position or the wording of the query.
// Run with node scripts/eval-flow.mjs. No network, private data or model is needed.
import assert from 'node:assert/strict'
import { passages } from '../core/relevance.mjs'
import { checkedPolish } from '../core/dictation.mjs'
const budget = 45_000
const queries = ['步行桥的坡度和坐标是多少', '这座人行天桥倾斜几度']
const hits = [[], [], []]
const cases = Array.from({length: 30}, (_, k) => 15 + 30 * k)
const filler = ' 例行注释。'.repeat(278)
for (const target of cases) {
  const collectors = queries.map(q => passages(q,budget))
  let prefix = ''
  for (let i=1; i<=900; ++i) {
    const text = (i === target ? '步行桥坡度与 NT-17 坐标的关系' : '林下的长椅与照明') + filler
    const label = '第'+i+'页'
    if (prefix.length < budget) prefix += label + '\n' + text + '\n'
    collectors.forEach(c => c.add(text,label))
  }
  const outputs = [prefix.slice(0,budget), ...collectors.map(c => c.finish().text)]
  outputs.forEach((context,i) => {
    assert.ok(context.length<=budget)
    if(context.includes('第'+target+'页\n') && context.includes('NT-17')) hits[i].push(target)
  })
}
const raw = '今天午饭花了28.5元'
assert.throws(()=>checkedPolish(raw,JSON.stringify({text:'今天午饭花了285元。'})),/数字有变化/)
assert.equal(checkedPolish(raw,JSON.stringify({text:raw+'。'})),raw+'。')
console.log(JSON.stringify({budget, pages:900, cases, variants:['开头截取', ...queries].map((query,i)=>({query,hits:hits[i].length,positions:hits[i]})),numericChangeBlocked:true},null,2))

