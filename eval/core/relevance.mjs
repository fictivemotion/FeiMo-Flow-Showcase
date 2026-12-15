// Deterministic, local lexical ranking. No embeddings, telemetry or persistent
// full-text index. Keep source offsets intact for exact-match editing.
const skip = new Set(
  '什么 怎么 如何 关于 那个 这些 其中 这个 这份 一下 分析 需要 请问 帮我 是否 回答 记录 多少 有关 哪些 内容 总结 参考 附件 文档 信息 根据 查询 使用 说明 讨论 时候 当前 搜索 生成 我们 提取 概括 核心 今天 笔记 检索 介绍 相关 查找 可以 里的 里面 进行 详细 以下 找到 整理 一份 the of an or this for to in is with and by as it at on from you me are please what how which where find show summarize'.split(
    ' ',
  ),
)
const normal = (s) =>
  String(s || '')
    .normalize('NFKC')
    .toLowerCase()
function words(question) {
  const tokens = new Map()
  const add = (term, weight) => {
    if (term && !skip.has(term) && term.length <= 96 && tokens.size < 80)
      tokens.set(term, Math.max(tokens.get(term) || 0, weight))
  }
  const q = normal(question).slice(0, 2000)
  for (const m of q.matchAll(/[“"《「‘](.{1,85}?)[”"》」’]/gu)) add(m[1].trim(), 10)
  for (const m of q.matchAll(/(?:第\s*)?(\d{1,6})\s*(页|章|行|列|节)/gu)) add('第' + m[1] + m[2], 9)
  for (const match of q.matchAll(
    /[\p{Script=Han}]+|[\p{Script=Latin}\p{Number}]+(?:[._:/-][\p{Script=Latin}\p{Number}]+)*/gu,
  )) {
    const w = match[0]
    if (!/\p{Script=Han}/u.test(w)) {
      if (w.length > 1 || /\d/.test(w)) add(w, /\d/.test(w) ? 5 : 3)
      continue
    }
    const run = [...w]
    for (let i = 1; i < run.length && tokens.size < 80; i++) add(run[i - 1] + run[i], 1)
    if (run.length >= 3 && run.length <= 10) add(w, 3)
  }
  return Array.from(tokens)
}
export function scorer(query) {
  const terms = words(query)
  const score = (s) => {
    if (!terms.length) return 0
    const str = normal(s)
    let value = 0,
      hits = 0
    for (const [term, weight] of terms) {
      let pos = str.indexOf(term)
      if (pos === -1) continue
      if (/^[a-z]*\d+$/i.test(term)) {
        while (pos >= 0 && (/[a-z\d]/i.test(str[pos - 1] || '') || /\d/.test(str[pos + term.length] || '')))
          pos = str.indexOf(term, pos + 1)
        if (pos === -1) continue
      }
      value += weight * (str.indexOf(term, pos + term.length) >= 0 ? 1.15 : 1)
      hits++
    }
    return value * (1 + Math.min(hits, 8) / 12)
  }
  score.active = terms.length > 0
  return score
}
const omission = '\n〔中间部分省略〕\n'
function chunks(text, size, visit) {
  for (let start = 0; start < text.length;) {
    let end = Math.min(start + size, text.length)
    if (end < text.length) {
      const stop = text.lastIndexOf('\n', end - 1)
      if (stop > start + size * 0.7) end = stop + 1
      if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--
    }
    if (end <= start) end = start + 2
    visit(text.slice(start, end), start, end)
    start = end
  }
}
function keepBest(arr, x, n) {
  if (arr.length === n && arr.at(-1).score >= x.score) return
  let i = arr.length
  while (i && arr[i - 1].score < x.score) i--
  arr.splice(i, 0, x)
  if (arr.length > n) arr.pop()
}
// A streaming collector keeps the top-scoring passages plus an evenly
// distributed sample of the entire source. A 1000-page PDF never has to be
// copied into one giant prompt or held in a second complete JS string.
export function passages(query, limit = 45000) {
  const score = typeof query === 'function' ? query : scorer(query)
  const size = Math.min(1200, Math.max(60, Math.floor(limit / 5) - 45))
  const n = Math.max(1, Math.floor(limit / (size + 36)))
  let index = 0,
    chars = 0,
    step = 1,
    first,
    last,
    sample = []
  const best = [],
    complete = []
  function add(value, location = '') {
    const text = String(value || '')
    if (!text) return
    const head = location ? String(location).slice(0, 86) + '\n' : ''
    chars += text.length + head.length + (chars > 0 ? 1 : 0)
    if (chars <= limit) complete.push(head + text)
    else complete.length = 0
    chunks(text, size, (s, start, end) => {
      const p = {
        index: index++,
        label: head,
        start,
        end,
        text: s,
        score: score(head + text.slice(Math.max(start - 48, 0), end + 48)),
      }
      first ??= p
      last = p
      if (p.score > 0) keepBest(best, p, n)
      if (p.index % step === 0) sample.push(p)
      if (sample.length > n * 4) {
        step *= 2
        sample = sample.filter((x) => x.index % step === 0)
      }
    })
  }
  function finish() {
    if (chars <= limit)
      return {
        text: complete.join('\n'),
        truncated: false,
        locations: [...new Set(complete.map((t) => t.split('\n')[0]).filter((t) => /^第\d+[页章]/.test(t)))],
      }
    const picked = new Map()
    let used = 0
    function take(p) {
      if (!p || picked.has(p.index)) return
      const cost = p.label.length + p.text.length + omission.length
      if (used + cost > limit) return
      used += cost
      picked.set(p.index, p)
    }
    take(best[0])
    take(first)
    take(last)
    best.slice(0, Math.floor(n * 0.75)).forEach(take)
    const slots = Math.max(1, n - picked.size)
    for (let i = 0; i < slots; i++) take(sample[Math.floor((sample.length * (i + 0.5)) / slots)])
    best.forEach(take)
    sample.forEach(take)
    const ordered = [...picked.values()].sort((a, b) => a.index - b.index)
    let result = '',
      prev
    const labels = new Set()
    for (const p of ordered) {
      const adjacent = prev && p.index === prev.index + 1
      if (prev && !adjacent) result += omission
      if (p.label && (!adjacent || prev.label !== p.label)) {
        if (adjacent) result += '\n'
        result += p.label
        labels.add(p.label.trim())
      }
      result += p.text
      prev = p
    }
    return { text: result.slice(0, limit), truncated: true, locations: [...labels] }
  }
  return { add, finish }
}
