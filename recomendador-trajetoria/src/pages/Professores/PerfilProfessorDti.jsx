import { BookOpen, ChevronDown } from 'lucide-react'
import MetricStrip from '../../components/MetricStrip/MetricStrip'

function periodo(turma) {
  const p = turma.periodo || {}
  return p.semestre ? `${p.ano}/${p.semestre}` : [p.ano, p.descricao].filter(Boolean).join(' · ') || 'Período não informado'
}

function TurmaDti({ turma }) {
  return (
    <li className="professor-dti-class">
      <div className="professor-dti-class__heading"><strong>{periodo(turma)}</strong><span>Turma {turma.codigoTurma}</span></div>
      <p>Curso {turma.cursoCodigo}{turma.papel?.descricao ? ` · ${turma.papel.descricao}` : ''}</p>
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
      <h2 className="section-title">Disciplinas e turmas</h2>
      {!groups.length && <div className="professors-empty"><BookOpen size={26} aria-hidden="true" /><p>Nenhuma turma informada pela UFSM para este professor.</p></div>}
      {groups.map((group) => (
        <details className="professor-discipline professor-discipline--dti" key={group.codigo}>
          <summary><span><small>{group.codigo}</small><strong>{group.nome}</strong><span>{group.turmas.length} {group.turmas.length === 1 ? 'turma' : 'turmas'}</span></span><ChevronDown size={19} aria-hidden="true" /></summary>
          <ul>{group.turmas.map((turma) => <TurmaDti key={turma.id} turma={turma} />)}</ul>
        </details>
      ))}
    </>
  )
}
