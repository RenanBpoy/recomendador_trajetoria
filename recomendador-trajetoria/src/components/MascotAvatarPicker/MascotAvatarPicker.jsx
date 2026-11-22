import { useId, useState } from 'react'
import { UserRound } from 'lucide-react'
import ProfileDialog from '../ProfileDialog/ProfileDialog'
import { mascotAvatars, getMascotAvatar } from '../../utils/mascotAvatars'
import { saveMascotAvatar } from '../../services/profile'
import './MascotAvatarPicker.css'

export default function MascotAvatarPicker({ selected = null, onClose, onSaved }) {
  const [choice, setChoice] = useState(selected)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const formId = useId()
  const avatar = getMascotAvatar(choice)
  async function save(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await saveMascotAvatar(choice)
      onSaved()
    } catch (failure) {
      setError(failure.message || 'Não foi possível salvar seu avatar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <ProfileDialog title="Seu Salomão" subtitle="Escolha o Salomão que combina com você."
      className="mascot-avatar-dialog" onClose={() => { if (!saving) onClose() }}
      footer={<button form={formId} className="profile-dialog__submit" type="submit" disabled={saving || choice === selected}>
        {saving ? 'Salvando...' : 'Salvar avatar'}
      </button>}>
      <form id={formId} className="mascot-picker" onSubmit={save} aria-busy={saving}>
        <div className="mascot-picker__preview">
          {avatar ? <img src={avatar.src} alt={`Salomão ${avatar.label.toLowerCase()}`} /> : <UserRound size={42} aria-hidden="true" />}
        </div>
        <fieldset className="mascot-picker__grid" disabled={saving}>
          <legend>Avatares disponíveis</legend>
          <label className={`mascot-picker__option${choice === null ? ' is-selected' : ''}`}>
            <input type="radio" name="mascot-avatar" aria-label="Padrão" checked={choice === null} onChange={() => setChoice(null)} />
            <span className="mascot-picker__art"><UserRound size={36} aria-hidden="true" /></span>
          </label>
          {mascotAvatars.map((item) => (
            <label key={item.id} className={`mascot-picker__option${choice === item.id ? ' is-selected' : ''}`}>
              <input type="radio" name="mascot-avatar" aria-label={item.label} value={item.id} checked={choice === item.id} onChange={() => setChoice(item.id)} />
              <span className="mascot-picker__art"><img src={item.src} alt="" loading="lazy" /></span>
            </label>
          ))}
        </fieldset>
        {error && <p className="profile-dialog__feedback is-error" role="alert">{error}</p>}
      </form>
    </ProfileDialog>
  )
}
