import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformWithOxc } from 'vite'

const sourceUrl = new URL('../src/components/AppNotice/AppNotice.jsx', import.meta.url)
const source = fs.readFileSync(sourceUrl, 'utf8').replace(/^import ['"].*\.css['"]\s*$/gm, '')
const result = await transformWithOxc(source, 'AppNotice.jsx', { jsx: { runtime: 'automatic' } })
const code = result.code.replace(/(from\s*|import\s*)['"](react\/jsx-runtime|react|lucide-react)['"]/g,
  (_, prefix, name) => prefix + JSON.stringify(import.meta.resolve(name)))
const { default: AppNotice } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

test('informative notes are secondary content, not alerts', () => {
  const html = renderToStaticMarkup(React.createElement(AppNotice, null, 'O currículo é informado pela UFSM.'))
  assert.match(html, /app-notice--info/)
  assert.match(html, /O currículo é informado pela UFSM/)
  assert.doesNotMatch(html, /role="alert"/)
})

test('loading and errors expose the right accessibility roles', () => {
  const loading = renderToStaticMarkup(React.createElement(AppNotice, { tone: 'loading' }, 'Carregando...'))
  assert.match(loading, /role="status"/)
  const error = renderToStaticMarkup(React.createElement(AppNotice, {
    tone: 'error', action: React.createElement('button', { type: 'button' }, 'Tentar novamente'),
  }, 'Falha ao consultar'))
  assert.match(error, /role="alert"/)
  assert.match(error, /Tentar novamente/)
})

test('notes escape messages as text and use an explicit compact typography', () => {
  const html = renderToStaticMarkup(React.createElement(AppNotice, null, '<script>alert(1)</script>'))
  assert.doesNotMatch(html, /<script>/)
  const css = fs.readFileSync(new URL('../src/components/AppNotice/AppNotice.css', import.meta.url), 'utf8')
  assert.match(css, /font-size: 12px/)
  assert.match(css, /prefers-reduced-motion/)
})
