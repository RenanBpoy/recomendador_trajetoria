import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformWithOxc } from 'vite'
import { getProfileCapabilities, getProfileSettings, requireLegacyProfileAction } from '../src/utils/profileCapabilities.mjs'

test('UFSM profile only offers identification, official academic data and help', () => {
  assert.deepEqual(getProfileSettings(true).map((s) => s.key), ['personal', 'academic', 'help'])
  assert.ok(Object.values(getProfileCapabilities(true)).every((flag) => flag === false))
  assert.throws(() => requireLegacyProfileAction(true), /UFSM/)
})

test('legacy profile keeps existing settings and editable controls', () => {
  assert.deepEqual(getProfileSettings(false).map((s) => s.key), ['personal', 'academic', 'privacy', 'help'])
  assert.ok(Object.values(getProfileCapabilities(false)).every(Boolean))
  assert.doesNotThrow(() => requireLegacyProfileAction(false))
})

const source = fs.readFileSync(new URL('../src/components/ProfileAvatar/ProfileAvatar.jsx', import.meta.url), 'utf8')
  .replace(/^import ['"].*\.css['"]\s*$/gm, '')
const transformed = await transformWithOxc(source, 'ProfileAvatar.jsx', { jsx: { runtime: 'automatic' } })
const code = transformed.code.replace(/(from\s*|import\s*)['"](react\/jsx-runtime|react|lucide-react)['"]/g,
  (_, prefix, name) => prefix + JSON.stringify(import.meta.resolve(name)))
const { default: ProfileAvatar } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

test('institutional avatar is not an upload control', () => {
  const html = renderToStaticMarkup(React.createElement(ProfileAvatar, { name: 'Teste', readOnly: true }))
  assert.doesNotMatch(html, /<button|type="file"/)
  assert.match(html, /profile-avatar-control__image/)
})

test('legacy avatar retains its upload control', () => {
  const html = renderToStaticMarkup(React.createElement(ProfileAvatar, { name: 'Teste' }))
  assert.match(html, /<button/)
  assert.match(html, /type="file"/)
})
