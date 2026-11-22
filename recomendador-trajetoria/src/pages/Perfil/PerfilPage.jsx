import { CircleHelp, CircleUserRound, GraduationCap, LockKeyhole, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppHeader from '../../components/AppHeader/AppHeader'
import BottomNav from '../../components/BottomNav/BottomNav'
import FormField from '../../components/FormField/FormField'
import MetricStrip from '../../components/MetricStrip/MetricStrip'
import ProfileAvatar from '../../components/ProfileAvatar/ProfileAvatar'
import MascotAvatarPicker from '../../components/MascotAvatarPicker/MascotAvatarPicker'
import { getMascotAvatar } from '../../utils/mascotAvatars'
import ProfileDialog from '../../components/ProfileDialog/ProfileDialog'
import AppNotice from '../../components/AppNotice/AppNotice'
import ProfileGuide from '../../components/ProfileGuide/ProfileGuide'
import { useAcademicProgress } from '../../hooks/useAcademicProgress'
import { useStoredAuth } from '../../hooks/useStoredAuth'
import { isInstitutionalSession, listCourseCurricula } from '../../services/academic'
import { signOut } from '../../services/auth'
import { restartFirstAccessGuide, restartProfileGuide } from '../../services/firstAccessGuide'
import {
  getCurrentProfile,
  deleteAccount,
  requestEmailChange,
  resetFirstAccessProgress,
  saveSelectedCurriculum,
  updatePassword,
  updatePersonalData,
  uploadAvatar,
} from '../../services/profile'
import { getProfileCapabilities, getProfileSettings } from '../../utils/profileCapabilities.mjs'
import './Perfil.css'

const showDevelopmentTools = import.meta.env.DEV
  && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

const settingIcons = { personal: CircleUserRound, academic: GraduationCap, privacy: LockKeyhole, help: CircleHelp }

function courseName(code) {
  if (code === '314') return 'Sistemas de Informação'
  if (code === '307') return 'Ciência da Computação'
  return `Curso ${code || 'não identificado'}`
}

function firstName(name) {
  return String(name || 'Estudante').trim().split(/\s+/)[0]
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

function PerfilPage() {
  const navigate = useNavigate()
  const auth = useStoredAuth()
  const institutional = isInstitutionalSession(auth)
  const capabilities = getProfileCapabilities(institutional)
  const { profile: progressProfile, curriculum, summary, loading } = useAcademicProgress()
  const profile = auth?.perfil || progressProfile
  const [curricula, setCurricula] = useState([])
  const [selectedPpcId, setSelectedPpcId] = useState(() => String(auth?.perfil?.ppc_id || ''))
  const [savingPpc, setSavingPpc] = useState(false)
  const [ppcFeedback, setPpcFeedback] = useState('')
  const [ppcError, setPpcError] = useState('')
  const [activePanel, setActivePanel] = useState(null)
  const [busyAction, setBusyAction] = useState('')
  const [panelFeedback, setPanelFeedback] = useState('')
  const [panelError, setPanelError] = useState('')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarFeedback, setAvatarFeedback] = useState('')
  const [avatarError, setAvatarError] = useState('')
  const [personalForm, setPersonalForm] = useState({ nome: '', data_nascimento: '' })
  const [email, setEmail] = useState('')
  const [passwordForm, setPasswordForm] = useState({ senha: '', confirmacao_senha: '' })
  const [showResetConfirmation, setShowResetConfirmation] = useState(false)
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')

  useEffect(() => {
    let active = true
    if (!auth?.usuario?.id) return () => { active = false }
    getCurrentProfile()
      .catch((requestError) => {
        if (active) setAvatarError(requestError.message || 'Não foi possível atualizar os dados do perfil.')
      })
    return () => { active = false }
  }, [auth?.usuario?.id])

  useEffect(() => {
    let active = true
    if (institutional || !profile?.curso_codigo) return () => { active = false }

    listCourseCurricula(profile.curso_codigo)
      .then((items) => {
        if (!active) return
        setCurricula(items)
        if (!profile?.ppc_id && items.length === 1) setSelectedPpcId(String(items[0].id))
      })
      .catch((requestError) => {
        if (active) setPpcError(requestError.message || 'Não foi possível carregar os PPCs do curso.')
      })
    return () => { active = false }
  }, [institutional, profile?.curso_codigo, profile?.ppc_id])

  function openPanel(panel) {
    if (panel === 'privacy' && !capabilities.canManagePasswordAndEmail) return
    setPanelFeedback('')
    setPanelError('')
    setActivePanel(panel)
    setShowResetConfirmation(false)
    setShowDeleteConfirmation(false)
    setDeleteConfirmation('')
    if (panel === 'personal') {
      setPersonalForm({
        nome: profile?.nome || '',
        data_nascimento: profile?.data_nascimento || '',
      })
      setEmail(auth?.usuario?.email || '')
    }
    if (panel === 'privacy') setPasswordForm({ senha: '', confirmacao_senha: '' })
    if (panel === 'academic') {
      setSelectedPpcId(String(profile?.ppc_id || (curricula.length === 1 ? curricula[0].id : '')))
      setPpcFeedback('')
    }
  }

  async function handleSavePpc() {
    if (!capabilities.canChooseCurriculum || !selectedPpcId) return
    setSavingPpc(true)
    setPpcError('')
    setPpcFeedback('')
    try {
      await saveSelectedCurriculum(selectedPpcId)
      setPpcFeedback('PPC salvo. A grade e os progressos já usam essa versão.')
    } catch (requestError) {
      setPpcError(requestError.message || 'Não foi possível salvar o PPC.')
    } finally {
      setSavingPpc(false)
    }
  }

  async function handlePersonalSubmit(event) {
    event.preventDefault()
    if (!capabilities.canEditIdentity) return
    setBusyAction('personal')
    setPanelError('')
    setPanelFeedback('')
    try {
      await updatePersonalData(personalForm)
      setPanelFeedback('Nome e data de nascimento atualizados.')
    } catch (requestError) {
      setPanelError(requestError.message || 'Não foi possível atualizar os dados pessoais.')
    } finally {
      setBusyAction('')
    }
  }

  async function handleEmailSubmit(event) {
    event.preventDefault()
    if (!capabilities.canManagePasswordAndEmail) return
    setBusyAction('email')
    setPanelError('')
    setPanelFeedback('')
    try {
      const result = await requestEmailChange(email)
      setPanelFeedback(result.confirmacao_necessaria
        ? 'Enviamos a confirmação para o novo e-mail. O endereço atual continua válido até a confirmação.'
        : 'E-mail atualizado com sucesso.')
    } catch (requestError) {
      setPanelError(requestError.message || 'Não foi possível alterar o e-mail.')
    } finally {
      setBusyAction('')
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    if (!capabilities.canManagePasswordAndEmail) return
    setBusyAction('password')
    setPanelError('')
    setPanelFeedback('')
    try {
      const result = await updatePassword(passwordForm.senha, passwordForm.confirmacao_senha)
      setPasswordForm({ senha: '', confirmacao_senha: '' })
      setPanelFeedback(result.mensagem || 'Senha atualizada com sucesso.')
    } catch (requestError) {
      setPanelError(requestError.message || 'Não foi possível alterar a senha.')
    } finally {
      setBusyAction('')
    }
  }

  async function handleAvatarSelect(file) {
    if (!capabilities.canUploadAvatar) return
    setAvatarError('')
    setAvatarFeedback('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Escolha uma imagem JPG, PNG ou WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('A foto deve ter no máximo 5 MB.')
      return
    }
    setAvatarBusy(true)
    try {
      await uploadAvatar(file)
      setAvatarFeedback('Foto do perfil atualizada.')
    } catch (requestError) {
      setAvatarError(requestError.message || 'Não foi possível enviar a foto.')
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleLogout() {
    await signOut().catch(() => {})
    navigate('/login', { replace: true })
  }

  async function handleDeleteAccount(event) {
    event.preventDefault()
    if (!capabilities.canDeleteAccount || busyAction || deleteConfirmation !== 'EXCLUIR') return
    setBusyAction('delete-account')
    setPanelError('')
    try {
      await deleteAccount()
      navigate('/login', { replace: true })
    } catch (requestError) {
      setPanelError(requestError.message || 'Não foi possível excluir a conta. Tente novamente.')
    } finally {
      setBusyAction('')
    }
  }

  function handleRestartFirstAccessGuide() {
    const userId = auth?.usuario?.id || profile?.id
    if (!userId) return
    setActivePanel(null)
    restartFirstAccessGuide(userId)
    navigate('/home')
  }

  async function handleResetFirstAccessProgress() {
    const userId = auth?.usuario?.id || profile?.id
    if (!showDevelopmentTools || !userId || busyAction) return
    setBusyAction('reset-first-access')
    setPanelError('')
    setPanelFeedback('')
    try {
      await resetFirstAccessProgress()
      restartFirstAccessGuide(userId)
      restartProfileGuide(userId)
      setShowResetConfirmation(false)
      setActivePanel(null)
      navigate('/home')
    } catch (requestError) {
      setPanelError(requestError.message || 'Não foi possível limpar os dados do primeiro acesso.')
    } finally {
      setBusyAction('')
    }
  }

  const totalDisciplines = summary.approved + summary.pending + summary.failed
  const selectedCurriculum = curricula.find((item) => String(item.id) === String(profile?.ppc_id))

  return (
    <main className="mobile-page profile-page">
      <AppHeader title="Perfil" />
      <div className="profile-page__content">
        <section className="profile-identity">
          <ProfileAvatar name={profile?.nome} url={getMascotAvatar(profile?.avatar_mascote)?.src || profile?.avatar_url} mascot={Boolean(profile?.avatar_mascote)} busy={avatarBusy} onChoose={() => { setAvatarFeedback(''); setAvatarError(''); setActivePanel('avatar') }} readOnly={!capabilities.canUploadAvatar} onSelect={handleAvatarSelect} />
          <div>
            <h2>{firstName(profile?.nome)}</h2>
            <p>{curriculum?.curso_nome || courseName(profile?.curso_codigo)}</p>
            <span>{profile?.matricula || '—'}</span>
            <button type="button" onClick={() => openPanel('personal')}>{institutional ? 'Ver identificação' : 'Editar perfil'}</button>
          </div>
        </section>
        {avatarFeedback && <p className="profile-page__notice is-success" role="status">{avatarFeedback}</p>}
        {avatarError && <p className="profile-page__notice is-error" role="alert">{avatarError}</p>}

        <section className="course-progress">
          <div><span>Progresso no curso</span><strong>{loading ? '...' : `${summary.percentage}% concluído`}</strong></div>
          <div className="progress-track"><span style={{ width: `${summary.percentage}%` }} /></div>
        </section>

        <MetricStrip
          title="Resumo acadêmico"
          items={[
            { value: `${summary.approved}/${totalDisciplines || 0}`, label: 'disciplinas', tone: 'green' },
            { value: String(summary.remainingHours), label: 'horas restantes', tone: 'cyan' },
            { value: curriculum?.ano_versao || '—', label: 'PPC', tone: 'yellow' },
          ]}
        />

        <section className="account-settings">
          <h2>{institutional ? 'Seu perfil' : 'Conta'}</h2>
          <div>
            {getProfileSettings(institutional).map(({ key, title, subtitle }) => {
              const Icon = settingIcons[key]
              return (
              <button key={key} data-profile-guide={key} type="button" onClick={() => openPanel(key)}>
                <span className="account-settings__icon"><Icon size={15} /></span>
                <span className="account-settings__copy"><strong>{title}</strong><small>{subtitle}</small></span>
                <b>›</b>
              </button>
            )})}
          </div>
        </section>

        <button className="danger-button profile-page__logout" type="button" onClick={handleLogout}>Sair da conta</button>
      </div>
      <BottomNav active="perfil" />
      <ProfileGuide userId={auth?.usuario?.id || profile?.id} institutional={institutional} />

      {activePanel === 'avatar' && (
        <MascotAvatarPicker selected={profile?.avatar_mascote || null}
          onClose={() => setActivePanel(null)}
          onSaved={() => { setActivePanel(null); setAvatarFeedback('Seu avatar do Salomão foi salvo.') }} />
      )}

      {activePanel === 'personal' && (institutional ? (
        <ProfileDialog title="Identificação" subtitle="Informações fornecidas pela UFSM." onClose={() => setActivePanel(null)}>
          <dl className="profile-dialog__facts">
            <div><dt>Nome completo</dt><dd>{profile?.nome || 'Não informado pela UFSM'}</dd></div>
            <div><dt>Forma de acesso</dt><dd>Autenticação institucional UFSM</dd></div>
          </dl>
          <AppNotice>Seu nome e seus dados de acesso são gerenciados pela UFSM. Não é possível alterá-los pelo aplicativo.</AppNotice>
        </ProfileDialog>
      ) : (
        <ProfileDialog title="Dados pessoais" subtitle="Atualize as informações usadas na sua conta." onClose={() => setActivePanel(null)}>
          <section className="profile-dialog__section">
            <h3>Identificação</h3>
            <form className="profile-dialog__form" onSubmit={handlePersonalSubmit}>
              <FormField label="Nome completo" name="nome" value={personalForm.nome} required onChange={(event) => setPersonalForm((current) => ({ ...current, nome: event.target.value }))} />
              <FormField label="Data de nascimento" type="date" name="data_nascimento" value={personalForm.data_nascimento} max={todayIsoDate()} required onChange={(event) => setPersonalForm((current) => ({ ...current, data_nascimento: event.target.value }))} />
              <button className="profile-dialog__submit" type="submit" disabled={Boolean(busyAction)}>{busyAction === 'personal' ? 'Salvando...' : 'Salvar dados pessoais'}</button>
            </form>
          </section>
          <section className="profile-dialog__section">
            <h3>E-mail de acesso</h3>
            <p>Dependendo da configuração da conta, será necessário confirmar o novo endereço.</p>
            <form className="profile-dialog__form" onSubmit={handleEmailSubmit}>
              <FormField label="E-mail" type="email" name="email" value={email} autoComplete="email" required onChange={(event) => setEmail(event.target.value)} />
              <button className="profile-dialog__submit is-secondary" type="submit" disabled={Boolean(busyAction)}>{busyAction === 'email' ? 'Solicitando...' : 'Alterar e-mail'}</button>
            </form>
          </section>
          {panelFeedback && <p className="profile-dialog__feedback is-success" role="status">{panelFeedback}</p>}
          {panelError && <p className="profile-dialog__feedback is-error" role="alert">{panelError}</p>}
        </ProfileDialog>
      ))}

      {activePanel === 'academic' && (
        <ProfileDialog title="Dados acadêmicos" subtitle="Esses dados conectam sua conta à trajetória do curso." onClose={() => setActivePanel(null)}>
          <dl className="profile-dialog__facts">
            <div><dt>Curso</dt><dd>{curriculum?.curso_nome || courseName(profile?.curso_codigo)} ({profile?.curso_codigo || '—'})</dd></div>
            <div><dt>Matrícula</dt><dd>{profile?.matricula || '—'}</dd></div>
            <div><dt>PPC atual</dt><dd>{institutional
              ? (curriculum?.ano_versao || 'Não disponível')
              : selectedCurriculum ? `${selectedCurriculum.ano_versao} — ${selectedCurriculum.nome}` : 'Ainda não selecionado'}</dd></div>
          </dl>
          {institutional ? <AppNotice>O currículo é informado pela UFSM a partir do seu vínculo acadêmico.</AppNotice> : <section className="profile-ppc profile-ppc--dialog" aria-labelledby="profile-ppc-title">
            <div><strong id="profile-ppc-title">Alterar currículo</strong></div>
            <div className="semester-tabs profile-ppc__tabs" role="group" aria-label="Selecionar PPC">
              {curricula.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={String(item.id) === selectedPpcId ? 'is-active' : ''}
                  aria-pressed={String(item.id) === selectedPpcId}
                  disabled={savingPpc}
                  onClick={() => { setSelectedPpcId(String(item.id)); setPpcFeedback('') }}
                >
                  {item.ano_versao}
                </button>
              ))}
            </div>
            <button
              className="profile-dialog__submit"
              type="button"
              disabled={!selectedPpcId || savingPpc || !curricula.length || String(profile?.ppc_id || '') === selectedPpcId}
              onClick={handleSavePpc}
            >
              {savingPpc ? 'Salvando...' : 'Salvar PPC'}
            </button>
            {ppcFeedback && <p className="profile-dialog__feedback is-success" role="status">{ppcFeedback}</p>}
            {ppcError && <p className="profile-dialog__feedback is-error" role="alert">{ppcError}</p>}
          </section>}
        </ProfileDialog>
      )}

      {activePanel === 'privacy' && capabilities.canManagePasswordAndEmail && (
        <ProfileDialog title="Privacidade" subtitle="Gerencie a senha de acesso à sua conta." onClose={() => setActivePanel(null)}>
          <section className="profile-dialog__section">
            <h3>Alterar senha</h3>
            <form className="profile-dialog__form" onSubmit={handlePasswordSubmit}>
              <FormField label="Nova senha" type="password" name="senha" value={passwordForm.senha} minLength={8} autoComplete="new-password" required onChange={(event) => setPasswordForm((current) => ({ ...current, senha: event.target.value }))} />
              <FormField label="Confirmar nova senha" type="password" name="confirmacao_senha" value={passwordForm.confirmacao_senha} minLength={8} autoComplete="new-password" required onChange={(event) => setPasswordForm((current) => ({ ...current, confirmacao_senha: event.target.value }))} />
              <button className="profile-dialog__submit" type="submit" disabled={Boolean(busyAction)}>{busyAction === 'password' ? 'Atualizando...' : 'Atualizar senha'}</button>
            </form>
          </section>
          {panelFeedback && <p className="profile-dialog__feedback is-success" role="status">{panelFeedback}</p>}
          {panelError && <p className="profile-dialog__feedback is-error" role="alert">{panelError}</p>}
        </ProfileDialog>
      )}

      {activePanel === 'help' && (
        <ProfileDialog title="Ajuda e suporte" subtitle="Atalhos para as principais ações do recomendador." onClose={() => setActivePanel(null)}>
          <section className="profile-dialog__section profile-help"><h3>Minha grade não reconheceu uma disciplina</h3><p>{institutional
            ? 'Confira se a aprovação ou o aproveitamento consta no histórico e no PPC do seu vínculo no Portal do Aluno. Esses dados são recebidos da UFSM, sem envio de PDF pelo aplicativo.'
            : 'Abra a grade, envie o histórico escolar e selecione manualmente uma equivalência na disciplina pendente.'}</p></section>
          <section className="profile-dialog__section profile-help"><h3>O progresso parece incorreto</h3><p>{institutional
            ? 'Confira o PPC e o histórico no Portal do Aluno. Para atualizar os dados no app, saia e entre novamente pela UFSM.'
            : 'Confira se o PPC selecionado corresponde ao currículo em que você ingressou e se o histórico mais recente foi carregado.'}</p></section>
          <section className="profile-dialog__section profile-help">
            <h3>{institutional ? 'Guia do aplicativo' : 'Guia e conta'}</h3>
            <p>{institutional ? 'Reveja a apresentação do Salomão para conhecer os recursos do aplicativo.' : 'Reveja a apresentação do Salomão ou gerencie sua conta.'}</p>
            <div className={`profile-help__actions${capabilities.canDeleteAccount ? '' : ' is-single'}`}>
              <button className="profile-dialog__submit is-secondary" type="button" disabled={Boolean(busyAction)} onClick={handleRestartFirstAccessGuide}>
                <RotateCcw size={18} aria-hidden="true" />
                <span>Rever guia inicial</span>
              </button>
              {capabilities.canDeleteAccount && <button
                className="profile-dialog__submit is-danger"
                type="button"
                disabled={Boolean(busyAction)}
                aria-expanded={showDeleteConfirmation}
                onClick={() => { setShowDeleteConfirmation(true); setDeleteConfirmation(''); setShowResetConfirmation(false); setPanelError('') }}
              >
                <Trash2 size={18} aria-hidden="true" />
                <span>Excluir minha conta</span>
              </button>}
            </div>
            {showDevelopmentTools && (!showResetConfirmation ? (
              <button
                className="profile-dialog__submit is-danger profile-help__reset"
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => { setShowResetConfirmation(true); setShowDeleteConfirmation(false) }}
              >
                Limpar dados e testar do zero
              </button>
            ) : (
              <div className="profile-help__confirmation" role="alert">
                <strong>Limpar seus dados de preparação?</strong>
                <p>{institutional
                  ? 'Serão removidas apenas as respostas do questionário e as atividades do plano local. O histórico, o vínculo e o PPC fornecidos pela UFSM serão preservados.'
                  : 'Serão removidos o histórico enviado, as respostas do questionário e todas as atividades do quadro de horários. Sua conta e seu PPC serão mantidos.'}</p>
                <div className="profile-dialog__actions">
                  <button
                    className="profile-dialog__submit is-secondary"
                    type="button"
                    disabled={busyAction === 'reset-first-access'}
                    onClick={() => setShowResetConfirmation(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    className="profile-dialog__submit is-danger"
                    type="button"
                    disabled={busyAction === 'reset-first-access'}
                    onClick={handleResetFirstAccessProgress}
                  >
                    {busyAction === 'reset-first-access' ? 'Limpando...' : 'Sim, limpar dados'}
                  </button>
                </div>
              </div>
            ))}
            {capabilities.canDeleteAccount && showDeleteConfirmation && (
              <form className="profile-help__confirmation profile-dialog__form" onSubmit={handleDeleteAccount}>
                <strong>Excluir sua conta definitivamente?</strong>
                <p>Seu perfil, fotos, histórico enviado, equivalências manuais, questionário e plano serão apagados. Não é possível desfazer.</p>
                <p>Os registros acadêmicos dos diários de classe serão preservados.</p>
                <FormField label="Digite EXCLUIR para confirmar" name="confirmacao_exclusao" value={deleteConfirmation} autoComplete="off" required disabled={Boolean(busyAction)} onChange={(event) => setDeleteConfirmation(event.target.value)} />
                <div className="profile-dialog__actions">
                  <button className="profile-dialog__submit is-secondary" type="button" disabled={Boolean(busyAction)} onClick={() => setShowDeleteConfirmation(false)}>Cancelar</button>
                  <button className="profile-dialog__submit is-danger" type="submit" disabled={Boolean(busyAction) || deleteConfirmation !== 'EXCLUIR'}>{busyAction === 'delete-account' ? 'Excluindo...' : 'Excluir definitivamente'}</button>
                </div>
              </form>
            )}
            {panelError && <p className="profile-dialog__feedback is-error" role="alert">{panelError}</p>}
          </section>
        </ProfileDialog>
      )}
    </main>
  )
}

export default PerfilPage
