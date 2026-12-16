<script lang="ts">
  import { SCENE_WIDTH, SCENE_HEIGHT } from '../lib/scene';
  import bgUrl from '../assets/bg.webp';
  import Button from '../lib/Button.svelte';
  import ResultTable from './result/ResultTable.svelte';
  import type { ScoreState } from '../types';

  let { score, onback }: { score: ScoreState; onback: () => void } = $props();

  // 配置（論理座標）。Scene 内コンポーネントは中心を原点として描画されるため、コンポーネントの中心の位置を指定する
  const CENTER_X = SCENE_WIDTH / 2;
  const TABLE_Y = SCENE_HEIGHT * 0.4;
  const BUTTON_Y = SCENE_HEIGHT * 0.75;

  // Title へ遷移するキー（event.code）
  const BACK_KEYS = ['Space', 'Enter', 'NumpadEnter'];

  // 多重遷移のガード。フォーカス時の Enter はボタンとウィンドウの両方で受けるため、最初の 1 回だけ通知する
  // 遷移後も true のままにし、フェード中の操作で再度通知しないようにする
  let leaving = false;

  function handleBack() {
    if (leaving) return;
    leaving = true;
    onback();
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (!BACK_KEYS.includes(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    handleBack();
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<svg viewBox="0 0 {SCENE_WIDTH} {SCENE_HEIGHT}">
  <title>Scene: Result</title>

  <!-- 画像の読み込みが終わるまでの下地 -->
  <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill="#0d0b2e" />
  <image
    href={bgUrl}
    width={SCENE_WIDTH}
    height={SCENE_HEIGHT}
    preserveAspectRatio="xMidYMid slice"
  />

  <g transform="translate({CENTER_X} {TABLE_Y})">
    <ResultTable {score} />
  </g>
  <g transform="translate({CENTER_X} {BUTTON_Y})">
    <Button label="TITLE" onpress={handleBack} />
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
