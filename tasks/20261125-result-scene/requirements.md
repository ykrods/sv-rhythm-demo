# requirements: result-scene

## 目的
`docs/proposal.md` のマイルストーン 4「スコアとリザルトのポップアップ」のうち、リザルトの表示を行う。
リザルトは Play 上のポップアップではなく、独立した画面（Result Scene）として作成する。
Play で集計したスコアの状態（`ScoreState`）を表示し、Title へ戻れるようにする。

## タスク種別
設計・実装

## 前提
- `docs/proposal.md`（マイルストーン 4）
  - proposal ではリザルトを「ゲーム画面上のポップアップ」と想定していたが、本タスクでは独立した Scene とする
- `docs/architecture.md`（Scene・Scene の切り替え）
- `docs/decisions/001-scene-transition.md`（Scene の切り替えはコールバック prop で App に通知する）
- `docs/glossary.md`（Scene・スコア・コンボ）
- `docs/spec/common.md`（Scene の切り替え）
- `docs/spec/title.md`（背景画像・スタートボタン・開始の操作）
- `docs/spec/play.md`（スコア・曲の再生）

## 要件
### Result Scene
- Play の終了後に表示する、リザルトの画面（Result Scene）を追加する
- 背景は Play と同じ `src/assets/bg.webp` とする
  - 背景画像の表示は今回は Title・Play・Result で共通化せず、Result に個別に書く

### 表示内容
以下の内容を表形式で表示する

- スコア
- max combo（最大コンボ数）
- 判定の結果ごとの件数（Great / Good / Bad / Miss）

### Title ボタン
- 表の下に Title ボタンを配置し、押下（クリック・タップ）で Title へ遷移する
- 見た目は Title のスタートボタン（`docs/spec/title.md`「表示要素」）と同じとする（表示する文字のみ異なる）
- キーボードでは Space キー・Enter キーのいずれでも Title へ遷移できるようにする
  - proposal の方針（入力はキーボードまたはタッチのどちらか一方で完結する）に従うため

### 遷移
- Play → Result: 音声の再生終了から 2 秒後に Result へ遷移する
  - Play は App に終了をコールバック prop で通知し、その時点のスコアの状態を渡す（`docs/decisions/001-scene-transition.md`）
- Result → Title: Title ボタンの押下（またはキーボードの操作）で Title へ遷移する
  - Title に戻った後、再度開始の操作でプレイできること
- 遷移の演出は既存の Scene の切り替え（`docs/spec/common.md`）に従う

## 検討事項（plan.md で決める）
- 音声の再生終了の検出方法（`AudioBufferSourceNode` の `ended` イベント、または再生位置と曲の長さの比較など）と、2 秒の数え方
- 表のレイアウト（項目名の表記・並び順・位置・フォント・色、表の背景・枠線の有無）
- Title ボタンの表示する文字・位置
- スタートボタンの見た目を Title と Result でどう共有するか（コンポーネントの共通化など）
- Space / Enter キーの受け付けの詳細（フォーカスの位置による違い・リピートの扱い・多重遷移の防止）
- Result を SVG で作るか HTML で作るか（`docs/architecture.md`「Scene」）
- `SceneId` への `'result'` の追加と、App での状態（スコアの状態）の持ち方

## 実装上の条件
- 既存の Title・Play の表示・操作を維持する
- 外部パッケージを追加しない
- Scene は他の Scene を直接参照しない（`docs/architecture.md`「Scene」）
- 終了の判定など、ゲームロジックにあたる処理は純粋な関数とし、テストを書く
- タッチ操作時のスクロール・拡大・テキスト選択の抑止（`docs/spec/layout.md`）を維持する

## 検証
- ブラウザで、曲の終了後に Result へ遷移し、スコア・max combo・判定の結果ごとの件数が Play での結果と一致することを確認する
- Title ボタン（クリック・キーボード）で Title に戻り、再度プレイできることを確認する
- Health Check（C1〜C6、task scope）を実行する
- 主要な画面サイズのスクリーンショットを取得・確認する

## 対象外
- ハイスコアの保存・ランク（S / A など）の表示
- リトライ（Title を経由せずに再度プレイする）ボタン
- 表示のアニメーション（スコアのカウントアップなど）
- 曲の途中での中断・一時停止

## ドキュメント反映
- 実装確認後、ユーザの指示により `docs/spec/` に今回の仕様を反映する
- Scene が 3 つになるため、`docs/glossary.md`「Scene」（「以下の 2 つがある」）の更新が必要になる。glossary の更新はユーザが判断する
