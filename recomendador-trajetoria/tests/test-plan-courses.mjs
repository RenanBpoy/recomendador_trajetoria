import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformWithOxc } from 'vite'
import { filterSantaMariaPlanCourses, isSantaMariaPlanCourse, searchPlanCourses } from '../src/utils/planCourses.mjs'

test('course name filtering excludes other campuses and distance learning indicators', () => {
  const excluded = [
    'Agronomia\\CAMPUS\\PM', 'Administração\\PM', 'Agronomia/PM', 'Enfermagem - PM',
    'Sistemas de Informação\\FW', 'Sistemas de Informação (FW)', 'Engenharia Elétrica\\CS',
    'Pedagogia\\EAD', 'Matemática - EAD - Santa Maria', 'Licenciatura - UAB',
    'Agronomia - Palmeira das Missões', 'Agronomia - Frederico Westphalen',
    'Engenharia - Cachoeira do Sul', 'Gestão - Silveira Martins', 'Gestão - UDESSM',
    'Curso - CESNORS', 'Pedagogia a distância', 'Curso\\CAMPUS\\CA',
  ]
  for (const nome of excluded) assert.equal(isSantaMariaPlanCourse({ nome }), false, nome)
  assert.equal(isSantaMariaPlanCourse(null), false)
  assert.equal(isSantaMariaPlanCourse({ nome: '' }), false)
})

test('ordinary Santa Maria names are kept without substring false positives', () => {
  for (const nome of ['Curso de Engenharia de Computação', 'Sistemas de Informação - Santa Maria',
    'Agronomia\\CAMPUS\\SM', 'Medicina - Campus Camobi', 'Engenharia Aeroespacial',
    'Comunicação Social - Publicidade e Propaganda', 'Licenciatura em Matemática']) {
    assert.equal(isSantaMariaPlanCourse({ nome }), true, nome)
  }
  const courses = [{ codigo: '1', nome: 'Curso A' }, { codigo: '2', nome: 'Curso B\\FW' }]
  assert.deepEqual(filterSantaMariaPlanCourses(courses), [courses[0]])
  assert.deepEqual(filterSantaMariaPlanCourses(null), [])
})

const data = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const academic = data('export async function listInstitutionalPlanOfferings() { throw new Error("Unexpected request during render") }; export async function listOtherPlanCourses() { throw new Error("Unexpected request during render") }')
const filterModule = import.meta.resolve('../src/utils/planCourses.mjs')
const selectSource = fs.readFileSync(new URL('../src/components/DisciplinePlanPicker/PlanCourseSelect.jsx', import.meta.url), 'utf8')
  .replace(/^import ['"].*\.css['"]\s*$/gm, '')
const selectResult = await transformWithOxc(selectSource, 'PlanCourseSelect.jsx', { jsx: { runtime: 'automatic' } })
const selectCode = selectResult.code.replace(/(from\s*|import\s*)['"]([^'"]+)['"]/g,
  (_, prefix, name) => prefix + JSON.stringify(name === '../../utils/planCourses.mjs' ? filterModule : import.meta.resolve(name)))
const selectModule = data(selectCode)
const { default: PlanCourseSelect } = await import(selectModule)
const source = fs.readFileSync(new URL('../src/components/DisciplinePlanPicker/OtherCourseOfferings.jsx', import.meta.url), 'utf8')
const { code } = await transformWithOxc(source, 'OtherCourseOfferings.jsx', { jsx: { runtime: 'automatic' } })
const dependencies = { '../../services/academic': academic, '../../utils/planCourses.mjs': filterModule,
  './PlanCourseSelect': selectModule, './DisciplinePlanPicker': data('export default function Picker() {return null}') }
const linked = code.replace(/(from\s*|import\s*)['"]([^'"]+)['"]/g,
  (_, prefix, name) => prefix + JSON.stringify(dependencies[name] || import.meta.resolve(name)))
const { default: OtherCourseOfferings } = await import(data(linked))

test('custom course selector keeps selection and does not render a native popup', () => {
  const courses = filterSantaMariaPlanCourses([{ codigo: '307', nome: 'Ciência da Computação' },
    { codigo: '999', nome: 'Curso\\PM' }, { codigo: '314', nome: 'Sistemas de Informação' }])
  const html = renderToStaticMarkup(React.createElement(PlanCourseSelect, { courses, value: '314', onChange() {} }))
  assert.match(html, /aria-haspopup="listbox"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /Curso desejado/)
  assert.match(html, /Sistemas de Informação/)
  assert.doesNotMatch(html, /<select|<details/)

})

test('initial render does not request offerings for every course', () => {
  const html = renderToStaticMarkup(React.createElement(OtherCourseOfferings, {
    slot: { dia_semana: 1, hora_inicio: '08:30', hora_fim: '10:30' }, planItems: [], onSelect() {},
  }))
  assert.match(html, /Carregando cursos/)
  assert.doesNotMatch(html, /<details|discipline-plan-picker__selected-course/)
})

test('approved real catalog removes exactly the 310 approved records and keeps 150', () => {
  const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/plan-courses-2026-11-24.json', import.meta.url), 'utf8'))
  const removed = fixture.courses.filter((course) => !isSantaMariaPlanCourse(course)).map((course) => course.codigo).sort()
  assert.equal(fixture.courses.length, 460)
  assert.deepEqual(removed, [...fixture.excludedCodes].sort())
  assert.equal(filterSantaMariaPlanCourses(fixture.courses).length, 150)
  for (const codigo of ['303', '304', '308', '3000', '3001', '3003', '314', '307']) {
    assert.ok(filterSantaMariaPlanCourses(fixture.courses).some((course) => course.codigo === codigo), codigo)
  }
})

test('search is local and matches names without accents, multiple words and course codes', () => {
  const courses = [{ codigo: '307', nome: 'Ciência da Computação' }, { codigo: '314', nome: 'Sistemas de Informação' }]
  assert.deepEqual(searchPlanCourses(courses, 'ciencia computacao'), [courses[0]])
  assert.deepEqual(searchPlanCourses(courses, 'INFORMACAO'), [courses[1]])
  assert.deepEqual(searchPlanCourses(courses, '314'), [courses[1]])
  assert.deepEqual(searchPlanCourses(courses, '   '), courses)
  assert.deepEqual(searchPlanCourses(courses, 'nenhum'), [])
  assert.deepEqual(searchPlanCourses(null, ''), [])
})
