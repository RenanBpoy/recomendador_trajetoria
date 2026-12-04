import { BookOpen, ChevronRight, Clock3, Hash, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import FormField from '../../components/FormField/FormField'
import AppNotice from '../../components/AppNotice/AppNotice'
import ConsultaLayout, { ConsultaEstado } from '../../components/ConsultaAcademica/ConsultaLayout'
import { useConsultaAcademica } from '../../hooks/useConsultaAcademica'
import thinkingMascot from '../../assets/img/thinking.png'
import './Disciplinas.css'
import { useStoredAuth } from '../../hooks/useStoredAuth'
import { isInstitutionalSession } from '../../services/academic'
import { isDisciplineCode } from '../../utils/disciplineSearch.mjs'

export default function Disciplinas({ diarios = false }) {
  const [params, setParams] = useSearchParams()
  const institutional = isInstitutionalSession(useStoredAuth())
  const [validation, setValidation] = useState('')
  const busca = params.get('busca') || ''
  const inicio = Math.max(0, Number(params.get('inicio')) || 0)
  const [draft, setDraft] = useState(busca)
  const activeSearch = institutional ? isDisciplineCode(busca) : busca.trim().length >= 3
  const query = new URLSearchParams({ busca: institutional ? busca.trim().toUpperCase() : busca, inicio: institutional ? 0 : inicio, limite: 30 })
  const path = diarios || activeSearch ? `/consultas/disciplinas?${query}` : null
  const { data, error, retry } = useConsultaAcademica(path, { showLoading: diarios })
  function handleSearch(event) {
    event.preventDefault()
    const term = institutional ? draft.trim().toUpperCase() : draft.trim()
    if (institutional ? !isDisciplineCode(term) : term.length < 3) {
      setValidation(institutional ? 'Informe o código completo, como ELC1080. A busca por nome não está disponível na DTI.' : 'Digite pelo menos 3 caracteres do nome ou código.')
      return
    }
    setValidation('')
    setParams({ busca: term })
    if (busca === term && !inicio) retry()
  }
  const base = diarios ? '/diarios-classe/disciplina' : '/disciplinas'
  if (!diarios) return (
    <ConsultaLayout title="Disciplinas" className="disciplines-page">
      <section className="disciplines-discovery" aria-labelledby="disciplines-discovery-title">
        <div className="disciplines-discovery__hero">
          <div><h2 id="disciplines-discovery-title">O que vamos consultar?</h2><p>{institutional ? 'Consulte uma disciplina pelo código oficial da UFSM.' : 'Busque uma disciplina pelo nome ou código.'}</p></div>
          <img src={thinkingMascot} alt="" aria-hidden="true" />
        </div>
        <form className="disciplines-search" role="search" onSubmit={handleSearch}>
          <label className="disciplines-search__label" htmlFor="disciplines-search">{institutional ? 'Código da disciplina' : 'Nome ou código da disciplina'}</label>
          <input id="disciplines-search" type="search" name="disciplina" placeholder={institutional ? 'Código da disciplina · Ex.: ELC1080' : 'Nome ou código da disciplina'} value={draft} maxLength={120} autoComplete="off" spellCheck={false} aria-describedby="disciplines-search-hint" aria-invalid={!!validation} onChange={(event) => { setDraft(event.target.value); setValidation('') }} />
          <button type="submit" aria-label="Pesquisar disciplina"><Search size={19} aria-hidden="true" /></button>
        </form>
        <p className="disciplines-search-hint" id="disciplines-search-hint">{institutional ? 'Use o código completo que aparece na matriz curricular. A DTI não oferece busca global por nome.' : 'Use pelo menos 3 caracteres do nome ou código.'}</p>
        {validation && <p className="disciplines-search-error" role="alert">{validation}</p>}
      </section>
      <section className="disciplines-results" aria-labelledby="disciplines-results-title" aria-busy={activeSearch && !data && !error}>
        <div className="disciplines-results__heading"><h2 id="disciplines-results-title">{activeSearch ? 'Resultado da busca' : 'Na consulta de disciplinas'}</h2>{activeSearch && data && <span>{data.itens.length} {data.itens.length === 1 ? 'encontrada' : 'encontradas'}</span>}</div>
        {!activeSearch ? <div className="disciplines-search-preview">
          <ul>
            <li><span><Hash size={19} aria-hidden="true" /></span><div><strong>Código oficial</strong><p>Encontre o código na sua matriz curricular e informe-o no campo acima.</p></div></li>
            <li><span><BookOpen size={19} aria-hidden="true" /></span><div><strong>Informações da disciplina</strong><p>Consulte o nome e os dados do catálogo {institutional ? 'oficial da UFSM' : 'acadêmico'}.</p></div></li>
            <li><span><Clock3 size={19} aria-hidden="true" /></span><div><strong>Carga horária e créditos</strong><p>Veja as informações disponíveis ao abrir uma disciplina.</p></div></li>
          </ul>
          <Link to="/grade">Consultar minha matriz <ChevronRight size={15} aria-hidden="true" /></Link>
        </div> : !data ? <ConsultaEstado error={error} retry={retry} /> : <>
          {!data.itens.length && <div className="disciplines-empty" role="status"><BookOpen size={27} aria-hidden="true" /><strong>Nenhuma disciplina encontrada</strong><p>{institutional ? 'Confira o código completo na sua matriz e tente novamente.' : 'Tente outra parte do nome ou do código.'}</p></div>}
          <ul className="disciplines-list">{data.itens.map((item) => (
            <li key={item.codigo}><Link to={`/disciplinas/${encodeURIComponent(item.codigo)}`}>
              <span className="disciplines-list__icon"><BookOpen size={19} aria-hidden="true" /></span>
              <span className="disciplines-list__copy"><small>{item.codigo}</small><strong>{item.nome}</strong></span>
              <ChevronRight className="disciplines-list__arrow" size={18} aria-hidden="true" />
            </Link></li>
          ))}</ul>
          {!institutional && (inicio > 0 || data.tem_mais) && <nav className="disciplines-pagination" aria-label="Páginas de disciplinas"><button type="button" disabled={!inicio} onClick={() => setParams({ busca, inicio: Math.max(0, inicio - 30) })}>Anterior</button><span aria-label={`Página ${Math.floor(inicio / 30) + 1}`}>{Math.floor(inicio / 30) + 1}</span><button type="button" disabled={!data.tem_mais} onClick={() => setParams({ busca, inicio: inicio + 30 })}>Próxima</button></nav>}
        </>}
      </section>
    </ConsultaLayout>
  )
  return <ConsultaLayout title={diarios ? 'Diários de classe' : 'Disciplinas'}>
    <p className="professors-intro">{diarios ? 'Primeiro escolha a disciplina. Depois, selecione o ano, semestre e turma do diário.' : 'Busque pelo nome ou código para conhecer a disciplina e os resultados das turmas.'}</p>
    <form className="professors-search" onSubmit={(event) => { event.preventDefault(); setParams({ busca: draft.trim() }); if (busca === draft.trim() && !inicio) retry() }}>
      <FormField label="Nome ou código da disciplina" name="disciplina" placeholder="Ex.: Sistemas Operacionais ou ELC1080" value={draft} maxLength={120} onChange={(event) => setDraft(event.target.value)} />
      <button type="submit" className="primary-button"><Search size={17} />Pesquisar</button>
    </form>
    {!data ? <ConsultaEstado error={error} retry={retry} /> : <>
      {!data.itens.length && <AppNotice>Nenhuma disciplina encontrada. Tente outra parte do nome.</AppNotice>}
      <ul className="professors-list">{data.itens.map((item) => <li key={item.codigo}><Link to={`${base}/${encodeURIComponent(item.codigo)}`}><span className="professor-avatar professor-avatar--small"><BookOpen size={21} /></span><span><strong>{item.nome}</strong><small>{item.codigo}</small></span><ChevronRight size={18} /></Link></li>)}</ul>
      {(inicio > 0 || data.tem_mais) && <nav className="professors-pagination" aria-label="Páginas de disciplinas"><button className="outline-button" disabled={!inicio} onClick={() => setParams({ busca, inicio: Math.max(0, inicio - 30) })}>Anterior</button><span>{Math.floor(inicio / 30) + 1}</span><button className="outline-button" disabled={!data.tem_mais} onClick={() => setParams({ busca, inicio: inicio + 30 })}>Próxima</button></nav>}
    </>}
  </ConsultaLayout>
}
