import { ArrowLeft } from 'lucide-react'
import AppHeader from '../AppHeader/AppHeader'
import BottomNav from '../BottomNav/BottomNav'
import AppNotice from '../AppNotice/AppNotice'
import '../../pages/Professores/Professores.css'
import './ConsultaAcademica.css'

export default function ConsultaLayout({ title, back = '/home', children, className = '' }) {
  return <main className={`mobile-page consulta-page ${className}`}><AppHeader title={title} icon={ArrowLeft} to={back} ariaLabel="Voltar" /><div className="professors-content">{children}</div><BottomNav /></main>
}

export function ConsultaEstado({ error, retry }) {
  return error ? (
    <AppNotice tone="error" action={<button type="button" className="app-notice__retry" onClick={retry}>Tentar novamente</button>}>
      {error}
    </AppNotice>
  ) : <AppNotice tone="loading">Carregando informações...</AppNotice>
}
