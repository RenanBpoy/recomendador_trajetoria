import { apiDelete, apiGet, apiPatch, apiPut, apiUpload } from './api'
import {
  getAccessToken,
  clearAuthSession,
  getStoredAuth,
  updateStoredProfile,
  updateStoredUser,
} from './auth'
import { invalidateAcademicCache, isInstitutionalSession } from './academic'
import { requireLegacyProfileAction } from '../utils/profileCapabilities.mjs'
import { cachedSessionRequest, clearSessionCache, setSessionCache } from './sessionCache'

const PROFILE_TTL = 10 * 60 * 1000

function profileCacheKey() {
  const auth = getStoredAuth()
  return `${auth?.usuario?.id || auth?.perfil?.id || 'sem-usuario'}:profile:current:mascot-v1`
}

function syncProfile(profile) {
  updateStoredProfile(profile)
  setSessionCache(profileCacheKey(), profile, PROFILE_TTL)
  return profile
}

export function getCurrentProfile({ force = false } = {}) {
  return cachedSessionRequest(
    profileCacheKey(),
    () => apiGet('/perfil', getAccessToken()).then(syncProfile),
    { ttlMs: PROFILE_TTL, force },
  )
}

export async function saveSelectedCurriculum(ppcId) {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const profile = await apiPut('/perfil/ppc', { ppc_id: Number(ppcId) }, getAccessToken())
  invalidateAcademicCache()
  return syncProfile(profile)
}

export async function updatePersonalData(data) {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const profile = await apiPatch('/perfil/dados-pessoais', data, getAccessToken())
  return syncProfile(profile)
}

export async function requestEmailChange(email) {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const result = await apiPut('/perfil/email', { email }, getAccessToken())
  if (!result.confirmacao_necessaria) updateStoredUser({ email: result.email_solicitado })
  return result
}

export function updatePassword(senha, confirmacaoSenha) {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  return apiPut(
    '/perfil/senha',
    { senha, confirmacao_senha: confirmacaoSenha },
    getAccessToken(),
  )
}

export async function uploadAvatar(file) {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const profile = await apiUpload('/perfil/avatar', file, getAccessToken())
  return syncProfile(profile)
}

export async function deleteAvatar() {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const profile = await apiDelete('/perfil/avatar', getAccessToken())
  return syncProfile(profile)
}

export async function resetFirstAccessProgress() {
  const result = await apiDelete('/primeiro-acesso/progresso', getAccessToken())
  clearSessionCache()
  return result
}

export async function deleteAccount() {
  requireLegacyProfileAction(isInstitutionalSession(getStoredAuth()))
  const result = await apiDelete('/perfil/conta?confirmacao=EXCLUIR', getAccessToken())
  clearAuthSession()
  return result
}



export async function saveMascotAvatar(avatarId) {
  const profile = await apiPut('/perfil/avatar-mascote', { avatar_mascote: avatarId }, getAccessToken())
  return syncProfile(profile)
}
