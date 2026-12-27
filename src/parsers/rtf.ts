export function rtfToText(rtf: string): string {
  let i = 0
  let out = ''
  const skipDest = new Set(['fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object', 'header', 'footer'])
  const stack: { skip: boolean }[] = [{ skip: false }]

  const peekSkip = () => stack[stack.length - 1]?.skip ?? false

  while (i < rtf.length) {
    const ch = rtf[i]
    if (ch === '{') {
      stack.push({ skip: peekSkip() })
      i++
      continue
    }
    if (ch === '}') {
      stack.pop()
      i++
      continue
    }
    if (ch === '\\') {
      const next = rtf[i + 1]
      if (next === '\\' || next === '{' || next === '}') {
        if (!peekSkip()) out += next
        i += 2
        continue
      }
      if (next === "'") {
        const hex = rtf.slice(i + 2, i + 4)
        if (!peekSkip() && /^[0-9a-fA-F]{2}$/.test(hex)) out += String.fromCharCode(parseInt(hex, 16))
        i += 4
        continue
      }
      const m = /^\\([a-zA-Z]+)(-?\d+)?[ ]?/.exec(rtf.slice(i))
      if (m) {
        const word = m[1]
        const arg = m[2] ? Number(m[2]) : undefined
        if (skipDest.has(word)) stack[stack.length - 1].skip = true
        if (!peekSkip()) {
          if (word === 'par' || word === 'line') out += '\n'
          else if (word === 'tab') out += '\t'
          else if (word === 'u' && arg !== undefined) {
            const code = arg < 0 ? arg + 65536 : arg
            out += String.fromCharCode(code)
            if (rtf[i + m[0].length] === '?') i++
          }
        }
        i += m[0].length
        continue
      }
      i++
      continue
    }
    if (!peekSkip() && ch !== '\r') out += ch
    i++
  }
  return out.replace(/\n{3,}/g, '\n\n').trim()
}
