import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Search, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AppHeader from '../../components/AppHeader/AppHeader'
import BottomNav from '../../components/BottomNav/BottomNav'
import { buscarProfessores } from '../../services/professores'
import thinkingMascot from '../../assets/img/thinking.png'
import './Professores.css'

export default function Professores() {
  const [params, setParams] = useSearchParams()
  const nome = (params.get('nome') || '').trim()
  const [draft, setDraft] = useState(nome)
  const [state, setState] = useState(null)
  const [retry, setRetry] = useState(0)
  const [validation, setValidation] = useState('')
  const valid = nome.length >= 3
  useEffect(() => {
    if (!valid) return
    let active = true
    buscarProfessores(nome).then((data) => {
      if (active) setState({ nome, retry, data })
    }).catch((error) => {
      if (active) setState({ nome, retry, error: error.message })
    })
    return () => { active = false }
  }, [nome, valid, retry])
  const current = state?.nome === nome && state?.retry === retry ? state : null
  const loading = valid && !current
  function search(event) {
    event.preventDefault()
    const term = draft.trim()
    if (term.length < 3) {
      setValidation('Digite pelo menos 3 caracteres para pesquisar.')
      return
    }
    setValidation('')
    setParams({ nome: term })
    setRetry((value) => value + 1)
  }
  return (
    <main className="mobile-page professors-page">
      <AppHeader title="Professores" icon={ArrowLeft} to="/home" ariaLabel="Voltar ao início" />
      <div className="professors-content">
        <section className="professors-discovery">
          <div className="professors-discovery__hero">
            <h2>Busque professores sobre os quais você deseja saber mais.</h2>
            <img src={thinkingMascot} alt="" aria-hidden="true" />
          </div>
          <form className="professors-search" onSubmit={search} aria-busy={loading}>
            <div className="professors-search__row">
              <input id="professors-search-name" type="search" name="professor" aria-label="Nome ou sobrenome do professor" placeholder="Nome ou sobrenome" value={draft} maxLength={120} autoComplete="off" onChange={(event) => { setDraft(event.target.value); setValidation('') }} aria-describedby="professors-search-hint" aria-invalid={!!validation} />
              <button className="professors-search__submit" type="submit" disabled={loading} aria-label={loading ? 'Pesquisando professores' : 'Buscar professor'} title={loading ? 'Pesquisando...' : 'Buscar professor'}>
                <Search size={17} aria-hidden="true" />
              </button>
            </div>
            <span className="professors-search__hint" id="professors-search-hint">Use pelo menos 3 letras do nome ou sobrenome.</span>
            {validation && <p className="professors-search__error" role="alert">{validation}</p>}
          </form>
        </section>
        <section className="professors-results" aria-live="polite" aria-busy={loading}>
          {loading ? <p className="professors-intro" role="status">Buscando na UFSM...</p> : current?.error ? (
            <div className="professors-empty" role="alert"><p>{current.error}</p><button className="outline-button" onClick={() => setRetry((v) => v + 1)}>Tentar novamente</button></div>
          ) : current?.data ? (
            <>
              <div className="professors-results__heading"><h2>Resultados da busca</h2><span>{current.data.itens.length} encontrados</span></div>
              {!current.data.itens.length && <div className="professors-empty"><Search size={26} aria-hidden="true" /><h3>Nenhum professor encontrado</h3><p>Tente outra parte do nome ou confira a escrita.</p></div>}
              <ul className="professors-list">{current.data.itens.map((professor) => (
                <li key={professor.id}><Link to={`/professores/${professor.id}?nome=${encodeURIComponent(nome)}`}>
                  <span className="professor-avatar professor-avatar--small"><UserRound size={21} aria-hidden="true" /></span>
                  <span><strong>{professor.nome}</strong><small>Conhecer disciplinas e turmas</small></span><ArrowRight size={17} aria-hidden="true" />
                </Link></li>
              ))}</ul>
              {current.data.limite_busca && current.data.itens.length >= current.data.limite_busca && <p className="professors-intro">A UFSM retorna até 50 nomes. Especifique mais o nome para refinar a busca.</p>}
            </>
          ) : <section className="professors-search-preview" aria-labelledby="professors-preview-title">
            <h2 id="professors-preview-title">No perfil do professor</h2>
            <ul>
              <li><span className="professors-search-preview__icon"><BookOpen size={19} aria-hidden="true" /></span><div><strong>Disciplinas ministradas</strong><small>Consulte as matérias vinculadas ao docente.</small></div></li>
              <li><span className="professors-search-preview__icon"><CalendarDays size={19} aria-hidden="true" /></span><div><strong>Turmas ministradas</strong><small>Consulte os períodos, cursos e turmas do professor.</small></div></li>
            </ul>
          </section>}
        </section>
      </div>
      <BottomNav />
    </main>
  )
}
