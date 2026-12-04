import assert from 'node:assert/strict'
import test from 'node:test'
import { isDisciplineCode } from '../src/utils/disciplineSearch.mjs'

test('DTI search accepts full codes, trimming whitespace and case', () => {
  for (const code of ['ELC1080', 'UFSM00286', ' elc1064 ']) assert.equal(isDisciplineCode(code), true)
})
test('DTI search does not treat a name, empty input or path as a code', () => {
  for (const value of ['', ' ', 'ELC', 'Lógica e Algoritmo', '../ELC1080', 'ELC1080?nome=x', null]) assert.equal(isDisciplineCode(value), false)
})
