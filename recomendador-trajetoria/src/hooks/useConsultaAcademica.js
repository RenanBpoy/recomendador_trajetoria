import { useEffect, useState } from 'react'
import { carregarConsulta } from '../services/consultas'

export function useConsultaAcademica(path, { showLoading = true } = {}) {
  const [state, setState] = useState({ path: '', data: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!path) return undefined
    let active = true
    carregarConsulta(path, { showLoading }).then((data) => { if (active) setState({ path, data, error: '' }) })
      .catch((err) => { if (active) setState({ path, data: null, error: err.message }) })
    return () => { active = false }
  }, [path, attempt, showLoading])
  return {
    data: state.path === path ? state.data : null,
    error: state.path === path ? state.error : '',
    retry: () => { setState({ path: '', data: null, error: '' }); setAttempt((n) => n + 1) },
  }
}
