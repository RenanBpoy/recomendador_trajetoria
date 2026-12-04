import { ArrowLeft, ArrowRight, Info, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AgreementScale from '../../components/AgreementScale/AgreementScale'
import {
  useFirstAccessGuideAction,
  useFirstAccessGuideTarget,
} from '../../components/FirstAccessGuide/FirstAccessGuideContext'
import QuestionnaireHeader from '../../components/QuestionnaireHeader/QuestionnaireHeader'
import {
  completeCurrentQuestionnaire,
  getCurrentQuestionnaire,
} from '../../services/questionnaire'
import './Questionario.css'

function Questionario() {
  const navigate = useNavigate()
  const answerGuideRef = useFirstAccessGuideTarget('first-access-questionnaire-answer')
  const completeGuideAction = useFirstAccessGuideAction()
  const [questionnaire, setQuestionnaire] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveState, setSaveState] = useState('')
  const [error, setError] = useState('')
  const unsavedAnswers = useRef(false)

  const questions = useMemo(
    () => questionnaire?.secoes.flatMap((section) => (
      section.perguntas.map((question) => ({ ...question, section }))
    )) || [],
    [questionnaire],
  )
  const currentQuestion = questions[currentIndex]

  useEffect(() => {
    let active = true
    getCurrentQuestionnaire()
      .then((data) => {
        if (!active) return
        setQuestionnaire(data)
        const flattened = data.secoes.flatMap((section) => section.perguntas)
        const firstPending = flattened.findIndex((question) => question.resposta == null)
        setCurrentIndex(firstPending >= 0 ? firstPending : 0)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Não foi possível carregar o questionário.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function handleAnswer(value) {
    if (!currentQuestion || saving) return
    setError('')
    setQuestionnaire((current) => ({
      ...current,
      secoes: current.secoes.map((section) => ({
        ...section,
        perguntas: section.perguntas.map((question) => question.id === currentQuestion.id
          ? { ...question, resposta: value } : question),
      })),
    }))
    unsavedAnswers.current = true
    setSaveState('Respostas serão salvas ao concluir.')
    completeGuideAction('answer-questionnaire')
  }

  async function handleNext() {
    if (!currentQuestion?.resposta || saving) return
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((index) => index + 1)
      setError('')
      return
    }

    setSaving(true)
    setError('')
    setSaveState('Concluindo questionário...')
    try {
      await completeCurrentQuestionnaire(questionnaire.id, Object.fromEntries(
        questions.map((question) => [question.id, question.resposta]),
      ))
      unsavedAnswers.current = false
      navigate('/home', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível concluir o questionário.')
      setSaveState('')
      const firstPendingId = requestError.details?.perguntas_pendentes?.[0]
      const firstPendingIndex = questions.findIndex((question) => question.id === firstPendingId)
      if (firstPendingIndex >= 0) setCurrentIndex(firstPendingIndex)
    } finally {
      setSaving(false)
    }
  }

  function handleLeave(destination) {
    if (saving) return
    if (unsavedAnswers.current && !window.confirm('Suas respostas ainda não foram enviadas. Sair sem concluir o questionário?')) return
    navigate(destination)
  }

  if (loading) {
    return (
      <div className="mobile-page questionnaire-page">
        <QuestionnaireHeader onBack={() => handleLeave(-1)} onClose={() => handleLeave('/home')} disabled={saving} />
        <main className="questionnaire-page__state" role="status">Carregando questionário...</main>
      </div>
    )
  }

  if (!questionnaire || !currentQuestion) {
    return (
      <div className="mobile-page questionnaire-page">
        <QuestionnaireHeader onBack={() => handleLeave(-1)} onClose={() => handleLeave('/home')} disabled={saving} />
        <main className="questionnaire-page__state">
          <p role="alert">{error || 'Nenhuma pergunta está disponível no momento.'}</p>
          <button className="outline-button" type="button" onClick={() => navigate('/home')}>Voltar para a Home</button>
        </main>
      </div>
    )
  }

  const currentSection = currentQuestion.section
  const sectionIndex = questionnaire.secoes.findIndex((section) => section.id === currentSection.id)
  const answered = questions.filter((question) => question.resposta != null).length
  const total = questions.length
  const percentage = total ? Math.round((answered / total) * 100) : 0

  return (
    <div className="mobile-page questionnaire-page">
      <main className="q-screen">
        <section className="top-canvas" aria-labelledby="questionnaire-question">
          <QuestionnaireHeader onBack={() => handleLeave(-1)} onClose={() => handleLeave('/home')} disabled={saving} />
          <div className="crumb-pill">
            <strong>Seção {sectionIndex + 1} de {questionnaire.secoes.length}</strong>
            <span>· {currentSection.titulo}</span>
          </div>
          <h2 id="questionnaire-question" className="big-q">{currentQuestion.texto}</h2>
          <aside className="hint-inline">
            <Info size={15} aria-hidden="true" />
            <p>{currentSection.orientacao || 'Responda considerando sua experiência atual.'}</p>
          </aside>
          <section className="thin-prog" aria-label="Progresso do questionário">
            <div className="thin-prog-meta"><span>Pergunta {currentIndex + 1} de {total}</span><span>{percentage}%</span></div>
            <div className="thin-prog-track" role="progressbar" aria-label="Perguntas respondidas" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
              <div className="thin-prog-fill" style={{ width: `${percentage}%` }} />
            </div>
          </section>
        </section>
        <section className="thumb-dock" aria-label="Resposta e navegação">
        {currentQuestion.tipo_resposta === 'ESCOLHA_UNICA' ? (
          <fieldset className="questionnaire-context-options" ref={answerGuideRef} disabled={saving}>
            <legend>Selecione uma opção</legend>
            {currentQuestion.opcoes_resposta.map((option) => (
              <label key={option.valor} className={currentQuestion.resposta === option.valor ? 'is-selected' : ''}>
                <input type="radio" name={`question-${currentQuestion.id}`} value={option.valor}
                  checked={currentQuestion.resposta === option.valor}
                  onChange={() => handleAnswer(option.valor)} />
                <span>{option.texto}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <AgreementScale
            heading="Quanto representa você?"
            guideRef={answerGuideRef}
            selectedValue={currentQuestion.resposta}
            onChange={handleAnswer}
            disabled={saving}
          />
        )}
        <div className="questionnaire-actions btn-row">
          <button
            className="outline-button questionnaire-actions__button"
            type="button"
            disabled={currentIndex === 0 || saving}
            onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
          >
            <ArrowLeft size={16} />
            Anterior
          </button>
          <button
            className="primary-button questionnaire-actions__button"
            type="button"
            disabled={!currentQuestion.resposta || saving}
            onClick={handleNext}
          >
            {currentIndex === questions.length - 1 ? 'Concluir' : 'Próxima'}
            <ArrowRight size={16} />
          </button>
        </div>
          {error && <p className="questionnaire-page__error" role="alert">{error}</p>}
          <p className="questionnaire-save-note save-note" role="status">
            <Sparkles size={13} aria-hidden="true" />
            {saveState || 'As respostas serão salvas ao concluir. Finalize antes de sair.'}
          </p>
        </section>
      </main>
    </div>
  )
}

export default Questionario
