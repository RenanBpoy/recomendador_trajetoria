import { apiGet } from './api'
import { getAccessToken, getStoredAuth } from './auth'
import { cachedSessionRequest } from './sessionCache'

function load(path, options) {
  const user = getStoredAuth()?.usuario?.id || 'sem-usuario'
  return cachedSessionRequest(`${user}:professores:dti-v1:${path}`, () => apiGet(path, getAccessToken(), options))
}

export function buscarProfessores(nome = '', inicio = 0) {
  return load(`/professores?${new URLSearchParams({ nome, inicio, limite: 50 })}`, { showLoading: false })
}

export function obterProfessor(id) {
  return load(`/professores/${encodeURIComponent(id)}`)
}

export function obterResultadosTurma(professorId, turmaId) {
  return load(`/professores/${encodeURIComponent(professorId)}/turmas/${encodeURIComponent(turmaId)}/resultados`, { showLoading: false })
}
