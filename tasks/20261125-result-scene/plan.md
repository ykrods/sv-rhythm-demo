# plan: result-scene

## 概要
Scene に Result を追加し、Title → Play → Result → Title の順に遷移できるようにする。

- Play は再生位置（音声のクロック）が「曲の長さ + 2000ms」に達した時点で、App にスコアの状態（`ScoreState`）を渡して終了を通知する
- App はスコアの状態を保持して Result に渡す
- Result は SVG で、背景・結果の表・Title ボタンを表示する
- Title のスタートボタンは、Title と Result で共有するため `src/lib/Button.svelte` に移し、表示する文字を props で受け取る汎用のボタンにする

## 追加・変更されるモデル（用語・概念）
- Result（Scene）: リザルトの画面。Play の終了後に表示し、スコアの状態を表示する
  - `SceneId` に `'result'` を追加する
- Play の終了: 再生位置が「曲の長さ + 余韻（2000ms）」に達した時点
  - 曲の長さは、再生する音声データ（`AudioBuffer`）の長さとする
- ボタン（`Button`）: グラデーションの角丸の矩形に文字を表示する、クリック・タップと（フォーカス時の）Enter キーで押せるボタン。Title の START と Result の TITLE で使う

## 検討事項の決定
| 検討事項 | 決定 | 理由 |
|---|---|---|
| 再生終了の検出方法 | rAF のフレームごとに、再生位置が「曲の長さ + 2000ms」以上になったかを比べる。`ended` イベントは使わない | 再生位置は音声のクロック基準で、曲の終了後も増え続ける（`docs/spec/play.md`「再生位置」）。終了の検出と 2 秒の計測を同じ時計で 1 回の比較で行え、`ended` + `setTimeout` のように時計が混在しない。純粋な関数としてテストできる |
| 2 秒の数え方 | 上記のとおり再生位置で数える | 判定の結果の表示時間と同じく、別のタイマーを使わない |
| 表のレイアウト | 「処理の詳細 5.」を参照 | |
| Title ボタンの文字・位置 | 文字は `TITLE`。横中央、中心の y は Scene の高さの 75% | 表の下に置くため、Title のスタートボタン（65%）より下にする |
| ボタンの見た目の共有 | `src/scenes/title/StartButton.svelte` を `src/lib/Button.svelte` に移し、文字を props で受け取る | 複数の Scene で使うものは `src/lib/` に置く（`docs/architecture.md`「配置」）。見た目を 1 か所で管理できる |
| Space / Enter の受け付け | Result の表示中はフォーカスの位置に関わらず Space・Enter のどちらでも遷移する。リピートは無視し、遷移は 1 回だけ行う | requirements.md。多重遷移の防止は Title の開始の操作と同じ考え方 |
| SVG か HTML か | SVG | Title・Play と同じ論理座標・フォント・ボタンをそのまま使える。表の項目が固定で、`<text>` の配置で十分なため |
| App での状態の持ち方 | `let score = $state.raw<ScoreState>()` を持ち、Play の終了の通知で設定する | `ScoreState` は不変のオブジェクトのため `$state.raw` で足りる。Track と同じ扱い |

## 処理の詳細
### 1. 終了の判定（`src/scenes/play/isPlayFinished.ts`、追加）
```typescript
// 曲の終了から Play の終了までの余韻(ms)
export const END_DELAY = 2000;

/**
 * Play の終了（再生位置が曲の長さ + END_DELAY 以上）かどうかを返す
 * @param audioTime 再生位置(ms)
 * @param trackDuration 曲の長さ(ms)
 */
export function isPlayFinished(audioTime: number, trackDuration: number): boolean;
```

- 境界ちょうど（`audioTime === trackDuration + END_DELAY`）は終了とする

### 2. Play の終了の通知（`src/scenes/Play.svelte`、変更）
- props に `onfinish: (score: ScoreState) => void` を追加する
- 曲の長さ: `track.source.buffer` の `duration`（秒）を ms にしたもの
  - `source.buffer` は型上 `null` になり得るが、`startTrack` で必ず設定されるため、`null` の場合は 0 として扱う（例外にはしない）
- rAF の `update` で、Miss の検出の後に `isPlayFinished(time, trackDuration)` を確認し、初めて true になったときに `onfinish(scoreState)` を呼ぶ
  - 通知済みのフラグ（`let finished = false`）で 1 回だけ呼ぶ。App の遷移後もフェードの間（400ms）は Play が残り rAF が動くため
  - 通知後も rAF・表示は Play が取り除かれるまで続ける（フェード中に画面が止まらないようにする）
- 通知の時点では、曲の最後のノーツも判定済み（押下されなければ Miss）になっている前提とする（譜面のノーツは曲の長さの範囲内にあるため）

### 3. ボタン（`src/lib/Button.svelte`、`src/scenes/title/StartButton.svelte` から移動・変更）
- props: `{ label: string; onpress: () => void }`
  - `label` を表示する文字と `aria-label` に使う
  - `onstart` は Title 固有の名前のため `onpress` にする
- 見た目・操作（クリック・タップ、フォーカス時の Enter）は StartButton のまま変えない
- `<defs>` の id は `$props.id()`（Svelte 5.20 以降）で一意にする（例: `button-gradient-{uid}`）
  - 理由: Scene の切り替えのフェード中は Title と Result が同時に存在し、同じボタンが 2 つ表示されるため、固定の id（`title-button-gradient`）では重複する
- Title は `<Button label="START" onpress={handleStart} />` に置き換える（Title の表示・操作は変わらない）

### 4. Result（`src/scenes/Result.svelte`、追加）
- props: `{ score: ScoreState; onback: () => void }`
- 背景: Title・Play と同じく、`#0d0b2e` の下地の上に `src/assets/bg.webp` を Scene 全面に表示する（`preserveAspectRatio="xMidYMid slice"`）。共通化はしない（requirements.md）
- 配置: 結果の表（`ResultTable`）の中心を (180, 256)（Scene の高さの 40%）、Title ボタンの中心を (180, 480)（75%）とする
- 操作
  - Title ボタンのクリック・タップ、フォーカス時の Enter: `onback` を呼ぶ
  - `<svelte:window onkeydown>` で Space・Enter（`event.code` が `Space` / `Enter` / `NumpadEnter`）を受け、`onback` を呼ぶ
    - `preventDefault` する（Space によるスクロールなど既定の動作を抑止する）
    - `event.repeat` は無視する
  - 多重遷移の防止: `leaving` フラグで、最初の 1 回だけ `onback` を呼ぶ
    - ボタンにフォーカスがある状態の Enter は、ボタンとウィンドウの両方で受けるため、このフラグで 1 回にする
    - フェード中（Result が取り除かれるまで）の操作でも再度呼ばない
- Result に遷移した時点で押されていたキーのリピート（Play 中に押し続けたキーなど）は、リピートの無視により遷移しない

### 5. 結果の表（`src/scenes/result/ResultTable.svelte`、追加）
- props: `{ score: ScoreState }`
- 原点: 表の中心
- 表示する行（上から）

  | 項目名 | 値 |
  |---|---|
  | `SCORE` | `score.score` |
  | `MAX COMBO` | `score.maxCombo` |
  | `GREAT` | `score.counts.great` |
  | `GOOD` | `score.counts.good` |
  | `BAD` | `score.counts.bad` |
  | `MISS` | `score.counts.miss` |

  - SCORE・MAX COMBO と、判定の結果ごとの件数の間に区切り線を引く
- 背景のパネル: 幅 280・高さ 288 の角丸（rx 16）の矩形。レーンの背景と同じ濃紺（`#0a0a2e`、不透明度 0.6）で塗り、ネオン調の青（`#4fc3ff`）の縁取り（線幅 1.5）を付ける
- 行: 高さ 40。項目名は左揃え（パネルの左端から 24）、値は右揃え（パネルの右端から 24）
  - 区切り線: パネルの内側（左右 24 の余白）に、ネオン調の青（`#4fc3ff`）・不透明度 0.4・線幅 1 で引く
- 文字: 白（`#fff`）、Orbitron の太字、サイズ 16。数値はそのまま表示する（桁区切りはしない）
- 値（位置・サイズ・色）は仮置きとし、スクリーンショットで確認して調整する

### 6. 遷移（`src/App.svelte`、`src/types.ts`、変更）
- `SceneId` を `'title' | 'play' | 'result'` にする
- App の状態に `let score = $state.raw<ScoreState>()` を追加する
- `handleFinish(finishedScore)`: `score = finishedScore; scene = 'result'`
- `handleBack()`: `scene = 'title'`
- `{:else if scene === 'result' && score}` で Result を表示する（Title・Play と同じく `transition:fade`）
- Title に戻ると Title が新たに作られ、曲の読み込みからやり直すため、再度プレイできる
  - Play の `track` は、Play が取り除かれる時点で `AudioContext` が閉じられる。次の開始の操作で新しい Track に置き換わる

## ファイル配置
```
src/
  App.svelte                 # 変更: Result の追加、score の状態、遷移
  types.ts                   # 変更: SceneId に 'result' を追加
  lib/
    Button.svelte            # 追加（scenes/title/StartButton.svelte から移動・汎用化）
  scenes/
    Title.svelte             # 変更: StartButton → Button
    title/
      StartButton.svelte     # 削除（lib/Button.svelte へ移動）
    Play.svelte              # 変更: onfinish の追加、終了の判定
    play/
      isPlayFinished.ts      # 追加
    Result.svelte            # 追加
    result/
      ResultTable.svelte     # 追加
tests/scenes/play/
  isPlayFinished.test.ts     # 追加
```

- テストの観点
  - `isPlayFinished`: 曲の長さ + 2000ms の直前・ちょうど・超えた後、曲の再生前（負の再生位置）
- ファイルの移動（StartButton → Button）は、作業ツリー上でファイルを作成・削除する（git の操作はユーザが行う）

## ドキュメント
- Workflow 7 で `docs/spec/` に反映する内容（実装確認後、ユーザの指示により行う）
  - `docs/spec/result.md` を追加（表示要素・操作）
  - `docs/spec/play.md`: 冒頭の現状説明、「曲の再生」の曲の終了に対する処理（TODO の解消）と Play からの遷移
  - `docs/spec/title.md`: スタートボタンが共通のボタンであることの補足（必要な場合）
- 以下は Workflow 7 の範囲外のため、更新するかはユーザが判断する
  - `docs/glossary.md`「Scene」: Scene が 3 つになる（Result を追加）
  - `docs/architecture.md`「配置」の例 `src/scenes/title/StartButton.svelte`: ファイルの移動により存在しなくなる
  - `docs/coding-guidelines.md`「Svelte コンポーネント」の id の例 `title-button-glow`: ボタンの id を `$props.id()` で作るため、例として使えなくなる。あわせて「同じコンポーネントが同時に複数表示される場合は `$props.id()` で一意にする」旨の追記を提案する
  - `docs/architecture.md`「Scene」・画面レイアウトの図: Result の追加
  - `docs/proposal.md`: リザルトをポップアップではなく Scene とした

## 確認方法
- `npm run test` で追加したテストが通ること
- ブラウザ（開発時）で以下を確認する
  - 曲の終了の 2 秒後に Result へ遷移し、スコア・max combo・判定の結果ごとの件数が Play の表示・プレイ内容と一致すること
  - Title ボタンのクリック、Space キー、Enter キーのそれぞれで Title へ遷移すること
  - Title に戻った後、再度プレイでき、スコアが 0 から始まること
  - Title のスタートボタンの見た目・操作が変わっていないこと
- 主要な画面サイズ（360×640、390×844、844×390、1280×720）で Result のスクリーンショットを取得・確認する
  - 曲が終わるまで待つ必要があるため、確認に時間がかかる（仮の音源の長さ分）
- Health Check（C1〜C6、task scope）を実行する
