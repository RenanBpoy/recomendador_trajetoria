import { AlertCircle, Info, LoaderCircle } from 'lucide-react'
import './AppNotice.css'

const icons = { info: Info, error: AlertCircle, loading: LoaderCircle }

export default function AppNotice({ children, tone = 'info', action, className = '' }) {
  const Icon = icons[tone] || Info
  return (
    <div className={`app-notice app-notice--${tone} ${className}`.trim()}
      role={tone === 'error' ? 'alert' : tone === 'loading' ? 'status' : undefined}>
      <span className="app-notice__icon"><Icon size={16} aria-hidden="true" /></span>
      <div className="app-notice__body">
        <div className="app-notice__text">{children}</div>
        {action && <div className="app-notice__action">{action}</div>}
      </div>
    </div>
  )
}
