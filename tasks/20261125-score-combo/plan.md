# plan: score-combo

## 概要
判定（Miss を含む）が行われるたびに、スコア・コンボ・判定の結果ごとの件数を更新し、スコアとコンボを Scene の右上に表示する。
スコアなどの状態は不変のオブジェクト（`ScoreState`）とし、判定を 1 つ反映した新しい状態を返す純粋な関数 `applyJudgement` で更新する。
Play は既存の `setResult`（押下の判定と Miss の検出に共通の処理）から `applyJudgement` を呼ぶ。

## 追加・変更されるモデル（用語・概念）
- スコア（score）: 判定ごとに加算される得点の合計。整数
  - 加算する点は、判定の結果ごとのポイントに、コンボ数で決まる倍率をかけて切り捨てたもの
- コンボ（combo）: Great / Good が途切れずに続いている回数。Bad / Miss で 0 に戻る
- 最大コンボ（maxCombo）: プレイ中のコンボの最大値。リザルトでの利用を想定して集計に含める
- 判定の結果ごとの件数（counts）: Great / Good / Bad / Miss それぞれの判定の回数
- スコアの状態（`ScoreState`）: 上記 4 つをまとめたもの
  - リザルトの表示（後続のタスク）にもそのまま渡す想定のため、`src/types.ts` に定義する

```typescript
/** スコアの状態（スコア・コンボ・判定の結果ごとの件数） */
export type ScoreState = {
  /** スコアの合計 */
  readonly score: number;
  /** 現在のコンボ数 */
  readonly combo: number;
  /** プレイ中の最大コンボ数 */
  readonly maxCombo: number;
  /** 判定の結果ごとの件数 */
  readonly counts: Readonly<Record<Judgement, number>>;
};
```

## 検討事項の決定
| 検討事項 | 決定 | 理由 |
|---|---|---|
| 最大コンボ数を集計に含めるか | 含める | リザルトで一般的に表示する項目で、コンボの更新と同時に求められ追加の負担がほぼないため |
| 状態の持ち方 | 不変のオブジェクト + 純粋な関数（`applyJudgement`） | 更新の規則が「判定 1 つを反映する」だけで、クラスにするほどの状態の管理がない。前後の状態を比べるテストが書きやすい |
| 表示の詳細 | 「処理の詳細 4.」を参照 | |

## 処理の詳細
### 1. ポイントと倍率の定数（`src/scenes/play/scoring.ts`、追加）
```typescript
import type { Judgement } from '../../types';

// 判定の結果ごとのポイント
export const JUDGEMENT_POINTS: Record<Judgement, number> = {
  great: 300,
  good: 200,
  bad: 100,
  miss: 0,
};

// コンボ数ごとの倍率（%）。minCombo の降順に並べ、最初に条件を満たしたものを使う
export const COMBO_MULTIPLIERS: readonly { minCombo: number; percent: number }[] = [
  { minCombo: 50, percent: 150 },
  { minCombo: 30, percent: 120 },
  { minCombo: 10, percent: 110 },
  { minCombo: 0, percent: 100 },
];
```

- 倍率は % の整数で持つ（×1.1 → 110）
  - 理由: `200 * 1.1` が `220.00000000000003` になるなど、小数の倍率では浮動小数点の誤差が出る。今の値では切り捨てても結果は変わらないが、値を変えたときに `359.999…` のようになり 1 点少なくなるのを防ぐため
  - 加算する点は `Math.floor(points * percent / 100)` で求める（整数どうしの積を割るため、誤差による切り捨てのずれが出ない）

### 2. コンボ数から倍率を求める（`src/scenes/play/comboMultiplier.ts`、追加）
```typescript
/** コンボ数に対する倍率（%）を返す */
export function comboMultiplier(combo: number): number;
```

- `COMBO_MULTIPLIERS` から `combo >= minCombo` となる最初の要素の `percent` を返す

### 3. 判定をスコアの状態に反映する（`src/scenes/play/applyJudgement.ts`、追加）
```typescript
/** スコアの初期状態 */
export const INITIAL_SCORE_STATE: ScoreState = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: { great: 0, good: 0, bad: 0, miss: 0 },
};

/** 判定を 1 つ反映した新しいスコアの状態を返す（引数の state は変更しない） */
export function applyJudgement(state: ScoreState, judgement: Judgement): ScoreState;
```

- 処理の順序
  1. コンボ: Great / Good なら `state.combo + 1`、Bad / Miss なら 0
  2. 倍率: 1. の後のコンボ数で `comboMultiplier` を求める（requirements.md: 10 コンボ目の判定から ×1.1。Bad は常に ×1.0）
  3. スコア: `state.score + Math.floor(JUDGEMENT_POINTS[judgement] * percent / 100)`
  4. 最大コンボ: `Math.max(state.maxCombo, combo)`
  5. 件数: `counts[judgement]` を 1 増やす
- 初期状態の定数は `applyJudgement` と対で使うため、同じファイルに置く

### 4. 表示（`src/scenes/Play.svelte`、変更）
#### 状態
```typescript
// スコアの状態。applyJudgement が新しいオブジェクトを返すため $state.raw で持つ
let scoreState = $state.raw<ScoreState>(INITIAL_SCORE_STATE);

function setResult(note: Note, judgement: Judgement, time: number) {
  judged.set(note, judgement);
  results[note.lane] = { judgement, audioTime: time };
  scoreState = applyJudgement(scoreState, judgement);
}
```

- `setResult` は押下の判定・Miss の検出の両方から呼ばれるため、スコアの更新はここ 1 か所で行う

#### 表示
- 表示する内容
  - 1 行目: `score: <スコア>`
  - 2 行目: `combo: <コンボ数>`
  - 数値はそのまま表示する（桁区切り・ゼロ埋めはしない）。コンボ 0 のときも `combo: 0` と表示する
- 位置: 右揃え（`text-anchor="end"`）で、x = 352（Scene の右端から 8）、y = 24（score）・y = 44（combo）
  - 右端からの余白は、開発時の `audioTime` の表示（左端から 8）と揃える
  - レーンの上端（y = 128）より上のため、レーン・ノーツと重ならない
  - 開発時の `audioTime` の表示（左上、幅 160 程度）とは、スコアが 7 桁でも重ならない（Orbitron サイズ 14 の 14 文字で幅 150 程度、x = 200 付近から始まる）
- 文字: 白（`#fff`）、Orbitron の太字、サイズ 14。発光させない
  - Orbitron は判定の結果の表示・キーの割り当ての表示と揃えるため
  - 発光させないのは、判定の結果（Great・Good が発光）より目立たせないため
  - 数字の幅の違いによる文字のずれは、右揃えのため左側にのみ出る。許容する
- 曲の開始前（`audioTime` が未定義の間）も `score: 0` / `combo: 0` を表示する
- 重なり順: 最前面（判定の結果より上。開発時の表示と同じ層）
- `<defs>` を持たない単純なテキストのため、コンポーネントにせず Play に直接書く（`docs/coding-guidelines.md`「Svelte コンポーネント」の例外）
- 値（位置・サイズ）は仮置きとし、スクリーンショットで確認して調整する

## ファイル配置
```
src/
  types.ts                   # 変更: ScoreState を追加
  scenes/
    Play.svelte              # 変更: スコアの状態・setResult での更新・スコアとコンボの表示
    play/
      scoring.ts             # 追加: JUDGEMENT_POINTS / COMBO_MULTIPLIERS
      comboMultiplier.ts     # 追加
      applyJudgement.ts      # 追加: INITIAL_SCORE_STATE / applyJudgement
tests/scenes/play/
  comboMultiplier.test.ts    # 追加
  applyJudgement.test.ts     # 追加
```

- テストの観点
  - `comboMultiplier`: 各段階の境界（0・9・10・29・30・49・50）と、50 を大きく超えるコンボ数
  - `applyJudgement`
    - 各判定で加算されるポイント（コンボ 0 から: Great 300 / Good 200 / Bad 100 / Miss 0）
    - Great / Good でコンボが増え、Bad / Miss で 0 に戻る
    - 倍率は加算後のコンボ数で決まる（コンボ 9 の状態で Great → コンボ 10、330 点加算）
    - コンボ 50 以上の状態で Bad → ×1.0 で 100 点加算、コンボ 0
    - 倍率をかけた結果の切り捨て（Good ×1.1 = 220 など、誤差のない整数になること）
    - コンボが途切れても最大コンボが保たれる
    - 判定の結果ごとの件数が増える
    - 引数の state を変更しない
- Play.svelte への追加は 20 行程度のため、行数制限（300 行）には収まる想定

## ドキュメント
- Workflow 7 で `docs/spec/play.md` に反映する内容（実装確認後、ユーザの指示により行う）
  - 冒頭の現状説明（スコア・コンボは実装済み、リザルトは未実装）
  - 表示要素にスコア・コンボを追加し、重なり順を更新
  - 「スコア」の節を追加（ポイント・倍率・コンボの規則・判定の結果ごとの集計）
- glossary への「スコア」「コンボ」の追加を提案する（`ScoreState` としてソースコードに現れ、リザルトでも使うため）。追加の判断はユーザが行う
- `docs/proposal.md`「未解決事項・TODO」の「スコアの判定基準と対応するポイント数」が今回決まる。proposal の更新は Workflow 7 の範囲外のため、更新するかはユーザが判断する
- architecture / ADR の更新は不要と考える

## 確認方法
- `npm run test` で追加したテストが通ること
- ブラウザ（開発時）で以下を確認する
  - 曲の開始前から右上に `score: 0` / `combo: 0` が表示されること
  - Great / Good の判定でコンボが増え、スコアが加算されること
  - Bad の判定・Miss（見逃し）でコンボが 0 に戻ること
  - 10 コンボ以上で加算される点が増えること
  - 開発時の `audioTime` の表示と重ならないこと
- 主要な画面サイズ（360×640、390×844、844×390、1280×720）のスクリーンショットを取得・確認する
  - スコア・コンボが 0 でない状態を撮る
- Health Check（C1〜C6、task scope）を実行する
