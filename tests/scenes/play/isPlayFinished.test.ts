import { describe, expect, it } from 'vitest'
import { isPlayFinished } from '../../../src/scenes/play/isPlayFinished'

describe('isPlayFinished', () => {
  it('曲の長さ + 2000ms の直前は終了でない', () => {
    expect(isPlayFinished(11999, 10000)).toBe(false)
  })

  it('曲の長さ + 2000ms ちょうどで終了とする', () => {
    expect(isPlayFinished(12000, 10000)).toBe(true)
  })

  it('曲の長さ + 2000ms を過ぎた後も終了とする', () => {
    expect(isPlayFinished(15000, 10000)).toBe(true)
  })

  it('曲の終了直後（余韻の間）は終了でない', () => {
    expect(isPlayFinished(10000, 10000)).toBe(false)
  })

  it('曲の再生前（負の再生位置）は終了でない', () => {
    expect(isPlayFinished(-2000, 10000)).toBe(false)
  })
})
