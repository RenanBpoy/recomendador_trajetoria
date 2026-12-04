import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('spotlight disappears during the real recommendation request and can return on failure', () => {
  const spotlight = readFileSync(new URL('../src/components/FirstAccessGuide/HomeGuideSpotlight.jsx', import.meta.url), 'utf8')
  const temple = readFileSync(new URL('../src/pages/Home/HomeTemple.jsx', import.meta.url), 'utf8')
  assert.ok(temple.includes('aria-busy={recommendationLoading}'))
  assert.ok(spotlight.includes("busy: candle.getAttribute('aria-busy') === 'true'"))
  assert.ok(spotlight.includes("imageObserver.observe(candle, { attributes: true, attributeFilter: ['aria-busy'] })"))
  assert.ok(spotlight.includes('if (!geometry || geometry.busy) return null'))
})
