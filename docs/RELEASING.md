# Release preparation

The packages `@aquarelle-ui/tokens`, `prose`, `react` and `fonts` are set up as public npm packages. The root workspace
and the Storybook application stay private. `scripts/check-workspace.mjs` holds both to that. Nothing is published
automatically. Never use a registry token for local checks.

## Local rehearsal

1. Record each package change with `pnpm exec changeset`. Select affected library packages only. Include an upgrade
   example for behavior, token or type changes.
2. Run `pnpm verify` on the supported Node lines. This checks the lockfile inputs, packages, examples and production
   builds. Run `REVERSE_MANAGERS=1 pnpm test:package` to reverse the Vite and Next.js installation tools.
3. Run `pnpm release:check` to rehearse Changesets versioning in an isolated copy of the manifests. With no pending
   changesets it checks the latest entry in each package changelog. Run `pnpm release:publish` to pack the files. Without
   `--confirm` it uploads nothing. Inspect the tarballs under `.cache/packs-release`.
4. Review the [manual test matrix](ACCESSIBILITY.md), browser baselines, licenses, public names, documentation links
   and every included file. Verify reproducibility with a clean checkout. Never accept a visual diff on size alone.

## Stability

Packages version independently. Treat named exports, documented props, token meanings, public CSS entry points,
`.aq-theme` and `.aq-prose` as contracts. Internal CSS classes, generated IDs and DOM detail may change. A Mantine
upgrade that breaks an exposed prop is a breaking Aquarelle change. Pin the integrated dependencies and test their
updates together. Evaluate visual changes by user impact, especially layout, contrast, focus, fonts and motion.

Before 1.0 put breaking changes in minor releases. After 1.0 use major releases for incompatible changes, minor for
additions and patch for compatible corrections. Document replacements at least one minor release before removal.
Use a separate prerelease tag for opt-in previews, with an explicit migration path to the stable line.

## Before any external action

Repository visibility, publication and hosting each require owner authorization. Verify the private reporting channel
and public repository hygiene, including history and artifacts. Review third-party notices and retain the bundled font
licenses. Confirm GitHub checks are running and green.

Each packed README lists the reporting address in [`SECURITY.md`](../SECURITY.md). Check that the addresses match.

## Protect main and the npm environment

1. In **Settings → Branches**, add a protection rule for `main`. Require a pull request and apply the rule to
   administrators. Keep force pushes and deletions disabled. A sole maintainer can merge their own pull request if
   required approvals are off.
2. Once Actions runs successfully on a pull request, require `verify (24)`, `verify (26)` and `visual`. Select the jobs
   from GitHub Actions. Requiring unavailable checks blocks merges.
3. In **Settings → Environments**, create `npm`. Under **Deployment branches and tags**, choose **Selected branches and
   tags** and add one branch rule for `main`. Leave tags out. The workflow uses OIDC and needs no npm token.
4. Add a required reviewer to the environment. Review the selected commit before approving publication. This check
   is separate from pull request approval.

The local publish command checks the current branch. In Actions it checks the triggering ref and commit. These checks
cannot enforce branch protection on GitHub.

## Set up npm once

1. Own the `aquarelle-ui` organization on npm and turn on two-factor authentication.
2. Publish the first version from a clean checkout of `main` with the steps below, after `npm login`. npm has no package
   settings to open before a package exists.
3. In the settings of each package, add a [trusted publisher](https://docs.npmjs.com/trusted-publishers/) for GitHub
   Actions with this repository, the workflow `release.yml` and the environment `npm`. Allow `npm publish`. A new
   connection expires unless that package is published within two days. Add it shortly before the next release of the
   package, and create it again if it expired.
4. In the same settings, require two-factor authentication and disallow tokens.

## Publish a version

1. Run `pnpm exec changeset version` on a branch. It uses up the pending notes, sets the versions and writes the
   changelogs. Edit them for readers, run `pnpm format` and `pnpm verify`, and merge the change.
2. Start the **Release** workflow on `main`. It repeats every check, waits for approval if the environment asks for it
   and uploads the packages in the order in which they need each other. By hand, run `pnpm release:publish --confirm`
   instead.
3. If it stops halfway, start it again. Versions that npm already has are skipped.
4. Install the new versions in an empty project before announcing them. Run `pnpm exec changeset git-tag` and push the
   tags.

Host only the reviewed static Storybook build after separate approval. Check deep links, accessibility and font
licensing on the target host. Keep a previous version available for documentation rollback. For a faulty package,
deprecate the affected version, publish a reviewed correction and document recovery. Never reuse a version.
