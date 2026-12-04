import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'

test('DCG guidance appears immediately before choosing a schedule slot', () => {
  const source = readFileSync(new URL('../src/components/FirstAccessGuide/FirstAccessGuide.jsx', import.meta.url), 'utf8')
  const literal = source.match(/const legacySteps = (\[[\s\S]*?\]);/)[1]
  const steps = vm.runInNewContext(`(${literal})`, { mascotes: new Proxy({}, { get: (_, key) => key }) })
  const slot = steps.findIndex((step) => step.actionId === 'open-plan-slot')
  const dcg = steps[slot - 1]
  assert.match(dcg.text, /DCG/)
  assert.match(dcg.text, /Disciplina/)
  assert.equal(dcg.route, '/semana')
  assert.equal(dcg.manualAdvance, true)
  assert.equal(dcg.nextLabel, 'Continuar')
  assert.equal(dcg.actionId, undefined)
})
