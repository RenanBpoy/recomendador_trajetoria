// Exclusões revisadas no catálogo UFSM e aprovadas em 24/11/2026.
// Código exato evita remover cursos homônimos de Santa Maria.
const excludedCodes = new Set([
  "079.TCAFW",
  "080.TCAFW",
  "2001",
  "2002",
  "2003",
  "2004",
  "2005",
  "2006",
  "2007",
  "2008",
  "2009",
  "2010",
  "2011",
  "2012",
  "2013",
  "2014",
  "2015",
  "2016",
  "2017",
  "4001",
  "4002",
  "4003",
  "4004",
  "4005",
  "4006",
  "634"
])
const outsideSantaMaria = new Set(['PM', 'FW', 'CS', 'EAD', 'UAB', 'CESNORS', 'UDESSM'])

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
}

export function isSantaMariaPlanCourse(course) {
  const code = String(course?.codigo || '').trim().toUpperCase()
  const name = normalize(course?.nome)
  if (!name || excludedCodes.has(code) || code.includes('EAD')) return false
  if (name.split(/\s+/).some((part) => outsideSantaMaria.has(part))) return false
  return !/\b(?:DISTANCIA|SEMIPRESENCIAL|SEMI PRESENCIAL|PALMEIRA DAS MISSOES|FREDERICO WESTPHALEN|CACHOEIRA DO SUL|SILVEIRA MARTINS|CAMPUS CA)\b/.test(name)
}

export function filterSantaMariaPlanCourses(courses) {
  return (courses || []).filter(isSantaMariaPlanCourse)
}

export function searchPlanCourses(courses, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  return (courses || []).filter((course) => {
    const text = normalize(`${course.nome} ${course.codigo}`)
    return terms.every((term) => text.includes(term))
  })
}
