import { apiGet } from './api'
import { getStoredAuth, getAccessToken } from './auth'
import { cachedSessionRequest } from './sessionCache'

export function carregarConsulta(path, options) {
  // Não persistir diários identificáveis no cache de sessão do navegador.
  if (path.startsWith('/diarios-classe/')) return apiGet(path, getAccessToken())
  return cachedSessionRequest(`${getStoredAuth()?.usuario?.id}:consulta:dti-catalogo-v1:${path}`, () => apiGet(path, getAccessToken(), options))
}
