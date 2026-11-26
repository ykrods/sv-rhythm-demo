<script lang="ts">
  import type { ScoreState } from '../../types';

  let { score }: { score: ScoreState } = $props();

  // パネルのサイズ
  const WIDTH = 280;
  const HEIGHT = 288;
  const LEFT = -WIDTH / 2;
  const TOP = -HEIGHT / 2;
  // パネルの内側の余白
  const PADDING = 24;
  // 行の高さ
  const ROW_HEIGHT = 40;
  // 区切り線を引く位置（何行目の後か）
  const DIVIDER_AFTER = 2;

  // 行の中心の y
  const rowY = (index: number) => TOP + PADDING + ROW_HEIGHT * (index + 0.5);

  const rows = $derived([
    { label: 'SCORE', value: score.score },
    { label: 'MAX COMBO', value: score.maxCombo },
    { label: 'GREAT', value: score.counts.great },
    { label: 'GOOD', value: score.counts.good },
    { label: 'BAD', value: score.counts.bad },
    { label: 'MISS', value: score.counts.miss },
  ]);
</script>

<!-- 表の中心を原点 (0, 0) として描画する -->
<g>
  <rect
    x={LEFT}
    y={TOP}
    width={WIDTH}
    height={HEIGHT}
    rx="16"
    fill="#0a0a2e"
    fill-opacity="0.6"
    stroke="#4fc3ff"
    stroke-width="1.5"
  />
  <line
    x1={LEFT + PADDING}
    x2={-LEFT - PADDING}
    y1={TOP + PADDING + ROW_HEIGHT * DIVIDER_AFTER}
    y2={TOP + PADDING + ROW_HEIGHT * DIVIDER_AFTER}
    stroke="#4fc3ff"
    stroke-opacity="0.4"
    stroke-width="1"
  />

  {#each rows as { label, value }, index (label)}
    <text
      class="cell"
      x={LEFT + PADDING}
      y={rowY(index)}
      fill="#fff"
      font-size="16"
      dominant-baseline="central"
    >
      {label}
    </text>
    <text
      class="cell"
      x={-LEFT - PADDING}
      y={rowY(index)}
      fill="#fff"
      font-size="16"
      text-anchor="end"
      dominant-baseline="central"
    >
      {value}
    </text>
  {/each}
</g>

<style>
  .cell {
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
  }
</style>
