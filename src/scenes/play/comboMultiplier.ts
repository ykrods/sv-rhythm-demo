import { COMBO_MULTIPLIERS } from './scoring';

/** コンボ数に対する倍率（%）を返す */
export function comboMultiplier(combo: number): number {
  return COMBO_MULTIPLIERS.find(({ minCombo }) => combo >= minCombo)?.percent ?? 100;
}
