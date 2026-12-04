export default function DisciplinaProfessor({ disciplina }) {
  return (
    <article className="professor-discipline">
      <header><span>{disciplina.codigo}</span><h3>{disciplina.nome}</h3></header>
      <details>
        <summary>Ver {disciplina.turmas.length} {disciplina.turmas.length === 1 ? 'turma' : 'turmas'}</summary>
        <ul>{disciplina.turmas.map((turma) => (
          <li key={turma.id}>
            <div><strong>{turma.ano}/{turma.semestre} · {turma.codigo_turma}</strong></div>
            {turma.compartilhada && <small>Turma compartilhada com outros docentes</small>}
          </li>
        ))}</ul>
      </details>
    </article>
  )
}
