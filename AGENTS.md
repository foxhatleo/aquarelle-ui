# Working on Aquarelle

- Use pnpm and the pinned toolchain. Keep the lockfile current. Review new dependencies, their licenses and install scripts.
- The four library packages are set up as public npm packages. Everything else is private. Do not publish, reserve names,
  deploy, or change visibility without explicit authorization.
- Keep credentials, personal information, local paths and configuration out of tracked files. Optional checkout guidance
  belongs in the ignored `AGENTS.local.md`. A fresh checkout must work without it.
- Use kebab-case filenames, named exports, strict TypeScript and explicit package entry points. No deep package imports.
  Keep CSS imports in their intended cascade order.
- Define design values once in the tokens package. CSS, documentation and runtime configuration should consume that data.
- Prefer native exports and theme configuration. Add a component when it owns meaningful behavior or structure.
- Evaluate each change in both schemes, narrow layouts, keyboard navigation and relevant languages. Inspect visual work
  in a real browser. Test accessible names and focus during interactions.
- Keep modules focused. Aim for at most 500 lines per source file, 250 per component and 80 per function. Explain
  constraints in comments. Use Oxfmt's 120-column convention.
- Use `test()` and deterministic, independent fixtures. Test the published shape of APIs through packed artifacts.
- Update related documentation with the change. Check `pnpm verify` and review the diff against docs/CODE-REVIEW.md.
- Make focused, bisectable commits. Do not add tool attribution or generated trailers to history or project text.
