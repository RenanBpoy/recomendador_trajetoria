import { Check, Clock3, Pause, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { buildCurriculumProgress } from '../../utils/curriculum'
import { summarizeProgress } from '../../hooks/useAcademicProgress'
import './CurriculumPanel.css'

const statusVisuals = {
  approved: { tone: 'green', icon: Check },
  pending: { tone: 'blue', icon: Clock3 },
  failed: { tone: 'pink', icon: X },
  interrupted: { tone: 'yellow', icon: Pause },
}

const summaryItems = [
  { key: 'approved', label: 'Concluídas', tone: 'green', icon: Check },
  { key: 'pending', label: 'Pendentes', tone: 'blue', icon: Clock3 },
  { key: 'failed', label: 'Reprovadas', tone: 'pink', icon: X },
  { key: 'interrupted', label: 'Interrompidas', tone: 'yellow', icon: Pause },
]

function CurriculumPanel({ curriculum, components, history, manualMappings, loading, onSelectEquivalence }) {
  const [activeSemester, setActiveSemester] = useState(1)
  const [search, setSearch] = useState('')

  const progress = useMemo(
    () => buildCurriculumProgress(components, history, manualMappings),
    [components, history, manualMappings],
  )
  const semesters = useMemo(
    () => [...new Set(progress.map((item) => item.semestre_recomendado ?? null))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)),
    [progress],
  )
  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR')
  const selectedSemester = semesters.includes(activeSemester) ? activeSemester : semesters[0]
  const visibleComponents = progress.filter((component) => {
    if ((component.semestre_recomendado ?? null) !== selectedSemester) return false
    if (!normalizedSearch) return true
    const searchable = [
      component.disciplina_codigo,
      component.disciplina_nome,
      component.nome_no_ppc,
    ].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR')
    return searchable.includes(normalizedSearch)
  })
  const stats = summaryItems.map((item) => ({
    ...item,
    count: progress.filter((component) => component.estado_academico.key === item.key).length,
  }))

  const summary = summarizeProgress(progress, curriculum)

  if (loading) {
    return <div className="curriculum-panel curriculum-panel__state" role="status">Carregando matriz e histórico...</div>
  }

  if (progress.length === 0) {
    return <div className="curriculum-panel curriculum-panel__state">Nenhum componente encontrado para este PPC.</div>
  }

  return (
    <div className="curriculum-panel">
      <section className="grade-overview" aria-label="Panorama do curso">
        <div className="grade-progress-ring" style={{ '--grade-progress': `${summary.percentage}%` }}>
          <div className="grade-progress-ring__center">
            <strong>{summary.percentage}%</strong>
            <span>do curso</span>
          </div>
        </div>
      <div className="course-stats">
        {stats.map(({ key, count, label, tone, icon: Icon }) => (
          <article key={key} className={`course-stat course-stat--${tone}`}>
            <div className="course-stat__value"><Icon size={18} strokeWidth={2.5} aria-hidden="true" /><strong>{count}</strong></div>
            <span>{label}</span>
          </article>
        ))}
      </div>
      </section>
      <div className="semester-tabs" aria-label="Semestres">
        {semesters.map((semester) => (
          <button
            key={semester ?? 'complementares'}
            type="button"
            className={semester === selectedSemester ? 'is-active' : ''}
            aria-pressed={semester === selectedSemester}
            onClick={() => setActiveSemester(semester)}
          >
            {semester === null ? 'Outros' : `${semester}º`}
          </button>
        ))}
      </div>

      <label className="course-search">
        <Search size={14} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar disciplina neste semestre"
          aria-label="Buscar disciplina"
        />
      </label>

      <section className="course-list">
        <header>
          <strong>▤ &nbsp;{selectedSemester === null ? 'Componentes sem semestre definido' : `${selectedSemester}º semestre`}</strong>
          <span>{visibleComponents.length} componentes</span>
        </header>
        <div className="course-list__items">
          {visibleComponents.map((component) => {
            const visual = statusVisuals[component.estado_academico.key]
            const Icon = visual.icon
            const latest = component.tentativa_mais_recente
            const imported = latest?.fonte === 'HISTORICO_IMPORTADO'
            const manual = latest?.fonte === 'EQUIVALENCIA_MANUAL'
            const componentName = component.eh_dcg && component.equivalencia_manual
              ? component.equivalencia_manual.nome_original
              : component.nome_exibicao || component.disciplina_nome || component.nome_no_ppc
            const details = [
              manual ? latest.disciplina_codigo_origem : component.disciplina_codigo,
              `${component.carga_horaria} h`,
              latest?.ano ? `última tentativa ${latest.ano}${latest.semestre ? `/${latest.semestre}` : ''}` : null,
              imported && latest.disciplina_codigo_origem !== component.disciplina_codigo
                ? `código original ${latest.disciplina_codigo_origem}`
                : null,
            ].filter(Boolean).join(' • ')
            const clickable = Boolean(onSelectEquivalence) && (component.estado_academico.key === 'pending' || manual)

            return (
              <button
                key={component.chave_grade}
                type="button"
                className={`course-row${clickable ? ' course-row--clickable' : ''}`}
                disabled={!clickable}
                onClick={() => onSelectEquivalence(component)}
                aria-label={clickable ? `Escolher equivalência para ${componentName}` : undefined}
              >
                <span className={`course-row__icon course-row__icon--${visual.tone}`}><Icon size={18} strokeWidth={3} /></span>
                <span className="course-row__copy">
                  <strong>{componentName}</strong>
                  <small>{details}</small>
                  {imported && <em>Histórico enviado pelo estudante</em>}
                  {manual && <em>Equivalência escolhida pelo estudante</em>}
                  {latest?.equivalencia_oficial && <em>Equivalência UFSM · {latest.disciplina_codigo}</em>}
                </span>
                <span className={`course-row__status course-row__status--${visual.tone}`}>{component.estado_academico.label}</span>
                {clickable && <span className="course-row__arrow">›</span>}
              </button>
            )
          })}
          {visibleComponents.length === 0 && <p className="course-list__empty">Nenhuma disciplina encontrada.</p>}
        </div>
      </section>
    </div>
  )
}

export default CurriculumPanel
