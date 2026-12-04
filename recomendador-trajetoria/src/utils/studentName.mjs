const particles = new Set(['da', 'das', 'de', 'do', 'dos', 'e'])

export function formatStudentName(value) {
  const name = String(value ?? '').normalize('NFC').trim()
  if (!name) return ''
  return name.split(/\s+/u).map((part, index) => {
    const lower = part.toLocaleLowerCase('pt-BR')
    if (index > 0 && particles.has(lower)) return lower
    return lower.replace(/(^|[-'’])(\p{L})/gu, (_, separator, letter) => separator + letter.toLocaleUpperCase('pt-BR'))
  }).join(' ')
}

export function studentFirstName(value, fallback = 'Estudante') {
  return formatStudentName(value).split(' ')[0] || fallback
}
