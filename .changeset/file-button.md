---
"@aquarelle-ui/react": minor
---

Add `FileButton` to open the native file picker from a `Button` or `ActionIcon`. Its `onPick` callback receives a file
or a list of files and can handle repeated selections of the same file.

```tsx
<FileButton multiple onPick={attach} renderTrigger={(props) => <Button {...props}>Attach files</Button>} />
```
