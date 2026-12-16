import { describe, expect, it } from 'vitest'
import { INITIAL_SCORE_STATE, applyJudgement } from '../../../src/scenes/play/applyJudgement'
import type { ScoreState } from '../../../src/types'

function stateWithCombo(combo: number): ScoreState {
  return { ...INITIAL_SCORE_STATE, combo, maxCombo: combo }
}

describe('applyJudgement', () => {
  it('コンボ 0 からの各判定のポイントを加算する', () => {
    expect(applyJudgement(INITIAL_SCORE_STATE, 'great').score).toBe(300)
    expect(applyJudgement(INITIAL_SCORE_STATE, 'good').score).toBe(200)
    expect(applyJudgement(INITIAL_SCORE_STATE, 'bad').score).toBe(100)
    expect(applyJudgement(INITIAL_SCORE_STATE, 'miss').score).toBe(0)
  })

  it('Great / Good でコンボが増え、Bad / Miss で 0 に戻る', () => {
    const state = stateWithCombo(5)
    expect(applyJudgement(state, 'great').combo).toBe(6)
    expect(applyJudgement(state, 'good').combo).toBe(6)
    expect(applyJudgement(state, 'bad').combo).toBe(0)
    expect(applyJudgement(state, 'miss').combo).toBe(0)
  })

  it('倍率は判定を反映した後のコンボ数で決まる', () => {
    // コンボ 9 → 10 で ×1.1
    expect(applyJudgement(stateWithCombo(9), 'great').score).toBe(330)
    // コンボ 8 → 9 では ×1.0
    expect(applyJudgement(stateWithCombo(8), 'great').score).toBe(300)
  })

  it('Bad はコンボが 0 に戻るため常に ×1.0 になる', () => {
    const next = applyJudgement(stateWithCombo(60), 'bad')
    expect(next.score).toBe(100)
    expect(next.combo).toBe(0)
  })

  it('倍率をかけた結果が誤差なく整数になる', () => {
    expect(applyJudgement(stateWithCombo(9), 'good').score).toBe(220)
    expect(applyJudgement(stateWithCombo(29), 'good').score).toBe(240)
    expect(applyJudgement(stateWithCombo(49), 'great').score).toBe(450)
  })

  it('コンボが途切れても最大コンボが保たれる', () => {
    let state = INITIAL_SCORE_STATE
    for (const judgement of ['great', 'good', 'great', 'miss', 'great'] as const) {
      state = applyJudgement(state, judgement)
    }
    expect(state.combo).toBe(1)
    expect(state.maxCombo).toBe(3)
  })

  it('判定の結果ごとの件数を数える', () => {
    let state = INITIAL_SCORE_STATE
    for (const judgement of ['great', 'great', 'good', 'bad', 'miss', 'miss', 'miss'] as const) {
      state = applyJudgement(state, judgement)
    }
    expect(state.counts).toEqual({ great: 2, good: 1, bad: 1, miss: 3 })
  })

  it('スコアを合計する', () => {
    let state = INITIAL_SCORE_STATE
    for (const judgement of ['great', 'good', 'bad'] as const) {
      state = applyJudgement(state, judgement)
    }
    expect(state.score).toBe(600)
  })

  it('引数の state を変更しない', () => {
    const state = stateWithCombo(3)
    const snapshot = structuredClone(state)
    applyJudgement(state, 'great')
    expect(state).toEqual(snapshot)
  })
})
