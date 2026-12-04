import { studentFirstName } from '../../utils/studentName.mjs'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import calendarMascot from '../../assets/img/calendar.png'
import presentingMascot from '../../assets/img/presenting.png'
import thinkingMascot from '../../assets/img/thinking.png'
import uploadMascot from '../../assets/img/upload.png'
import verifiedMascot from '../../assets/img/verified.png'
import readingMascot from '../../assets/img/reading.png'

import wavingMascot from '../../assets/img/salomao-waving.png'
import happyMascot from '../../assets/img/salomao-happy.png'
import heartMascot from '../../assets/img/salomao-heart.png'
import sleepingMascot from '../../assets/img/salomao-sleeping.png'
import surprisedMascot from '../../assets/img/salomao-surprised.png'
import lookingBackMascot from '../../assets/img/salomao-looking-back.png'
import celebratingMascot from '../../assets/img/salomao-celebrating.png'
import ponderingMascot from '../../assets/img/salomao-pondering.png'
import coffeeMascot from '../../assets/img/salomao-coffee.png'

import MinimizedGuide from './MinimizedGuide'
import HomeGuideSpotlight from './HomeGuideSpotlight'
import SalomaoPanel from '../SalomaoPanel/SalomaoPanel'
import { getActiveHistoryImport, isInstitutionalSession } from '../../services/academic'
import { getCurrentQuestionnaire } from '../../services/questionnaire'
import { getWeeklyPlan } from '../../services/plan'
import { AUTH_CHANGED_EVENT, getStoredAuth } from '../../services/auth'
import { useStoredAuth } from '../../hooks/useStoredAuth'
import {
  FIRST_ACCESS_GUIDE_CHANGED_EVENT,
  completeFirstAccessGuide,
  shouldShowFirstAccessGuide,
} from '../../services/firstAccessGuide'
import BalaoMascote from '../BalaoMascote/BalaoMascote'
import { FirstAccessGuideContext } from './FirstAccessGuideContext'
import './FirstAccessGuide.css'

const mascotes = {
  lendo: readingMascot,
  calendario: calendarMascot,
  apresentando: presentingMascot,
  pensando: thinkingMascot,
  enviandoHistorico: uploadMascot,
  confirmado: verifiedMascot,
  acenando: wavingMascot,
  contente: happyMascot,
  coracao: heartMascot,
  dormindo: sleepingMascot,
  surpreso: surprisedMascot,
  deCostas: lookingBackMascot,
  comemorando: celebratingMascot,
  refletindo: ponderingMascot,
  cafe: coffeeMascot,
}

const legacySteps = [
  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.apresentando,
    text: (name) => `Boas-vindas, ${name}! Eu sou o Salomão, o grande sábio, e vou te acompanhar por aqui.`,
    nextLabel: 'Vamos lá!',
  },
  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.apresentando,
    text: 'Estas três velas representam sua trajetória, seu momento e sua agenda. Cada uma acende quando essa parte está pronta.',
    nextLabel: 'Vamos lá!',
  },
  {
    targetId: 'first-access-home-mascot',
    route: '/home',
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    highlightTarget: false,
    placement: 'top',
    text: 'Pode fechar este balão para explorar. Eu continuo aqui no centro: toque em mim para retomar o guia.',
    nextLabel: 'Continuar',
  },
  {
    targetId: 'first-access-home-mascot',
    route: '/home',
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    highlightTarget: false,
    placement: 'top',
    text: 'Nas outras telas, fico no cantinho. Lá você pode me segurar e arrastar se eu estiver no caminho.',
    nextLabel: 'Continuar',
  },

  {
    targetId: 'first-access-history',
    actionId: 'open-history',
    route: '/home',
    imageSrc: mascotes.cafe,
    placement: 'top',
    text: 'A vela Trajetória representa seu histórico. Toque nela para abrir a matriz e carregar seu PDF. Depois de processado, ela acende.',
  },

  {
    route: '/grade',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.apresentando,
    text: 'Esta é a sua matriz curricular. Aqui você pode acompanhar o caminho que já percorreu e descobrir o que ainda falta pela frente.',
    nextLabel: 'Carregar meu histórico',
  },

  {
    targetId: 'first-access-history-upload',
    actionId: 'history-uploaded',
    route: '/grade',
    imageSrc: mascotes.enviandoHistorico,
    placement: 'top',
    text: 'Envie seu histórico em PDF para atualizar a situação das disciplinas. Depois, você poderá explorar a matriz com calma.',
  },

  {
    targetId: 'first-access-home-nav',
    actionId: 'return-home-after-history',
    route: '/grade',
    dimPage: false,
    imageSrc: mascotes.comemorando,
    placement: 'top',
    text: 'Histórico processado! Dê uma olhada nos semestres e confira como ficou sua trajetória. Quando quiser continuar, toque em “Início”.',
  },

  {
    targetId: 'first-access-questionnaire',
    actionId: 'open-questionnaire',
    route: '/home',
    imageSrc: mascotes.pensando,
    placement: 'top',
    text: 'A vela Momento representa sua rotina de estudos. Toque nela para responder ao questionário; ela acende quando você concluir.',
  },

  {
    route: '/questionario',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.pensando,
    text: 'As perguntas tratam de rotina, aprendizagem e autonomia. Responda de acordo com a sua experiência.',
    nextLabel: 'Responder',
  },
  {
    route: '/questionario',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.acenando,
    text: 'Aqui não existem respostas certas ou erradas!',
    nextLabel: 'Responder',
  },
  {
    route: '/questionario',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.refletindo,
    text: 'Pelo menos foi isso que me ensinaram. Ou fui eu que ensinei? Hm... ser um grande sábio confunde a memória às vezes.',
    nextLabel: 'Responder',
  },


  {
    targetId: 'first-access-questionnaire-answer',
    actionId: 'answer-questionnaire',
    route: '/questionario',
    navigateAfterAction: false,
    imageSrc: mascotes.pensando,
    placement: 'bottom',
    text: 'Escolha de 1 a 10 o quanto você concorda com a afirmação. Depois, continue respondendo às próximas perguntas.',
  },

  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.calendario,
    text: 'Perfeito! Agora quero conhecer um pouco da sua semana.',
    nextLabel: 'Continuar',
  },
  {
    targetId: 'first-access-plan',
    actionId: 'open-plan',
    route: '/home',
    imageSrc: mascotes.calendario,
    placement: 'top',
    text: 'A vela Agenda representa sua semana. Toque nela para montar seu cronograma. Ela acende depois de salvar seus compromissos.',
  },

  {
    route: '/semana',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.calendario,
    text: 'Aqui você organiza aulas, estágio e outros compromissos da semana.',
    nextLabel: 'Montar minha semana',
  },
  {
    route: '/semana',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.cafe,
    text: 'Só não vale ocupar das 12h30 às 13h30 — esse é o horário do meu banquete!',
    nextLabel: 'Montar minha semana',
  },

  {
    route: '/semana',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.calendario,
    text: 'Se deseja incluir uma DCG no seu cronograma, essa é a hora! Com a opção “Disciplina” selecionada, toque em um horário no quadro para ver as disciplinas disponíveis naquele período.',
    nextLabel: 'Continuar',
  },

  {
    targetId: 'first-access-plan-grid',
    actionId: 'open-plan-slot',
    route: '/semana',
    imageSrc: mascotes.calendario,
    placement: 'top',
    text: 'Escolha o tipo de atividade e toque em um horário livre da matriz. Assim, vamos encaixar esse compromisso na sua semana.',
  },

  {
    targetId: 'first-access-plan-dialog',
    actionId: 'add-plan-item',
    route: '/semana',
    imageSrc: mascotes.calendario,
    placement: 'top',
    text: 'Conte um pouco mais sobre essa atividade e confirme para adicioná-la à sua semana.',
  },

  {
    targetId: 'first-access-plan-save',
    actionId: 'save-plan',
    route: '/semana',
    dimPage: false,
    imageSrc: mascotes.confirmado,
    placement: 'top',
    text: 'Pronto, compromisso adicionado! Agora toque em “Salvar plano” para eu lembrar desses horários na hora de preparar sua recomendação.',
  },

  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.confirmado,
    text: 'As três velas estão acesas! Já conheço sua trajetória, seu momento e sua semana.',
    nextLabel: 'Continuar',
  },
  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.refletindo,
    text: 'Engraçado... depois de conhecer tanta coisa sobre você, percebi que não lembro de onde tirei o meu próprio nome.',
    nextLabel: 'Continuar',
  },
  {
    route: '/home',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.pensando,
    text: 'Salomão... certo? Ah, deixa pra lá. Vamos seguir em frente.',
    nextLabel: 'Continuar',
  },
  {
    targetId: 'first-access-recommendation',
    actionId: 'start-recommendation',
    route: '/home',
    imageSrc: mascotes.confirmado,
    placement: 'top',
    text: 'Agora é hora de colocar meus bigodes para pensar. Toque em “Recomendar meu semestre” para prepararmos sua recomendação.',
  },

  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.comemorando,
    text: 'Aqui está a sua recomendação! Confira o cronograma e veja por que cada disciplina foi escolhida.',
    nextLabel: 'Entendi!',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.calendario,
    text: 'Se gostar da proposta, toque em “Aplicar plano” para levá-la ao seu Plano semanal.',
    nextLabel: 'Entendi!',
  },
  {
    targetId: 'first-access-recommendation-pdf',
    route: '/recomendacao',
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.apresentando,
    placement: 'top',
    text: 'Aqui você pode exportar sua recomendação em PDF. Se tiver dúvidas sobre o semestre, leve esse documento para uma conversa com a coordenação do curso ou com o setor de apoio pedagógico.',
    nextLabel: 'Continuar',
  },
  {
    targetId: 'first-access-recommendation-analyzed',
    route: '/recomendacao',
    manualAdvance: true,
    dimPage: false,
    imageSrc: mascotes.apresentando,
    placement: 'top',
    text: 'Se deseja entender por que outras disciplinas não foram selecionadas, confira a seção “Também analisamos”.',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.refletindo,
    scrollToTop: true,
    text: 'Pronto! Uma jornada de mil disciplinas começa com uma boa escolha... ou algo assim.',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.acenando,
    text: 'Após o fim do guia, eu estarei sempre aqui no cantinho.',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.apresentando,
    text: 'Se quiser descobrir mais informações sobre disciplinas, professores ou outras coisas, é só me consultar!',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.contente,
    text: 'E não esqueça:',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.deCostas,
    text: 'Se precisar de um conselho sábio, é só chamar o Salomão!',
    nextLabel: 'Continuar',
  },
  {
    route: '/recomendacao',
    standalone: true,
    manualAdvance: true,
    dimPage: false,
    showResumePreview: true,
    imageSrc: mascotes.refletindo,
    text: 'Ou era... Salmão?',
    nextLabel: 'Finalizar',
  },
];


function currentUserId() {
  const auth = getStoredAuth()
  return auth?.usuario?.id || auth?.perfil?.id || ''
}

const institutionalSteps = legacySteps
  .filter((step) => step.actionId !== 'history-uploaded'
    && !(step.route === '/grade' && step.nextLabel === 'Carregar meu histórico'))
  .map((step) => ({
    ...step,
    ...(step.text?.startsWith?.('Vamos conhecer sua trajetória') && {
      text: 'Estas velas representam os dados que vou considerar. A Trajetória acende ao receber sua matriz oficial; Momento e Agenda, ao concluir o questionário e salvar o cronograma.',
    }),
    ...(step.actionId === 'open-history' && {
      text: 'A vela Trajetória acende quando recebo sua matriz da UFSM. Toque nela para conferir seu histórico e a situação das disciplinas.',
    }),
    ...(step.actionId === 'return-home-after-history' && {
      text: 'Confira os semestres na matriz. Quando quiser continuar o guia, toque em “Início”.',
    }),
  }))

export function FirstAccessGuideProvider({ children }) {
  const auth = useStoredAuth()
  const institutional = isInstitutionalSession(auth)
  const steps = institutional ? institutionalSteps : legacySteps
  const firstName = studentFirstName(auth?.perfil?.nome, 'estudante')
  const navigate = useNavigate()
  const location = useLocation()
  const [userId, setUserId] = useState(currentUserId)
  const [open, setOpen] = useState(() => {
    const id = currentUserId()
    return Boolean(id) && shouldShowFirstAccessGuide(id)
  })
  const [stepIndex, setStepIndex] = useState(0)
  const [minimized, setMinimized] = useState(false)
  const [checking, setChecking] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [assistantPanel, setAssistantPanel] = useState(null)
  const [targets, setTargets] = useState({})
  const targetRefCallbacks = useRef(new Map())
  const activeStep = steps[stepIndex]
  const target = activeStep?.targetId ? targets[activeStep.targetId] : null
  const onHome = location.pathname === '/home'
  const homeGuideActive = onHome && open && !minimized && activeStep?.route === '/home'
  const balloonTarget = homeGuideActive ? targets['first-access-home-mascot'] : target

  const getTargetRef = useCallback((targetId) => {
    if (!targetRefCallbacks.current.has(targetId)) {
      targetRefCallbacks.current.set(targetId, (node) => {
        setTargets((current) => {
          if (current[targetId] === node) return current
          if (!node) {
            const next = { ...current }
            delete next[targetId]
            return next
          }
          return { ...current, [targetId]: node }
        })
      })
    }
    return targetRefCallbacks.current.get(targetId)
  }, [])

  const mascotTargetRef = useCallback((node) => {
    setTargets((current) => {
      if (current['first-access-mascot'] === node) return current
      if (!node) {
        const next = { ...current }
        delete next['first-access-mascot']
        return next
      }
      return { ...current, 'first-access-mascot': node }
    })
  }, [])

  useEffect(() => {
    function syncAuth() {
      const nextUserId = currentUserId()
      setUserId(nextUserId)
      if (nextUserId === userId) return
      setMinimized(false)
      setAssistantPanel(null)
      setStepIndex(0)
      setOpen(Boolean(nextUserId) && shouldShowFirstAccessGuide(nextUserId))
    }

    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth)
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth)
  }, [userId])

  useEffect(() => {
    function syncGuide(event) {
      if (event.detail?.userId !== userId) return
      if (event.detail.action === 'restart') {
        setStepIndex(0)
        setMinimized(false)
        setOpen(true)
        navigate('/home')
      } else if (event.detail.action === 'complete') {
        setOpen(false)
      }
    }

    window.addEventListener(FIRST_ACCESS_GUIDE_CHANGED_EVENT, syncGuide)
    return () => window.removeEventListener(FIRST_ACCESS_GUIDE_CHANGED_EVENT, syncGuide)
  }, [navigate, userId])

  useEffect(() => {
    if (!open || minimized || !activeStep?.scrollToTop || location.pathname !== activeStep.route) return undefined
    const frame = window.requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.querySelector('.app-viewport__scroll')?.scrollTo({
        top: 0, behavior: reduceMotion ? 'instant' : 'smooth',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeStep?.scrollToTop, activeStep?.route, location.pathname, open, minimized, stepIndex])

  useEffect(() => {
    if (!open || minimized || !target || ['first-access-mascot', 'first-access-home-mascot'].includes(activeStep?.targetId)) return undefined
    const frame = window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeStep?.targetId, open, minimized, stepIndex, target])

  const finishGuide = useCallback(() => {
    if (userId) completeFirstAccessGuide(userId)
    setOpen(false)
  }, [userId])

  const advanceFromStep = useCallback((currentStep) => {
    if (stepIndex >= steps.length - 1) {
      finishGuide()
      return true
    }

    const nextStep = steps[stepIndex + 1]
    setStepIndex((current) => current + 1)
    if (
      currentStep?.navigateAfterAction !== false
      && !minimized
      && nextStep?.route
      && nextStep.route !== location.pathname
    ) {
      navigate(nextStep.route)
    }
    return true
  }, [finishGuide, location.pathname, navigate, stepIndex, minimized, steps])

  const resumeGuide = useCallback(async () => {
    if (checking) return
    const requestedUser = userId
    setChecking(true)
    setResumeError('')
    try {
      const [history, questionnaire, plan] = await Promise.all([
        institutional ? Promise.resolve(null) : getActiveHistoryImport({ force: true }),
        getCurrentQuestionnaire({ force: true }),
        getWeeklyPlan({ force: true }),
      ])
      if (currentUserId() !== requestedUser) return
      let next = stepIndex
      const hasHistory = institutional || Boolean(history?.id || history?.total_itens)
      const answered = questionnaire?.preenchimento?.status === 'CONCLUIDO'
      const hasPlan = Array.isArray(plan) && plan.length > 0
      const indexOfAction = (action) => steps.findIndex((item) => item.actionId === action)
      const historyUpload = institutional ? indexOfAction('open-history') : indexOfAction('history-uploaded')
      const historyReturn = indexOfAction('return-home-after-history')
      const questionnaireStart = indexOfAction('open-questionnaire')
      const questionnaireAnswer = indexOfAction('answer-questionnaire')
      const planStart = indexOfAction('open-plan')
      const planSave = indexOfAction('save-plan')
      if (!hasHistory && next > historyUpload) next = indexOfAction('open-history')
      if (hasHistory && next <= historyUpload) next = historyReturn
      if (next === historyReturn && location.pathname !== '/grade') next = questionnaireStart
      if (hasHistory && answered && next <= questionnaireAnswer) next = planStart
      if (hasHistory && !answered && next > questionnaireAnswer) next = questionnaireStart
      if (hasHistory && answered && hasPlan && next <= planSave) {
        next = indexOfAction('start-recommendation')
      }
      if (!hasPlan && next > planSave) next = planStart
      // Um diálogo fechado não pode ser retomado sem selecionar um horário novamente.
      if ((next === indexOfAction('add-plan-item') || next === planSave) && !targets[steps[next].targetId]) next = indexOfAction('open-plan-slot')
      setStepIndex(next)
      navigate(steps[next].route)
      setMinimized(false)
    } catch {
      setResumeError('Não foi possível conferir seu progresso. Toque no gato para tentar novamente.')
    } finally {
      setChecking(false)
    }
  }, [checking, userId, institutional, stepIndex, steps, targets, location.pathname, navigate, setChecking, setResumeError, setStepIndex, setMinimized])

  const completeGuideAction = useCallback((actionId) => {
    const currentStep = steps[stepIndex]
    if (!open || currentStep?.actionId !== actionId) return false
    return advanceFromStep(currentStep)
  }, [advanceFromStep, open, stepIndex, steps])

  const advanceGuideStep = useCallback(() => {
    const currentStep = steps[stepIndex]
    if (!open || !currentStep?.manualAdvance) return false
    return advanceFromStep(currentStep)
  }, [advanceFromStep, open, stepIndex, steps])

  useEffect(() => {
    if (!open || minimized || !target || activeStep?.highlightTarget === false || location.pathname !== activeStep?.route) return undefined
    target.classList.add('first-access-guide__target')
    return () => target.classList.remove('first-access-guide__target')
  }, [activeStep?.highlightTarget, activeStep?.route, location.pathname, open, minimized, target])

  // Keep context identity stable when a guide target mounts/unmounts.
  const homeInteractionRef = useRef(null)
  useEffect(() => {
    homeInteractionRef.current = { open, minimized, resumeGuide, routeKey: location.key, userId }
  }, [open, minimized, resumeGuide, location.key, userId])
  const activateHomeMascot = useCallback((node) => {
    const current = homeInteractionRef.current
    if (!current) return
    if (current.open && current.minimized) current.resumeGuide()
    else if (!current.open) setAssistantPanel((panel) => panel?.routeKey === current.routeKey ? null : { target: node, routeKey: current.routeKey, userId: current.userId })
  }, [setAssistantPanel])
  const homeMascot = useMemo(() => ({
    imageSrc: homeGuideActive ? (activeStep?.imageSrc || readingMascot) : null,
    checking: open && checking,
    error: open ? resumeError : '',
    label: open && minimized ? 'Retomar guia' : open ? 'Salomão, seu guia' : 'Abrir atalhos do Salomão',
    onActivate: activateHomeMascot,
  }), [homeGuideActive, activeStep?.imageSrc, open, checking, resumeError, minimized, activateHomeMascot])
  const contextValue = useMemo(
    () => ({ getTargetRef, completeGuideAction, homeMascot }),
    [getTargetRef, completeGuideAction, homeMascot],
  )

  return (
    <FirstAccessGuideContext.Provider value={contextValue}>
      {children}
      {homeGuideActive && ['open-history', 'open-questionnaire', 'open-plan', 'start-recommendation'].includes(activeStep?.actionId) && target && targets['first-access-home-mascot'] && (
        <HomeGuideSpotlight candle={target} mascot={targets['first-access-home-mascot']} />
      )}
      {!onHome && open && !minimized && target && activeStep?.dimPage !== false && (
        <div className="first-access-guide__backdrop" aria-hidden="true" />
      )}
      <BalaoMascote
        target={balloonTarget}
        className={homeGuideActive ? 'first-access-guide__home-tip' : ''}
        open={open && !minimized && location.pathname === activeStep?.route}
        standalone={homeGuideActive ? false : activeStep?.standalone}
        placement={homeGuideActive ? (activeStep?.actionId === 'open-questionnaire' ? 'bottom' : 'top') : activeStep?.placement}
        imageSrc={homeGuideActive ? undefined : activeStep?.imageSrc}
        text={typeof activeStep?.text === 'function' ? activeStep.text(firstName) : activeStep?.text}
        nextLabel={activeStep?.nextLabel}
        onNext={activeStep?.manualAdvance ? advanceGuideStep : undefined}
        showCloseButton={Boolean(activeStep?.manualAdvance)}
        onClose={activeStep?.manualAdvance ? () => setMinimized(true) : undefined}
        closeLabel="Minimizar guia"
      />
      {!onHome && (!open || minimized || (activeStep?.showResumePreview && location.pathname === activeStep.route)) && userId && !['/login', '/cadastro', '/'].includes(location.pathname) && (
        <MinimizedGuide
          buttonRef={mascotTargetRef}
          onResume={open && minimized ? resumeGuide : !open ? (target) => setAssistantPanel((current) => current?.routeKey === location.key ? null : { target, routeKey: location.key, userId }) : undefined}
          checking={open && checking}
          error={open ? resumeError : ''}
          label={open ? 'Retomar guia. Segure e arraste para mover.' : 'Abrir atalhos do Salomão. Segure e arraste para mover.'}
        />
      )}
      <SalomaoPanel target={assistantPanel?.target} open={Boolean(assistantPanel && !open && userId && assistantPanel.userId === userId && assistantPanel.routeKey === location.key)} onClose={() => setAssistantPanel(null)} userId={userId} />
    </FirstAccessGuideContext.Provider>
  )
}
