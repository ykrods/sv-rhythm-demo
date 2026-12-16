# notes: result-scene

## 実装中の判断
- スタートボタンの `aria-label` が `Start` から `START` に変わった
  - `Button` の `label` を表示する文字と `aria-label` の両方に使うため（plan.md「3. ボタン」）。表示する文字と読み上げを揃えることを優先し、別の props は設けなかった
