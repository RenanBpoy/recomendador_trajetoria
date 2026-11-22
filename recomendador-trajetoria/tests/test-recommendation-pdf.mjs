import assert from 'node:assert/strict'
import test from 'node:test'
import { buildRecommendationPdf } from '../src/utils/recommendationPdf.mjs'

export function sampleRecommendation(count = 5, long = false) {
  return {
    titulo: 'O Salomão preparou este semestre para você',
    mensagem: 'Escolhi disciplinas para sua próxima etapa, considerando pendências, horários e seu avanço na grade.',
    contexto: { ano_alvo: 2026, semestre_alvo: 2, semestre_curricular: 4, curso_codigo: '314', ppc_ano: 2009 },
    horas_semanais: count * 3.9, limite_horas_semanais: 24, carga_horaria_total: count * 60,
    disciplinas: Array.from({ length: count }, (_, i) => ({
      disciplina_codigo: `ELC${1066 + i}`,
      oferta_disciplina_codigo: i === 0 ? 'UFSM00052' : `ELC${1066 + i}`,
      disciplina_nome: ['Eletrônica Aplicada', 'Estruturas de Dados "A"', 'Introdução à Ciência da Informação',
        'Matemática Discreta', 'Laboratório de Programação II'][i % 5],
      horas_semanais: 3.9, carga_horaria: 60,
      nivel_risco: i === 2 ? 'desconhecido' : 'baixo',
      taxa_reprovacao: i === 2 ? null : 16.56,
      justificativa: long
        ? 'Esta disciplina recupera uma pendência anterior. Seu desempenho recente e a carga compatível permitem incluí-la sem ultrapassar os limites da análise. '.repeat(20)
        : 'Esta disciplina recupera uma pendência anterior e cabe nos horários disponíveis, sem ultrapassar a carga semanal calculada.',
      dedicacao_extraclasse: { titulo: 'Tempo de dedicação média',
        descricao: 'Os alunos estimam um esforço médio de 2h semanais.' },
      alertas: [],
      horarios: [
        { dia_semana: i % 5 + 1, hora_inicio: '08:30:00', hora_fim: '10:30:00' },
        { dia_semana: (i + 2) % 5 + 1, hora_inicio: '14:30:00', hora_fim: '16:30:00' },
      ],
    })),
    alertas: ['A DTI não tem regras de pré-requisito cadastradas para este PPC; não é possível garantir a verificação formal.'],
  }
}

test('creates a vector PDF without changing the recommendation snapshot', () => {
  const sample = sampleRecommendation()
  const original = JSON.stringify(sample)
  const doc = buildRecommendationPdf(sample, { now: new Date('2026-11-22T15:00:00Z') })
  assert.equal(JSON.stringify(sample), original)
  assert.ok(doc.getNumberOfPages() >= 2)
  assert.equal(Math.round(doc.internal.pageSize.getWidth()), 297)
  assert.ok(doc.output().startsWith('%PDF-'))
})

test('handles an empty recommendation', () => {
  const sample = sampleRecommendation(0)
  sample.alertas = []
  assert.equal(buildRecommendationPdf(sample).getNumberOfPages(), 1)
})

test('long justifications and many subjects flow to multiple pages', () => {
  assert.ok(buildRecommendationPdf(sampleRecommendation(12, true)).getNumberOfPages() > 5)
})

test('includes late evening and weekend meetings without truncating the time range', () => {
  const sample = sampleRecommendation(1)
  sample.disciplinas[0].horarios = [
    { dia_semana: 6, hora_inicio: '19:30:00', hora_fim: '22:45:00' },
    { dia_semana: 7, hora_inicio: '07:15:00', hora_fim: '08:15:00' },
  ]
  assert.ok(buildRecommendationPdf(sample).getNumberOfPages() >= 2)
})

test('invalid time does not silently produce a misleading schedule', () => {
  const sample = sampleRecommendation(1)
  sample.disciplinas[0].horarios[0].hora_fim = '99:99'
  assert.throws(() => buildRecommendationPdf(sample), /horário inválido/)
  assert.throws(() => buildRecommendationPdf(null), /recomendação disponível/)
})
