// 曲の終了から Play の終了までの余韻(ms)
export const END_DELAY = 2000;

/**
 * Play の終了（再生位置が曲の長さ + END_DELAY 以上）かどうかを返す
 * @param audioTime 再生位置(ms)
 * @param trackDuration 曲の長さ(ms)
 */
export function isPlayFinished(audioTime: number, trackDuration: number): boolean {
  return audioTime >= trackDuration + END_DELAY;
}
