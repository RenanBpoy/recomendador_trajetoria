import { useEffect, useSyncExternalStore } from 'react'
import readingMascot from '../../assets/img/reading.png'
import {
  getLoadingSnapshot,
  subscribeToLoading,
} from '../../services/loading'
import './LoadingScreen.css'

function LoadingScreen() {
  const loading = useSyncExternalStore(
    subscribeToLoading,
    getLoadingSnapshot,
    getLoadingSnapshot,
  )
  useEffect(() => {
    if (!loading.visible) return undefined
    const scrollArea = document.querySelector('.app-viewport__scroll')
    if (!scrollArea) return undefined
    const previousOverflow = scrollArea.style.overflowY
    const previousInert = scrollArea.inert
    scrollArea.style.overflowY = 'hidden'
    scrollArea.inert = true
    return () => {
      scrollArea.style.overflowY = previousOverflow
      scrollArea.inert = previousInert
    }
  }, [loading.visible])
  if (!loading.visible) return null

  return (
    <div className="loading-screen" role="status" aria-live="polite" aria-label="Estou cuidando disso">
      <div className="loading-screen__content">
        <span className="loading-screen__brand">Salomão</span>

        <div className="loading-screen__hero">
          <div className="loading-screen__halo" aria-hidden="true" />
          <div className="loading-screen__orbit" aria-hidden="true" />
          <img
            className="loading-screen__mascot"
            src={readingMascot}
            alt="Salomão lendo um livro enquanto os dados são carregados"
          />
        </div>

        <div className="loading-screen__intro">
          <h1>Salomão está pensando...</h1>
          <p>Boas escolhas levam um pouquinho de tempo.</p>
        </div>

        <p className="loading-screen__status">Estou cuidando disso!</p>
        <div className="loading-screen__dots" aria-hidden="true">
          <i /><i /><i />
        </div>

        <blockquote className="loading-screen__quote">
          <p>“{loading.quote}”</p>
          <cite>— Salomão</cite>
        </blockquote>
      </div>
    </div>
  )
}

export default LoadingScreen
