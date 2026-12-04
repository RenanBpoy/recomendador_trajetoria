import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const guide = readFileSync(new URL('../src/components/FirstAccessGuide/FirstAccessGuide.jsx', import.meta.url), 'utf8')

test('action-driven guide steps cannot close or minimize the balloon', () => {
  assert.ok(guide.includes('showCloseButton={Boolean(activeStep?.manualAdvance)}'))
  assert.ok(guide.includes('onClose={activeStep?.manualAdvance ? () => setMinimized(true) : undefined}'))
})

test('informational steps still advance with Continue and action steps keep the action handler', () => {
  assert.ok(guide.includes('onNext={activeStep?.manualAdvance ? advanceGuideStep : undefined}'))
  assert.ok(guide.includes("actionId: 'answer-questionnaire'"))
  assert.ok(guide.includes("actionId: 'open-plan-slot'"))
  assert.ok(guide.includes('return advanceFromStep(currentStep)'))
})
