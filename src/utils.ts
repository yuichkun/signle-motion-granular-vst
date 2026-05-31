export function formatNumber(n: number): string {
  return (n * 100).toFixed(1);
}

// pad ローカル座標 (px) → RNBO の正規化 pos / pitch (0..1)。
// 定数 468 は元実装と一致させ、グラニュラーの挙動・音を同一に保つ。
export function normalizePos({ x, y }: { x: number; y: number }): {
  x: number;
  y: number;
} {
  return {
    x: (x + 1) / 468,
    y: 1 - (y + 1) / 468,
  };
}
