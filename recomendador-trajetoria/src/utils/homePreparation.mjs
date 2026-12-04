// Same preparation rules as the former first-access cards; no local candle toggles.
export function homePreparationState({
  historyLoaded = false,
  checkingHistory = false,
  questionnaireCompleted = false,
  checkingQuestionnaire = false,
  weeklyPlanCompleted = false,
  checkingWeeklyPlan = false,
} = {}) {
  const completed = Number(Boolean(historyLoaded)) + Number(Boolean(questionnaireCompleted)) + Number(Boolean(weeklyPlanCompleted))
  const checking = Boolean(checkingHistory || checkingQuestionnaire || checkingWeeklyPlan)
  const subtitle = checking ? 'Conferindo suas velas…'
    : completed === 3 ? 'Tudo pronto · Iniciar análise personalizada'
      : completed === 2 ? 'Falta acender 1 vela para recomendar'
        : completed === 1 ? 'Faltam 2 velas para liberar a recomendação'
          : 'Acenda as 3 velas para iniciar a análise'
  return {
    history: Boolean(historyLoaded),
    questionnaire: Boolean(questionnaireCompleted),
    plan: Boolean(weeklyPlanCompleted),
    completed,
    checking,
    enabled: !checking && completed === 3,
    subtitle,
  }
}
