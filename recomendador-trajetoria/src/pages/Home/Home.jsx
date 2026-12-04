import { studentFirstName } from '../../utils/studentName.mjs'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from '../../components/BottomNav/BottomNav'
import { useAcademicProgress } from '../../hooks/useAcademicProgress'
import { getActiveHistoryImport, isInstitutionalSession } from '../../services/academic'
import { useStoredAuth } from '../../hooks/useStoredAuth'
import { getWeeklyPlan } from '../../services/plan'
import { getCurrentQuestionnaire } from '../../services/questionnaire'
import { homePreparationState } from '../../utils/homePreparation.mjs'
import HomeTemple from './HomeTemple'
import { getCurrentRecommendation } from '../../services/recommendation'
import { useFirstAccessGuideAction } from '../../components/FirstAccessGuide/FirstAccessGuideContext'
import './Home.css'

function Home() {
  const navigate = useNavigate()
  const completeGuideAction = useFirstAccessGuideAction()
  const recommendationScope = useRef(null)
  const [recommendationLoading, setRecommendationLoading] = useState(false)
  const [recommendationError, setRecommendationError] = useState('')
  const auth = useStoredAuth()
  const { profile: progressProfile, curriculum, loading, error } = useAcademicProgress()
  const profile = auth?.perfil || progressProfile
  const institutional = isInstitutionalSession(auth)
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [checkingHistory, setCheckingHistory] = useState(() => Boolean(profile?.id))
  const [questionnaireCompleted, setQuestionnaireCompleted] = useState(false)
  const [checkingQuestionnaire, setCheckingQuestionnaire] = useState(() => Boolean(profile?.id))
  const [weeklyPlanCompleted, setWeeklyPlanCompleted] = useState(false)
  const [checkingWeeklyPlan, setCheckingWeeklyPlan] = useState(() => Boolean(profile?.id))

  useEffect(() => {
    let active = true
    if (!profile?.id || institutional) {
      return () => { active = false }
    }
    getActiveHistoryImport()
      .then((historyImport) => {
        if (active) setHistoryLoaded(Boolean(historyImport?.id || historyImport?.total_itens))
      })
      .catch(() => {
        if (active) setHistoryLoaded(false)
      })
      .finally(() => {
        if (active) setCheckingHistory(false)
      })
    return () => { active = false }
  }, [profile?.id, institutional])

  useEffect(() => {
    let active = true
    if (!profile?.id) {
      return () => { active = false }
    }
    getCurrentQuestionnaire()
      .then((questionnaire) => {
        if (active) setQuestionnaireCompleted(questionnaire?.preenchimento?.status === 'CONCLUIDO')
      })
      .catch(() => {
        if (active) setQuestionnaireCompleted(false)
      })
      .finally(() => {
        if (active) setCheckingQuestionnaire(false)
      })
    return () => { active = false }
  }, [profile?.id])

  useEffect(() => {
    let active = true
    if (!profile?.id) {
      return () => { active = false }
    }
    getWeeklyPlan()
      .then((items) => {
        if (active) setWeeklyPlanCompleted(Array.isArray(items) && items.length > 0)
      })
      .catch(() => {
        if (active) setWeeklyPlanCompleted(false)
      })
      .finally(() => {
        if (active) setCheckingWeeklyPlan(false)
      })
    return () => { active = false }
  }, [profile?.id])

  useEffect(() => {
    const scope = { active: true, busy: false }
    recommendationScope.current = scope
    return () => { scope.active = false }
  }, [profile?.id])

  async function startRecommendation() {
    const scope = recommendationScope.current
    if (!preparation.enabled || !scope?.active || scope.busy) return
    scope.busy = true
    let navigated = false
    setRecommendationError('')
    setRecommendationLoading(true)
    try {
      // Await the complete server response on the temple, without a global overlay.
      const preparedRecommendation = await getCurrentRecommendation({ showLoading: false })
      if (!scope.active) return
      completeGuideAction('start-recommendation')
      navigate('/recomendacao', { state: { preparedRecommendation } })
      navigated = true
    } catch (requestError) {
      if (scope.active) setRecommendationError(requestError.message || 'Não foi possível gerar a recomendação.')
    } finally {
      scope.busy = false
      // On success the orb stays active until Home unmounts for the ready result.
      if (scope.active && !navigated) setRecommendationLoading(false)
    }
  }

  const studentName = studentFirstName(profile?.nome)
  const preparation = homePreparationState({
    historyLoaded: institutional ? Boolean(curriculum) : historyLoaded,
    checkingHistory: institutional ? loading : checkingHistory,
    questionnaireCompleted,
    checkingQuestionnaire,
    weeklyPlanCompleted,
    checkingWeeklyPlan,
  })

  return (
    <main className="mobile-page home-page">
      <HomeTemple
        studentName={studentName}
        institutional={institutional}
        preparation={preparation}
        error={recommendationError || error}
        recommendationLoading={recommendationLoading}
        recommendationError={Boolean(recommendationError)}
        onStartRecommendation={startRecommendation}
      />
      <BottomNav active="início" />
    </main>
  )
}

export default Home
