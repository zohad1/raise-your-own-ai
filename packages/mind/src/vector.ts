export type Vector = Float32Array<ArrayBuffer>;

export function dot(a: Vector, b: Vector): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] as number) * (b[i] as number);
  return sum;
}

/** The same direction, with length 1. */
export function unit(a: Vector): Vector {
  const length = Math.sqrt(dot(a, a)) || 1;
  return a.map((value) => value / length);
}

export function average(all: readonly Vector[]): Vector {
  const sum = new Float32Array(all[0]?.length ?? 0);
  for (const one of all)
    for (let i = 0; i < sum.length; i++) sum[i] = (sum[i] as number) + (one[i] as number);
  return sum.map((value) => value / Math.max(1, all.length));
}
