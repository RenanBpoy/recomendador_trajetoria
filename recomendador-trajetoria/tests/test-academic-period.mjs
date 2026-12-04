import assert from 'node:assert/strict'
import test from 'node:test'
import { academicPeriodCacheKey } from '../src/utils/academicPeriod.js'

test('December remains in the current year until January in UFSM timezone', () => {
  for (const [instant, expected] of [
    ['2026-12-01T00:00:00-03:00', '2026/2'],
    ['2026-12-04T12:00:00-03:00', '2026/2'],
    ['2026-12-31T23:59:59-03:00', '2026/2'],
    ['2027-01-01T00:00:00-03:00', '2027/1'],
    ['2027-01-01T02:59:59Z', '2026/2'],
    ['2027-01-01T03:00:00Z', '2027/1'],
    ['2027-06-30T23:59:59-03:00', '2027/1'],
    ['2027-07-01T00:00:00-03:00', '2027/2'],
  ]) assert.equal(academicPeriodCacheKey(new Date(instant)), expected, instant)
})
