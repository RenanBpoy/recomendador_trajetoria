import { jsPDF } from 'jspdf'
import { formatRoundedHours } from './hours.js'

const MARGIN = 14
const WIDTH = 297
const HEIGHT = 210
const CONTENT = WIDTH - MARGIN * 2
const BOTTOM = HEIGHT - 16
const NAVY = '#123047'
const MUTED = '#526779'
const CYAN = '#007f91'
const COLORS = ['#b5eee0', '#d6c6f5', '#f7c9d8', '#c1e5f6', '#f2dcad', '#f5cfb9', '#ddcced', '#d7e6bf']
const DAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
const RISKS = { baixo: 'Baixo risco', medio: 'Médio risco', alto: 'Alto risco', desconhecido: 'Sem dados de risco' }

function clean(value) {
  return String(value ?? '').normalize('NFC')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
}

function minutes(value) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(value))
  if (!match) return null
  const hour = Number(match[1]), minute = Number(match[2])
  return hour <= 23 && minute < 60 ? hour * 60 + minute : null
}

function clock(value) {
  return `${Math.floor(value / 60)}h${String(value % 60).padStart(2, '0')}`
}

function period(data) {
  const context = data.contexto || {}
  return `${context.ano_alvo || '----'}/${context.semestre_alvo || '-'}`
}

export function buildRecommendationPdf(recommendation, { now = new Date() } = {}) {
  if (!recommendation || !Array.isArray(recommendation.disciplinas)) {
    throw new Error('Não há uma recomendação disponível para exportar.')
  }
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `Recomendação do Salomão - ${period(recommendation)}`, author: 'Salomão' })
  const disciplines = recommendation.disciplinas
  let y = 0
  const write = (text, x, top, { size = 10, bold = false, color = NAVY, width = CONTENT } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(color)
    const lines = doc.splitTextToSize(clean(text), width)
    doc.text(lines, x, top)
    return lines.length * size * 0.43
  }
  const header = (subtitle) => {
    doc.setFillColor(NAVY)
    doc.rect(0, 0, WIDTH, 21, 'F')
    write('SALOMÃO', MARGIN, 10, { size: 13, bold: true, color: '#ffffff' })
    write(subtitle, MARGIN, 16, { size: 9, color: '#b5e7ee' })
    write(period(recommendation), WIDTH - MARGIN - 30, 12, { size: 13, bold: true, color: '#ffffff', width: 30 })
    y = 31
  }
  const nextPage = (subtitle = 'Disciplinas e justificativas') => {
    doc.addPage()
    header(subtitle)
  }
  const ensure = (height, subtitle) => {
    if (y + height > BOTTOM) nextPage(subtitle)
  }
  const paragraph = (text, options = {}) => {
    const { size = 10, bold = false, color = MUTED } = options
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    const lines = doc.splitTextToSize(clean(text), CONTENT - 2)
    const lineHeight = size * 0.43
    for (const line of lines) {
      ensure(lineHeight + 2, options.subtitle)
      write(line, MARGIN + 1, y, { size, bold, color })
      y += lineHeight
    }
    y += 2
  }
  const heading = (text, subtitle) => {
    ensure(18, subtitle)
    y += 2
    paragraph(text, { size: 13, bold: true, color: NAVY, subtitle })
    y += 1
  }

  header('Planejamento acadêmico | Recomendação sugerida')
  write('Recomendação de disciplinas e horários', MARGIN, y, { size: 19, bold: true })
  y += 8
  paragraph(recommendation.mensagem || 'Confira o cronograma e os motivos para cada disciplina.', { size: 10 })
  const context = recommendation.contexto || {}
  paragraph(`Curso ${context.curso_codigo || '-'} | PPC ${context.ppc_ano || '-'} | Referência curricular: ${context.semestre_curricular || '-'}º semestre`, { size: 8 })
  const metrics = [
    `${disciplines.length} disciplinas`,
    `${formatRoundedHours(recommendation.horas_semanais)} h por semana`,
    `${recommendation.carga_horaria_total || 0} h curriculares`,
    `Limite: ${formatRoundedHours(recommendation.limite_horas_semanais)} h/semana`,
  ]
  const metricWidth = (CONTENT - 12) / 4
  metrics.forEach((metric, index) => {
    const x = MARGIN + index * (metricWidth + 4)
    doc.setFillColor('#edf6f8')
    doc.roundedRect(x, y, metricWidth, 12, 2, 2, 'F')
    write(metric, x + 4, y + 8, { size: 10, bold: true, color: CYAN, width: metricWidth - 8 })
  })
  y += 21
  const entries = disciplines.flatMap((item, index) => (item.horarios || []).map((slot) => ({
    code: item.oferta_disciplina_codigo || item.disciplina_codigo,
    day: Number(slot.dia_semana), start: minutes(slot.hora_inicio), end: minutes(slot.hora_fim),
    index,
  })))
  if (entries.some((entry) => !Number.isInteger(entry.day) || entry.day < 1 || entry.day > 7 ||
      entry.start == null || entry.end == null || entry.end <= entry.start)) {
    throw new Error('Há um horário inválido na recomendação. Atualize a análise antes de exportar.')
  }
  const start = Math.floor(Math.min(510, ...entries.map((entry) => entry.start)) / 30) * 30
  const end = Math.ceil(Math.max(1110, ...entries.map((entry) => entry.end)) / 30) * 30
  const dayCount = Math.max(5, ...entries.map((entry) => entry.day))
  const chartHeight = 84
  ensure(chartHeight + 18, 'Cronograma semanal')
  write('Cronograma sugerido', MARGIN, y, { size: 12, bold: true })
  y += 6
  const top = y + 9
  const left = MARGIN + 17
  const columnWidth = (CONTENT - 17) / dayCount
  const position = (minute) => top + (minute - start) / (end - start) * chartHeight
  doc.setFillColor('#edf6f8')
  doc.rect(left, y, CONTENT - 17, 9, 'F')
  for (let day = 1; day <= dayCount; day += 1) {
    write(DAYS[day - 1], left + (day - 1) * columnWidth + 3, y + 6, { size: 9, bold: true })
    doc.setDrawColor('#dce5ea')
    doc.setLineWidth(0.2)
    doc.line(left + (day - 1) * columnWidth, top, left + (day - 1) * columnWidth, top + chartHeight)
  }
  doc.line(left + CONTENT - 17, top, left + CONTENT - 17, top + chartHeight)
  for (let minute = start; minute <= end; minute += 60) {
    doc.setDrawColor('#e2e9ed')
    doc.line(left, position(minute), WIDTH - MARGIN, position(minute))
    write(clock(minute), MARGIN, position(minute) + 2, { size: 7, color: MUTED, width: 15 })
  }
  // Eventos do mesmo dia que se sobrepõem ficam lado a lado, não um sobre o outro.
  for (let day = 1; day <= dayCount; day += 1) {
    const events = entries.filter((entry) => entry.day === day).sort((a, b) => a.start - b.start)
    const lanes = []
    const placed = events.map((entry) => {
      let lane = lanes.findIndex((until) => until <= entry.start)
      if (lane < 0) lane = lanes.length
      lanes[lane] = entry.end
      return { ...entry, lane }
    })
    const lanesCount = Math.max(1, lanes.length)
    for (const event of placed) {
      const boxWidth = columnWidth / lanesCount - 2
      const x = left + (day - 1) * columnWidth + event.lane * (columnWidth / lanesCount) + 1
      const boxTop = position(event.start) + 0.5
      const boxHeight = Math.max(2, position(event.end) - boxTop - 0.5)
      doc.setFillColor(COLORS[event.index % COLORS.length])
      doc.roundedRect(x, boxTop, boxWidth, boxHeight, 1, 1, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      const font = Math.min(boxHeight < 6 ? 5.5 : 8,
        8 * (boxWidth - 3) / Math.max(1, doc.getTextWidth(clean(event.code))))
      const titleHeight = write(event.code, x + 1.5, boxTop + Math.min(4, boxHeight - 0.5),
        { size: font, bold: true, width: boxWidth - 3 })
      if (boxHeight > titleHeight + 7) {
        write(`${clock(event.start)} - ${clock(event.end)}`, x + 1.5, boxTop + titleHeight + 6,
          { size: 7, width: boxWidth - 3 })
      }
    }
  }
  y = top + chartHeight + 7
  paragraph(disciplines.length
    ? 'Códigos das ofertas no cronograma. Nomes completos e todos os encontros estão nas páginas seguintes.'
    : 'Nenhuma disciplina foi recomendada neste período.', { size: 8 })
  paragraph('Esta é uma sugestão de planejamento, não uma confirmação de matrícula.', { size: 8 })

  if (disciplines.length) {
    nextPage()
    disciplines.forEach((item, index) => {
      const code = item.oferta_disciplina_codigo || item.disciplina_codigo
      ensure(43)
      heading(`${index + 1}. ${code} | ${item.disciplina_nome}`)
      const rate = Number.isFinite(item.taxa_reprovacao)
        ? `${item.taxa_reprovacao.toLocaleString('pt-BR')}% de reprovação histórica`
        : 'Sem dados históricos de reprovação'
      paragraph(`${RISKS[item.nivel_risco] || RISKS.desconhecido} | ${rate} | ${formatRoundedHours(item.horas_semanais)} h por semana`,
        { size: 10, color: CYAN })
      if (code !== item.disciplina_codigo) {
        paragraph(`Oferta equivalente para ${item.disciplina_codigo} no PPC.`, { size: 9 })
      }
      const meetings = (item.horarios || []).map((slot) => (
        `${DAYS[slot.dia_semana - 1]}: ${clock(minutes(slot.hora_inicio))} - ${clock(minutes(slot.hora_fim))}`
      )).join(' | ')
      paragraph(meetings || 'Sem encontros informados.', { size: 9 })
      ensure(18)
      paragraph('Por que o Salomão recomendou esta disciplina?', { bold: true, color: NAVY })
      paragraph(item.justificativa || (item.motivos || []).join(' ') || 'Sem justificativa informada.')
      if (item.dedicacao_extraclasse) {
        paragraph(`${item.dedicacao_extraclasse.titulo}: ${item.dedicacao_extraclasse.descricao}`, { size: 9 })
      }
      for (const alert of item.alertas || []) paragraph(`Atenção: ${alert}`, { size: 9 })
      y += 4
      doc.setDrawColor('#dce5ea')
      doc.line(MARGIN, y, WIDTH - MARGIN, y)
      y += 6
    })
  }
  const alerts = recommendation.alertas || []
  if (alerts.length) {
    heading('Observações da análise', 'Observações da análise')
    for (const alert of alerts) paragraph(`- ${alert}`, { size: 9, subtitle: 'Observações da análise' })
  }
  const totalPages = doc.getNumberOfPages()
  const date = now.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor('#dce5ea')
    doc.line(MARGIN, HEIGHT - 12, WIDTH - MARGIN, HEIGHT - 12)
    write(`Salomão | Exportado em ${date} | Horário de Brasília`, MARGIN, HEIGHT - 7, { size: 8, color: MUTED })
    write(`${page} / ${totalPages}`, WIDTH - MARGIN - 20, HEIGHT - 7, { size: 8, color: MUTED, width: 20 })
  }
  return doc
}

export async function downloadRecommendationPdf(recommendation) {
  const doc = buildRecommendationPdf(recommendation)
  const { ano_alvo: year, semestre_alvo: semester } = recommendation.contexto || {}
  const filename = `recomendacao-salomao-${Number(year) || 'atual'}-${Number(semester) || 'semestre'}.pdf`
  await doc.save(filename, { returnPromise: true })
}
