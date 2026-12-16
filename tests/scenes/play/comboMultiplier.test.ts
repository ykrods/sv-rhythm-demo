import { describe, expect, it } from 'vitest'
import { comboMultiplier } from '../../../src/scenes/play/comboMultiplier'

describe('comboMultiplier', () => {
  it('0〜9 コンボは 100%', () => {
    expect(comboMultiplier(0)).toBe(100)
    expect(comboMultiplier(9)).toBe(100)
  })

  it('10〜29 コンボは 110%', () => {
    expect(comboMultiplier(10)).toBe(110)
    expect(comboMultiplier(29)).toBe(110)
  })

  it('30〜49 コンボは 120%', () => {
    expect(comboMultiplier(30)).toBe(120)
    expect(comboMultiplier(49)).toBe(120)
  })

  it('50 コンボ以上は 150% で頭打ちになる', () => {
    expect(comboMultiplier(50)).toBe(150)
    expect(comboMultiplier(1000)).toBe(150)
  })
})
