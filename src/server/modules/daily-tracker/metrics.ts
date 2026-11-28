type Interval = readonly [number, number];
type Block = { categoryId: string; startedAt: Date; endedAt: Date; isFocus: boolean };

function unionMinutes(intervals: Interval[]): number {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  let end = -Infinity;
  let duration = 0;
  for (const [start, stop] of sorted) {
    duration += Math.max(0, stop - Math.max(start, end));
    end = Math.max(end, stop);
  }
  return duration / 60000;
}

// Ongoing blocks are clipped by the caller's as-of/end bound. Checkmarks/timers are never inputs.
export function summarizeTimeBlocks(blocks: Block[], from: Date, until: Date) {
  const intervals: Interval[] = [];
  const focused: Interval[] = [];
  const categories = new Map<string, number>();
  let recordedMinutes = 0;
  for (const block of blocks) {
    const start = Math.max(block.startedAt.getTime(), from.getTime());
    const end = Math.min(block.endedAt.getTime(), until.getTime());
    if (end <= start) continue;
    const minutes = (end - start) / 60000;
    recordedMinutes += minutes;
    intervals.push([start, end]);
    if (block.isFocus) focused.push([start, end]);
    categories.set(block.categoryId, (categories.get(block.categoryId) ?? 0) + minutes);
  }
  const uniqueMinutes = unionMinutes(intervals);
  return {
    recordedMinutes,
    uniqueMinutes,
    overlapMinutes: recordedMinutes - uniqueMinutes,
    focusMinutes: unionMinutes(focused),
    categories: [...categories]
      .map(([categoryId, minutes]) => ({ categoryId, minutes }))
      .sort((a, b) => b.minutes - a.minutes),
  };
}
