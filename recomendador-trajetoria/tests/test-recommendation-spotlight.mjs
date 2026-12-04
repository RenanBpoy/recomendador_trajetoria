import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('home spotlights the recommendation button as well as the three candles', () => {
  const source = readFileSync(new URL('../src/components/FirstAccessGuide/FirstAccessGuide.jsx', import.meta.url), 'utf8')
  assert.ok(source.includes("['open-history', 'open-questionnaire', 'open-plan', 'start-recommendation'].includes(activeStep?.actionId)"))
  assert.ok(source.includes("<HomeGuideSpotlight candle={target} mascot={targets['first-access-home-mascot']} />"))
  assert.ok(source.includes("targetId: 'first-access-recommendation'"))
})
