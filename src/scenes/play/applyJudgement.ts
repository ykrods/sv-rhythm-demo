import type { Judgement, ScoreState } from '../../types';
import { comboMultiplier } from './comboMultiplier';
import { JUDGEMENT_POINTS } from './scoring';

/** スコアの初期状態 */
export const INITIAL_SCORE_STATE: ScoreState = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: { great: 0, good: 0, bad: 0, miss: 0 },
};

/** 判定を 1 つ反映した新しいスコアの状態を返す（引数の state は変更しない） */
export function applyJudgement(state: ScoreState, judgement: Judgement): ScoreState {
  const combo = judgement === 'great' || judgement === 'good' ? state.combo + 1 : 0;
  // 倍率は今回の判定を反映した後のコンボ数で決める
  const percent = comboMultiplier(combo);
  // 整数どうしの積を割るため、誤差による切り捨てのずれが出ない
  const points = Math.floor((JUDGEMENT_POINTS[judgement] * percent) / 100);

  return {
    score: state.score + points,
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
    counts: { ...state.counts, [judgement]: state.counts[judgement] + 1 },
  };
}
