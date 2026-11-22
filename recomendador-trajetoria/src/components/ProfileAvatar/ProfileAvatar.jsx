import { Camera, UserRound } from 'lucide-react'
import { useRef } from 'react'
import './ProfileAvatar.css'

function ProfileAvatar({ name, url, busy = false, readOnly = false, onSelect, onChoose, mascot = false }) {
  const inputRef = useRef(null)
  const choose = typeof onChoose === 'function'
  function handleChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onSelect?.(file)
  }
  const picture = url ? <img className={mascot ? 'is-mascot' : undefined} src={url} alt={`Avatar de ${name || 'perfil'}`} /> : <UserRound size={37} aria-hidden="true" />
  return (
    <div className="profile-avatar-control">
      {choose ? (
        <button className="profile-avatar-control__image" type="button" onClick={onChoose}
          disabled={busy} aria-label="Escolher avatar do Salomão" title="Escolher avatar">
          {picture}
        </button>
      ) : <div className="profile-avatar-control__image">{picture}</div>}
      {(choose || !readOnly) && (
        <button className="profile-avatar-control__edit" type="button"
          aria-label={choose ? 'Trocar avatar do Salomão' : url ? 'Trocar foto do perfil' : 'Adicionar foto ao perfil'}
          title={choose ? 'Trocar avatar' : 'Trocar foto'} disabled={busy}
          onClick={() => choose ? onChoose() : inputRef.current?.click()}>
          <Camera size={14} aria-hidden="true" />
        </button>
      )}
      {!choose && !readOnly && <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp"
        aria-hidden="true" tabIndex={-1} onChange={handleChange} />}
    </div>
  )
}
export default ProfileAvatar
