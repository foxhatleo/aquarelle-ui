/** Select one of several equal parts. Together the parts contain every entry exactly once. */
export function shard(list, option) {
  if (option === undefined) return { part: list, first: true };
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(option);
  const [index, total] = match ? [Number(match[1]), Number(match[2])] : [];
  if (!match || index > total) throw new Error("Expected --shard=part/total, for example --shard=1/4");
  return { part: list.filter((_, i) => i % total === index - 1), first: index === 1 };
}

// These combine normal motion with the opposite direction and width.
const alternates = [
  "examples--settings",
  "examples--review-queue",
  "patterns--choices",
  "patterns--actions",
  "patterns--fields",
  "patterns--feedback",
];

/** Every audit of the built stories, in the order a full run performs them. */
export function visits(ids) {
  return [
    ...ids.flatMap((id) => [
      { id, dark: false, alternate: false },
      { id, dark: true, alternate: false },
    ]),
    ...alternates.flatMap((id) => [
      { id, dark: true, alternate: true },
      { id, dark: false, alternate: true },
    ]),
  ];
}
