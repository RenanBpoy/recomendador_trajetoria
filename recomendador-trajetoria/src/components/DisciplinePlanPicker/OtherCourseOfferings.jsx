import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { listInstitutionalPlanOfferings, listOtherPlanCourses } from '../../services/academic'
import { filterSantaMariaPlanCourses } from '../../utils/planCourses.mjs'
import DisciplinePlanPicker from './DisciplinePlanPicker'
import PlanCourseSelect from './PlanCourseSelect'

function courseLoadError(error, fallback) {
  if (error.status === 429) {
    return 'A UFSM limitou temporariamente as consultas. Tente novamente mais tarde.'
  }
  return error.message || fallback
}

function CourseOfferings({ course, slot, planItems, selectedOfferingId, onSelect, onRetry }) {
  const [result, setResult] = useState({ offerings: [], loading: true, error: '' })
  const { dia_semana, hora_inicio, hora_fim } = slot

  useEffect(() => {
    let active = true
    listInstitutionalPlanOfferings({ dia_semana, hora_inicio, hora_fim }, course.codigo)
      .then(({ itens }) => {
        if (active) setResult({ offerings: itens, loading: false, error: '' })
      })
      .catch((error) => {
        if (active) setResult({ offerings: [], loading: false,
          error: courseLoadError(error, 'Não foi possível buscar as ofertas desse curso.') })
      })
    return () => { active = false }
  }, [course.codigo, dia_semana, hora_inicio, hora_fim])

  return (
    <div className="discipline-plan-picker__selected-course" aria-busy={result.loading}>
      <div className="discipline-plan-picker__selected-course-heading">
        <strong>{course.nome}</strong>
        {!result.loading && !result.error && <small>{result.offerings.length} {result.offerings.length === 1 ? 'turma' : 'turmas'} neste horário</small>}
      </div>
      <DisciplinePlanPicker compact showHeading={false}
        disciplines={result.offerings} selectedOfferingId={selectedOfferingId}
        loading={result.loading} error={result.error} planItems={planItems}
        editingItem={slot} onSelect={onSelect} />
      {result.error && <button className="discipline-plan-picker__retry" type="button" onClick={onRetry}>Tentar novamente</button>}
    </div>
  )
}

export default function OtherCourseOfferings({ slot, planItems, selectedOfferingId, onSelect }) {
  const [catalog, setCatalog] = useState({ courses: null, error: '' })
  const [courseCode, setCourseCode] = useState('')
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [offeringsAttempt, setOfferingsAttempt] = useState(0)

  useEffect(() => {
    let active = true
    listOtherPlanCourses()
      .then(({ itens }) => {
        if (active) setCatalog({ courses: filterSantaMariaPlanCourses(itens), error: '' })
      })
      .catch((error) => {
        if (active) setCatalog({ courses: [], error: courseLoadError(error, 'Não foi possível listar outros cursos.') })
      })
    return () => { active = false }
  }, [catalogAttempt])

  const course = catalog.courses?.find((item) => item.codigo === courseCode)
  return (
    <section className="discipline-plan-picker__other-courses" aria-label="Ofertas de outros cursos">
      <strong>Outros cursos</strong>
      <p>Selecione um curso para ver as disciplinas no horário escolhido.</p>
      <PlanCourseSelect courses={catalog.courses} value={course?.codigo || ''} onChange={setCourseCode} />
      {catalog.error && <>
        <p role="alert">{catalog.error}</p>
        <button className="discipline-plan-picker__retry" type="button" onClick={() => {
          setCatalog({ courses: null, error: '' })
          setCatalogAttempt((attempt) => attempt + 1)
        }}>Tentar novamente</button>
      </>}
      {!catalog.error && catalog.courses === null && <p className="discipline-plan-picker__scan-status" role="status">
        <LoaderCircle size={15} aria-hidden="true" />Carregando lista de cursos…
      </p>}
      {!catalog.error && catalog.courses?.length === 0 && <p>Nenhum outro curso de Santa Maria identificado na lista.</p>}
      {course && <CourseOfferings
        key={`${course.codigo}:${slot.dia_semana}:${slot.hora_inicio}:${slot.hora_fim}:${offeringsAttempt}`}
        {...{ course, slot, planItems, selectedOfferingId, onSelect }}
        onRetry={() => setOfferingsAttempt((attempt) => attempt + 1)} />}
    </section>
  )
}
