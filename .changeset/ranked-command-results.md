---
"@aquarelle-ui/react": minor
---

Pass `filter={false}` to CommandPalette to show results from your own search. Set `pending` while they load to
disable commands and announce `labels.loading` for slower searches. When results refresh, the highlight follows the
command ID. If that command disappears, Enter waits for a new choice.

If you check translations with `CompleteLabels`, add `commandPalette.loading` to each translation. Partial label sets
still work and default to “Loading commands” in English.
