import { useState } from 'react'
import { BookOpen, ChevronDown, ChartColumn } from 'lucide-react'
import MetricStrip from '../../components/MetricStrip/MetricStrip'
import { obterResultadosTurma } from '../../services/professores'
import { taxa } from '../../utils/professores'

function periodo(turma) {
  const p = turma.periodo || {}
  return p.semestre ? `${p.ano}/${p.semestre}` : [p.ano, p.descricao].filter(Boolean).join(' · ') || 'Período não informado'
}

function TurmaDti({ turma, professorId }) {
  const [state, setState] = useState({ loading: false, data: null, error: '' })
  const [open, setOpen] = useState(false)
  async function showResults() {
    setOpen(true)
    setState({ loading: true, data: null, error: '' })
    try {
      const data = await obterResultadosTurma(professorId, turma.id)
      setState({ loading: false, data, error: '' })
    } catch (error) {
      setState({ loading: false, data: null, error: error.message })
    }
  }
  return (
    <li className="professor-dti-class">
      <div className="professor-dti-class__heading"><strong>{periodo(turma)}</strong><span>Turma {turma.codigoTurma}</span></div>
      <p>Curso {turma.cursoCodigo}{turma.papel?.descricao ? ` · ${turma.papel.descricao}` : ''}</p>
      {!open ? <button className="professor-results-button" onClick={showResults}><ChartColumn size={15} aria-hidden="true" />Ver resultados da turma</button> : (
        <div className="professor-class-results" aria-live="polite">
          {state.loading ? <p role="status">Consultando resultados...</p> : state.error ? <div role="alert"><p>{state.error}</p><button className="professor-results-button" onClick={showResults}>Tentar novamente</button></div> : state.data && (
            state.data.resultados_avaliados > 0 ? <>
              <strong>{taxa(state.data.taxa_aprovacao)} <small>de aprovação</small></strong>
              <p>{state.data.aprovados} aprovações · {state.data.reprovados} reprovações</p>
              <p>{state.data.reprovacoes_por_nota} por nota · {state.data.reprovacoes_por_frequencia} por frequência</p>
              {state.data.outros_resultados > 0 && <p>{state.data.outros_resultados} outros registros fora do cálculo.</p>}
            </> : <p>A UFSM ainda não tem aprovações ou reprovações registradas nesta turma.</p>
          )}
        </div>
      )}
    </li>
  )
}

export default function PerfilProfessorDti({ data }) {
  const groups = Object.values(data.turmas.reduce((all, turma) => {
    const code = turma.disciplinaCodigo
    const group = all[code] ||= { codigo: code, nome: turma.disciplinaNome, turmas: [] }
    group.turmas.push(turma)
    return all
  }, {}))
  return (
    <>
      <MetricStrip items={[{ value: groups.length, label: 'disciplinas' }, { value: data.turmas.length, label: 'turmas' }]} />
      <p className="professors-intro">Encontrei estas turmas na UFSM. Abra uma disciplina para consultar os resultados de cada turma.</p>
      <h2 className="section-title">Disciplinas e turmas</h2>
      {!groups.length && <div className="professors-empty"><BookOpen size={26} aria-hidden="true" /><p>Nenhuma turma informada pela UFSM para este professor.</p></div>}
      {groups.map((group) => (
        <details className="professor-discipline professor-discipline--dti" key={group.codigo}>
          <summary><span><small>{group.codigo}</small><strong>{group.nome}</strong><span>{group.turmas.length} {group.turmas.length === 1 ? 'turma' : 'turmas'}</span></span><ChevronDown size={19} aria-hidden="true" /></summary>
          <ul>{group.turmas.map((turma) => <TurmaDti key={turma.id} turma={turma} professorId={data.id} />)}</ul>
        </details>
      ))}
      {!!groups.length && <p className="professors-intro">Os resultados são da turma e podem incluir atuação de outros docentes. Não são uma avaliação do professor.</p>}
    </>
  )
}
