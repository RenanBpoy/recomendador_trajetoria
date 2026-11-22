const legacySettings = [
  { key: 'personal', title: 'Dados pessoais', subtitle: 'Nome, e-mail e nascimento' },
  { key: 'academic', title: 'Dados acadêmicos', subtitle: 'Curso, matrícula e PPC' },
  { key: 'privacy', title: 'Privacidade', subtitle: 'Senha de acesso' },
  { key: 'help', title: 'Ajuda e suporte', subtitle: 'Dúvidas sobre o aplicativo' },
]
const institutionalSettings = [
  { key: 'personal', title: 'Identificação', subtitle: 'Nome informado pela UFSM' },
  { key: 'academic', title: 'Dados acadêmicos', subtitle: 'Curso, matrícula e PPC oficiais' },
  { key: 'help', title: 'Ajuda e suporte', subtitle: 'Orientações e guia do aplicativo' },
]

export function getProfileSettings(institutional) {
  return institutional ? institutionalSettings : legacySettings
}

export function getProfileCapabilities(institutional) {
  return {
    canEditIdentity: !institutional,
    canManagePasswordAndEmail: !institutional,
    canUploadAvatar: !institutional,
    canChooseCurriculum: !institutional,
    canDeleteAccount: !institutional,
  }
}

export function requireLegacyProfileAction(institutional) {
  if (institutional) {
    throw new Error('Esta opção não está disponível para contas UFSM. Seus dados de acesso são gerenciados pela universidade.')
  }
}
