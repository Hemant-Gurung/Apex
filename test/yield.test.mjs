import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fmtAmount, minYield } from '../src/yield.ts'

test('yield calculator', () => {
  assert.equal(fmtAmount(minYield(25, 3.5), 'kg'), '875 g') // Timur sanshool
  assert.equal(fmtAmount(minYield(100, 30), 'kg'), '30 kg') // Cordyceps glucans
  assert.equal(fmtAmount(minYield(5, 0.15), 'kg'), '7.5 g') // Yarsagumba adenosine
  assert.equal(fmtAmount(minYield(5, 30), 'L'), '1.5 L') // Seabuckthorn omega-7
})
