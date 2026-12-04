import assert from 'node:assert/strict'
import test from 'node:test'
import { formatStudentName, studentFirstName } from '../src/utils/studentName.mjs'

test('formats uppercase student names without dropping compound names', () => {
  assert.equal(formatStudentName('ANA CLARA DOS SANTOS'), 'Ana Clara dos Santos')
  assert.equal(formatStudentName('JOÃO PEDRO DA SILVA'), 'João Pedro da Silva')
  assert.equal(formatStudentName('RENAN BORDIGNON POY'), 'Renan Bordignon Poy')
})
test('preserves accents, hyphens and apostrophes', () => {
  assert.equal(formatStudentName("JOÃO-PAULO D’ÁVILA"), 'João-Paulo D’Ávila')
  assert.equal(formatStudentName("MARIA D'ÁVILA"), "Maria D'Ávila")
  assert.equal(formatStudentName('A\u0301LVARO DE SOUZA'), 'Álvaro de Souza')
})
test('normalizes whitespace and leaves particles lowercase except at the beginning', () => {
  assert.equal(formatStudentName('  MARIA   EDUARDA\nDE OLIVEIRA E SOUZA '), 'Maria Eduarda de Oliveira e Souza')
  assert.equal(formatStudentName('DA SILVA'), 'Da Silva')
})
test('greetings preserve the existing first-name behavior with correct capitalization', () => {
  assert.equal(studentFirstName('RENAN BORDIGNON POY'), 'Renan')
  assert.equal(studentFirstName('   '), 'Estudante')
  assert.equal(studentFirstName(null, 'estudante'), 'estudante')
  assert.equal(formatStudentName(undefined), '')
})
