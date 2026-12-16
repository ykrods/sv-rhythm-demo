import type { Judgement } from '../../types';

// 判定の結果ごとのポイント
export const JUDGEMENT_POINTS: Readonly<Record<Judgement, number>> = {
  great: 300,
  good: 200,
  bad: 100,
  miss: 0,
};

// コンボ数ごとの倍率（%）。minCombo の降順に並べ、最初に条件を満たしたものを使う
// 小数の倍率では浮動小数点の誤差が出るため、% の整数で持つ
export const COMBO_MULTIPLIERS: readonly { minCombo: number; percent: number }[] = [
  { minCombo: 50, percent: 150 },
  { minCombo: 30, percent: 120 },
  { minCombo: 10, percent: 110 },
  { minCombo: 0, percent: 100 },
];
