export function extractLegacyDocText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const utf16: string[] = []
  let run = ''
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i] | (bytes[i + 1] << 8)
    if (code === 0x0d || code === 0x0a) {
      if (run.trim().length >= 3) utf16.push(run)
      run = ''
      utf16.push('\n')
    } else if (code >= 32 && code < 0xfffe && code !== 0xfffd) {
      run += String.fromCharCode(code)
    } else {
      if (run.trim().length >= 4) utf16.push(run)
      run = ''
    }
  }
  if (run.trim().length >= 4) utf16.push(run)

  const ascii: string[] = []
  let aRun = ''
  for (const b of bytes) {
    if (b === 10 || b === 13) {
      if (aRun.trim().length >= 4) ascii.push(aRun)
      aRun = ''
      ascii.push('\n')
    } else if (b >= 32 && b < 127) aRun += String.fromCharCode(b)
    else {
      if (aRun.trim().length >= 5) ascii.push(aRun)
      aRun = ''
    }
  }
  if (aRun.trim().length >= 5) ascii.push(aRun)

  const u = utf16.join('').replace(/\n{3,}/g, '\n\n').trim()
  const a = ascii.join('').replace(/\n{3,}/g, '\n\n').trim()
  const pick = u.length > a.length * 0.6 ? u : a
  return pick.replace(/[^\S\n]{2,}/g, ' ').trim()
}
