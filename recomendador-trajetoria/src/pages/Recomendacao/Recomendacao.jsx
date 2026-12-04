import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CalendarCheck2, Download, ListChecks, RefreshCw } from 'lucide-react'
import AppHeader from '../../components/AppHeader/AppHeader'
import BottomNav from '../../components/BottomNav/BottomNav'
import { useFirstAccessGuideTarget } from '../../components/FirstAccessGuide/FirstAccessGuideContext'
import RecommendationDisciplineCard from '../../components/RecommendationDisciplineCard/RecommendationDisciplineCard'
import ScheduleGrid from '../../components/ScheduleGrid/ScheduleGrid'
import { applyRecommendationToWeeklyPlan } from '../../services/plan'
import { getCurrentRecommendation } from '../../services/recommendation'
import { formatRoundedHours } from '../../utils/hours'
import './Recomendacao.css'

const recommendationColors = ['mint', 'purple', 'pink', 'blue', 'amber', 'peach', 'lilac', 'sage']

function Recomendacao() {
  const location = useLocation()
  const pdfGuideRef = useFirstAccessGuideTarget('first-access-recommendation-pdf')
  const analyzedGuideRef = useFirstAccessGuideTarget('first-access-recommendation-analyzed')
  const disciplineCards = useRef(new Map())
  const preparedRecommendation = location.state?.preparedRecommendation
  const [recommendation, setRecommendation] = useState(preparedRecommendation || null)
  const [loading, setLoading] = useState(!preparedRecommendation)
  const [error, setError] = useState('')
  const [applyingPlan, setApplyingPlan] = useState(false)
  const [planFeedback, setPlanFeedback] = useState('')
  const [planError, setPlanError] = useState('')
  const [exportingPdf, setExportingPdf] = useState(false)
  const [pdfFeedback, setPdfFeedback] = useState('')
  const [pdfError, setPdfError] = useState('')

  async function loadRecommendation(force = false) {
    setLoading(true)
    setError('')
    try {
      setRecommendation(await getCurrentRecommendation({ force }))
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível gerar a recomendação.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (preparedRecommendation) return undefined
    let active = true
    getCurrentRecommendation()
      .then((data) => active && setRecommendation(data))
      .catch((requestError) => active && setError(
        requestError.message || 'Não foi possível gerar a recomendação.',
      ))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [preparedRecommendation])

  const disciplines = useMemo(() => (
    (recommendation?.disciplinas || []).map((item, index) => ({
      ...item,
      cardKey: `${item.oferta_turma_id || item.disciplina_codigo}-${index}`,
      codigoPpc: item.disciplina_codigo,
      codigo: item.oferta_disciplina_codigo || item.disciplina_codigo,
      nome: item.disciplina_nome,
      risco: item.nivel_risco,
      reprovacao: item.taxa_reprovacao,
      horasSemanais: item.horas_semanais,
      dedicacaoExtraclasse: item.dedicacao_extraclasse,
      justificativa: item.justificativa,
      cor: recommendationColors[index % recommendationColors.length],
    }))
  ), [recommendation])

  const schedule = useMemo(() => disciplines.flatMap((discipline) => (
    discipline.horarios.map((entry) => ({
      _key: `${discipline.oferta_turma_id}-${entry.id}`,
      codigo: discipline.codigo,
      recommendationCardKey: discipline.cardKey,
      nome_exibicao: discipline.nome,
      tipo_atividade: 'DISCIPLINA',
      dia_semana: entry.dia_semana,
      hora_inicio: entry.hora_inicio,
      hora_fim: entry.hora_fim,
      cor: discipline.cor,
    }))
  )), [disciplines])

  function revealDiscipline(entry) {
    const card = disciplineCards.current.get(entry.recommendationCardKey)
    if (!card) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    card.focus({ preventScroll: true })
    card.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start', inline: 'nearest' })
    if (!reduceMotion) card.animate?.([
      { boxShadow: '0 0 0 3px var(--cyan)' },
      { boxShadow: '0 0 0 3px transparent' },
    ], { duration: 1800, easing: 'ease-out' })
  }

  async function exportPdf() {
    if (!recommendation || exportingPdf) return
    setExportingPdf(true)
    setPdfError('')
    setPdfFeedback('')
    try {
      const { downloadRecommendationPdf } = await import('../../utils/recommendationPdf.mjs')
      await downloadRecommendationPdf(recommendation)
      setPdfFeedback('PDF gerado. Confira os downloads do navegador.')
    } catch {
      setPdfError('Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setExportingPdf(false)
    }
  }

  async function applyPlan() {
    setApplyingPlan(true)
    setPlanFeedback('')
    setPlanError('')
    try {
      const result = await applyRecommendationToWeeklyPlan(recommendation)
      setPlanFeedback(result.addedMeetings
        ? `${result.addedDisciplines} disciplina(s) adicionada(s) ao seu plano semanal.`
        : 'As disciplinas recomendadas já estavam no seu plano semanal.')
    } catch (requestError) {
      setPlanError(
        requestError.message
        || 'Não foi possível aplicar a recomendação. Atualize a análise e tente novamente.',
      )
    } finally {
      setApplyingPlan(false)
    }
  }

  return (
    <main className="mobile-page recommendation-page">
      <AppHeader title="Recomendação do Salomão" icon={ArrowLeft} to="/home" ariaLabel="Voltar para o início" />

      <div className="recommendation-page__content">
        {loading && (
          <section className="recommendation-state" aria-live="polite">
            <RefreshCw className="recommendation-state__spinner" size={22} />
            <strong>Analisando sua trajetória...</strong>
            <p>O Salomão está analisando seu PPC, histórico, desempenho e horários.</p>
          </section>
        )}

        {!loading && error && (
          <section className="recommendation-state recommendation-state--error" role="alert">
            <AlertCircle size={22} />
            <strong>Não foi possível montar a análise</strong>
            <p>{error}</p>
            <button type="button" onClick={() => loadRecommendation(true)}>Tentar novamente</button>
          </section>
        )}

        {!loading && !error && recommendation && (
          <>
            <section className="recommendation-schedule" aria-labelledby="recommendation-schedule-title">
              <div className="recommendation-section-heading">
                <div>
                  <span>CRONOGRAMA SUGERIDO</span>
                  <h2 id="recommendation-schedule-title">Sua semana</h2>
                </div>
                <div className="recommendation-schedule__meta">
                  <strong>{formatRoundedHours(recommendation.horas_semanais)} h/semana</strong>
                </div>
              </div>
              <ScheduleGrid entries={schedule} readOnly onActivateEntry={revealDiscipline} endHour={20} footerText={null} />
              <button
                className="primary-button recommendation-apply-button"
                type="button"
                disabled={applyingPlan || !disciplines.length}
                onClick={applyPlan}
              >
                <CalendarCheck2 size={16} />
                {applyingPlan ? 'Aplicando...' : 'Aplicar plano'}
              </button>
              {planFeedback && <p className="recommendation-plan-feedback is-success" role="status">{planFeedback}</p>}
              {planError && <p className="recommendation-plan-feedback is-error" role="alert">{planError}</p>}
            </section>

            <section className="recommended-disciplines" aria-labelledby="recommended-disciplines-title">
              <div className="recommendation-section-heading">
                <div>
                  <span>ANÁLISE POR DISCIPLINA</span>
                  <h2 id="recommended-disciplines-title">Disciplinas recomendadas</h2>
                </div>
                <small>{disciplines.length} opções</small>
              </div>

              <div className="recommended-disciplines__list">
                {disciplines.map((discipline) => (
                  <div key={discipline.cardKey} className="recommendation-card-target" tabIndex={-1} aria-label={discipline.nome}
                    ref={(node) => { if (node) disciplineCards.current.set(discipline.cardKey, node); else disciplineCards.current.delete(discipline.cardKey) }}>
                    <RecommendationDisciplineCard discipline={discipline} />
                  </div>
                ))}
                {!disciplines.length && (
                  <p className="recommendation-empty">
                    Nenhuma combinação compatível foi encontrada para este período.
                  </p>
                )}
              </div>
            </section>

            <div className="recommendation-footer-actions">
              <button ref={pdfGuideRef} className="recommendation-footer-action" type="button" disabled={exportingPdf} onClick={exportPdf} aria-busy={exportingPdf}>
                {exportingPdf ? <RefreshCw className="recommendation-state__spinner" size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
                {exportingPdf ? 'Gerando PDF...' : 'Exportar PDF'}
              </button>
              <Link ref={analyzedGuideRef} className="recommendation-footer-action" to="/tambem-analisamos">
                <ListChecks size={17} aria-hidden="true" />
                Também analisamos
              </Link>
              {pdfFeedback && <p className="recommendation-plan-feedback is-success" role="status">{pdfFeedback}</p>}
              {pdfError && <p className="recommendation-plan-feedback is-error" role="alert">{pdfError}</p>}
            </div>
          </>
        )}
      </div>

      <BottomNav />
    </main>
  )
}

export default Recomendacao
