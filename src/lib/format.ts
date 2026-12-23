export function num(val: unknown): number {
  const n = parseFloat(String(val));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function won(n: number): string {
  return Math.round(n).toLocaleString("ko-KR") + "원";
}

export function comma(n: number): string {
  return Math.round(n).toLocaleString("ko-KR");
}

export function manwon(n: number): string {
  const m = n / 10000;
  return Number.isInteger(m) ? m + "만" : m.toFixed(1) + "만";
}
