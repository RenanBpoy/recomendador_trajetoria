import { ArrowLeft, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './QuestionnaireHeader.css'

function QuestionnaireHeader({ onBack, onClose, disabled = false }) {
  const navigate = useNavigate()

  return (
    <header className="questionnaire-header new-header">
      <div>
        <span className="brand-eyebrow">Salomão</span>
        <h1 className="page-title">Questionário</h1>
      </div>
      <div className="header-actions">
        <button className="icon-circle ghost" type="button" disabled={disabled} aria-label="Voltar" onClick={onBack || (() => navigate(-1))}>
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <button className="icon-circle" type="button" disabled={disabled} aria-label="Fechar questionário" onClick={onClose || (() => navigate('/home'))}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}

export default QuestionnaireHeader
