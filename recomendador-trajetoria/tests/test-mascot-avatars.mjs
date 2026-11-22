import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformWithOxc } from 'vite'

const asModule = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
async function loadComponent(path, dependencies = {}) {
  const source = fs.readFileSync(new URL(path, import.meta.url), 'utf8').replace(/^import ['"].*\.css['"]\s*$/gm, '')
  const { code } = await transformWithOxc(source, path, { jsx: { runtime: 'automatic' } })
  const linked = code.replace(/(from\s*|import\s*)['"]([^'"]+)['"]/g,
    (_, prefix, name) => prefix + JSON.stringify(dependencies[name] || import.meta.resolve(name)))
  return asModule(linked)
}
const catalogCode = fs.readFileSync(new URL('../src/utils/mascotAvatars.js', import.meta.url), 'utf8')
  .replace(/import (\w+) from ['"]([^'"]+\.png)['"]/g, (_, name, src) => `const ${name} = ${JSON.stringify(src)}`)
const catalogModule = asModule(catalogCode)
const { mascotAvatars, getMascotAvatar } = await import(catalogModule)
const avatarModule = await loadComponent('../src/components/ProfileAvatar/ProfileAvatar.jsx')
const { default: ProfileAvatar } = await import(avatarModule)
const dialogModule = await loadComponent('../src/components/ProfileDialog/ProfileDialog.jsx')
const pickerModule = await loadComponent('../src/components/MascotAvatarPicker/MascotAvatarPicker.jsx', {
  '../ProfileDialog/ProfileDialog': dialogModule,
  '../../utils/mascotAvatars': catalogModule,
  '../../services/profile': asModule('export async function saveMascotAvatar() {}'),
})
const { default: Picker } = await import(pickerModule)

test('catalog contains every Salomão PNG, unique and present on disk', () => {
  assert.equal(mascotAvatars.length, 17)
  assert.equal(new Set(mascotAvatars.map((a) => a.id)).size, 17)
  const images = fs.readdirSync(new URL('../src/assets/img/', import.meta.url)).filter((f) => f.endsWith('.png')).sort()
  assert.deepEqual(mascotAvatars.map((a) => `${a.id}.png`).sort(), images)
  for (const item of mascotAvatars) assert.ok(fs.existsSync(new URL('../src/utils/' + item.src, import.meta.url)))
  assert.equal(getMascotAvatar('reading').id, 'reading')
  assert.equal(getMascotAvatar('fake'), null)
})

test('institutional avatar is clickable but does not expose image uploads', () => {
  const html = renderToStaticMarkup(React.createElement(ProfileAvatar, { name: 'Teste', readOnly: true, onChoose() {}, mascot: true, url: '/reading.png' }))
  assert.match(html, /aria-label="Escolher avatar do Salomão"/)
  assert.match(html, /class="is-mascot"/)
  assert.doesNotMatch(html, /type="file"/)
})

test('picker provides all 17 images and default, with one selected radio and save action', () => {
  const html = renderToStaticMarkup(React.createElement(Picker, { selected: 'reading', onClose() {}, onSaved() {} }))
  assert.equal((html.match(/type="radio"/g) || []).length, 18)
  assert.equal((html.match(/checked=""/g) || []).length, 1)
  assert.match(html, /role="dialog"/)
  assert.match(html, /Salvar avatar/)
  assert.match(html, /checked="" value="reading"/)
  assert.doesNotMatch(html, /Sua escolha fica salva no seu perfil/)
  assert.match(html, /<button[^>]+form="[^"]+"[^>]+disabled=""/)
})

test('selected avatar is persisted through the API, never only in local storage', () => {
  const code = fs.readFileSync(new URL('../src/services/profile.js', import.meta.url), 'utf8')
  assert.match(code, /apiPut\('\/perfil\/avatar-mascote', \{ avatar_mascote: avatarId \}, getAccessToken\(\)\)/)
  assert.match(code, /return syncProfile\(profile\)/)
})

test('avatar names are accessible labels, not visible captions', () => {
  const html = renderToStaticMarkup(React.createElement(Picker, { onClose() {}, onSaved() {} }))
  const visible = html.replace(/<[^>]*>/g, '')
  assert.match(html, /aria-label="Padrão"/)
  for (const item of mascotAvatars) {
    assert.ok(html.includes(`aria-label="${item.label}"`))
    assert.ok(!visible.includes(item.label))
  }
  assert.ok(!visible.includes('Padrão'))
})

test('avatar tiles are square and clip artwork at their bounds', () => {
  const css = fs.readFileSync(new URL('../src/components/MascotAvatarPicker/MascotAvatarPicker.css', import.meta.url), 'utf8')
  const tile = css.match(/\.mascot-picker__option \{([^}]+)\}/)[1]
  const art = css.match(/\.mascot-picker__art \{([^}]+)\}/)[1]
  assert.match(tile, /aspect-ratio: 1/)
  assert.match(tile, /overflow: hidden/)
  assert.match(art, /position: absolute/)
  assert.match(art, /inset: 0/)
  assert.match(art, /overflow: hidden/)
})
