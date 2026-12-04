import { AlertCircle, ArrowLeft, CalendarX2, Clock3, Gauge, Search, ShieldAlert } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import AppHeader from '../../components/AppHeader/AppHeader'
import BottomNav from '../../components/BottomNav/BottomNav'
import { getCurrentRecommendation, hasGeneratedRecommendation } from '../../services/recommendation'
import { useStoredAuth } from '../../hooks/useStoredAuth'
import thinkingMascot from '../../assets/img/thinking.png'
import './TambemAnalisamos.css'

const reasonDetails = {
  PRE_REQUISITO_NAO_CUMPRIDO: { label: 'Pré-requisito não cumprido', tone: 'pink', Icon: ShieldAlert },
  PRE_REQUISITO_NAO_VERIFICAVEL: { label: 'Pré-requisito não verificado', tone: 'yellow', Icon: ShieldAlert },
  CONFLITO_HORARIO: { label: 'Conflito de horário', tone: 'pink', Icon: Clock3 },
  LIMITE_CARGA: { label: 'Limite de carga', tone: 'yellow', Icon: Gauge },
  LIMITE_ALTO_RISCO: { label: 'Limite de alto risco', tone: 'pink', Icon: ShieldAlert },
  SEM_OFERTA_COM_HORARIO: { label: 'Sem oferta compatível', tone: 'blue', Icon: CalendarX2 },
  DISCIPLINA_FUTURA_RISCO_NAO_BAIXO: { label: 'Disciplina futura', tone: 'yellow', Icon: ShieldAlert },
}

function detailFor(code) {
  return reasonDetails[code] || { label: 'Outro critério', tone: 'blue', Icon: AlertCircle }
}

export default function TambemAnalisamos() {
  const auth = useStoredAuth()
  const userId = auth?.usuario?.id || auth?.perfil?.id || ''
  const allowed = hasGeneratedRecommendation(userId)
  const [state, setState] = useState({ data: null, error: '' })
  const [retry, setRetry] = useState(0)
  const [search, setSearch] = useState('')
  const [reasonFilter, setReasonFilter] = useState('all')

  useEffect(() => {
    if (!allowed) return undefined
    let active = true
    getCurrentRecommendation()
      .then((data) => { if (active) setState({ data, error: '' }) })
      .catch((error) => { if (active) setState({ data: null, error: error.message || 'Não foi possível carregar a análise.' }) })
    return () => { active = false }
  }, [allowed, retry])

  if (!allowed) return <Navigate to="/home" replace />

  const items = state.data?.nao_selecionadas || []
  const reasonKeys = [...new Set(items.map((item) => item.motivo_codigo || 'OUTRO'))]
  const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
  const query = normalize(search).trim()
  const visibleItems = items.filter((item) => (
    (reasonFilter === 'all' || (item.motivo_codigo || 'OUTRO') === reasonFilter)
    && normalize(`${item.disciplina_nome} ${item.disciplina_codigo}`).includes(query)
  ))

  return (
    <main className="mobile-page also-analyzed-page">
      <AppHeader title="Também analisamos" icon={ArrowLeft} to="/recomendacao" ariaLabel="Voltar para a recomendação" />
      <div className="also-analyzed-page__content">
        <section className="also-analyzed-intro">
          <div>
            <span className="also-analyzed-eyebrow">O que meus bigodes consideraram</span>
            <h2>Nem toda ideia entrou no plano.</h2>
            <p>Estes foram os motivos.</p>
          </div>
          <img src={thinkingMascot} alt="Salomão pensativo" />
        </section>

        {state.data?.alertas?.filter((message) => /pré-requisit/i.test(message)).map((message) => (
          <section className="also-analyzed-state" key={message} role="status">
            <ShieldAlert size={21} aria-hidden="true" />
            <p>{message}</p>
          </section>
        ))}

        {state.error && (
          <section className="also-analyzed-state" role="alert">
            <AlertCircle size={21} />
            <p>{state.error}</p>
            <button type="button" onClick={() => setRetry((current) => current + 1)}>Tentar novamente</button>
          </section>
        )}

        {!state.data && !state.error && <p className="also-analyzed-loading" role="status">Carregando critérios da análise...</p>}

        {state.data && !items.length && (
          <section className="also-analyzed-state also-analyzed-state--success">
            <ListCheckIcon />
            <strong>O Salomão conseguiu encaixar todas as opções</strong>
            <p>Todas as disciplinas consideradas adequadas entraram nesta recomendação.</p>
          </section>
        )}

        {items.length > 0 && (
          <section className="also-analyzed-list" aria-label="Disciplinas não selecionadas">
            <div className="also-analyzed-toolbar">
              <label className="also-analyzed-search">
                <Search size={14} aria-hidden="true" />
                <input type="search" aria-label="Buscar disciplina ou código" placeholder="Buscar disciplina ou código" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <div className="also-analyzed-filters" role="group" aria-label="Filtrar por motivo">
                <button type="button" aria-pressed={reasonFilter === 'all'} onClick={() => setReasonFilter('all')}>Todas</button>
                {reasonKeys.map((key) => <button key={key} type="button" aria-pressed={reasonFilter === key} onClick={() => setReasonFilter(key)}>{detailFor(key).label}</button>)}
              </div>
            </div>
            {visibleItems.map((item, index) => {
              const { label, tone } = detailFor(item.motivo_codigo)
              return (
                <article className={`also-analyzed-card also-analyzed-card--${tone}`} key={`${item.disciplina_codigo}-${item.motivo_codigo}-${index}`}>
                  <div className="also-analyzed-card__content">
                    <span>{item.disciplina_codigo} · {item.semestre_recomendado}º semestre</span>
                    <h3>{item.disciplina_nome}</h3>
                    <strong>{label}</strong>
                    <p>{item.motivo}</p>
                  </div>
                </article>
              )
            })}
            {!visibleItems.length && <p className="also-analyzed-loading" role="status">Nenhuma disciplina corresponde à busca e ao motivo selecionados.</p>}
          </section>
        )}
        <p className="also-analyzed-note">Ficar fora desta recomendação não significa ficar fora da sua trajetória.</p>
        <Link className="also-analyzed-back" to="/recomendacao"><ArrowLeft size={16} aria-hidden="true" />Voltar à recomendação</Link>
      </div>
      <BottomNav />
    </main>
  )
}

function ListCheckIcon() {
  return <span className="also-analyzed-check" aria-hidden="true">✓</span>
}
