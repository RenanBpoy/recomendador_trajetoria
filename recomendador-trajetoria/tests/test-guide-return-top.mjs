import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'

const source = readFileSync(new URL('../src/components/FirstAccessGuide/FirstAccessGuide.jsx', import.meta.url), 'utf8')
const literal = source.match(/const legacySteps = (\[[\s\S]*?\]);/)[1]
const steps = vm.runInNewContext(`(${literal})`, { mascotes: new Proxy({}, { get: (_, key) => key }) })

test('PDF is followed by Also analyzed, then the guide returns to the top', () => {
  const pdf = steps.findIndex((step) => step.targetId === 'first-access-recommendation-pdf')
  assert.ok(pdf >= 0)
  assert.equal(steps[pdf + 1].targetId, 'first-access-recommendation-analyzed')
  assert.equal(steps[pdf + 1].manualAdvance, true)
  assert.equal(steps[pdf + 1].scrollToTop, undefined)
  assert.equal(steps[pdf + 1].route, '/recomendacao')
  assert.equal(steps[pdf + 2].scrollToTop, true)
  assert.equal(steps.filter((step) => step.scrollToTop).length, 1)
})

test('Also analyzed balloon is anchored to the real navigation button', () => {
  const page = readFileSync(new URL('../src/pages/Recomendacao/Recomendacao.jsx', import.meta.url), 'utf8')
  assert.ok(page.includes("const analyzedGuideRef = useFirstAccessGuideTarget('first-access-recommendation-analyzed')"))
  assert.ok(page.includes('<Link ref={analyzedGuideRef} className="recommendation-footer-action" to="/tambem-analisamos">'))
})

test('guide scrolls the app container and respects reduced motion', () => {
  assert.ok(source.includes("document.querySelector('.app-viewport__scroll')?.scrollTo({"))
  assert.ok(source.includes("top: 0, behavior: reduceMotion ? 'instant' : 'smooth'"))
})
