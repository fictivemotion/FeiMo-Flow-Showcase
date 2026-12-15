export function checkedPolish(raw, answer) {
  const json = answer
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  const cleaned = JSON.parse(json)?.text?.trim()
  if (!cleaned || cleaned.length > raw.length * 1.65 + 14 || cleaned.length < raw.length * 0.3)
    throw Error('润色结果不完整')
  const digits = (text) => (text.normalize('NFKC').match(/\d+(?:\.\d+)?/g) || []).join('|')
  if (digits(raw) !== digits(cleaned)) throw Error('润色时数字有变化')
  return cleaned
}
