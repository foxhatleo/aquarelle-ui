/** Where a section starts and how long it is, in percent of the ring and with its round ends. */
export interface Arc {
  start: number;
  length: number;
}

/**
 * Fit shares into a ring. `cap` is the width of a round dot, the smallest thing a ring can show, and `gap` the space
 * between two round ends, both in percent of the ring. A share that is smaller than a dot takes the missing length from
 * the larger ones.
 */
export function arcs(values: readonly number[], cap: number, gap: number): Arc[] {
  const shares = values.map((value, index) => ({ index, value: Math.max(0, value) }));
  const shown = shares.filter(({ value }) => value > 0).toSorted((a, b) => a.value - b.value);
  const lengths = shares.map(() => 0);
  let weight = shown.reduce((sum, { value }) => sum + value, 0);
  const closed = shown.length === 1 && weight >= 100;
  // A ring that is too small for its sections gives up the gaps first. Then the dots overlap evenly.
  const dot = Math.min(cap, 100 / shown.length);
  const space = closed ? 0 : Math.min(gap, 100 / shown.length - dot);
  const gaps = space * (shown.length - 1);
  // Only a full ring closes. Anything less keeps a gap before its start.
  let rest = Math.min(Math.max(weight, dot * shown.length + gaps), 100 - space) - gaps;
  for (const { index, value } of shown) {
    lengths[index] = Math.max(dot, (rest * value) / weight);
    rest -= lengths[index];
    weight -= value;
  }
  let next = 0;
  return lengths.map((length) => {
    const start = next;
    if (length) next += length + space;
    return { start, length };
  });
}
